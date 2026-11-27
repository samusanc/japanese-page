/** @type {import('../../types.js').CharacterDefinition} */
export default {
  id: "prince",

  persona: {
    name: "Prince Alberich",
    jp: "アルベリヒ",
    title: "The Crown Prince",
    tagline: "The Flawless Heir",
    bio: "Dignified, proper, always composed. Behind his courtly armor lies a crown heavy with betrayal.",
    tone: ""
  },

  voice: { ttsVoice: "ja-JP-KeitaNeural", rate: "-12%", dir: "prince" },
  sprites: { default: "./sprites/conrad.png", poses: {} },
  colors: { accent: "#7EA6FF", accent2: "#C9DAFF" },
  icon: "👑",
  forms: ["masu", "dict", "teiru", "mashita", "aplain"],

  yells: [
    { jp: "落ち着いて。あなたならできます。", en: "Compose yourself. You are capable of this." },
    { jp: "それは王命です。正しく書きなさい。", en: "That is a royal decree. Write it correctly." },
    { jp: "私の前で諦めることは許しません。", en: "I do not permit surrender in my presence." }
  ],

  episodes: [
    {
      id: "prince_ep1",
      title: "The Frozen Court",
      summary: "A public insult at the winter ball tests your composure—and reveals a crack in the Prince's armor.",
      nodes: [
        { scene: "ballroom" },
        { who: "n", say: "The winter court freezes as a minister accuses the Crown Prince of weakness before the nobles." },
        { who: "prince", say: "今夜、あなたに会えて光栄です。でも、静かに見守ってください。", en: "It is an honor to see you tonight. Still, please watch quietly." },
        { quiz: { form: "masu", word: "はなす", jp: "今夜は、ゆっくり＿＿。", en: "Tonight, let us speak calmly. (話す → polite)" } },
        { who: "prince", say: "見事です。だが敵の前では、命令のように短い言葉が必要です。", en: "Splendid. Before enemies, however, words must be plain and absolute." },
        { quiz: { form: "dict", word: "いく", jp: "王命だ。私は前へ＿＿。", en: "It is a royal decree. I move forward. (行く → plain)" } },
        {
          choice: {
            prompt: "The minister sneers at Alberich's coldness. How do you answer in Japanese?",
            en: "Your choice shapes how the Prince sees you in Episode 2.",
            options: [
              {
                text: "殿下を信じています！",
                en: "I believe in His Highness!",
                affection: 2,
                flag: "prince_defended",
                reaction: [
                  { who: "prince", say: "…君がそこまで言うなら、引くわけにはいきませんね。", en: "…If you say that much, I cannot back down." },
                  { who: "n", say: "The minister falls silent. Later, Alberich quietly asks you to meet him in the garden." }
                ]
              },
              {
                text: "今は静かに待ちましょう。",
                en: "Let us wait quietly for now.",
                affection: 1,
                reaction: [
                  { who: "prince", say: "冷静ですね。感情に流されないところは評価します。", en: "Composed. I respect that you are not swept away by emotion." }
                ]
              }
            ]
          }
        },
        { scene: "garden" },
        { who: "prince", say: "人の目がなければ、少し正直になれます。", en: "Away from watching eyes, I can be a little honest." },
        { quiz: { form: "aplain", word: "きれい", jp: "今夜の君は、本当に＿＿だ。", en: "Tonight, you are truly lovely. (きれい → plain)" } }
      ]
    },
    {
      id: "prince_ep2",
      title: "The Poisoned Chalice",
      summary: "An assassination attempt in the study forces the Prince to rely on someone for the first time.",
      nodes: [
        { scene: "study" },
        {
          ifFlag: {
            flag: "prince_defended",
            then: [
              { who: "prince", say: "舞踏会で私を守ってくれたこと、忘れていませんよ。", en: "I have not forgotten how you defended me at the ball." }
            ],
            else: [
              { who: "prince", say: "今夜は特別な調査を手伝ってもらいます。", en: "Tonight I need your help with a private investigation." }
            ]
          }
        },
        { who: "n", say: "A silver goblet on his desk smells faintly of bitter nightshade. Someone inside the palace sent it." },
        { quiz: { form: "teiru", word: "しらべる", jp: "今、怪しい手紙を＿＿。", en: "Right now, I am investigating a suspicious letter. (調べる → progressive)" } },
        { who: "prince", say: "犯人はこの城の中にいます。逃げられないように結界を。", en: "The culprit is inside this castle. Cast a ward so they cannot flee." },
        { spell: 0 },
        {
          choice: {
            prompt: "Alberich reaches for the untouched second cup to test the seal. Stop him?",
            en: "Decide quickly.",
            options: [
              {
                text: "飲まないで！私が確認します。",
                en: "Don't drink it! I will check it.",
                affection: 2,
                flag: "prince_stopped_cup",
                reaction: [
                  { who: "prince", say: "君は本当に無謀で…優しい人ですね。", en: "You are truly reckless… and kind." }
                ]
              },
              {
                text: "衛兵を呼びましょう。",
                en: "Let's call the guards.",
                affection: 1,
                reaction: [
                  { who: "prince", say: "正しい判断です。だが、信じていい衛兵が何人いるか…", en: "Sound judgment. Though how many guards can we trust…" }
                ]
              }
            ]
          }
        },
        { quiz: { form: "mashita", word: "みつける", jp: "ついに新しい手がかりを＿＿！", en: "We finally found a new clue! (見つける → polite past)" } }
      ]
    },
    {
      id: "prince_ep3",
      title: "The Crown's Weight",
      summary: "Before the council, the traitor strikes—and Alberich chooses between his throne and his heart.",
      nodes: [
        { scene: "storm" },
        { who: "n", say: "Enchanted ice shatters the council doors. The traitor corners the Prince beneath the chandelier." },
        {
          ifFlag: {
            flag: "prince_stopped_cup",
            then: [
              { who: "prince", say: "あの夜、君が私を止めてくれたから、今日ここに立てています。", en: "Because you stopped me that night, I can stand here today." }
            ],
            else: [
              { who: "prince", say: "背中を任せます。王宮の未来は、この一撃にかかっています。", en: "I trust you with my back. The palace's future rests on this strike." }
            ]
          }
        },
        { quiz: { form: "naide", word: "あきらめる", jp: "最後まで＿＿、立ち向かう！", en: "Without giving up, we face them to the end! (諦める → without doing)" } },
        { spell: 1 },
        { scene: "rose" },
        { who: "n", say: "The traitor's sigil breaks into harmless snow. The council bows in stunned silence." },
        { who: "prince", say: "完璧でした。…いや、あなたが、です。", en: "That was flawless. …No, you are." },
        { quiz: { form: "tai", word: "まもる", jp: "王座よりも、今は君を＿＿。", en: "More than the throne, right now I want to protect you. (守る → want-to)" } }
      ]
    }
  ]
};
