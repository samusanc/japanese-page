/** @type {import('../../types.js').CharacterDefinition} */
export default {
  id: "earl",

  persona: {
    name: "Earl Cassius",
    jp: "カシウス",
    title: "The Arrogant Earl",
    tagline: "The Tsundere Rival",
    bio: "A wealthy, prideful rival noble whose sharp tongue hides fierce loyalty—and a fragile house secret.",
    tone: ""
  },

  voice: { ttsVoice: "ja-JP-KeitaNeural", rate: "-8%", dir: "earl" },
  sprites: { default: "./sprites/tyril.png", poses: {} },
  colors: { accent: "#E0577E", accent2: "#F8CBD8" },
  icon: "🎩",
  forms: ["nai", "imp", "apneg", "aadv", "masen"],

  yells: [
    { jp: "ば、バカ！そうじゃない！", en: "Y-you fool! Not like that!" },
    { jp: "べ、別に心配してないんだからな！", en: "I-it's not like I'm worried about you!" },
    { jp: "僕の前で恥をかかせるな！", en: "Don't embarrass me in front of everyone!" }
  ],

  episodes: [
    {
      id: "earl_ep1",
      title: "The Rival's Salon",
      summary: "A battle of pride at the salon—and an unexpected slip about last week's carriage ride.",
      nodes: [
        { scene: "ballroom" },
        { who: "n", say: "Earl Cassius pointedly avoids looking at you for ten straight minutes—while glaring whenever anyone else talks to you." },
        { who: "earl", say: "な、なんだ、その顔は。", en: "W-what's with that look?" },
        { quiz: { form: "nai", word: "みる", jp: "き、君なんか＿＿！", en: "I-I'm not looking at you or anything! (見る → plain negative)" } },
        { quiz: { form: "imp", word: "まつ", jp: "おい、どこへ行く。＿＿！", en: "Hey, where are you going? Wait! (待つ → imperative)" } },
        {
          choice: {
            prompt: "Cassius's ears are bright red. How do you respond?",
            en: "Tease him or play along politely?",
            options: [
              {
                text: "もしかして、心配してくれたの？",
                en: "Wait, were you worried about me?",
                affection: 2,
                flag: "earl_teased",
                reaction: [
                  { who: "earl", say: "ち、違う！ただ僕の名前に傷がつくと困るだけだ！", en: "N-no! It's just troublesome if my house name gets tarnished!" }
                ]
              },
              {
                text: "はい、お待たせしました。",
                en: "Yes, sorry to keep you waiting.",
                affection: 1,
                reaction: [
                  { who: "earl", say: "ふん。分かればいいんだ。", en: "Hmph. As long as you understand." }
                ]
              }
            ]
          }
        },
        { scene: "garden" },
        { quiz: { form: "apneg", word: "たのしい", jp: "あの旅は、べつに＿＿…！", en: "That trip wasn't even fun…! (楽しい → past negative)" } }
      ]
    },
    {
      id: "earl_ep2",
      title: "The Forged Ledger",
      summary: "Someone frames Cassius's house for treason, and his pride makes him push you away.",
      nodes: [
        { scene: "study" },
        {
          ifFlag: {
            flag: "earl_teased",
            then: [
              { who: "earl", say: "笑うなよ…今日ばかりは、冗談を言っている場合じゃないんだ。", en: "Don't laugh… today of all days is no time for jokes." }
            ],
            else: [
              { who: "earl", say: "なぜここに来た。僕の家の問題に君は関係ない。", en: "Why did you come here? My house's trouble is none of your business." }
            ]
          }
        },
        { who: "n", say: "Forged tax seals lie scattered across his desk. If the council sees them at dawn, his family loses everything." },
        { quiz: { form: "aadv", word: "はやい", jp: "＿＿真実を見つけないと！", en: "We have to find the truth fast! (早い → adverb)" } },
        { spell: 0 },
        {
          choice: {
            prompt: "Cassius tells you to leave before you're dragged into his scandal.",
            en: "Walk out or stand your ground?",
            options: [
              {
                text: "断る！私は君の味方だよ。",
                en: "I refuse! I am on your side.",
                affection: 2,
                flag: "earl_stayed",
                reaction: [
                  { who: "earl", say: "…バカだな、君は。本当に、救いようがないくらい優しい。", en: "…You're an idiot. Truly, hopelessly kind." }
                ]
              },
              {
                text: "外から証拠を集めてくる。",
                en: "I'll gather proof from outside.",
                affection: 1,
                reaction: [
                  { who: "earl", say: "…頼んだぞ。決して無理はするな。", en: "…I'm counting on you. Don't do anything reckless." }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      id: "earl_ep3",
      title: "Pride Undone",
      summary: "In the storm of the council hall, Cassius finally drops his facade to defend you.",
      nodes: [
        { scene: "storm" },
        {
          ifFlag: {
            flag: "earl_stayed",
            then: [
              { who: "earl", say: "あの夜、君が離れないでくれたから、僕はまだ戦える！", en: "Because you didn't leave me that night, I can still fight!" }
            ],
            else: [
              { who: "earl", say: "君が運んでくれた証拠で、ようやく反撃できる！", en: "With the proof you brought, we can finally strike back!" }
            ]
          }
        },
        { quiz: { form: "masen", word: "まける", jp: "こんな嘘には絶対に＿＿！", en: "I will never lose to a lie like this! (負ける → polite negative)" } },
        { spell: 1 },
        { scene: "rose" },
        { who: "earl", say: "…笑うな。いいか、好きだ！それだけだ、二度と言わせるな！", en: "…Don't laugh. Listen, I like you! There, I said it—don't make me repeat it!" },
        { quiz: { form: "temiru", word: "つたえる", jp: "素直な気持ちを一度＿＿。", en: "Let me try conveying my honest feelings once. (伝える → try doing)" } }
      ]
    }
  ]
};
