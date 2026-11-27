/** @type {import('../../types.js').CharacterDefinition} */
export default {
  id: "duchess",

  persona: {
    name: "Duchess Seraphina",
    jp: "セラフィナ",
    title: "The Defiant Duchess",
    tagline: "The Fierce Warrior",
    bio: "She wields a rapier in a ballgown and refuses to be anyone's pawn. Fight beside her as an equal.",
    tone: ""
  },

  voice: { ttsVoice: "ja-JP-NanamiNeural", rate: "-6%", dir: "duchess" },
  sprites: { default: "./sprites/anastasia.png", poses: {} },
  colors: { accent: "#E8A13C", accent2: "#F8E3C0" },
  icon: "⚔️",
  forms: ["pot", "te", "pass", "aneg", "naide"],

  yells: [
    { jp: "顔を上げなさい！まだ終わってない！", en: "Chin up! It's not over yet!" },
    { jp: "私が隣にいる。恐れるな！", en: "I am beside you. Do not be afraid!" },
    { jp: "その手、止めるんじゃない！", en: "Don't you dare stop that hand!" }
  ],

  episodes: [
    {
      id: "duchess_ep1",
      title: "Blade in Silk",
      summary: "Three noblemen demand the Duchess name a champion—until she draws steel herself.",
      nodes: [
        { scene: "ballroom" },
        { who: "n", say: "In the dueling court, Duchess Seraphina stands in full gown, rapier drawn, three noblemen already disarmed." },
        { who: "duchess", say: "彼らは『代役を立てろ』と言った。笑わせるわ。", en: "They told me to appoint a champion. Laughable." },
        { quiz: { form: "pot", word: "する", jp: "この決闘、私一人で＿＿！", en: "I can handle this duel by myself! (する → potential)" } },
        { quiz: { form: "te", word: "とる", jp: "私の手を＿＿、ついて来て！", en: "Take my hand and follow me! (取る → te-form)" } },
        {
          choice: {
            prompt: "Seraphina tests your nerve with the flat of her blade.",
            en: "How do you respond?",
            options: [
              {
                text: "あなたの隣で戦いたい。",
                en: "I want to fight at your side.",
                affection: 2,
                flag: "duchess_partner",
                reaction: [
                  { who: "duchess", say: "いい目をしているじゃない。気に入ったわ！", en: "Look at those eyes. I like you!" }
                ]
              },
              {
                text: "まずは剣を教えてください。",
                en: "First, teach me the sword.",
                affection: 1,
                reaction: [
                  { who: "duchess", say: "素直ね。なら明日の朝、道場に来なさい。", en: "Honest. Then come to the training hall tomorrow morning." }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      id: "duchess_ep2",
      title: "The Arranged Trap",
      summary: "The council tries to force a political marriage—and ambushes Seraphina in the night.",
      nodes: [
        { scene: "night" },
        {
          ifFlag: {
            flag: "duchess_partner",
            then: [
              { who: "duchess", say: "隣で戦うと言った約束、今夜試させてもらうわ。", en: "That promise to fight beside me—tonight I'll put it to the test." }
            ],
            else: [
              { who: "duchess", say: "稽古の成果を見せる時が来たみたいね。", en: "Looks like it's time to show the fruit of your training." }
            ]
          }
        },
        { quiz: { form: "pass", word: "つかう", jp: "私は駒のように＿＿つもりはない！", en: "I have no intention of being used like a pawn! (使う → passive)" } },
        { who: "n", say: "Mirror-glass assassins drop from the rafters to silence the Duchess before the morning vote." },
        { spell: 0 },
        {
          choice: {
            prompt: "Seraphina asks whether to flee the capital or march straight into the morning council.",
            en: "Your counsel decides the climax.",
            options: [
              {
                text: "逃げずに、議会で堂々と戦おう！",
                en: "Don't run—fight openly in the council!",
                affection: 2,
                flag: "duchess_challenged",
                reaction: [
                  { who: "duchess", say: "そう来なくちゃ！二人で奴らの鼻を明かしてやるわ！", en: "That's the spirit! Together we'll wipe the smugness off their faces!" }
                ]
              },
              {
                text: "一度引いて、証拠を揃えよう。",
                en: "Pull back once and gather evidence.",
                affection: 1,
                reaction: [
                  { who: "duchess", say: "冷静ね。悔しいけど、それが賢い手だわ。", en: "Calm-headed. Frustrating as it is, that's the smart move." }
                ]
              }
            ]
          }
        }
      ]
    },
    {
      id: "duchess_ep3",
      title: "Equal Ground",
      summary: "Sword and spell-sign strike as one before the whole court.",
      nodes: [
        { scene: "storm" },
        {
          ifFlag: {
            flag: "duchess_challenged",
            then: [
              { who: "duchess", say: "逃げる気なんて最初からゼロよ！行くわよ、相棒！", en: "Running was never an option! Let's go, partner!" }
            ],
            else: [
              { who: "duchess", say: "証拠は揃った。あとは力で黙らせるだけね！", en: "We have the proof. Now we silence them with strength!" }
            ]
          }
        },
        { quiz: { form: "aneg", word: "ちいさい", jp: "私たちの覚悟は＿＿！", en: "Our resolve is not small! (小さい → negative)" } },
        { spell: 1 },
        { scene: "rose" },
        { who: "duchess", say: "完璧。…あなた、私と互角に戦えるのね。ずっと隣を歩いてくれない？", en: "Perfect. …You can truly fight as my equal. Will you keep walking beside me—for good?" },
        { quiz: { form: "naide", word: "わすれる", jp: "今日の勝利を、絶対に＿＿！", en: "Never forget today's victory! (忘れる → without doing)" } }
      ]
    }
  ]
};
