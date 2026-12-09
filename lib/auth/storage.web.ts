export const sessionStorage = {
  async get(key: string) { return globalThis.sessionStorage?.getItem(key) ?? null; },
  async set(key: string, value: string) { globalThis.sessionStorage?.setItem(key, value); },
  async remove(key: string) { globalThis.sessionStorage?.removeItem(key); },
};
