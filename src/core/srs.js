import { LS } from './storage.js';
import { bus } from './bus.js';

/**
 * Unified SM-2-lite spaced repetition scheduler shared across vocabulary,
 * conjugation drills, kanji writing, and story reviews.
 *
 * Key conventions:
 *   vocab:<id>             Core vocabulary recognition / recall
 *   conj:<wordId>:<formId> Conjugated verb/adjective production
 *   kanji:<char>           Kanji stroke recall from memory
 */

export const HOUR_MS = 3600 * 1000;
export const DAY_MS = 24 * HOUR_MS;
const STORAGE_KEY = 'srs:v1';
const LEGACY_INTERVALS = [4 * HOUR_MS, DAY_MS, 3 * DAY_MS, 7 * DAY_MS, 14 * DAY_MS, 30 * DAY_MS];

/**
 * Pure state transition for a single review.
 * @param {object|null|undefined} prev
 * @param {"again"|"hard"|"good"|"easy"} grade
 * @param {number} [now]
 */
export function applyGrade(prev, grade, now = Date.now()) {
  const cur = prev || { reps: 0, intervalMs: 0, ease: 2.5, dueAt: 0, lapses: 0, lastReviewedAt: 0 };
  let { reps, intervalMs, ease, lapses } = cur;

  if (grade === 'again') {
    reps = 0;
    lapses = (lapses || 0) + 1;
    ease = Math.max(1.3, (ease || 2.5) - 0.2);
    intervalMs = 4 * HOUR_MS;
  } else if (grade === 'hard') {
    reps = Math.max(1, reps || 0);
    ease = Math.max(1.3, (ease || 2.5) - 0.15);
    intervalMs = Math.max(12 * HOUR_MS, Math.round((intervalMs || DAY_MS) * 1.2));
  } else {
    const bonus = grade === 'easy' ? 1.35 : 1;
    if ((reps || 0) === 0) {
      intervalMs = Math.round(DAY_MS * (grade === 'easy' ? 2 : 1));
    } else if (reps === 1) {
      intervalMs = Math.round(3 * DAY_MS * bonus);
    } else {
      intervalMs = Math.round((intervalMs || 3 * DAY_MS) * (ease || 2.5) * bonus);
    }
    reps = (reps || 0) + 1;
    ease = Math.min(2.8, Math.max(1.3, (ease || 2.5) + (grade === 'easy' ? 0.15 : 0.05)));
  }

  return {
    reps,
    intervalMs,
    ease: Math.round(ease * 100) / 100,
    dueAt: now + intervalMs,
    lapses: lapses || 0,
    lastReviewedAt: now
  };
}

function migrateLegacy(now = Date.now()) {
  const map = {};
  const ksrs = LS.get('ksrs') || {};
  for (const [c, r] of Object.entries(ksrs)) {
    const box = Math.max(0, Math.min(5, r?.s || 0));
    const iv = LEGACY_INTERVALS[box];
    const t = r?.t || now;
    map['kanji:' + c] = {
      reps: box,
      intervalMs: iv,
      ease: 2.5,
      dueAt: t + iv,
      lapses: 0,
      lastReviewedAt: t
    };
  }
  const kprog = LS.get('kprog') || {};
  for (const [c, p] of Object.entries(kprog)) {
    if (p?.rc && !map['kanji:' + c]) {
      map['kanji:' + c] = {
        reps: 2,
        intervalMs: 3 * DAY_MS,
        ease: 2.5,
        dueAt: now + 3 * DAY_MS,
        lapses: 0,
        lastReviewedAt: now
      };
    }
  }
  return map;
}

export function loadSrs() {
  let map = LS.get(STORAGE_KEY);
  if (!map) {
    map = migrateLegacy();
    if (Object.keys(map).length) LS.set(STORAGE_KEY, map);
  }
  return map || {};
}

export function saveSrs(map) {
  LS.set(STORAGE_KEY, map);
}

export function getRecord(key, map = loadSrs()) {
  return map[key] || null;
}

export function recordReview(key, grade, now = Date.now()) {
  const map = loadSrs();
  map[key] = applyGrade(map[key], grade, now);
  saveSrs(map);
  bus.emit('srs:updated', { key, grade, record: map[key] });
  return map[key];
}

export function isDue(rec, now = Date.now()) {
  if (!rec) return false;
  return (rec.dueAt || 0) <= now;
}

export function overdueRatio(rec, now = Date.now()) {
  if (!rec) return 0;
  const iv = Math.max(HOUR_MS, rec.intervalMs || DAY_MS);
  return (now - (rec.lastReviewedAt || 0)) / iv;
}

/**
 * Select due items first (most overdue first), then up to `newLimit` unseen items.
 * Pure when `map` is provided.
 */
export function pickQueue(keys, { limit = 10, newLimit = 5, now = Date.now(), includeNew = true, map = loadSrs() } = {}) {
  const due = [];
  const unseen = [];
  for (const key of keys) {
    const rec = map[key];
    if (!rec) {
      unseen.push(key);
    } else if (isDue(rec, now)) {
      due.push({ key, ratio: overdueRatio(rec, now), lapses: rec.lapses || 0 });
    }
  }
  due.sort((a, b) => (b.ratio - a.ratio) || (b.lapses - a.lapses));
  const out = due.slice(0, limit).map(x => x.key);
  if (includeNew && out.length < limit) {
    const takeNew = Math.min(newLimit, limit - out.length);
    out.push(...unseen.slice(0, takeNew));
  }
  return out;
}

export function srsStats(keys, now = Date.now(), map = loadSrs()) {
  let seen = 0, mastered = 0, due = 0, learning = 0;
  for (const key of keys) {
    const rec = map[key];
    if (!rec) continue;
    seen++;
    if (isDue(rec, now)) due++;
    if ((rec.reps || 0) >= 2 && (rec.intervalMs || 0) >= 3 * DAY_MS) mastered++;
    else learning++;
  }
  return { total: keys.length, seen, mastered, due, learning, unseen: keys.length - seen };
}
