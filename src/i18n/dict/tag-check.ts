export const ja = {
  "tool.tagCheck": "閉じタグチェッカー",
  "tagCheck.badge": "ブラウザ完結",
  "tagCheck.local": "入力は外部に送信されず、保存もされません。",
  "tagCheck.input": "チェックしたいHTML",
  "tagCheck.placeholder": "ここにHTMLを貼り付けると、閉じ忘れや順番違いを探します",
  "tagCheck.chooseFile": "ファイルを選択",
  "tagCheck.ok": "問題なし。{n} 個のタグを調べました。",
  "tagCheck.ng": "{n} 件の問題があります",
  "tagCheck.jump": "{line} 行目へ",
  "tagCheck.list": "問題の一覧（ボタンを押すと、その行に移動します）",
  "tagCheck.note":
    "<p> や <li> など、閉じタグを省略してよい要素は指摘しません。「問題なし」は、HTMLが正しいことの保証ではありません。",
  "tagCheck.unclosed": "{line} 行目の <{tag}> が閉じられていません。",
  "tagCheck.stray": "{line} 行目の </{tag}> に対応する開始タグがありません。",
  "tagCheck.misnested":
    "{line} 行目の <{tag}> が閉じられる前に、{endLine} 行目の </{closer}> で外側が閉じています。",
  "tagCheck.voidEnd": "{line} 行目の </{tag}> は不要です。<{tag}> は閉じタグを書かない要素です。",
  "tagCheck.unterminatedTag": "{line} 行目の <{tag} が「>」で終わっていません。",
  "tagCheck.unterminatedComment": "{line} 行目のコメントが「-->」で閉じられていません。",
} as const;

export const en: Record<keyof typeof ja, string> = {
  "tool.tagCheck": "Closing Tag Checker",
  "tagCheck.badge": "Runs in your browser",
  "tagCheck.local": "Your input is never sent anywhere and is not stored.",
  "tagCheck.input": "HTML to check",
  "tagCheck.placeholder": "Paste HTML here to find unclosed or misordered tags",
  "tagCheck.chooseFile": "Choose a file",
  "tagCheck.ok": "No problems. {n} tags checked.",
  "tagCheck.ng": "{n} problems found",
  "tagCheck.jump": "Go to line {line}",
  "tagCheck.list": "Problems (press a button to jump to that line)",
  "tagCheck.note":
    "Elements whose closing tag may be omitted, such as <p> and <li>, are not reported. “No problems” does not guarantee the HTML is valid.",
  "tagCheck.unclosed": "<{tag}> on line {line} is not closed.",
  "tagCheck.stray": "</{tag}> on line {line} has no matching opening tag.",
  "tagCheck.misnested":
    "<{tag}> on line {line} is still open when the outer </{closer}> on line {endLine} closes.",
  "tagCheck.voidEnd":
    "</{tag}> on line {line} is not needed. <{tag}> is an element that has no closing tag.",
  "tagCheck.unterminatedTag": "<{tag} on line {line} does not end with “>”.",
  "tagCheck.unterminatedComment": "The comment on line {line} is not closed with “-->”.",
};
