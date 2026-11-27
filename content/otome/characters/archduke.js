/** @type {import('../../types.js').CharacterDefinition} */
export default {
  id: "archduke",

  persona: {
    name: "Archduke Vesper",
    jp: "ヴェスパー",
    title: "The Scheming Archduke",
    tagline: "The Court Puppeteer",
    bio: "Three steps ahead of everyone on the board. Are you his pawn—or the one move he never predicted?",
    tone: ""
  },

  voice: { ttsVoice: "ja-JP-KeitaNeural", rate: "-16%", dir: "archduke" },
  sprites: { default: "./sprites/crius.png", poses: {} },
  colors: { accent: "#9B6FE8", accent2: "#DCCBF8" },
  icon: "🦂",
  forms: ["caus", "ba", "tara", "vol", "temiru"],

  yells: [
    { jp: "おやおや、その程度ですか？", en: "Oh my. Is that really all?" },
    { jp: "盤面を乱さないでください。", en: "Do not disturb my board." },
    { jp: "あなたには期待しているのですよ。", en: "I have expectations of you, you know." }
  ],

  episodes: [
    {
      id: "duke_ep1",
      title: "The Black Queen",
      summary: "A midnight contract in the candlelit study draws you into the Archduke's dangerous game.",
      nodes: [
        { scene: "study" },
        { who: "n", say: "Maps, sealed letters, and a half-played chessboard. Archduke Vesper smiles like a man who already owns tomorrow." },
        { who: "archduke", say: "ようこそ。ちょうど、王の話をしていたところです。", en: "Welcome. We were just discussing the King." },
        { quiz: { form: "caus", word: "する", jp: "王には、退位を＿＿。", en: "I will make the King abdicate. (する → causative)" } },
        { quiz: { form: "ba", word: "きる", jp: "この紋章を＿＿、君は私の側の人間だ。", en: "If you wear this crest, you are one of mine. (着る → ば conditional)" } },
        {
          choice: {
            prompt: "He slides the black queen across the board toward you. Do you take his terms?",
            en: "Accept his pact or challenge his rules?",
            options: [
              {
                text: "対等な協力者として組む。",
                en: "Partner as an equal, not a pawn.",
                affection: 2,
                flag: "duke_equal_pact",
                reaction: [
                  { who: "archduke", say: "ほう…私に条件を突き返しますか。面白い。", en: "Oh? You push terms back at me? Delightful." }
                ]
              },
              {
                text: "まずはあなたの計画を見せて。",
                en: "Show me your plan first.",
                affection: 1,
                reaction: [
                  { who: "archduke", say: "慎重ですね。そういう頭脳、嫌いではありません。", en: "Cautious. I do not dislike a sharp mind." }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      id: "duke_ep2",
      title: "The Informant's Shadow",
      summary: "The King's inquisitors raid the study—and someone close to Vesper sold the secret.",
      nodes: [
        { scene: "storm" },
        {
          ifFlag: {
            flag: "duke_equal_pact",
            then: [
              { who: "archduke", say: "対等な協力者よ、予定より少し早く敵が来ました。", en: "Equal partner, our guests arrived a touch ahead of schedule." }
            ],
            else: [
              { who: "archduke", say: "見せたかった計画の裏を、少し覗くことになりそうです。", en: "It seems you'll see the rougher side of my plan." }
            ]
          }
        },
        { who: "n", say: "Heavy boots echo in the corridor. The inquisitors are seconds from seizing Vesper's ledgers." },
        { quiz: { form: "tara", word: "くる", jp: "その時が＿＿、動くとしよう。", en: "When that moment comes, let's make our move. (来る → たら conditional)" } },
        { spell: 0 },
        {
          choice: {
            prompt: "One ledger holds the names of innocent allies. Burn it or hide it?",
            en: "Vesper watches your decision intently.",
            options: [
              {
                text: "仲間を守るため、今すぐ燃やす！",
                en: "Burn it now to protect the allies!",
                affection: 2,
                flag: "duke_burned_ledger",
                reaction: [
                  { who: "archduke", say: "迷いがないですね。私の計算より、ずっと温かい判断だ。", en: "No hesitation. A far warmer choice than my calculations." }
                ]
              },
              {
                text: "暗号で書き換えて隠す。",
                en: "Rewrite it in cipher and hide it.",
                affection: 1,
                reaction: [
                  { who: "archduke", say: "狡猾ですね。実に私好みの手だ。", en: "Cunning. A move quite to my taste." }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      id: "duke_ep3",
      title: "Checkmate",
      summary: "When the true traitor is cornered, Vesper makes one move he never wrote into his plans.",
      nodes: [
        { scene: "night" },
        {
          ifFlag: {
            flag: "duke_burned_ledger",
            then: [
              { who: "archduke", say: "君が名簿を焼いたおかげで、全員が無事でした。感謝します。", en: "Thanks to you burning the ledger, everyone is safe. You have my gratitude." }
            ],
            else: [
              { who: "archduke", say: "君の暗号が敵を完璧に欺きましたよ。", en: "Your cipher deceived the enemy completely." }
            ]
          }
        },
        { quiz: { form: "vol", word: "あそぶ", jp: "さあ——最後の勝負を＿＿か。", en: "Now then — shall we play the final match? (遊ぶ → volitional)" } },
        { spell: 1 },
        { scene: "rose" },
        { who: "archduke", say: "読み通り…いえ、読み以上です。盤上の駒ではなく、私の隣にいてください。", en: "As predicted… no, beyond prediction. Stay beside me—not as a pawn, as my equal." },
        { quiz: { form: "temiru", word: "しんじる", jp: "この一度だけ、運命を＿＿。", en: "Just this once, I will try trusting fate. (信じる → try doing)" } }
      ]
    }
  ]
};
