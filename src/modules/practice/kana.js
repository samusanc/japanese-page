/**
 * Lightweight romaji → hiragana normalizer so learners without a Japanese IME
 * can practice active recall (typing conjugated verbs and readings directly).
 */

const DIGRAPHS = {
  kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
  gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
  sha: 'しゃ', shu: 'しゅ', sho: 'しょ',
  sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
  ja: 'じゃ', ju: 'じゅ', jo: 'じょ',
  jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ',
  tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
  nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
  hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ',
  bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
  pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
  mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
  rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
  shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ',
  dzu: 'づ', dji: 'ぢ'
};

const SYLLABLES = {
  a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
  ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ',
  ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご',
  sa: 'さ', si: 'し', su: 'す', se: 'せ', so: 'そ',
  za: 'ざ', ji: 'じ', zi: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ',
  ta: 'た', ti: 'ち', tu: 'つ', te: 'て', to: 'と',
  da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど',
  na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の',
  ha: 'は', hi: 'ひ', hu: 'ふ', he: 'へ', ho: 'ほ',
  ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ',
  pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ',
  ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も',
  ya: 'や', yu: 'ゆ', yo: 'よ',
  ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ',
  wa: 'わ', wi: 'ゐ', we: 'ゑ', wo: 'を'
};

/** Convert katakana to hiragana and strip whitespace. */
export function toHiragana(str) {
  return (str || '')
    .trim()
    .replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

/** Convert mixed romaji/kana string into hiragana for answer comparison. */
export function romajiToHiragana(raw) {
  const s = toHiragana(raw).toLowerCase();
  let out = '';
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch < 'a' || ch > 'z') {
      if (ch !== "'" && ch !== ' ') out += ch;
      i++;
      continue;
    }
    // Geminate consonant (kk, tt, pp, ss, cc) → っ
    const next = s[i + 1];
    if (next === ch && ch !== 'n' && !'aeiou'.includes(ch)) {
      out += 'っ';
      i++;
      continue;
    }
    if (s.slice(i, i + 3) === 'tch') {
      out += 'っ';
      i++;
      continue;
    }
    const tri = s.slice(i, i + 3);
    if (DIGRAPHS[tri]) {
      out += DIGRAPHS[tri];
      i += 3;
      continue;
    }
    const bi = s.slice(i, i + 2);
    if (DIGRAPHS[bi]) {
      out += DIGRAPHS[bi];
      i += 2;
      continue;
    }
    if (ch === 'n') {
      if (!next || next === "'" || (!'aeiouy'.includes(next))) {
        out += 'ん';
        i += (next === "'" || next === 'n') ? 2 : 1;
        continue;
      }
    }
    if (SYLLABLES[bi]) {
      out += SYLLABLES[bi];
      i += 2;
      continue;
    }
    if (SYLLABLES[ch]) {
      out += SYLLABLES[ch];
      i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}
