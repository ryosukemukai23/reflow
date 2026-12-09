export const ja = {
  "tool.dummyText": "ダミー文章",
  "dummy.badge": "ブラウザ完結",
  "dummy.local": "文章はこのブラウザの中で作られ、外部に送信されず、保存もされません。",
  "dummy.langLabel": "言語を選ぶ",
  "dummy.lang.ja": "日本語",
  "dummy.lang.en": "English",
  "dummy.unitLabel": "量の数え方を選ぶ",
  "dummy.unit.paragraphs": "段落数",
  "dummy.unit.sentences": "文の数",
  "dummy.unit.chars": "文字数",
  "dummy.amount": "{unit}: {n}",
  "dummy.regenerate": "作り直す",
  "dummy.summary": "{p} 段落・{s} 文・{c} 文字",
  "dummy.output": "ダミー文章",
  "dummy.note":
    "決まった文の一覧から選んで並べています。意味のある文章ではないので、公開する前に必ず本物の文章に差し替えてください。",
} as const;

export const en: Record<keyof typeof ja, string> = {
  "tool.dummyText": "Dummy Text",
  "dummy.badge": "Runs in your browser",
  "dummy.local": "Text is made inside this browser and is never sent anywhere or stored.",
  "dummy.langLabel": "Choose a language",
  "dummy.lang.ja": "日本語",
  "dummy.lang.en": "English",
  "dummy.unitLabel": "Choose how to count the amount",
  "dummy.unit.paragraphs": "Paragraphs",
  "dummy.unit.sentences": "Sentences",
  "dummy.unit.chars": "Characters",
  "dummy.amount": "{unit}: {n}",
  "dummy.regenerate": "Generate again",
  "dummy.summary": "{p} paragraphs, {s} sentences, {c} characters",
  "dummy.output": "Dummy text",
  "dummy.note":
    "Sentences are picked from a fixed list and put in a row. They carry no meaning, so replace them with real copy before publishing.",
};
