export const ja = {
  "clone.intro":
    "URLを指定してサイトを保存します。自分のサイト、または許可のあるサイトだけに使ってください。robots.txt で禁止されたURLは実行しません。",
  "clone.url": "ターゲットURL",
  "clone.pages": "最大ページ数 (1-20)",
  "clone.delay": "読込間隔 (秒, 3以上)",
  "clone.name": "保存名（clone-out/ 以下のフォルダ名）",
  "clone.run": "ローカルで実行",
  "clone.stop": "停止",
  "clone.noBridge.why":
    "他サイトの取得はブラウザの中ではできないため、この公開版では実行できません。お使いのPCのターミナルで実行します。",
  "clone.noBridge.step1":
    "まだ用意していない場合（初回のみ）：下の「ローカル実行の手順」を上から順に実行して、reflow をお使いのPCに用意します。",
  "clone.noBridge.step2":
    "上のコマンドをコピーして、ターミナルで reflow フォルダの中（cd reflow）から実行します。",
  "clone.noBridge.step3":
    "保存されたサイトは、reflow フォルダの clone-out/ 以下（上で指定した保存名のフォルダ）に入ります。",
  "clone.noBridge.devHint":
    "かんたんな方法：手順の最後の npm run dev を実行して、表示されたURLをブラウザで開くと、この画面の「ローカルで実行」ボタンから直接実行できます。",
  "clone.setupTitle": "ローカル実行の手順（初回のみ）",
  "clone.noStream": "ストリームを取得できません",
  "clone.errUrlScheme": "http(s) のURLを入力してください",
  "clone.errUrlFormat": "URLの形式が正しくありません",
  "clone.errPages": "最大ページ数は1〜20",
  "clone.errDelay": "読込間隔は3〜600秒",
  "clone.errName": "保存名は英数字・_・-のみ（40文字まで）",
} as const;

export const en: Record<keyof typeof ja, string> = {
  "clone.intro":
    "Save a website by URL. Use this only on your own sites or sites you have permission to save. URLs disallowed by robots.txt are not run.",
  "clone.url": "Target URL",
  "clone.pages": "Max pages (1-20)",
  "clone.delay": "Delay between pages (seconds, 3 or more)",
  "clone.name": "Save name (folder name under clone-out/)",
  "clone.run": "Run locally",
  "clone.stop": "Stop",
  "clone.noBridge.why":
    "Fetching other sites cannot be done inside the browser, so this public version cannot run it. Run it in a terminal on your own computer.",
  "clone.noBridge.step1":
    "If you have not set it up yet (first time only): run the steps under Steps to run locally from top to bottom to get reflow on your computer.",
  "clone.noBridge.step2":
    "Copy the command above and run it in a terminal from inside the reflow folder (cd reflow).",
  "clone.noBridge.step3":
    "The saved site goes under clone-out/ in the reflow folder, in the folder named by the save name above.",
  "clone.noBridge.devHint":
    "Easier way: run npm run dev, the last step, and open the URL it shows in your browser. You can then run it from the Run locally button on this screen.",
  "clone.setupTitle": "Steps to run locally (first time only)",
  "clone.noStream": "Could not get the output stream",
  "clone.errUrlScheme": "Enter an http(s) URL",
  "clone.errUrlFormat": "The URL format is invalid",
  "clone.errPages": "Max pages must be between 1 and 20",
  "clone.errDelay": "Delay must be between 3 and 600 seconds",
  "clone.errName": "Save name: letters, digits, _ and - only (up to 40 characters)",
};
