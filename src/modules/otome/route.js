import { state } from '@core/state.js';
import { LS } from '@core/storage.js';
import { $, escapeHtml } from '@core/dom.js';
import { todayStr } from '@core/dates.js';
import { hashStr, mulberry32, pick } from '@core/util.js';
import { speak } from '@core/audio/voice.js';
import { beep } from '@core/audio/sfx.js';
import { playMusic, sfx, stopAllLoops } from '@core/audio/engine.js';
import { bePostScore } from '@core/backend.js';
import { bumpStreak, saveDayRec } from '@core/daily.js';
import { showScreen } from '@core/screens.js';
import { bus } from '@core/bus.js';
import { kanjiList } from '@modules/kanji/data.js';
import { FORM } from '@content/grammar/forms.js';
import { ctx, vnCheck } from './context.js';
import { TEACHER, CHAR } from '@content/otome/index.js';
import { charState, setCharState, advanceEpisode, resetCharacterStory } from './state.js';
import { applyScene, vnSpriteSet, vnSay, updHud, burstHearts } from './stage.js';
import { vnQuiz } from './quiz.js';
import { vnSpell, vnWatch, vnStep } from './spell.js';
import { srsPickKanji } from './srs.js';
import { LIVES, QUIZ_POINTS, DAY_CAPS, ROUTE_KANJI_LEVELS, OUTCOME_RULE } from './constants.js';

/** Route kanji: prioritizes due/learned SRS kanji so stories test cumulative retention. */
export function routeKanji(ch) {
  const srsPicked = srsPickKanji(ROUTE_KANJI_LEVELS.length);
  if (srsPicked.length >= ROUTE_KANJI_LEVELS.length) return srsPicked;
  const rnd = mulberry32(hashStr(todayStr() + "::" + ch.id));
  return ROUTE_KANJI_LEVELS.map(lvl => pick(kanjiList().filter(k => k.l === lvl), rnd));
}

async function vnChoice(choice) {
  vnCheck();
  const vn = ctx.vn;
  const chEl = $("#vnChoices");
  const jpEl = $("#vnQuizJp");
  jpEl.style.display = "none";
  chEl.style.display = "";
  $("#vnSprite").style.opacity = 0.85;
  $("#vnName").style.display = "none";
  $("#vnText").innerHTML = `${escapeHtml(choice.prompt)}${choice.en ? `<span class="en">${escapeHtml(choice.en)}</span>` : ""}`;
  $("#vnNext").style.visibility = "hidden";

  const picked = await new Promise(res => {
    vn._res = res;
    chEl.innerHTML = "";
    choice.options.forEach((op, idx) => {
      const b = document.createElement("button");
      b.className = "choice";
      b.style.fontSize = "14px";
      b.style.padding = "12px 10px";
      b.innerHTML = `${escapeHtml(op.text)}${op.en ? `<span style="display:block;font-size:11.5px;color:var(--ink2);margin-top:2px;">${escapeHtml(op.en)}</span>` : ""}`;
      b.addEventListener("click", () => {
        if (ctx.vn && ctx.vn._res) {
          const r = ctx.vn._res;
          ctx.vn._res = null;
          r(idx);
        }
      });
      chEl.appendChild(b);
    });
  });

  vnCheck();
  chEl.style.display = "none";
  const opt = choice.options[picked];
  if (!opt) return;
  beep("ok");
  if (opt.flag) vn.flags[opt.flag] = true;
  if (typeof opt.affection === "number") vn.affectionDelta += opt.affection;
  if (Array.isArray(opt.reaction) && opt.reaction.length) {
    await playScenes(opt.reaction);
  }
}

async function vnIfFlag(node) {
  vnCheck();
  const vn = ctx.vn;
  const savedFlags = charState(vn.ch.id).flags || {};
  const has = !!(vn.flags?.[node.flag] || savedFlags[node.flag]);
  const branch = has ? node.then : (node.else || []);
  if (branch.length) await playScenes(branch);
}

/* ---- scene-node player ---- */
const nodeHandlers = {
  scene: n => applyScene(n.scene),
  sfx: n => sfx(n.sfx),
  music: n => playMusic(n.music),
  quiz: n => vnQuiz(n.quiz),
  spell: n => vnSpell(n.spell),
  choice: n => vnChoice(n.choice),
  ifFlag: n => vnIfFlag(n.ifFlag),
  say: n => vnSay(n.who || "n", n.say, n.en),
  bg: n => {
    if (import.meta.env.DEV) console.warn("[otome] legacy {bg} node — use {scene}:", n.bg);
    applyScene(n.bg);
  }
};

export function registerNode(kind, handler) {
  nodeHandlers[kind] = handler;
}

export async function playScenes(nodes) {
  for (const n of nodes) {
    vnCheck();
    const kind = Object.keys(nodeHandlers).find(k => k in n);
    if (!kind) {
      if (import.meta.env.DEV) console.warn("[otome] unknown scene node:", n);
      continue;
    }
    await nodeHandlers[kind](n);
  }
}

