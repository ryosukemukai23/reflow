# Reflow

人間・全AI共通の引き継ぎ正本です。作業終了時は §3「現状」・§4「次にやること」・§6「引き継ぎログ」を更新してください。終わった項目は追記せず削除し、常に最新だけを残します。

最終更新: 2026-12-07 / 更新者: Claude

## 0. 最初にやること

1. この README を全文読む
2. cd ~/Alfree/reflow && find src cli -maxdepth 3 | sort で実ファイルを確認し、README との差分があれば直す。git log --oneline -10 と git status --short で直近の変更と未コミットも確認する
3. §4「次にやること」の一番上から着手する
4. 経緯が不明なら RYOSUKE に聞く（推測で進めない）

引き継ぎ時の最初のメッセージ:

> reflow の続きをお願いします。README.md を全文読み、実ファイルとの差分を修正し、§4 の一番上から着手してください。作業後は README.md の §3・§4・§6 を更新し、git add -A && git commit -m "<内容>" まで行ってください。

## 1. 前提・ルール

- 対象: ~/Alfree/reflow（旧 responsive-auto-fix。Vite + React + TypeScript、サーバーレス）。
- 方針: Web UI はブラウザ内で完結させる。他サイトの取得（CORS）はブラウザでは不可。外部URLの検証・保存は CLI（Playwright）に任せる。
- 配色: 白黒 + RGB のみ（src/styles/tokens.css）。ダークモード対応。
- Bot検知回避・UA偽装・Cookie取得は実装しない。
- クライアント案件のコードをこのリポジトリに入れない。
- 作業ルール:
  - 確定（実行して確認済み）と未確認を混ぜない。未確認なのに「完了」と言わない。
  - 編集前に実ファイルを確認する。推測で既存コードを書き換えない。
  - ファイルは全文で出す。ターミナル用コマンドはコピペできる形で、コメントを付けない（zsh で command not found: # になる）。
  - 区切りごとに git add -A && git commit。変更前のバックアップは Git で代替する。
  - 変更後は npm run check（型チェック + lint + テスト）を通す。

### コマンド

- 開発: npm run dev（5173。使用中なら自動で 5174 など）
- 検査: npm run check
- ビルド: npm run build
- CLI: npx playwright install chromium のあと npm run rfix -- <file.html または URL> --json
- CLI の終了コード: 0 問題なし、1 問題が残った、2 実行エラー。出力は rfix-out/fix.css と rfix-out/report.json。

## 2. 構成

- src/app/: シェル、ツール登録（tools.ts。追加は1行）、テーマ
- src/components/: 共通UI（CodeBlock, Field など）
- src/lib/: download / dropzone / format
- src/styles/: tokens.css、app.css
- src/features/<tool>/: ロジック（純粋関数 + *.test.ts）と *Tool.tsx
- cli/rfix.ts: CLI。検出・修正ロジックは features/responsive-fix と共有

ツール一覧:

- responsive-fix: 5幅で崩れを検出、CSS生成、再検証
- cleanup: 未使用CSS/画像/JSの検出、SCSS分割
- resize: 画像の一括リサイズ
- merge: 行単位LCS差分
- packer: HTML + CSS/JS/画像を単一HTMLへ（旧 archiver。2026-12-07 に置き換え）

## 3. 現状

- 2026-12-07: packer を新規作成（pack.ts、pack.test.ts、PackerTool.tsx）。archiver は削除済み。npm run check 通過（型チェック・lint・テスト28件）。packer はフォルダのドロップ読み込み・埋め込み・警告表示を目視確認済み。ZIP出力は実装済みでダウンロードは未確認。
- 画面の目視確認は、dev で responsive-fix と packer の起動のみ（他ツールは未確認）。
- CLI の実機テストは未確認。
- npm audit で脆弱性 6件（critical 2件）の表示あり。内容は未確認。

## 4. 次にやること（上から順）

1. [ ] packer のダウンロード（単一HTML・ZIP）と、保存した packed.html の表示を確認。
2. [ ] packer に cleanup（未使用CSS削除）を通すオプションを追加。
3. [ ] ZIP 読み込み（responsive-fix の入力に使う）。
4. [ ] xterm.js の仮想ターミナルパネル（pack / clean / resize コマンドで既存ロジックを呼ぶ）。
5. [ ] npm audit の確認（npm audit fix --force は破壊的変更を含むので実行しない）。
6. [ ] src/app/App.tsx の REPO を自分のURLに変更、GitHub Pages デプロイ。

## 5. 落とし穴

- ブラウザは他サイトのHTMLをCORSで読めない。外部URLの取得を Web UI に入れない。
- Playwright / Puppeteer はブラウザ内で動かない。CLI 側に置く。
- 検査関数は inspect.page.js に1か所だけ定義し、iframe と Playwright が同じソースを評価する（import 禁止の自己完結関数）。
- Web UI の iframe 検証は sandbox でスクリプトを実行しない。外部CSS・JSは読み込まれない。
- ターミナルに cat > を含む行を途中から貼ると、ファイルが壊れる。README を触る前は git status --short で未コミットを確認する。壊れたら git restore README.md。
- VS Code で ~/Alfree 全体を開くとアプリが落ちることがある。案件ごとに code reflow のように開く。
- npm のコマンドは reflow フォルダの中で実行する（~/Alfree には package.json がない）。

## 6. 引き継ぎログ（直近のみ）

| 日付 | 担当AI | やったこと | 次の担当への申し送り |
| --- | --- | --- | --- |
| 2026-12-07 | Claude | responsive-auto-fix を Reflow に改名。archiver を packer に置き換え（pack.ts + テスト + UI）。README を引き継ぎ形式に再構成 | npm run check 通過（30件）。packer の読み込み・埋め込み・警告は目視確認済み、ZIP出力は実装済み（ダウンロードは未確認）。次は cleanup 連携 |
