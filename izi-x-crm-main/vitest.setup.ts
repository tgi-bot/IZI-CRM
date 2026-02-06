class MemoryStorage implements Storage {
  private map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.has(key) ? this.map.get(key)! : null;
  }

  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }
}

// Provide minimal browser-like storages for node test environment.
if (!globalThis.localStorage) {
  globalThis.localStorage = new MemoryStorage();
}

if (!globalThis.sessionStorage) {
  globalThis.sessionStorage = new MemoryStorage();
}

// Some code accesses storages via `window.*` (browser assumption). Provide minimal `window`.
if (!(globalThis as unknown as { window?: unknown }).window) {
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: globalThis.localStorage,
    sessionStorage: globalThis.sessionStorage,
  };
}


