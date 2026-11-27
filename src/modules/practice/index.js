import './practice.css';
import html from './practice.html?raw';
import { state } from '@core/state.js';
import { $, $$, escapeHtml, toast } from '@core/dom.js';
import { shuffle } from '@core/util.js';
import { registerScreen, showScreen } from '@core/screens.js';
import { bus } from '@core/bus.js';
import { recordReview, pickQueue, srsStats, loadSrs } from '@core/srs.js';
import { speak } from '@core/audio/voice.js';
import { beep } from '@core/audio/sfx.js';
import { spkBtn } from '@core/audio/ui.js';
import { showResults } from '@core/results.js';
import { CORE_500, CORE_BY_ID, CORE_VERBS, CORE_ADJS } from '@content/vocab/core500.js';
import { FORMS, FORM, TYPE_LABEL } from '@content/grammar/forms.js';
import { buildQuestion } from '@modules/conjugation/engine.js';
import { startTraining } from '@modules/otome/index.js';
import { romajiToHiragana } from './kana.js';

/** Practice screen: unified Core 500 SRS review + conjugation drill (choice or typed recall). */

let run = null;
let srsTierMax = 1;
let srsInputMode = 'choice';
let drillInputMode = 'choice';

function glossOf(item) {
  return state.lang === 'es' ? (item.es || item.en || item.m) : (item.en || item.m);
}

function buildChips() {
  const cv = $('#chipsVerb');
  const ca = $('#chipsAdj');
  cv.innerHTML = '';
  ca.innerHTML = '';
  FORMS.forEach(f => {
    const b = document.createElement('button');
    b.className = 'chip' + (f.id === 'te' ? ' on' : '');
    b.dataset.f = f.id;
    b.innerHTML = `${f.jp}<span class="lv">${f.lvl}</span>`;
    b.addEventListener('click', () => b.classList.toggle('on'));
    (f.kind === 'v' ? cv : ca).appendChild(b);
  });
  $$('#chipsLen .chip').forEach(c => c.addEventListener('click', () => {
    $$('#chipsLen .chip').forEach(x => x.classList.remove('on'));
    c.classList.add('on');
  }));
}

export function renderPracticeStats() {
  const keys = CORE_500.map(w => 'vocab:' + w.id);
  const conjKeys = Object.keys(loadSrs()).filter(k => k.startsWith('conj:'));
  const st = srsStats([...keys, ...conjKeys]);
  const dueEl = $('#prDueCount');
  const masEl = $('#prMasteredCount');
  const totEl = $('#prTotalCore');
  if (dueEl) dueEl.textContent = st.due;
  if (masEl) masEl.textContent = st.mastered;
  if (totEl) totEl.textContent = CORE_500.length;
}

/* ---- Unified drill / SRS session runner ---- */
function buildSrsSession() {
  const tierWords = CORE_500.filter(w => w.tier <= srsTierMax);
  const vocabKeys = tierWords.map(w => 'vocab:' + w.id);
  const dueConjKeys = Object.keys(loadSrs()).filter(k => k.startsWith('conj:'));
  const queueKeys = pickQueue([...dueConjKeys, ...vocabKeys], { limit: 12, newLimit: 6 });

  const items = [];
  for (const key of queueKeys) {
    if (key.startsWith('conj:')) {
      const [, wid, fid] = key.split(':');
      const w = CORE_BY_ID[wid] || CORE_VERBS.find(v => v.r === wid) || CORE_ADJS.find(a => a.r === wid);
      if (w && FORM[fid]) {
        const q = buildQuestion(w, fid, Math.random);
        items.push({ kind: 'conj', key, q });
      }
    } else if (key.startsWith('vocab:')) {
      const id = key.slice(6);
      const w = CORE_BY_ID[id];
      if (w) items.push({ kind: 'vocab', key, w });
    }
  }
  return items;
}

function buildConjSession(formIds, count) {
  const candidates = [];
  const tierWords = [...CORE_VERBS, ...CORE_ADJS];
  for (const fid of formIds) {
    const f = FORM[fid];
    if (!f) continue;
    const pool = f.kind === 'v'
      ? CORE_VERBS
      : (f.iaOnly ? CORE_ADJS.filter(a => a.t === 'ia') : CORE_ADJS);
    for (const w of pool) {
      candidates.push({ key: `conj:${w.id}:${fid}`, w, fid });
    }
  }
  if (!candidates.length) return [];
  const shuffled = shuffle(candidates.slice());
  const pickedKeys = pickQueue(shuffled.map(c => c.key), { limit: count, newLimit: count });
  const byKey = Object.fromEntries(shuffled.map(c => [c.key, c]));
  return pickedKeys.map(k => {
    const { w, fid } = byKey[k];
    return { kind: 'conj', key: k, q: buildQuestion(w, fid, Math.random) };
  });
}

