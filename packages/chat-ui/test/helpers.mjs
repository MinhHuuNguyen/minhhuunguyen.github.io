export function memoryStorage({ failOnce = null, throwOnRead = false } = {}) {
  const data = new Map();
  let failures = failOnce ? 1 : 0;
  return {
    data,
    getItem(k) { if (throwOnRead) throw new Error("blocked"); return data.has(k) ? data.get(k) : null; },
    setItem(k, v) {
      if (failures > 0 && k.includes(":c:")) { failures -= 1; const e = new Error("full"); e.name = "QuotaExceededError"; throw e; }
      data.set(k, String(v));
    },
    removeItem(k) { data.delete(k); },
  };
}
export const jsonResponse = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
