// Seeded PRNG (mulberry32) for deterministic scene details and shot modes
export function createRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function parseSeedFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('seed');
    if (!raw) return 2026;
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 2026;
  } catch {
    return 2026;
  }
}
