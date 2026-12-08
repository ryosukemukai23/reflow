export const ja = {
  "clone.intro":
    "URLを指定してサイトを保存します。自分のサイト、または許可のあるサイトだけに使ってください。robots.txt で禁止されたURLは実行しません。",
  "clone.url": "ターゲットURL",
  "clone.pages": "最大ページ数 (1-20)",
  "clone.delay": "読込間隔 (秒, 3以上)",
  "clone.name": "保存名（clone-out/ 以下のフォルダ名）",
  "clone.run": "ローカルで実行",
  "clone.stop": "停止",
  "clone.noBridge":
    "実行ボタンは、ローカルで npm run dev を起動したときだけ出ます。下の手順で実行してください。",
  "clone.setupTitle": "ローカル実行の手順（初回のみ）",
  "clone.noStream": "ストリームを取得できません",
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
  "clone.noBridge":
    "The run button only appears when you start npm run dev locally. Follow the steps below instead.",
  "clone.setupTitle": "Steps to run locally (first time only)",
  "clone.noStream": "Could not get the output stream",
};
