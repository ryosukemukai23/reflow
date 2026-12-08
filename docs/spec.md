# 仕様の詳細（前提・ルール、構成、ツール別の仕様）

そのツールを触るときだけ読む。README の §1・§2 から移した全文。

## 1. 前提・ルール

### 多言語対応

- サイト全体を日本語・英語の2言語に対応させる。
- 新規ツール・コンポーネントは最初から両言語の文言を用意する。
- ヘッダーから言語を切り替えられるようにする。
- 初回アクセス時はブラウザの言語設定を参照する。対応外の言語は日本語にする。
- 手動で変更した言語は localStorage に保存し、次回アクセス時も維持する。
- 翻訳文は一元管理し、コンポーネント内に日本語・英語を直接書き分けない。
- UI、使い方（usage.ts）、エラー、警告、実行結果、ダウンロード関連の案内を両言語に対応させる。
- 言語切り替え時に入力内容・実行結果・選択状態を失わないようにする。
- 日付・数値・ファイルサイズの表示形式も言語設定に合わせる。
- HTML、CSS、JavaScriptなどの技術用語やコード例は原則として翻訳しない。
- まずは外部ライブラリを増やさず、TypeScriptの翻訳辞書方式で実装する。
- 文言は src/i18n/dict/<ツール>.ts の ja と en に同じキーで足し、messages.ts で結合する。キーの不一致と {n} などの差し込みの不一致は messages.test.ts が検出する。
- ロジック（*.ts）に画面へ出る文を書かない。キーかコードを返し、画面側で t() に通す（例: validateClone はエラーキーを返す、resize の例外は canvas-unsupported / convert-failed のコード）。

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
- clone: npm run clone -- <URL> [--out clone-out] [--pages 1] [--delay 5]。robots.txt で禁止されたURLは実行しない。ページ数は1〜20、間隔は3秒以上。初回は npx playwright install chromium
- sitemap: npm run sitemap -- <URL> [--pages 50] [--delay 3] [--base https://本番ドメイン/] [--out sitemap-out] [--no-compare] [--json]。ページ数は1〜200、間隔は3秒以上。既存 sitemap との比較は既定で行い、--no-compare で止める。除外の条件と比較の仕様は §2 の cli/sitemap.ts

## 2. 構成

- src/app/: シェル、ツール登録（tools.ts。追加は1行。メニュー名は辞書のキー tool.<id>）、テーマ
- src/i18n/: 翻訳辞書（dict/<ツール>.ts をまとめる messages.ts。ja と en のキー・差し込みの一致をテストで確認）、I18nProvider.tsx（初回はブラウザの言語、手動の切り替えは localStorage に保存）、usage.ts（全5ツールの「使い方」の日英）
- 「使い方」の表示は src/components/Usage.tsx、各ツールを包むのは tools.ts の tool()。文言は src/i18n/usage.ts に日英で足す（src/app/usage.ts は削除済み）
- src/components/: 共通UI（CodeBlock, Field など）
- src/lib/: download / dropzone / format（formatSize は locale を受け取る）
- src/styles/: tokens.css、app.css
- src/features/<tool>/: ロジック（純粋関数 + *.test.ts）と *Tool.tsx
- cli/rfix.ts: 検査 CLI。検出・修正ロジックは features/responsive-fix と共有
- cli/clone.ts: URL保存 CLI（Playwright）
- cli/check.ts: 公開前チェック CLI（npm run sitecheck -- <URL> [--pages 5] [--delay 5] [--links 30] [--widths 375,768,1280] [--test-host a,b] [--json]）。判定ロジックは src/features/check/rules.ts（純粋関数 + rules.test.ts）。メタ情報は metaFindings（1ページ分の欠落と alt 抜け）と duplicateMeta（巡回後に全ページで title・description の重複を判定）。ページからの取得は評価コードを文字列（META_SRC）で渡す。指摘は日本語の文ではなくコード（FindingCode）で持つ。終了コードは error があれば1、なければ0、実行エラーは2
- cli/sitemap.ts: sitemap.xml 作成 CLI。開始URLと同じホストのリンクをたどり、200 で返る HTML だけを載せる。除外は robots.txt で禁止、別ホスト（www の有無も別扱い）、クエリ付き、管理画面などのパス（/wp-admin/、/wp-login.php、/wp-json/、/xmlrpc.php、/feed/）、HTML 以外、4xx・5xx・接続エラー、別ホストへのリダイレクト、noindex（X-Robots-Tag と meta robots）、canonical が別URL（canonical の先は候補に足す）。同じホストへのリダイレクトは行き先で判定し、# 以降は捨てる。リダイレクト元は redirect の理由で除外に残し、行き先を詳細に出す（既存 sitemap にリダイレクト元が載っているのを指摘するため）。noindex のページのリンクもたどる。--base で出力時のドメインを置き換える（テスト環境を巡回して本番の sitemap を作るため）。Playwright を使わず fetch（通常の GET）で HTML を取る（速さのため。JavaScript でリンクを描画するサイトは拾えない。必要になったら --render を足す）。判定は src/features/sitemap/rules.ts（純粋関数 + rules.test.ts）。noindex と canonical の読み取りは check の hasNoindex を流用せず sitemap 側に持つ（check は描画後の DOM、sitemap は生の HTML を見るため）。出力は sitemap-out/<ホスト>/ に sitemap.xml（loc のみ。lastmod・priority・changefreq は出さない）、report.json（載せたURL、除外したURLと理由、別ホストのリンク数、未巡回数、compare）、robots-line.txt。終了コードは成功0、実行エラー2。既存 sitemap との比較（--no-compare で止める）: robots.txt の Sitemap 行を読み、無ければ /sitemap.xml、/sitemap_index.xml、/wp-sitemap.xml の順に試す。sitemap index は子もたどる（上限20ファイル、同じホストのみ、.gz は展開）。既存の URL も巡回の候補に入れて判定する（--pages の範囲内）。--base を付けたときは、巡回結果を --base に置き換えた URL と比べる。出す5種類は、既存にあるが除外された URL（理由つき）、既存に無いが載せた URL（追加候補）、既存にあるがどのページからもリンクされていない URL、既存にあるが --pages の上限で未確認の URL、既存にある別ホストの URL。読み取りと振り分けは rules.ts の純粋関数（parseRobotsSitemaps、parseSitemapXml、compareSitemaps）
- cli/robots.ts: robots.txt の判定（check.ts と sitemap.ts 用）。clone.ts には同じ処理が残っていて、まだ共通化していない
- cli/bridge.ts: Vite プラグイン。dev サーバーに /__reflow/ping、/__reflow/run（clone、check、sitemap の実行。check と sitemap は --json で出力）、GET /__reflow/zip?name=<保存名>（clone-out/<保存名>/ を ZIP で返す）を足す。Web 画面から clone をローカル実行し、結果を ZIP で受け取る

ツール一覧:

- privacy: Privacy Scanner。メール・電話・郵便番号・カード番号（Luhn 検査）・IP・APIキー・JWT・秘密鍵を検出し、[EMAIL_1] の形で伏せ字にする。AI の回答の伏せ字を元に戻せる。ブラウザ内で完結、日英対応
- responsive-fix: 画面は削除済み（2026-12-08）。検出・修正ロジック（core.ts、runner.ts、inspect.page.js）は CLI の rfix 用に残している
- cleanup: 未使用CSS/画像/JSの検出、SCSS分割
- resize: 画像の一括リサイズ
- merge: 行単位LCS差分
- check: 公開前チェック（CLI + bridge + 画面 src/features/check/CheckTool.tsx、日英対応。画面の実行ボタンは dev のときだけ表示し、実行前に「自分が管理するサイト、または許可を得たサイト」への同意チェックが要る）。リンク切れ・読み込み失敗、noindex（meta と X-Robots-Tag）、テストURLの残り、3幅の横スクロール、title・description・OGP（og:title・og:description・og:image）の欠落、ページ間の title・description の重複、alt 属性が無い画像（alt="" は装飾画像として数えない）を検出する
- sitemap: sitemap.xml 作成（CLI + bridge + 画面 src/features/sitemap/SitemapTool.tsx、日英対応。画面の実行ボタンは dev のときだけ表示し、実行前に同意チェックが要る）。画面から渡す引数の検査と組み立ては src/features/sitemap/command.ts（validateSitemap、buildSitemapCommand。エラーは辞書のキーで返す）。結果に、載せるURL、除くURL（理由つき）、比較の5種類、sitemap.xml と robots.txt に足す1行（CodeBlock のコピーと保存）を出す。CLI の --json は xml と robotsLine を含む
- clone: URLを指定してHTML・CSS・JS・画像・フォントを保存し、パスをローカルに書き換える。画面（features/clone）はコマンド表示、dev 時のみ「ローカルで実行」ボタンと出力欄を表示する

clone の仕様:

- 保存先は clone-out/<保存名>/（.gitignore 済み）。index.html、page_2.html ..、assets/css|js|img|font|media/
- Playwright で読み込み、ゆっくりスクロールして遅延読み込みを待つ。同一ホストのリンクをたどる（最大20ページ、間隔3秒以上）。ページ番号は取得順
- 書き換え: src / href / poster 属性と、CSS 内の url()。保存したアセットはローカルパス、保存したページ同士の href は page_N.html（ハッシュは維持）、保存していないページや素材は絶対URLにして元サイトへ飛ばす。#、mailto:、tel: はそのまま
- 書き換えの実装は cli/clone.ts の fixRef（呼び出しは HTML 書き出しループ内、pageByUrl は URL から保存ファイル名への対応表）
- Stealth・UA偽装・Cookie/LocalStorage取得・API記録は入れない。自分のサイト、または許可のあるサイトだけに使う