function startSession(title, items, inputMode) {
  if (!items.length) {
    toast('Select at least one form or unlock words first');
    return;
  }
  run = { title, items, idx: 0, right: 0, wrong: 0, misses: [], inputMode, locked: false };
  $('#prOverlay').classList.add('on');
  showStep();
}

function showStep() {
  if (!run) return;
  if (run.idx >= run.items.length) {
    finishSession();
    return;
  }
  run.locked = false;
  const item = run.items[run.idx];
  $('#prProg').textContent = `${run.idx + 1}/${run.items.length}`;
  $('#prBar').style.width = `${Math.round((run.idx / run.items.length) * 100)}%`;
  $('#prExplain').style.display = 'none';
  $('#prNext').style.display = 'none';

  const choicesEl = $('#prChoices');
  const typeWrap = $('#prTypeWrap');
  choicesEl.innerHTML = '';

  if (item.kind === 'conj') {
    const q = item.q;
    const f = FORM[q.fid];
    $('#prForm').textContent = f.jp;
    $('#prFormEn').textContent = `${f.en} · ${f.lvl}`;
    $('#prWord').textContent = q.item.k;
    $('#prKana').textContent = q.item.r;
    $('#prMean').textContent = glossOf(q.item);
    $('#prType').textContent = TYPE_LABEL[q.item.t] || '';

    if (run.inputMode === 'type') {
      choicesEl.style.display = 'none';
      typeWrap.style.display = 'flex';
      $('#prInput').value = '';
      $('#prPreview').textContent = '';
      $('#prInput').disabled = false;
      $('#prSubmit').disabled = false;
      setTimeout(() => $('#prInput').focus(), 40);
    } else {
      typeWrap.style.display = 'none';
      choicesEl.style.display = '';
      q.options.forEach(op => {
        const b = document.createElement('button');
        b.className = 'choice';
        b.textContent = op;
        b.addEventListener('click', () => gradeAnswer(op === q.correct, op, q.correct, b));
        choicesEl.appendChild(b);
      });
    }
  } else {
    const w = item.w;
    $('#prForm').textContent = 'Core Vocab';
    $('#prFormEn').textContent = `Tier ${w.tier} · #${w.rank}`;
    $('#prWord').textContent = run.inputMode === 'type' ? glossOf(w) : w.k;
    $('#prKana').textContent = run.inputMode === 'type' ? 'Type the Japanese reading (kana)' : (w.k !== w.r ? w.r : '');
    $('#prMean').textContent = run.inputMode === 'type' ? '' : 'Choose the matching meaning';
    $('#prType').textContent = TYPE_LABEL[w.t] || w.t;

    if (run.inputMode === 'type') {
      choicesEl.style.display = 'none';
      typeWrap.style.display = 'flex';
      $('#prInput').value = '';
      $('#prPreview').textContent = '';
      $('#prInput').disabled = false;
      $('#prSubmit').disabled = false;
      setTimeout(() => $('#prInput').focus(), 40);
    } else {
      typeWrap.style.display = 'none';
      choicesEl.style.display = '';
      const distractors = shuffle(CORE_500.filter(x => x.id !== w.id)).slice(0, 3).map(glossOf);
      const correct = glossOf(w);
      shuffle([correct, ...distractors]).forEach(op => {
        const b = document.createElement('button');
        b.className = 'choice';
        b.textContent = op;
        b.addEventListener('click', () => gradeAnswer(op === correct, op, correct, b));
        choicesEl.appendChild(b);
      });
    }
  }
}

function gradeAnswer(isRight, picked, correct, clickedBtn) {
  if (!run || run.locked) return;
  run.locked = true;
  const item = run.items[run.idx];

  if (run.inputMode === 'choice') {
    [...$('#prChoices').children].forEach(b => {
      b.disabled = true;
      if (b.textContent === correct) b.classList.add('right');
      if (b === clickedBtn && !isRight) b.classList.add('wrong');
    });
  } else {
    $('#prInput').disabled = true;
    $('#prSubmit').disabled = true;
  }

  recordReview(item.key, isRight ? 'good' : 'again');
  if (isRight) {
    run.right++;
    beep('ok');
  } else {
    run.wrong++;
    beep('no');
    run.misses.push({ item, picked, correct });
  }

  const ex = $('#prExplain');
  if (item.kind === 'conj') {
    const q = item.q;
    speak(q.correct);
    const sentence = q.item.ex
      ? `<div class="pr-ex">${escapeHtml(q.item.ex.jp)} ${spkBtn(q.item.ex.jp)}<br><span style="color:var(--ink3)">${escapeHtml(state.lang === 'es' ? q.item.ex.es : q.item.ex.en)}</span></div>`
      : '';
    ex.innerHTML = `${isRight ? '✓ Correct: ' : '✕ Answer: '}<b>${escapeHtml(q.correct)}</b> ${spkBtn(q.correct)}<br><span style="white-space:pre-line">${escapeHtml(FORM[q.fid].rule)}</span>${sentence}`;
  } else {
    const w = item.w;
    speak(w.r);
    ex.innerHTML = `${isRight ? '✓ ' : '✕ '}<b>${escapeHtml(w.k)}（${escapeHtml(w.r)}）</b> — ${escapeHtml(glossOf(w))} ${spkBtn(w.r)}<div class="pr-ex">${escapeHtml(w.ex.jp)} ${spkBtn(w.ex.jp)}<br><span style="color:var(--ink3)">${escapeHtml(state.lang === 'es' ? w.ex.es : w.ex.en)}</span></div>`;
  }
  ex.style.display = '';
  $('#prNext').style.display = '';
}

