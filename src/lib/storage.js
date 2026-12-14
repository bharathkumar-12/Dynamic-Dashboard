/** localStorage wrapper that never throws (private mode, quota, SSR-less tests). */
const PREFIX = 'embryo-kpi:v1:'

export function load(key, fallback) {
  try {
    const raw = globalThis.localStorage?.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* storage unavailable – the app keeps working in memory */
  }
}

export function clearAll() {
  try {
    const ls = globalThis.localStorage
    Object.keys(ls)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => ls.removeItem(k))
  } catch {
    /* ignore */
  }
}