async function classroom() {
  const T = TEACHER;
  const vn = ctx.vn;
  const ch = vn.ch;
  applyScene("academy");

  for (const line of T.intro) {
    await vnSay("teacher", line.replace("{CHAR}", ch.persona.name));
  }

  const kc = $("#vnKcards");
  kc.style.display = "";
  kc.innerHTML = vn.kanji.map(k => `<div class="vn-kcard"><div class="kc">${k.c}</div><div class="km">${escapeHtml(k.m)}<br>${escapeHtml(k.r)}</div></div>`).join("");
  speak(vn.kanji[0].r.split("・")[0]);
  await vnSay("teacher", `Today's spell-signs: 「${vn.kanji[0].c}」 (${vn.kanji[0].m}) and 「${vn.kanji[1].c}」 (${vn.kanji[1].m}).`);
  kc.style.display = "none";

  for (const k of vn.kanji) {
    await vnWatch(k);
    await vnStep(k, "trace");
  }
  for (const k of vn.kanji) {
    await vnStep(k, "recall");
  }
  await vnSay("teacher", T.done.replace("{CHAR}", ch.persona.name));
}

function resetStage() {
  $("#vn").classList.add("on");
  $("#vnQuizJp").style.display = "none";
  $("#vnChoices").style.display = "none";
  $("#vnWriterArea").style.display = "none";
  $("#vnKcards").style.display = "none";
  $("#vnEnding").classList.remove("on");
}

function countInteractive(nodes) {
  let total = 0;
  for (const n of nodes || []) {
    if (n.quiz || "spell" in n) total++;
    if (n.ifFlag) {
      total += Math.max(countInteractive(n.ifFlag.then), countInteractive(n.ifFlag.else));
    }
  }
  return total;
}

export async function startRoute(id, forcedEpIdx = null) {
  const ch = CHAR[id];
  const episodes = ch.episodes && ch.episodes.length ? ch.episodes : null;
  const saved = charState(id);

  // If the full arc was completed and no specific episode requested, start at last or replay Ep 1
  let epIdx = 0;
  if (episodes) {
    epIdx = forcedEpIdx !== null
      ? Math.max(0, Math.min(episodes.length - 1, forcedEpIdx))
      : ((saved.ep || 0) >= episodes.length ? 0 : (saved.ep || 0));
    if (forcedEpIdx === null && (saved.ep || 0) >= episodes.length) {
      resetCharacterStory(id);
    }
  }

  ctx.vn = {
    ch,
    episodes,
    epIdx,
    kanji: routeKanji(ch),
    fails: 0,
    lives: LIVES,
    score: 0,
    gPts: 0,
    wPts: 0,
    quit: false,
    yellIdx: 0,
    stage: episodes ? "story" : "class",
    flags: Object.assign({}, saved.flags || {}),
    affectionDelta: 0,
    learned: { words: [], kanji: [] },
    _tap: null,
    _res: null
  };

  resetStage();
  updHud();
  vnSpriteSet(id);
  applyScene("academy");

  try {
    if (episodes) {
      const ep = episodes[epIdx];
      await vnSay("n", `✦ Episode ${epIdx + 1} of ${episodes.length}: ${ep.title} — ${ep.summary}`);
      await playScenes(ep.nodes);
      await finishEpisode();
    } else {
      await classroom();
      ctx.vn.stage = "story";
      await playScenes(ch.route.intro);
      ctx.vn.stage = "battle";
      await playScenes(ch.route.trouble);
      await finishRoute();
    }
  } catch (e) {
    if (e !== "quit") console.error(e);
  }
}

export function outcomeOf(v) {
  if (v.episodes) {
    const ep = v.episodes[v.epIdx];
    const total = Math.max(1, countInteractive(ep.nodes));
    return OUTCOME_RULE(v.fails, total);
  }
  const quizzes = v.ch.route.intro.filter(n => n.quiz).length;
  const spells = v.ch.route.trouble.filter(n => "spell" in n).length;
  return OUTCOME_RULE(v.fails, quizzes + spells);
}

export function applyOutcome(v, outcome) {
  if (v.episodes) {
    advanceEpisode(v.ch.id, {
      epIdx: v.epIdx,
      totalEps: v.episodes.length,
      outcome,
      affectionDelta: v.affectionDelta,
      flags: v.flags
    });
  } else {
    const cur = charState(v.ch.id).st;
    const st = outcome === "love" ? "love" : outcome === "friend" ? "friend" : (cur === "bw" ? "sealed" : "bw");
    setCharState(v.ch.id, { st, played: todayStr() });
  }

  const stx = LS.get("stats") || { r: 0, w: 0 };
  stx.r += Math.round(v.gPts / QUIZ_POINTS);
  stx.w += v.fails;
  LS.set("stats", stx);

  state.dayRec.sB = Math.min(DAY_CAPS.grammar, state.dayRec.sB + v.gPts);
  state.dayRec.kB = Math.min(DAY_CAPS.writing, state.dayRec.kB + v.wPts);

  saveDayRec();
  bumpStreak();

  if (state.beReady) {
    bePostScore("sprint", state.dayRec.sB);
    bePostScore("kanji", state.dayRec.kB);
  }
  bus.emit("daily:committed", { kind: "otome" });
  return charState(v.ch.id).st;
}

