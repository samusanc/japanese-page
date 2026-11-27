import { LS } from '@core/storage.js';
import { todayStr } from '@core/dates.js';
import { hashStr, mulberry32, shuffle } from '@core/util.js';
import { CHARACTERS } from '@content/otome/index.js';
import { ROSTER_SIZE } from './constants.js';

/**
 * Persistent per-character story & relationship state (survives across months).
 * Each character stores:
 *   { st: "new"|"love"|"friend"|"bw"|"sealed", ep: number, completedEps: number[], affection: number, flags: {} }
 */
const STORAGE_KEY = 'otome:v2';

export function otomeState() {
  let s = LS.get(STORAGE_KEY);
  if (!s) {
    const legacy = LS.get('otome');
    s = { chars: {} };
    if (legacy && legacy.chars) {
      for (const [id, c] of Object.entries(legacy.chars)) {
        s.chars[id] = {
          st: c.st || 'new',
          ep: c.st === 'love' || c.st === 'friend' ? 1 : 0,
          completedEps: [],
          affection: c.st === 'love' ? 3 : (c.st === 'friend' ? 1 : 0),
          flags: {},
          played: c.played
        };
      }
    }
    LS.set(STORAGE_KEY, s);
  }
  return s;
}

export function charState(id) {
  const c = otomeState().chars[id];
  return c || { st: 'new', ep: 0, completedEps: [], affection: 0, flags: {} };
}

export function setCharState(id, patch) {
  const s = otomeState();
  const prev = charState(id);
  s.chars[id] = Object.assign({}, prev, patch, {
    flags: Object.assign({}, prev.flags || {}, patch.flags || {})
  });
  LS.set(STORAGE_KEY, s);
}

/** Commit completion of an episode, advancing chapter index and saving story flags. */
export function advanceEpisode(id, { epIdx, totalEps, outcome, affectionDelta = 0, flags = {} }) {
  const prev = charState(id);
  const completedSet = new Set(prev.completedEps || []);
  const passed = outcome !== 'fail';
  if (passed) completedSet.add(epIdx);
  const nextEp = passed ? Math.min(totalEps, Math.max(prev.ep || 0, epIdx + 1)) : (prev.ep || 0);
  const finishedAll = passed && nextEp >= totalEps;
  const affection = (prev.affection || 0) + affectionDelta + (outcome === 'love' ? 2 : (outcome === 'friend' ? 1 : 0));

  let st = prev.st || 'new';
  if (outcome === 'fail') {
    st = st === 'bw' ? 'sealed' : 'bw';
  } else if (finishedAll) {
    st = affection >= totalEps * 2 ? 'love' : 'friend';
  } else {
    st = 'in_progress';
  }

  setCharState(id, {
    st,
    ep: nextEp,
    completedEps: [...completedSet].sort((a, b) => a - b),
    affection,
    flags,
    played: todayStr()
  });
  return charState(id);
}

export function resetCharacterStory(id) {
  setCharState(id, { st: 'new', ep: 0, completedEps: [], affection: 0, flags: {} });
}

/** Today's deterministic pick of characters featured at the top of Home. */
export function todayRoster() {
  const rnd = mulberry32(hashStr(todayStr() + 'roster'));
  return shuffle(CHARACTERS.map(c => c.id), rnd).slice(0, ROSTER_SIZE);
}
