import { shuffle, mulberry32 } from '@core/util.js';
import { kanjiList } from '@modules/kanji/data.js';
import { CHARACTERS } from '@content/otome/index.js';
import { VERBS, ADJS } from '@content/grammar/words.js';
import { FORM } from '@content/grammar/forms.js';
import { recordReview, overdueRatio, getRecord, loadSrs } from '@core/srs.js';

/**
 * Otome SRS adapter backed by the unified @core/srs.js scheduler.
 * Keeps srsBump / srsDue / srsPickKanji / srsPickForms compatible while
 * generating dynamic conjugation questions when route phrases don't cover
 * the requested grammar forms.
 */
function srsKey(kind, key) {
  return kind === "ksrs" ? ("kanji:" + key) : ("form:" + key);
}

export function srsBump(kind, key, ok) {
  recordReview(srsKey(kind, key), ok ? "good" : "again");
}

export function srsDue(kind, key) {
  const rec = getRecord(srsKey(kind, key));
  if (!rec) return 9 + Math.random();
  return overdueRatio(rec);
}

export function srsPickKanji(n, lvl) {
  const pool = kanjiList().filter(k => !lvl || k.l === lvl);
  const map = loadSrs();
  return shuffle(pool.slice(), mulberry32(Date.now() >>> 0))
    .sort((a, b) => {
      const ra = map["kanji:" + a.c];
      const rb = map["kanji:" + b.c];
      const va = ra ? overdueRatio(ra) : 9 + Math.random();
      const vb = rb ? overdueRatio(rb) : 9 + Math.random();
      return vb - va;
    })
    .slice(0, n);
}

/** All quiz phrases embedded in character routes/episodes, tagged with speaker. */
export function declPhrases() {
  const out = [];
  CHARACTERS.forEach(c => {
    const nodes = c.route?.intro || [];
    nodes.forEach(nd => {
      if (nd.quiz) out.push(Object.assign({ who: c.id }, nd.quiz));
    });
    (c.episodes || []).forEach(ep => {
      (ep.nodes || []).forEach(nd => {
        if (nd.quiz) out.push(Object.assign({ who: c.id }, nd.quiz));
      });
    });
  });
  return out;
}

export function srsPickForms(n, chosen) {
  const all = declPhrases();
  let pool = (chosen && chosen.length) ? all.filter(p => chosen.includes(p.form)) : all.slice();
  // Synthesize phrase prompts from Core verbs/adjectives when route stories lack a chosen form.
  if (chosen && chosen.length) {
    const missing = chosen.filter(f => !pool.some(p => p.form === f));
    for (const fid of missing) {
      const f = FORM[fid];
      if (!f) continue;
      const src = f.kind === "v" ? VERBS : (f.iaOnly ? ADJS.filter(a => a.t === "ia") : ADJS);
      const picks = shuffle(src.slice(), mulberry32((Date.now() ^ fid.length) >>> 0)).slice(0, 4);
      for (const w of picks) {
        pool.push({
          who: CHARACTERS[0]?.id,
          form: fid,
          word: w.r,
          jp: `${w.k} → ＿＿`,
          en: `${w.en} (${f.en})`
        });
      }
    }
  }
  if (!pool.length) pool = all.slice();
  pool = shuffle(pool, mulberry32(Date.now() >>> 0));
  if (!chosen || !chosen.length) pool.sort((a, b) => srsDue("fsrs", b.form) - srsDue("fsrs", a.form));
  const res = [];
  for (let i = 0; res.length < n; i++) res.push(pool[i % pool.length]);
  return res;
}
