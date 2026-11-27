import { LS } from '@core/storage.js';
import { recordReview } from '@core/srs.js';

/** Per-kanji progress: { tr: traced once, rc: recalled from memory (mastered) } */
export function kprog() {
  return LS.get("kprog") || {};
}

export function setKprog(c, patch, mistakes = 0) {
  const p = kprog();
  p[c] = Object.assign(p[c] || {}, patch);
  LS.set("kprog", p);
  if (patch.rc === true) {
    recordReview("kanji:" + c, mistakes === 0 ? "good" : "hard");
  } else if (patch.rc === false) {
    recordReview("kanji:" + c, "again");
  }
}

export function isMastered(c) {
  const p = kprog()[c];
  return !!(p && p.rc);
}
