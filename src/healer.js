import { spawn } from 'child_process';

export class Healer {
  constructor({ endpoint = process.env.SCRAPEGRAPH_ENDPOINT, apiKey = process.env.SCRAPEGRAPH_API_KEY, cliPath = process.env.HEALER_CLI } = {}) {
    this.endpoint = endpoint;
    this.apiKey = apiKey;
    this.cliPath = cliPath;
    this.mode = cliPath ? 'cli' : (endpoint ? 'http' : 'none');
  }

  async proposeSelectors({ goal, context, constraints }) {
    if (this.mode === 'cli') return this.#runCli({ goal, context, constraints });
    if (this.mode === 'http') return this.#runHttp({ goal, context, constraints });
    
    // Fallback: provide basic selectors for common goals when no AI is configured
    console.log(`[Healer] No AI configured, trying fallback selectors for goal: "${goal}"`);
    return this.#fallbackSelectors(goal);
  }

  #fallbackSelectors(goal) {
    const goalLower = goal.toLowerCase();
    const candidates = [];
    
    if (goalLower.includes('search input') || goalLower.includes('search field')) {
      candidates.push(
        { type: 'css', value: '#searchInput' },
        { type: 'css', value: 'input[name="search"]' },
        { type: 'css', value: 'input[type="search"]' },
        { type: 'aria', role: 'searchbox', name: '.*' }
      );
    }
    
    if (goalLower.includes('search button') || goalLower.includes('submit')) {
      candidates.push(
        { type: 'aria', role: 'button', name: 'Search' },
        { type: 'css', value: 'button[type="submit"]' },
        { type: 'css', value: '.search-button' }
      );
    }
    
    if (goalLower.includes('verify') || goalLower.includes('heading') || goalLower.includes('title')) {
      candidates.push(
        { type: 'css', value: '#firstHeading' },
        { type: 'css', value: 'h1' },
        { type: 'css', value: '.page-title' }
      );
    }
    
    console.log(`[Healer] Fallback generated ${candidates.length} candidates`);
    return { candidates };
  }

  async #runCli({ goal, context, constraints }) {
    return await new Promise((resolve) => {
      const proc = spawn('python3', [this.cliPath], { stdio: ['pipe', 'pipe', 'pipe'] });
      let out = '';
      proc.stdout.on('data', (d) => out += d.toString());
      proc.on('close', () => {
        try { resolve(JSON.parse(out || '{}')); } catch { resolve({ candidates: [] }); }
      });
      proc.stdin.end(JSON.stringify({ goal, context, constraints }));
    });
  }

  async #runHttp({ goal, context, constraints }) {
    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({ goal, context, constraints })
      });
      if (!res.ok) return { candidates: [] };
      return await res.json();
    } catch {
      return { candidates: [] };
    }
  }
}

