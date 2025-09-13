import fs from 'fs';
import path from 'path';

const DEFAULT_DIR = 'cache';
const DEFAULT_FILE = path.join(DEFAULT_DIR, 'registry.json');

export class CacheRegistry {
  constructor(filePath = DEFAULT_FILE) {
    this.filePath = filePath;
    this.map = this.#load();
  }

  #ensureDir() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }

  #load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        return JSON.parse(raw || '{}');
      }
    } catch {}
    return {};
  }

  #save() {
    try {
      this.#ensureDir();
      fs.writeFileSync(this.filePath, JSON.stringify(this.map, null, 2));
    } catch {}
  }

  get(key) {
    return this.map[key] || [];
  }

  append(key, candidate, metadata = {}) {
    if (!this.map[key]) this.map[key] = [];
    const list = this.map[key];
    const exists = list.find((e) => JSON.stringify(e.candidate) === JSON.stringify(candidate));
    if (!exists) {
      list.unshift({ candidate, metadata: { ...metadata, ts: Date.now() } });
      if (list.length > 20) list.length = 20;
      this.#save();
    }
  }
}


