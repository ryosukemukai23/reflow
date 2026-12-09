export const ja = {
  "tool.commentRemove": "コメント削除",
  "comment.badge": "ブラウザ完結",
  "comment.local": "入力は外部に送信されず、保存もされません。",
  "comment.langLabel": "コードの言語を選ぶ",
  "comment.lang.js": "JavaScript",
  "comment.lang.clike": "Java / C / C++ / C#",
  "comment.lang.php": "PHP",
  "comment.lang.python": "Python",
  "comment.lang.ruby": "Ruby",
  "comment.lang.html": "HTML",
  "comment.lang.css": "CSS",
  "comment.input": "コメントを消したいコード",
  "comment.placeholder": "ここにコードを貼り付けると、コメントを消した結果が下に出ます",
  "comment.chooseFile": "ファイルを選択",
  "comment.removed": "{n} 個のコメントを削除しました",
  "comment.none": "コメントは見つかりませんでした",
  "comment.output": "コメント削除後",
  "comment.note.common":
    "文字列の中の // や # はコメントとして扱わないので、URL などは消えません。コメントを消して空になった行は削除し、ほかの行は変えません。結果は必ず自分の目で確認してください。",
  "comment.note.js":
    "正規表現は、= や ( の後ろにあるよくある書き方だけ見分けます。TypeScript・JSX にも使えます。",
  "comment.note.clike": "// と /* */ を消します。Java のテキストブロック（\"\"\"）の中は消しません。",
  "comment.note.php": "// と # と /* */ を消します。PHP 8 の属性（#[...]）は残します。",
  "comment.note.python":
    "# を消します。行の先頭に単独で書かれた三重引用符の文字列は、docstring として消します。関数の中身が docstring だけのときは、pass を足してください。",
  "comment.note.ruby": "# と =begin 〜 =end を消します。",
  "comment.note.html":
    "<!-- --> を消します。<!--[if IE]> などの条件付きコメントは残します。script・style の中は変えないので、JavaScript・CSS を選んで別に処理してください。",
  "comment.note.css": "/* */ を消します。",
} as const;

export const en: Record<keyof typeof ja, string> = {
  "tool.commentRemove": "Comment Remover",
  "comment.badge": "Runs in your browser",
  "comment.local": "Your input is never sent anywhere and is not stored.",
  "comment.langLabel": "Choose the language of the code",
  "comment.lang.js": "JavaScript",
  "comment.lang.clike": "Java / C / C++ / C#",
  "comment.lang.php": "PHP",
  "comment.lang.python": "Python",
  "comment.lang.ruby": "Ruby",
  "comment.lang.html": "HTML",
  "comment.lang.css": "CSS",
  "comment.input": "Code to remove comments from",
  "comment.placeholder": "Paste code here and the result without comments appears below",
  "comment.chooseFile": "Choose a file",
  "comment.removed": "{n} comments removed",
  "comment.none": "No comments found",
  "comment.output": "After removing comments",
  "comment.note.common":
    "A // or # inside a string is not treated as a comment, so URLs and the like are kept. Lines that become empty after removal are deleted; other lines are left as they are. Always check the result yourself.",
  "comment.note.js":
    "Regular expressions are recognized only in the common positions, such as after = or (. Works for TypeScript and JSX too.",
  "comment.note.clike": "Removes // and /* */. Java text blocks (\"\"\") are left alone.",
  "comment.note.php": "Removes //, # and /* */. PHP 8 attributes (#[...]) are kept.",
  "comment.note.python":
    "Removes #. A triple-quoted string standing alone on its line is removed as a docstring. If a function body was only a docstring, add pass.",
  "comment.note.ruby": "Removes # and =begin … =end.",
  "comment.note.html":
    "Removes <!-- -->. Conditional comments such as <!--[if IE]> are kept. Content inside script and style is not changed, so process it separately as JavaScript or CSS.",
  "comment.note.css": "Removes /* */.",
};