async function finishEpisode() {
  const v = ctx.vn;
  const outcome = outcomeOf(v);
  const st = applyOutcome(v, outcome);
  const ep = v.episodes[v.epIdx];
  const hasNext = outcome !== "fail" && (v.epIdx + 1) < v.episodes.length;
  const finishedArc = outcome !== "fail" && !hasNext;

  const badge = outcome === "fail"
    ? { t: "💔 Episode Setback", c: "var(--shu)" }
    : (finishedArc
        ? (st === "love" ? { t: "💘 Arc Complete — Devoted!", c: "var(--rose)" } : { t: "🤝 Arc Complete — Trusted Ally", c: "var(--vio)" })
        : { t: `✦ Episode ${v.epIdx + 1} Cleared`, c: "var(--gold)" });

  const learnedList = v.learned.words.map(w =>
    `<div style="font-size:12px;color:${w.right ? 'var(--matcha)' : 'var(--shu)'};">${w.right ? '✓' : '✕'} ${escapeHtml(w.k)} → <b>${escapeHtml(w.ans)}</b> (${escapeHtml(FORM[w.form]?.jp || w.form)})</div>`
  ).join("");

  const img = v.ch.sprites.default;
  $("#vnEndCard").innerHTML = `
    <div style="font-size:44px;">${img ? `<img src="${img}" style="height:80px;border-radius:16px;${outcome === "fail" ? "filter:grayscale(1);" : ""}">` : v.ch.icon}</div>
    <div class="big-oc" style="color:${badge.c}">${badge.t}</div>
    <p class="sub" style="margin-bottom:8px;">${escapeHtml(v.ch.persona.name)} · Ep ${v.epIdx + 1}: ${escapeHtml(ep.title)}</p>
    ${learnedList ? `<div style="text-align:left;background:rgba(255,255,255,0.04);border-radius:10px;padding:8px 10px;margin:8px 0;">${learnedList}</div>` : ""}
    <div class="res-score" style="padding:0 0 10px;"><div class="n" style="font-size:38px;">${v.score}</div><div class="k">grammar +${v.gPts} · writing +${v.wPts}</div></div>
    ${hasNext ? `<button class="btn gold" id="vnNextEpBtn" style="margin-bottom:8px;">Continue to Episode ${v.epIdx + 2} ▶</button>` : ""}
    <button class="btn" id="vnEndBtn">Return to the Academy ✦</button>`;

  $("#vnEnding").classList.add("on");
  if (finishedArc && st === "love") burstHearts();
  playMusic(null);
  $("#vnNextEpBtn")?.addEventListener("click", () => startRoute(v.ch.id, v.epIdx + 1));
  $("#vnEndBtn").addEventListener("click", () => closeVN());
}

async function finishRoute() {
  const v = ctx.vn;
  const outcome = outcomeOf(v);
  await playScenes(v.ch.route.endings[outcome]);
  applyOutcome(v, outcome);

  const oc = outcome === "love" ? { t: "💘 A Heart Won!", c: "var(--rose)" }
           : outcome === "friend" ? { t: "🤝 Friends… for now", c: "var(--vio)" }
           : { t: "💔 Rejected", c: "var(--ink2)" };

  const img = v.ch.sprites.default;
  $("#vnEndCard").innerHTML = `
    <div style="font-size:44px;">${img ? `<img src="${img}" style="height:80px;border-radius:16px;${outcome === "fail" ? "filter:grayscale(1);" : ""}">` : v.ch.icon}</div>
    <div class="big-oc" style="color:${oc.c}">${oc.t}</div>
    <p class="sub" style="margin-bottom:12px;">${escapeHtml(v.ch.persona.name)} · fails: ${v.fails} · grammar +${v.gPts} · writing +${v.wPts}</p>
    <div class="res-score" style="padding:0 0 10px;"><div class="n" style="font-size:44px;">${v.score}</div><div class="k">route score</div></div>
    <button class="btn" id="vnEndBtn">Return to the Academy ✦</button>`;

  $("#vnEnding").classList.add("on");
  if (outcome === "love") burstHearts();
  playMusic(null);
  $("#vnEndBtn").addEventListener("click", () => closeVN());
}

export function closeVN() {
  stopAllLoops();
  $("#vn").classList.remove("on");
  ctx.vn = null;
  showScreen("home");
}
