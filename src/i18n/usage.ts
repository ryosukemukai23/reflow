import type { Lang } from "./messages";

export const USAGE_BY_LANG: Record<string, Record<Lang, string[]>> = {
  privacy: {
    ja: [
      "AIに貼る前のテキスト（コード、ログ、メール文面など）を、入力欄に貼り付けます。",
      "メール・電話番号・郵便番号・カード番号・IPアドレス・APIキー・JWT・秘密鍵を検出して、一覧に出します。",
      "伏せたくない項目があれば、チェックを外します。",
      "「伏せ字後」のテキストをコピーして、AIに貼ります。同じ値は同じ番号（[EMAIL_1] など）になります。",
      "AIの回答に伏せ字が含まれるときは、下の欄に貼ると元の値に戻せます。",
      "処理はこのブラウザの中だけで行われます。ただし、検出漏れはあり得るので、貼る前に必ず自分の目で確認してください。",
    ],
    en: [
      "Paste the text you are about to give an AI (code, logs, email drafts, etc.) into the input box.",
      "Emails, phone numbers, postal codes, card numbers, IP addresses, API keys, JWTs and private keys are detected and listed.",
      "Uncheck any item you do not want masked.",
      "Copy the masked text and paste it into the AI. The same value always gets the same token (such as [EMAIL_1]).",
      "If the AI's answer contains tokens, paste it into the lower box to restore the original values.",
      "Everything runs inside this browser. Detection can still miss things, so always review the text yourself before pasting.",
    ],
  },
  cleanup: {
    ja: [
      "対象のHTML・CSS・JS・画像を入力します。",
      "使われていないCSS・画像・JSを検出します。",
      "検出結果を確認して、不要なものを取り除いたCSSを取得します。",
      "必要なら、SCSSに分割して出力できます。",
      "元のファイルは書き換わりません。反映する前にGitでコミットしておくと戻せます。",
    ],
    en: [
      "Enter the HTML, CSS, JS and images to analyze.",
      "Unused CSS, images and JS are detected.",
      "Review the results and get the CSS with the unused parts removed.",
      "If you need it, the result can be split into SCSS files.",
      "Your original files are not modified. Commit to Git before applying the result so you can roll back.",
    ],
  },
  resize: {
    ja: [
      "リサイズしたい画像を選択、またはドロップします。",
      "変換後のサイズを指定します。",
      "変換して、結果をダウンロードします。",
      "処理はこのブラウザの中だけで行われ、画像は外部に送られません。",
    ],
    en: [
      "Select or drop the images you want to resize.",
      "Set the output size.",
      "Convert, then download the result.",
      "Everything is processed inside this browser and images are never sent anywhere.",
    ],
  },
  merge: {
    ja: [
      "比較したい2つのコードを、それぞれ貼り付けます。",
      "行単位で比較して、追加・削除された行を表示します。",
      "差分を確認して、手元のコードに反映してください。",
    ],
    en: [
      "Paste the two pieces of code you want to compare.",
      "The code is compared line by line, and added or removed lines are shown.",
      "Review the differences and apply them to your own code.",
    ],
  },
  check: {
    ja: [
      "調べたいURL、巡回するページ数、読込間隔、確認するリンクの数を入力します。最初はページ数を2〜3にしてください。",
      "自分が管理しているサイト、または許可を得たサイトであることにチェックを入れて、「ローカルで実行」を押します。",
      "終わると、重大・警告・情報に分けて一覧が出ます。重大は公開前に直す点、警告は確認が必要な点です。",
      "確認する項目は、ページとリンクのエラー、noindex の残り、テストURLの残り、3つの画面幅（375・768・1280px）での横スクロール、title・description・OGP（og:title・og:description・og:image）の抜けと、ページ間の title・description の重複、alt 属性が無い画像です（alt 属性が空のものは装飾画像として数えません）。",
      "「ローカルで実行」は、手元で npm run dev を起動したときだけ表示されます。表示されない場合は、画面のコマンドをターミナルに貼って実行してください。",
      "「指摘なし」は、問題がないことの保証ではありません。接続が一時的に切れたリンクは、警告として出ます。",
    ],
    en: [
      "Enter the URL, the number of pages to visit, the delay and the number of links to verify. Start with 2 or 3 pages.",
      "Tick the box confirming the site is yours or you have permission, then press “Run locally”.",
      "When it finishes, findings are listed as errors, warnings and info. Errors should be fixed before launch; warnings need a look.",
      "It checks page and link errors, leftover noindex, leftover test URLs, horizontal scroll at three widths (375, 768 and 1280px), missing title, description and OGP tags, duplicate title or description across pages, and images without an alt attribute (an empty alt is treated as decorative and not counted).",
      "“Run locally” only appears when you start npm run dev on your machine. If it is not shown, paste the command on screen into a terminal.",
      "“No findings” does not guarantee there are no problems. Links whose connection dropped temporarily are shown as warnings.",
    ],
  },
  clone: {
    ja: [
      "ターゲットURL、最大ページ数、読込間隔、保存名を入力します。最初は最大ページ数を1にしてください。",
      "「ローカルで実行」を押すと、下の黒い欄に出力が流れ、最後に [exit 0] が出れば完了です。",
      "保存先は clone-out/<保存名>/ です。index.html をブラウザで開いて確認します。",
      "実行が成功すると「ZIPをダウンロード」が押せるようになります。保存結果をZIPで受け取れます。",
      "保存したページ同士のリンクは page_N.html に、保存していないページへのリンクは元のサイトに飛びます。",
      "「ローカルで実行」は、手元で npm run dev を起動したときだけ表示されます。表示されない場合は、下のコマンドをターミナルに貼って実行してください。",
      "自分のサイト、または保存の許可があるサイトだけに使ってください。robots.txt で禁止されたURLは実行されません。同じ保存名で再実行すると上書きされます。",
    ],
    en: [
      "Enter the target URL, max pages, delay and save name. Start with max pages set to 1.",
      "Press “Run locally”. Output streams into the black box below, and [exit 0] at the end means it finished.",
      "Files are saved to clone-out/<save name>/. Open index.html in a browser to check.",
      "After a successful run, “Download ZIP” becomes available and returns the saved result as a ZIP.",
      "Links between saved pages point to page_N.html. Links to pages that were not saved go to the original site.",
      "“Run locally” only appears when you start npm run dev on your machine. If it is not shown, paste the commands below into a terminal.",
      "Use this only on your own sites or sites you have permission to save. URLs disallowed by robots.txt are not run. Running again with the same save name overwrites the earlier result.",
    ],
  },
  sitemap: {
    ja: [
      "調べたいURL、巡回するページ数、読込間隔を入力します。最初はページ数を5〜10にしてください。",
      "自分が管理しているサイト、または許可を得たサイトであることにチェックを入れて、「ローカルで実行」を押します。",
      "終わると、載せるページと除いたページ（理由つき）、既存の sitemap との比較が出ます。sitemap.xml はコピーかダウンロードで受け取れます。",
      "除くのは、robots.txt で禁止、別ホスト、クエリ付き、管理画面などのパス、HTML 以外、エラー、リダイレクト元、noindex、canonical が別URLのページです。",
      "テスト環境を巡回して本番の sitemap を作るときは、出力するドメインに本番のURLを入れます。",
      "「ローカルで実行」は、手元で npm run dev を起動したときだけ表示されます。表示されない場合は、画面のコマンドをターミナルに貼って実行してください。",
      "JavaScript で描画されるリンクは拾えません。lastmod などは出力しません。",
    ],
    en: [
      "Enter the URL, the number of pages to visit and the delay. Start with 5 to 10 pages.",
      "Tick the box confirming the site is yours or you have permission, then press “Run locally”.",
      "When it finishes, you get the pages included, the pages left out (with reasons) and the comparison with the existing sitemap. Copy or download the sitemap.xml.",
      "Left out: pages disallowed by robots.txt, on another host, with a query string, on admin paths, not HTML, errors, redirect sources, noindex, or with a different canonical URL.",
      "When you crawl a test site to build the production sitemap, enter the production URL as the output domain.",
      "“Run locally” only appears when you start npm run dev on your machine. If it is not shown, paste the command on screen into a terminal.",
      "Links rendered by JavaScript are not found. lastmod and similar fields are not written.",
    ],
  },
  "path-convert": {
    ja: [
      "変換したいサイトをZIPにまとめて、「ZIPを選択」で選びます。",
      "出力形式（相対パス・ルート相対パス・絶対URL）と、index.html の書き方を選びます。絶対URLで出力するときは、サイトのURLが必要です。",
      "サブディレクトリに置くときは公開パス、style 属性の url() も変えたいときはチェックを入れます。",
      "「変換する」を押すと、変換した件数、警告、変更履歴（変換前 → 変換後）が出ます。",
      "「変換後のZIPをダウンロード」で受け取ります。元のZIPは書き換わりません。",
      "canonical と og:image は、出力形式に関係なく絶対URLにします。変換できない参照はそのまま残るので、変換後は必ず自分の目で確認してください。"
    ],
    en: [
      "Put the site you want to convert in a ZIP and choose it with “Choose a ZIP”.",
      "Pick the output format (relative, root-relative or absolute URL) and how to write index.html. Absolute URLs need the site URL.",
      "If the site lives in a subdirectory, enter the public path. Tick the box if you also want url() in style attributes converted.",
      "Press “Convert” to see the number of converted references, the warnings and the changes (before → after).",
      "Download the result with “Download the converted ZIP”. Your original ZIP is not changed.",
      "canonical and og:image are always made absolute, whatever format you choose. References that cannot be converted are left as they are, so always check the result yourself."
    ],
  },
  "tag-check": {
    ja: [
      "チェックしたいHTMLを入力欄に貼り付けるか、「ファイルを選択」で読み込みます。",
      "貼り付けた時点で自動的に調べ、結果の先頭に「問題なし」か「N 件の問題があります」と出ます。",
      "問題は、閉じ忘れ・開始タグのない閉じタグ・入れ子の順番違いなどを、行番号つきで一覧にします。",
      "一覧の「N 行目へ」を押すと、入力欄の該当行が選択されます。",
      "<p> や <li> など閉じタグを省略できる要素は指摘しません。処理はこのブラウザの中だけで行われます。",
    ],
    en: [
      "Paste the HTML into the input box, or load it with “Choose a file”.",
      "It is checked as soon as you paste, and the top of the result says “No problems” or “N problems found”.",
      "Problems such as unclosed tags, closing tags with no opening tag and wrongly nested tags are listed with line numbers.",
      "Press “Go to line N” in the list to select that line in the input box.",
      "Elements whose closing tag may be omitted, such as <p> and <li>, are not reported. Everything runs inside this browser.",
    ],
  },
  "comment-remove": {
    ja: [
      "上のタブで、コードの言語を選びます。ファイルを読み込むと、拡張子から言語を自動で選びます。",
      "コメントを消したいコードを入力欄に貼り付けます。貼り付けた時点で自動的に処理します。",
      "結果の先頭に削除した数が出て、下の欄にコメントを消したコードが出ます。「コピー」で受け取ります。",
      "文字列の中の // や # は消しません。条件付きコメント（<!--[if IE]>）と PHP 8 の #[...] も残します。",
      "構文を完全に解析するわけではないので、結果は必ず自分の目で確認してください。処理はこのブラウザの中だけで行われます。",
    ],
    en: [
      "Choose the language of the code with the tabs above. When you load a file, the language is picked from its extension.",
      "Paste the code into the input box. It is processed as soon as you paste.",
      "The top of the result shows how many comments were removed, and the code without comments appears below. Use “Copy” to take it.",
      "A // or # inside a string is not removed. Conditional comments (<!--[if IE]>) and PHP 8 #[...] are kept.",
      "It does not fully parse the syntax, so always check the result yourself. Everything runs inside this browser.",
    ],
  },
  "password-base64": {
    ja: [
      "上のタブで、「パスワード生成」か「Base64 変換」を選びます。",
      "パスワード生成: 文字数と、使う文字の種類を選びます。設定を変えるたびに作り直され、「コピー」で受け取れます。「強さ」は文字数と種類から計算した目安です。",
      "選んだ種類の文字は、必ず1つ以上入ります。紛らわしい文字(0 と O など)を避けたいときは、チェックを入れます。",
      "Base64 変換: 「エンコード」は文字を Base64 に、「デコード」は Base64 を文字に戻します。入力すると自動で変換します。",
      "URL セーフ形式は、URL やファイル名に使いたいときに選びます。デコードでは、標準形式も URL セーフ形式も読めます。",
      "Base64 は暗号ではありません。処理はこのブラウザの中だけで行われ、入力も結果も外部に送られません。",
    ],
    en: [
      "Choose “Password generator” or “Base64 converter” with the tabs above.",
      "Password generator: set the length and the types of characters. A new password is made every time you change a setting, and “Copy” takes it. “Strength” is an estimate from the length and the types.",
      "At least one character of every chosen type is always included. Tick the lookalike option to avoid characters such as 0 and O.",
      "Base64 converter: “Encode” turns text into Base64 and “Decode” turns Base64 back into text. It converts as you type.",
      "Choose the URL-safe form when the result goes into a URL or a file name. Decoding reads both the standard and the URL-safe forms.",
      "Base64 is not encryption. Everything runs inside this browser, and your input and results are never sent anywhere.",
    ],
  },
  "dummy-text": {
    ja: [
      "上のタブで、言語(日本語 / English)と、量の数え方(段落数・文の数・文字数)を選びます。",
      "バーを動かして量を決めます。動かすたびに自動で作り直されます。",
      "「作り直す」を押すと、同じ設定で別の文章になります。「コピー」で受け取れます。",
      "結果の先頭に、段落・文・文字の数が出ます。文字数を選んだときは、指定の文字数ちょうどで句点で終わります。",
      "意味のある文章ではありません。公開する前に必ず差し替えてください。処理はこのブラウザの中だけで行われます。",
    ],
    en: [
      "Choose the language (日本語 / English) and how to count the amount (paragraphs, sentences or characters) with the tabs above.",
      "Move the slider to set the amount. The text is remade as you move it.",
      "“Generate again” gives different text with the same settings, and “Copy” takes it.",
      "The top of the result shows the number of paragraphs, sentences and characters. With characters, the text is exactly that long and ends with a full stop.",
      "The text has no meaning, so replace it before publishing. Everything runs inside this browser.",
    ],
  },
  "dummy-image": {
    ja: [
      "サイズを「600x400」の形で入力します。複数ほしいときは、スペースかカンマで区切ります。「よく使うサイズ」のボタンを押すと追加できます。",
      "背景色と文字の色は、色の四角を押して選ぶか、色コード(#cccccc など)を入力して変えます。「背景に合わせて、文字色を白か黒にする」を押すと、読みやすい文字色になります。",
      "表示する文字を空にすると「幅×高さ」が入ります。形式は PNG か JPG を選びます。",
      "プレビューは1つ目のサイズです。1つだけのときは画像を、複数のときは ZIP で保存できます。",
      "下に、保存したファイルに合わせた img タグが出ます。画像フォルダを書き換えると、タグの src も変わります。「コピー」で受け取れます。",
      "外部サービスの URL は使いません。処理はこのブラウザの中だけで行われます。公開する前に、本物の画像へ差し替えてください。",
    ],
    en: [
      "Enter sizes like “600x400”. To make several, separate them with spaces or commas. The “Common sizes” buttons add one for you.",
      "Change the background and text colors by pressing the color square or by typing a color code such as #cccccc. “Pick black or white text to match the background” gives readable text.",
      "If the text is empty, “width × height” is shown. Choose PNG or JPG.",
      "The preview shows the first size. One size saves as an image; several save as a ZIP.",
      "The img tags below match the saved files. Change the image folder and the src changes too. “Copy” takes them.",
      "No external service URL is used. Everything runs inside this browser. Replace the images with real ones before publishing.",
    ],
  },
};