function submitTyped() {
  if (!run || run.locked) return;
  const item = run.items[run.idx];
  const raw = $('#prInput').value;
  if (!raw.trim()) return;
  const typed = romajiToHiragana(raw);
  const expected = item.kind === 'conj' ? item.q.correct : item.w.r;
  const ok = typed === expected || raw.trim() === (item.kind === 'vocab' ? item.w.k : expected);
  gradeAnswer(ok, typed, expected, null);
}

function finishSession(quit = false) {
  if (!run) return;
  const done = run;
  run = null;
  $('#prOverlay').classList.remove('on');
  renderPracticeStats();

  if (quit && done.right + done.wrong === 0) return;

  const total = done.right + done.wrong;
  const pct = total ? Math.round((done.right / total) * 100) : 0;
  showResults({
    score: pct,
    kind: done.title + ' (%)',
    stats: [
      { v: done.right, label: 'Right' },
      { v: done.wrong, label: 'Again' },
      { v: total, label: 'Reviewed' }
    ],
    postLine: 'SRS schedule updated — missed items will return in 4 hours.',
    listTitle: 'Items to reinforce',
    listHtml: done.misses.length
      ? done.misses.map(m => {
          const w = m.item.kind === 'conj' ? m.item.q.item : m.item.w;
          const lbl = m.item.kind === 'conj' ? `${w.k} → ${FORM[m.item.q.fid].jp}` : `${w.k}（${w.r}）`;
          return `<div class="wl-row bad"><span style="font-family:var(--jp);font-weight:700;">${escapeHtml(lbl)}</span><span class="a">${escapeHtml(m.correct)} ${spkBtn(m.correct)}</span></div>`;
        }).join('')
      : '<div class="empty">Clean sweep — every card scheduled forward! 🎉</div>',
    again: {
      disabled: false,
      label: 'Back to Study ▶',
      onClick: () => showScreen('practice')
    }
  });
}

function wireSeg(id, onPick) {
  const el = $('#' + id);
  if (!el) return;
  el.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
    el.querySelectorAll('button').forEach(x => x.classList.remove('on'));
    btn.classList.add('on');
    onPick(btn);
  }));
}

export function init() {
  $('#s-practice').innerHTML = html;
  buildChips();
  registerScreen('practice', renderPracticeStats);
  bus.on('srs:updated', renderPracticeStats);

  ['ktCount', 'ktSrc', 'ftCount'].forEach(id => wireSeg(id, () => {}));
  wireSeg('prSrsTier', b => { srsTierMax = +(b.dataset.t || 1); });
  wireSeg('prSrsInput', b => { srsInputMode = b.dataset.m || 'choice'; });
  wireSeg('prDrillMode', b => { drillInputMode = b.dataset.m || 'choice'; });

  $('#btnSrsReview')?.addEventListener('click', () => {
    startSession('✦ SRS Review', buildSrsSession(), srsInputMode);
  });

  $('#btnPractice')?.addEventListener('click', () => {
    const len = +($('#chipsLen .chip.on')?.dataset.len || 15);
    const sel = $$('#chipsVerb .chip.on, #chipsAdj .chip.on').map(c => c.dataset.f);
    startSession('⚡ Conjugation Drill', buildConjSession(sel, len), drillInputMode);
  });

  $('#btnTrainK')?.addEventListener('click', () => {
    const n = +($('#ktCount .on')?.dataset.n || 5);
    const l = $('#ktSrc .on')?.dataset.l || '';
    startTraining('kanji', { n, lvl: l ? +l : null });
  });

  $('#btnTrainF')?.addEventListener('click', () => {
    const n = +($('#ftCount .on')?.dataset.n || 5);
    const sel = $$('#chipsVerb .chip.on, #chipsAdj .chip.on').map(c => c.dataset.f);
    startTraining('forms', { n, forms: sel });
  });

  $('#prInput')?.addEventListener('input', () => {
    $('#prPreview').textContent = romajiToHiragana($('#prInput').value);
  });
  $('#prInput')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      if ($('#prNext').style.display !== 'none') { run.idx++; showStep(); }
      else submitTyped();
    }
  });
  $('#prSubmit')?.addEventListener('click', submitTyped);
  $('#prNext')?.addEventListener('click', () => { if (run) { run.idx++; showStep(); } });
  $('#prQuit')?.addEventListener('click', () => finishSession(true));

  renderPracticeStats();
}
