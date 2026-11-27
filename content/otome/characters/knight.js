/** @type {import('../../types.js').CharacterDefinition} */
export default {
  id: "knight",

  persona: {
    name: "Sir Gareth",
    jp: "ガレス",
    title: "The Devoted Knight",
    tagline: "The Loyal Protector",
    bio: "Your personal guard, who has loved you from afar. Past vows and present danger collide.",
    tone: ""
  },

  voice: { ttsVoice: "ja-JP-KeitaNeural", rate: "-4%", dir: "knight" },
  sprites: { default: "./sprites/lucien.png", poses: {} },
  colors: { accent: "#6FBF9B", accent2: "#CDEBD9" },
  icon: "🛡️",
  forms: ["ta", "tai", "apast", "ate", "teiru"],

  yells: [
    { jp: "下がって！私が盾になる！", en: "Stay back! I will be your shield!" },
    { jp: "大丈夫、君なら書ける！", en: "It's alright — I know you can write it!" },
    { jp: "あの日の誓いを思い出して！", en: "Remember the oath from that day!" }
  ],

  episodes: [
    {
      id: "knight_ep1",
      title: "The Rose Garden Oath",
      summary: "An old childhood promise resurfaces when shadows stir beyond the estate wall.",
      nodes: [
        { scene: "garden" },
        { who: "n", say: "Sir Gareth watches the roses by twilight, his hand resting on his hilt as it has since childhood." },
        { who: "knight", say: "あの日、この庭で君に＿＿…いや、独り言だ。", en: "That day, I met you in this garden… no, just talking to myself." },
        { quiz: { form: "ta", word: "あう", jp: "あの日、この庭で君に＿＿。", en: "That day, I met you in this garden. (会う → plain past)" } },
        { quiz: { form: "apast", word: "たのしい", jp: "あの夏は、本当に＿＿。", en: "That summer was truly fun. (楽しい → past)" } },
        {
          choice: {
            prompt: "Gareth pulls a faded green ribbon from his gauntlet. What do you say?",
            en: "He has carried it for ten years.",
            options: [
              {
                text: "まだ持っていたの？ありがとう。",
                en: "You still kept it? Thank you.",
                affection: 2,
                flag: "knight_kept_ribbon",
                reaction: [
                  { who: "knight", say: "もちろんだ。これが俺の力の理由だからな。", en: "Of course. Because this is the reason for my strength." }
                ]
              },
              {
                text: "大切な約束だね。",
                en: "It's an important promise.",
                affection: 1,
                reaction: [
                  { who: "knight", say: "ああ。どんな夜でも、その約束だけは守る。", en: "Yeah. No matter the night, I'll keep that promise." }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      id: "knight_ep2",
      title: "Steel in the Fog",
      summary: "Assassins breach the outer gate—and Gareth is wounded shielding a secret letter.",
      nodes: [
        { scene: "storm" },
        { who: "n", say: "Steel rings in the fog. Masked figures vault the wall, aiming straight for you." },
        {
          ifFlag: {
            flag: "knight_kept_ribbon",
            then: [
              { who: "knight", say: "あのリボンに誓ったんだ。指一本触れさせない！", en: "I swore on that ribbon. I won't let them lay a finger on you!" }
            ],
            else: [
              { who: "knight", say: "俺の後ろにいろ！何があっても守ってみせる！", en: "Stay behind me! I'll protect you no matter what!" }
            ]
          }
        },
        { spell: 0 },
        { who: "knight", say: "くっ…肩をかすめたか。でも、まだ戦える！", en: "Tch… just a graze on my shoulder. I can still fight!" },
        { quiz: { form: "tai", word: "いく", jp: "君とどこまでも＿＿。", en: "I want to go anywhere with you. (行く → want-to)" } },
        {
          choice: {
            prompt: "A second attacker flanks him while he guards you.",
            en: "Will you step forward or treat his wound?",
            options: [
              {
                text: "一緒に戦う！背中を任せて。",
                en: "I'll fight beside you! Trust me with your back.",
                affection: 2,
                flag: "knight_fought_beside",
                reaction: [
                  { who: "knight", say: "君は昔から勇敢だ…助かる！", en: "You've always been brave… that helps!" }
                ]
              },
              {
                text: "下がって、傷を手当てしよう！",
                en: "Step back, let me tend that wound!",
                affection: 1,
                reaction: [
                  { who: "knight", say: "優しいな…だが今は前を見ろ！", en: "So kind… but keep your eyes forward right now!" }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      id: "knight_ep3",
      title: "Dawn's Vow",
      summary: "Before the Knight Order, Gareth defies orders to stand by your side.",
      nodes: [
        { scene: "night" },
        {
          ifFlag: {
            flag: "knight_fought_beside",
            then: [
              { who: "knight", say: "昨夜、背中を預け合えた時…もう迷いは消えた。", en: "Last night, when we trusted each other's backs… my hesitation vanished." }
            ],
            else: [
              { who: "knight", say: "傷はもう大丈夫だ。今日、自分の気持ちに嘘はつかない。", en: "My wound is fine now. Today, I won't lie to my own heart." }
            ]
          }
        },
        { quiz: { form: "ate", word: "おもしろい", jp: "君は＿＿、そして強い。", en: "You are fascinating, and strong. (面白い → te-form)" } },
        { spell: 1 },
        { scene: "rose" },
        { who: "knight", say: "もう主従じゃない。一人の男として、ずっとそばにいたい。", en: "Not as guard and ward anymore. As a man, I want to stay by your side." },
        { quiz: { form: "teiru", word: "しんじる", jp: "俺はずっと君だけを＿＿。", en: "I have always believed only in you. (信じる → ongoing state)" } }
      ]
    }
  ]
};
