export const ja = {
  "tool.check": "公開前チェック",
  "check.intro":
    "URLを指定して、公開前の事故（リンク切れ・読み込み失敗、noindex の残り、テストURLの残り、横スクロール、title・description・OGP の抜けと重複、alt の抜け）を調べます。通常の GET で分かる範囲だけを確認し、攻撃的な試行はしません。",
  "check.consent": "自分が管理しているサイト、または許可を得たサイトです",
  "check.url": "ターゲットURL",
  "check.pages": "巡回するページ数 (1-20)",
  "check.delay": "読込間隔 (秒, 3以上)",
  "check.links": "リンク先の確認数 (0-100)",
  "check.errLinks": "リンク先の確認数は0〜100",
  "check.run": "ローカルで実行",
  "check.stop": "停止",
  "check.running": "実行中です。ページ数が多いと数分かかります。",
  "check.noBridge.why":
    "他サイトの取得はブラウザの中ではできないため、この公開版では実行できません。お使いのPCのターミナルで実行します。",
  "check.noBridge.step1":
    "まだ用意していない場合（初回のみ）：下の「ローカル実行の手順」を上から順に実行して、reflow をお使いのPCに用意します。",
  "check.noBridge.step2":
    "上のコマンドをコピーして、ターミナルで reflow フォルダの中（cd reflow）から実行します。",
  "check.noBridge.step3":
    "結果はターミナルに表示されます。",
  "check.noBridge.devHint":
    "かんたんな方法：手順の最後の npm run dev を実行して、表示されたURLをブラウザで開くと、この画面の「ローカルで実行」ボタンから直接実行でき、結果もこの画面に出ます。",
  "check.setupTitle": "ローカル実行の手順（初回のみ）",
  "check.summary": "{pages} ページを巡回し、リンク {links} 件を確認しました",
  "check.none": "指摘はありません。ただし、問題がないことの保証ではありません。",
  "check.failed": "結果を読み取れませんでした。下の出力を確認してください。",
  "check.output": "出力",
  "check.sev.error": "重大",
  "check.sev.warn": "警告",
  "check.sev.info": "情報",
  "check.code.page-http-error": "ページがエラー",
  "check.code.page-load-failed": "ページを読み込めない",
  "check.code.resource-failed": "読み込み失敗",
  "check.code.broken-link": "リンク切れ",
  "check.code.noindex": "noindex が残っている",
  "check.code.test-url": "テストURLが残っている",
  "check.code.horizontal-scroll": "横スクロール",
  "check.code.meta-missing": "メタ情報が無い",
  "check.code.meta-duplicate": "メタ情報が重複している",
  "check.code.img-alt-missing": "alt が無い画像がある",
  "check.code.robots-skipped": "robots.txt により対象外",
} as const;

export const en: Record<keyof typeof ja, string> = {
  "tool.check": "Pre-launch Check",
  "check.intro":
    "Enter a URL to find pre-launch mistakes: broken links and failed loads, leftover noindex, leftover test URLs, horizontal scroll, missing or duplicate title/description/OGP, and missing alt. It only checks what plain GET requests reveal and makes no attack attempts.",
  "check.consent": "This is a site I manage, or I have permission to check it",
  "check.url": "Target URL",
  "check.pages": "Pages to visit (1-20)",
  "check.delay": "Delay between requests (seconds, 3 or more)",
  "check.links": "Links to verify (0-100)",
  "check.errLinks": "Links to verify must be between 0 and 100",
  "check.run": "Run locally",
  "check.stop": "Stop",
  "check.running": "Running. Many pages can take a few minutes.",
  "check.noBridge.why":
    "Fetching other sites cannot be done inside the browser, so this public version cannot run it. Run it in a terminal on your own computer.",
  "check.noBridge.step1":
    "If you have not set it up yet (first time only): run the steps under Steps to run locally from top to bottom to get reflow on your computer.",
  "check.noBridge.step2":
    "Copy the command above and run it in a terminal from inside the reflow folder (cd reflow).",
  "check.noBridge.step3":
    "The result is shown in the terminal.",
  "check.noBridge.devHint":
    "Easier way: run npm run dev, the last step, and open the URL it shows in your browser. You can then run it from the Run locally button, and the result appears on this screen.",
  "check.setupTitle": "Steps to run locally (first time only)",
  "check.summary": "Visited {pages} page(s) and verified {links} link(s)",
  "check.none": "No findings. This does not guarantee the site is free of problems.",
  "check.failed": "Could not read the result. See the output below.",
  "check.output": "Output",
  "check.sev.error": "Error",
  "check.sev.warn": "Warning",
  "check.sev.info": "Info",
  "check.code.page-http-error": "Page returned an error",
  "check.code.page-load-failed": "Page failed to load",
  "check.code.resource-failed": "Resource failed to load",
  "check.code.broken-link": "Broken link",
  "check.code.noindex": "noindex is still set",
  "check.code.test-url": "Test URL left in the page",
  "check.code.horizontal-scroll": "Horizontal scroll",
  "check.code.meta-missing": "Missing meta tag",
  "check.code.meta-duplicate": "Duplicate meta tag",
  "check.code.img-alt-missing": "Images without alt",
  "check.code.robots-skipped": "Skipped by robots.txt",
};
