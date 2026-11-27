/** localStorage wrapper — JSON-encoded, namespaced, with in-memory fallback when storage is unavailable. */
const mem = new Map();

function hasLocalStorage() {
  try {
    if (typeof localStorage === "undefined" || !localStorage) return false;
    localStorage.setItem("katsuyo:__probe", "1");
    localStorage.removeItem("katsuyo:__probe");
    return true;
  } catch (e) {
    return false;
  }
}

export const LS = {
  get(k) {
    const key = "katsuyo:" + k;
    try {
      if (hasLocalStorage()) {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : null;
      }
      return mem.has(key) ? JSON.parse(mem.get(key)) : null;
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    const key = "katsuyo:" + k;
    const raw = JSON.stringify(v);
    try {
      if (hasLocalStorage()) {
        localStorage.setItem(key, raw);
        return;
      }
    } catch (e) {}
    mem.set(key, raw);
  }
};
