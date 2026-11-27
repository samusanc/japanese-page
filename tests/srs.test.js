// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { applyGrade, pickQueue, srsStats, DAY_MS, HOUR_MS } from '@core/srs.js';
import { romajiToHiragana } from '@modules/practice/kana.js';
import { CORE_500, CORE_BY_ID, CORE_VERBS, CORE_ADJS } from '@content/vocab/core500.js';
import { advanceEpisode, charState, resetCharacterStory } from '@modules/otome/state.js';

describe('unified SRS scheduler', () => {
  it('progresses intervals on good/easy and resets on again', () => {
    const t0 = 1_700_000_000_000;
    const r1 = applyGrade(null, 'good', t0);
    expect(r1.reps).toBe(1);
    expect(r1.intervalMs).toBe(DAY_MS);
    expect(r1.dueAt).toBe(t0 + DAY_MS);

    const r2 = applyGrade(r1, 'good', t0 + DAY_MS);
    expect(r2.reps).toBe(2);
    expect(r2.intervalMs).toBe(3 * DAY_MS);

    const rFail = applyGrade(r2, 'again', t0 + 5 * DAY_MS);
    expect(rFail.reps).toBe(0);
    expect(rFail.lapses).toBe(1);
    expect(rFail.intervalMs).toBe(4 * HOUR_MS);
  });

  it('pickQueue prioritizes most overdue items before unseen items', () => {
    const now = 1_700_000_000_000;
    const map = {
      'vocab:a': { reps: 1, intervalMs: DAY_MS, ease: 2.5, dueAt: now - 5 * DAY_MS, lastReviewedAt: now - 6 * DAY_MS, lapses: 0 },
      'vocab:b': { reps: 1, intervalMs: DAY_MS, ease: 2.5, dueAt: now - HOUR_MS, lastReviewedAt: now - 25 * HOUR_MS, lapses: 0 },
      'vocab:c': { reps: 1, intervalMs: DAY_MS, ease: 2.5, dueAt: now + DAY_MS, lastReviewedAt: now, lapses: 0 }
    };
    const picked = pickQueue(['vocab:c', 'vocab:b', 'vocab:a', 'vocab:new1', 'vocab:new2'], {
      limit: 4, newLimit: 2, now, map
    });
    expect(picked).toEqual(['vocab:a', 'vocab:b', 'vocab:new1', 'vocab:new2']);
  });

  it('srsStats counts mastered vs due vs unseen accurately', () => {
    const now = 1_700_000_000_000;
    const map = {
      'vocab:1': { reps: 2, intervalMs: 3 * DAY_MS, ease: 2.5, dueAt: now + DAY_MS, lastReviewedAt: now, lapses: 0 },
      'vocab:2': { reps: 0, intervalMs: 4 * HOUR_MS, ease: 2.3, dueAt: now - HOUR_MS, lastReviewedAt: now - 5 * HOUR_MS, lapses: 1 }
    };
    const st = srsStats(['vocab:1', 'vocab:2', 'vocab:3'], now, map);
    expect(st).toEqual({ total: 3, seen: 2, mastered: 1, due: 1, learning: 1, unseen: 1 });
  });
});

describe('romajiToHiragana active-recall normalizer', () => {
  it('converts common conjugated forms including geminates and ん', () => {
    expect(romajiToHiragana('tabeta')).toBe('たべた');
    expect(romajiToHiragana('nonde')).toBe('のんで');
    expect(romajiToHiragana('itte')).toBe('いって');
    expect(romajiToHiragana('shimasen')).toBe('しません');
    expect(romajiToHiragana('benkyousuru')).toBe('べんきょうする');
    expect(romajiToHiragana('カタカナ')).toBe('かたかな');
  });
});

describe('Core 500+ dataset integrity', () => {
  it('contains at least 500 unique words with bilingual glosses and examples', () => {
    expect(CORE_500.length).toBeGreaterThanOrEqual(500);
    expect(Object.keys(CORE_BY_ID).length).toBe(CORE_500.length);
    expect(CORE_VERBS.length).toBeGreaterThanOrEqual(200);
    expect(CORE_ADJS.length).toBeGreaterThanOrEqual(80);
    for (const w of CORE_500) {
      expect(w.en, w.id).toBeTruthy();
      expect(w.es, w.id).toBeTruthy();
      expect(w.ex?.jp, w.id).toBeTruthy();
      expect(w.ex?.en, w.id).toBeTruthy();
    }
  });
});

describe('episodic otome continuity', () => {
  it('advances episodes and persists story flags across chapters', () => {
    resetCharacterStory('prince');
    advanceEpisode('prince', {
      epIdx: 0,
      totalEps: 3,
      outcome: 'love',
      affectionDelta: 2,
      flags: { prince_defended: true }
    });
    const cs1 = charState('prince');
    expect(cs1.ep).toBe(1);
    expect(cs1.st).toBe('in_progress');
    expect(cs1.flags.prince_defended).toBe(true);

    advanceEpisode('prince', {
      epIdx: 1,
      totalEps: 3,
      outcome: 'love',
      affectionDelta: 2,
      flags: { prince_stopped_cup: true }
    });
    const cs2 = charState('prince');
    expect(cs2.ep).toBe(2);
    expect(cs2.flags.prince_defended).toBe(true);
    expect(cs2.flags.prince_stopped_cup).toBe(true);
  });
});
