import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { CacheRegistry } from './cache.js';
import { Healer } from './healer.js';

export async function runFlow(flowSpec, { params = {}, headful = false } = {}) {
  const cache = new CacheRegistry();
  const healer = new Healer({});

  console.log(`[GraphPilot] Starting flow "${flowSpec.name}" (platform=${flowSpec.platform}) headful=${headful}`);
  if (params.url) console.log(`[GraphPilot]  Target URL: ${params.url}`);

  const browser = await chromium.launch({ headless: !headful });
  const context = await browser.newContext({ permissions: ['microphone', 'camera'] });
  const page = await context.newPage();

  const screensDir = path.join(process.cwd(), 'screens');
  if (!fs.existsSync(screensDir)) fs.mkdirSync(screensDir, { recursive: true });
  const snap = async (label) => {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    await page.screenshot({ path: path.join(screensDir, `${flowSpec.name}-${ts}-${label}.png`), fullPage: true });
  };

  const toLocator = (candidate) => {
    if (candidate.type === 'aria') return page.getByRole(candidate.role, { name: new RegExp(candidate.name) });
    if (candidate.type === 'css') return page.locator(candidate.value);
    if (candidate.type === 'xpath') return page.locator(candidate.value.startsWith('xpath=') ? candidate.value : `xpath=${candidate.value}`);
    if (candidate.type === 'text') return page.getByText(new RegExp(candidate.value || candidate.name));
    throw new Error('Unsupported selector type');
  };

  const aiStep = async (node) => {
    const key = `${flowSpec.platform}:${node.key}`;
    console.log(`\n[GraphPilot] Node "${node.key}" action=${node.action || 'none'}\n[GraphPilot]  Goal: ${node.goal}`);
    const cached = cache.get(key);
    console.log(`[GraphPilot]  Cache lookup key=${key} candidates=${cached.length}`);
    if (cached.length) {
      for (let i = 0; i < cached.length; i++) {
        const item = cached[i];
        try {
          console.log(`[GraphPilot]   Trying cache candidate ${i + 1}/${cached.length}: ${JSON.stringify(item.candidate)}`);
          const loc = toLocator(item.candidate);
          await loc.waitFor({ timeout: 2000 });
          if (node.action === 'fill') await loc.fill(params[node.valueKey] ?? '');
          else if (node.action === 'click') await loc.click();
          await snap(`${node.key}-cache-ok`);
          cache.append(key, item.candidate, { source: 'cache' });
          console.log(`[GraphPilot]   Cache hit ✓`);
          return true;
        } catch {
          console.log(`[GraphPilot]   Cache candidate failed ✗`);
        }
      }
    }
    const html = await page.content();
    const acc = await page.accessibility.snapshot({ interestingOnly: false }).catch(() => null);
    console.log(`[GraphPilot]  Cache miss. Calling healer (mode=${healer.mode})`);
    const result = await healer.proposeSelectors({ goal: node.goal, context: { html, accessibilityTree: acc, url: page.url() } });
    const candidates = result?.candidates || [];
    console.log(`[GraphPilot]  Healer returned ${candidates.length} candidate(s)`);
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      try {
        console.log(`[GraphPilot]   Trying AI candidate ${i + 1}/${candidates.length}: ${JSON.stringify(candidate)}`);
        const loc = toLocator(candidate);
        await loc.waitFor({ timeout: 4000 });
        if (node.action === 'fill') await loc.fill(params[node.valueKey] ?? '');
        else if (node.action === 'click') await loc.click();
        await snap(`${node.key}-ai-ok`);
        cache.append(key, candidate, { source: 'ai' });
        console.log(`[GraphPilot]   AI candidate succeeded ✓`);
        return true;
      } catch {
        console.log(`[GraphPilot]   AI candidate failed ✗`);
      }
    }
    await snap(`${node.key}-ai-fail`);
    console.log(`[GraphPilot]  Node failed ✗`);
    return false;
  };

  // Example expects a URL param if a node uses navigation
  if (params.url) {
    await page.goto(params.url, { waitUntil: 'domcontentloaded' });
  }

  const seq = flowSpec.sequence || flowSpec.nodes.map(n => n.key);
  for (const key of seq) {
    const node = flowSpec.nodes.find(n => n.key === key);
    if (!node) continue;
    const ok = await aiStep(node);
    if (!ok && node.required !== false) {
      console.log(`[GraphPilot] Stopping flow due to required node failure: ${node.key}`);
      break;
    }
  }

  console.log(`[GraphPilot] Flow complete.`);
  await browser.close();
}


