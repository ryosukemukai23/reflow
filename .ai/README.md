# Reflow

人間・全AI共通の引き継ぎ正本。毎回読むのはこのファイルだけ。詳細は必要なときだけ .ai/docs/ を読む。作業後は §3・§4 を更新して git commit する。

最終更新: 2026-12-09

## .ai/docs/ の使い分け

- .ai/docs/spec.md: 多言語対応のルール、構成、ツール別の仕様（cli/sitemap.ts の除外条件、clone の仕様など）。そのツールを触るとき
- .ai/docs/pitfalls.md: 落とし穴の全文。詰まったとき
- .ai/docs/ideas.md: 機能候補 A〜AD、優先一覧、実装可否の判定。次の機能を決めるとき
- .ai/docs/history.md: 実機確認のログと引き継ぎログ。経緯が不明なとき

## 0. 最初にやること

1. この README を読む
2. cd ~/Alfree/reflow（alias: rf）で git log --oneline -10 と git status --short を確認する
3. §4 の一番上から着手する
4. 経緯が不明なら RYOSUKE に聞く。推測で進めない
5. §4 に着手できる項目が無いとき（保留・必要になってから、だけのとき）は、既存ツールの確認や整理を増やさず、.ai/docs/ideas.md の「次に作る」から実装を進める（バグ修正と公開版の不具合は除く）。着手前に ideas.md の「見送り」「作らない」を確認する。1つ作るごとに npm run check を通し、commit し、§3・§4 と ideas.md の状態を更新する

## 1. 前提

- 目的の一つは、転職の面接で見せるポートフォリオ。公開URLで動かして見せられるブラウザ内ツールを優先する。Web で実行できないもの（Playwright・CLI・bridge が必須）は、新規に作らない
- Vite + React + TypeScript、サーバーレス。公開は Vercel（https://reflow-ashen.vercel.app/）。CI は .github/workflows/ci.yml のみ
- Node 22 以上が必要（package.json の engines、CI も 22）。CI の actions は checkout・setup-node とも v7（2026-12-08 に Node 20 非推奨警告のため更新）
- Web UI はブラウザ内で完結。他サイトの取得は CLI（Node）に任せ、dev のときだけ bridge 経由で画面から実行できる。公開版ではメニューに出さない（clone・check・sitemap は DEV のみ登録。src/app/tools.ts）
- 日英対応が必須。文言は src/i18n/dict/<ツール>.ts の ja と en に同じキーで足す。ロジックに画面の文を書かない（キーかコードを返す）。詳細は .ai/docs/spec.md
- 配色は白黒 + RGB のみ。Bot検知回避・UA偽装・Cookie取得は実装しない。クライアント案件のコードは入れない
- 作業ルール: 確認済みと未確認を混ぜない。編集前に実ファイルを確認する。コマンドはコメントなしで1つずつ貼れる形にする。変更後は npm run check を通してから commit

## 2. コマンド

- 開発 npm run dev / 検査 npm run check / ビルド npm run build
- npm run clone -- <URL> [--out clone-out] [--pages 1] [--delay 5]（ページ数1〜20、間隔3秒以上）
- npm run sitecheck -- <URL> [--pages 5] [--delay 5] [--links 30] [--json]
- npm run sitemap -- <URL> [--pages 50] [--delay 3] [--base https://本番/] [--no-compare] [--json]（ページ数1〜200）
- npm run rfix -- <file.html または URL> --json
- npm run seccheck -- <URL> --confirm [--json]
- 初回は npx playwright install chromium

## 3. 現状（2026-12-09）

ツール（src/features/<tool>、登録は src/app/tools.ts）:

公開版に出るツール（メニュー順）: resize、privacy、cleanup、merge、path-convert、tag-check、comment-remove、password-base64、dummy-text、dummy-image。手元の npm run dev だけで出るツール: clone、check、sitemap。

- privacy: Privacy Scanner。完成、目視確認済み
- cleanup / resize: 使い方の表示のみ確認。機能本体は未確認
- merge: 差分を変更のまとまり（hunk）に分け、1つずつ採用/却下でき、Undo/Redo（Ctrl/Cmd+Z、Ctrl/Cmd+Shift+Z）に対応（2026-12-08）。純粋関数 hunks.ts と、状態の reducer decisions.ts にテストあり。画面操作のテスト7件（MergeTool.test.tsx、jsdom + Testing Library）。目視は1行入力・3行/4行入力の ja で確認済み、英語表示は未確認。履歴は最大100件
- clone: CLI と画面（ZIP 保存まで）確認済み。srcset、style 属性、<style> の url() の書き換えに対応（src/features/clone/rewrite.ts、2026-12-08）。srcset は保存できた候補だけをローカルパスにし、保存されなかった候補は元の URL のまま残す。travelwest.jp の1ページ（assets 90件）で画面が崩れないことを確認済み。複数候補の srcset と url() の置き換えは、実ページでは未確認（単体テストのみ）【Node 専用・手元のみ・保守のみ。新規開発しない】
- check: 公開前チェック。CLI・bridge・画面とも確認済み【Node 専用・手元のみ・保守のみ。新規開発しない】
- sitemap: CLI・既存 sitemap との比較・bridge・画面とも確認済み【Node 専用・手元のみ・保守のみ。新規開発しない】
- seccheck: 公開前セキュリティチェック CLI（画面は無い）。example.com（2026-12-08、WARN 5・INFO 1）と travelwest.jp（同日、ERROR 0・WARN 77・INFO 2）で実サイトの動作を確認済み。詳細は末尾の「seccheck CLI」【Node 専用・手元のみ・保守のみ。新規開発しない】
- responsive-fix: 画面は削除。CLI の rfix は残す（実機テスト未確認）
- path-convert: T パス形式の一括変換を実装中。ブラウザ内でのHTML参照変換を想定

新規ツール（2026-12-09。すべてブラウザ内で完結し、公開版に出る。resize はメニューの先頭へ移動）:

- tag-check: 閉じタグチェッカー。scan.ts が、閉じ忘れ・開始タグのない閉じタグ・入れ子の順番違い・void 要素の閉じタグ・閉じていないタグとコメントを、行番号つきで返す。p・li など閉じタグを省略できる要素は指摘しない。script・style・textarea・title の中は読まない。テスト13件。画面確認済み（ja は確認。英語表示は個別の確認の記録なし）
- comment-remove: コメント削除（参考: tool-place.net/tools/comdel）。strip.ts が JavaScript/TypeScript・Java/C 系・PHP・Python・Ruby・HTML・CSS に対応。文字列と正規表現の中の // は消さない。条件付きコメント（<!--[if IE]>）と PHP 8 の #[...] は残す。構文を完全には解析しないので、結果は目で確認する前提。テスト13件。画面確認済み
- password-base64: パスワード生成と Base64 変換を同じページのタブに置く。パスワードは crypto.getRandomValues を偏りなく使い（randomIntFrom）、選んだ種類を必ず1文字含み、紛らわしい文字を避けられ、強さはビット数の目安で出す。Base64 は UTF-8 のエンコード/デコードで、URL セーフ形式に対応し、デコードは標準・URL セーフのどちらも読む。テスト17件。画面確認済み
- dummy-text: ダミー文章。日本語/英語、段落数・文数・文字数で量を指定。固定の文のリストから選び、乱数は password.ts の cryptoRandomInt を再利用。テスト8件。画面確認済み
- dummy-image: ダミー画像（参考: placehold.jp）。1画面に、幅・高さ・形式（PNG/JPG）・背景色と文字色（色選択と色コード）・表示文字・文字サイズを並べる。結果は、画像の保存（Canvas。render.ts）、保存した画像用の相対パスの img タグ、URL（/api/ph/…svg）と img タグ。URL の画像は SVG だけで、公開 URL なので幅・高さ 1〜4000、文字 40 文字まで、色は #rgb/#rrggbb だけに制限し、文字は必ずエスケープする。画面のプレビューは data: URL（CSP の img-src data: のまま）。Vercel の関数は api/ph/[...path].ts（Node 標準の IncomingMessage/ServerResponse）、中身は src/features/dummy-image/handler.ts の handlePh、URL の解析と SVG は url.ts。dev では cli/ph-dev.ts（Vite プラグイン、apply: serve）が /api/ph/ を返す。タブと複数サイズの ZIP は外した（render.ts の renderZip と spec.ts の parseSizes は残っているが、画面から使っていない）。テスト26件（spec 7・url 10・url-parse 4・handler 5）。未確認の項目は「未確認」を見る

path-convert の進捗:

- Ref 型に forceAbsolute を追加
- canonical link の href を絶対URL変換対象として識別
- og:image の content を絶対URL変換対象として識別
- convertRef() に forceAbsolute オプションを追加
- 出力形式が relative / rootRelative でも対象URLは absolute に変換する処理を実装
- origin が空の場合は forceAbsolute の変換を行わない
- scanRefs() と convertRef() の単体テストを追加
- convert-file.ts: convertHtmlFile() で scanHtml → scanRefs → convertRef → applyEdits を接続。変更履歴・警告（baseTag・conditionalComment）・件数を返す。統合テスト10件を追加
- convert-css.ts: convertCssFile()。convert-zip.ts: convertZip()（JSZip で読み、HTML と CSS を変換、それ以外は元のまま。invalidZip・emptyZip・tooManyEntries・zipTooLarge、unsafeEntryPath・nonUtf8・tooLargeText の警告）。テスト9件を追加
- 画面（PathConvertTool）接続済み、tools.ts・辞書・usage に登録済み。出力3形式（相対・ルート相対・絶対）× index 形式2種（ファイル・ディレクトリ）を画面で確認。canonical・og:image の絶対URL化、クエリ・ハッシュの保持、外部URLが変わらないこと、ダウンロードZIPの中身（相対＋ディレクトリ形式）を確認済み
- convert-canonical.test.ts: canonical が3形式×2 index 形式で同じ結果になる回帰テスト6件
- convertZip: missingTarget 警告（参照先がZIPに無い。index.html 補完あり、ファイル×参照先ごとに重複除去）、解凍後サイズ上限 MAX_UNCOMPRESSED_BYTES=300MB（extractedTooLarge。事前は JSZip 内部の _data.uncompressedSize、事後は実サイズで確認）。convertRef に onTarget を追加。テスト7件（convert-zip-checks.test.ts）
- TypeScript・ESLint・Vitest 全43ファイル、566テスト成功
- git diff --check 成功
- missingTarget 警告と解凍後サイズ上限（300MB）は画面で確認済み（2026-12-08。警告は参照先が無い分だけ出て、330MBの ZIP は extractedTooLarge で止まり画面は固まらない）
- トップフォルダ付き ZIP（site/index.html の形）は、全ファイルが1つのフォルダの下にあり直下にファイルが無いときだけ、そのフォルダをルートとして扱う（detectTopFolder。__MACOSX/ と .DS_Store は数えない）。警告 topFolderRoot で案内し、出力 ZIP のフォルダ構成は変えない。画面（ja・en）で確認済み（2026-12-08。ルート相対が /img/a.png になり、出力 ZIP は site/ のまま）

未確認:

- sitemap: 既存 sitemap がある場合の --base 付きの比較、.gz の sitemap
- check: 実際の切断での再試行、本番サイトでの誤検出
- seccheck: 遅いサーバーでの実際のタイムアウト（モックのテストでは確認済み。本物のソケットが止まるケースは未確認）
- dummy-image: 1画面版の画面の目視、dev の /api/ph/（cli/ph-dev.ts）が画像を返すこと、Vercel 上の /api/ph（preview/dummy-image に push 済み。プレビュー URL で確認する）。関数から ../../src/... を import する形が、"type": "module" の Vercel で実行時に解決できるか、[...path] にパスの途中の / が届くか
- npm run check: 新規ツールを足したあとの全体の結果は未確認（最後に見たのは 642/643 件で、辞書のテスト1件が落ちていた。直した後の再実行は未確認）
- npm audit 6件は開発ツールのみ（--omit=dev は0件）。vitest・vite の更新は見送り中

## 4. 次にやること（上から順）

1. [ ] （最優先）ダミー画像の確認: preview/dummy-image のプレビュー URL で /api/ph/ff0000/333333/600x400.svg が画像で開くか（落ちたら Vercel の Functions ログを見る）。手元の画面（1画面版）と dev の受け口の目視。問題がなければ main へ。そのあと npm run check の全体の結果を確認する
2. [ ] .ai/docs/ideas.md の C の続き: cleanup への組み込み（変換前後の差分を、merge と同じ hunk の仕組みで採用/却下）。merge 側は完了（hunks.ts、decisions.ts、画面、テスト）。着手前に src/features/cleanup/CleanupTool.tsx と analyze.ts を読む
   - C の残り（V の品質項目）: README に設計メモ（なぜ useReducer と履歴の積み方にしたか）、操作GIF、アクセシビリティ確認（キーボード操作、フォーカス）
3. [ ] 開発ツールの更新（vitest 2→5、vite 5→8）。別ブランチで確認してから。vitest を上げたら @testing-library/jest-dom（8 は vitest 5 以上が前提）を足すか再検討する

## 5. 落とし穴（主要。全文は .ai/docs/pitfalls.md）

- ターミナルを開いたら最初に rf。~/Alfree で cat > src/... を貼ると別の場所にファイルができる
- @testing-library/jest-dom の最新版（8）は vitest 5 以上が前提で、vitest 2 とは npm install が ERESOLVE で失敗する。--force や --legacy-peer-deps は使わず、入れない（検証は toHaveProperty などで足りる）。画面のテストは、ファイル先頭に // @vitest-environment jsdom を書く（既定の環境は node のまま）
- 長いコマンドは1つずつ貼る。cat > の貼り付けは途中が抜けることがあるので、wc -l と npm run check で必ず確認する
- bridge（cli/bridge.ts）は任意コマンド実行の口にしない。許可は clone、ZIP 取得、check、sitemap だけで、引数は検証して配列で渡す。新しいコマンドも同じ方針
- page.evaluate に関数を渡すと __name エラーになる。評価コードは文字列で渡す
- vite.config.ts の server.watch.ignored（clone-out・sitemap-out・rfix-out）を外さない。出力先を増やしたらここと .gitignore に足す
- npm run dev を --host で外部に公開しない
- vercel.json の CSP は、index.html のインライン script（テーマ判定）の sha256 を script-src に入れている。この script を1文字でも変えるとハッシュが変わり、公開版が真っ白になる。変えたら npm run build のあと dist/index.html から再計算して vercel.json を更新する。CSP は dev・vite preview では効かない（本番のみ）
- api/ には Vercel の関数を置く（今は api/ph/[...path].ts だけ）。tsconfig.json の include に api を足してある。関数の本体は src/ の純粋関数（handler.ts）に分けてテストし、api/ のファイルは薄い受け口にする。npm run dev では関数は動かないので、vite.config.ts の phDev（cli/ph-dev.ts）が /api/ph/ を返す
- 辞書の文言に、説明用の {…} を書かない。messages.test.ts が差し込み部分（{n} など）として数え、日英の名前が合わず落ちる
- ESLint の no-control-regex: 制御文字を正規表現に書かず、文字コードで判定する関数にする（url.ts の isControl）
- cat > の貼り付けが途中で止まると、プロンプトが heredoc> のままになる。Ctrl+C で抜け、長いファイルは cat > と cat >> の2回に分ける。URL はターミナルではなくブラウザのアドレス欄に貼る
- npm run dev が古いまま複数残ることがある（5173〜5176 など）。lsof -nP -iTCP -sTCP:LISTEN | grep node で確認し、1つだけにする

## seccheck CLI

Webサイトの基本的なセキュリティ設定と、公開されている可能性のある機密ファイルを、通常の GET だけで調べる CLI。攻撃の試行はしない。脆弱性診断を代替するものではない。

### 実行方法

- npm run seccheck -- https://example.com/ --confirm
- npm run seccheck -- https://example.com/ --confirm --json
- npm run seccheck -- --help
- --confirm は通信を始めることの確認で、検査対象へのアクセス許可を意味しない

### 検査内容

- レスポンスヘッダー: Content-Security-Policy、Strict-Transport-Security（HTTPS のみ）、X-Content-Type-Options、Referrer-Policy、Permissions-Policy、X-Frame-Options または CSP の frame-ancestors
- HTML: target="_blank" の noopener 抜け、外部スクリプトの SRI 抜け、console.log の残り、テスト用URLの残り
- 機密ファイルの露出: /.git/HEAD、/.env、/wp-config.php.bak、/debug.log、/phpinfo.php（本文の特徴で判定し、内容は出力しない）
- robots.txt で禁止されていて検査しなかったページ・パスは robots-skipped（INFO）として出す

### 通信上の安全対策（src/features/seccheck/request.ts）

- HTTP / HTTPS 以外、URL 内のユーザー名・パスワードを拒否
- DNS の結果にプライベート・予約済みIPが1つでもあれば拒否。IPv4 は予約範囲を拒否。IPv6 は 2000::/3 だけを許可し、その中の予約範囲（2001::/23、2001:db8::/32、2002::/16、3fff::/20）を拒否
- 接続先は DNS で検証したアドレスに固定する（pinnedLookup）。Node 22 は接続時に lookup を { all: true } で呼ぶので、配列でも返す。2026-12-08 に修正（それまでは全サイトで Invalid IP address: undefined になっていた。通信をモックしたテストでは見つからず、request-lookup.test.ts に実際に接続するテストを足した）
- 別オリジンへのリダイレクトを拒否。ただし同じホスト名で http から https への切り替え（どちらも標準のポート）だけは許可し、以降は https のオリジンだけを許可する（isHttpsUpgrade）。リダイレクトは既定3回まで
- DNS 解決からレスポンス完了までを1つの期限（既定10秒）で打ち切る。レスポンスは既定1MBまで
- 通信オプション（timeoutMs、maxBytes、maxRedirects）は整数と範囲を検査する

### robots.txt（src/features/seccheck/robots.ts）

- User-agent: * のルールを使う。* のグループが複数あればまとめる
- RFC 9309 に合わせ、一致したルールのうち最も長いパターンを採用し、同じ長さなら Allow を優先する。* と末尾の $ に対応し、パス＋クエリで判定する
- 2xx はルールを適用、4xx は許可扱い、5xx・3xx・通信エラーは検査を中止する（終了コード2）
- check・sitemap・clone は、cli/robots.ts の loadRobots 経由で、同じ parseRobots（RFC 9309）で判定する（2026-12-08 に共通化）。取得できないとき（通信エラー・5xx）は、従来どおり許可扱い。seccheck だけが中止（終了コード2）にする。判定が disallow の先頭一致から、パス＋クエリの最長一致に変わったので、クエリ付き URL の扱いは実サイトで未確認

### 出力

- 結果の URL（対象URL、各指摘の URL、URL 形式の detail）から、クエリ・フラグメント・ユーザー名・パスワードを除く（maskUrl、sanitizeFindings）
- target="_blank" の指摘は、生のタグではなくリンク先 URL（クエリなし）だけを出す

### 終了コード

| コード | 意味                                          |
| ------ | --------------------------------------------- |
| 0      | ERROR の検出なし                              |
| 1      | ERROR の検出あり                              |
| 2      | 引数・通信・robots.txt の取得などの実行エラー |

### 確認状況（2026-12-08）

- example.com で実行し、ヘッダーの指摘（WARN 5・INFO 1）が出ることを確認
- localhost（プライベートIP）は robots.txt の取得の段階で拒否され、終了コード2で止まることを確認
- reflow の公開URL（https）で ERROR 0・WARN 4・INFO 1。公開版は存在しないパスにも HTML を返すことがあるが、/.env などの機密ファイルの誤検出は出ない。HSTS は Vercel が付けている
- http://reflow-ashen.vercel.app/ から始めても https に切り替わって検査が通り、https と同じ結果になる。対象URL は指定どおり、各指摘の URL は https
- www.example.com はリダイレクトせずにそのまま検査が通る
- JSON 出力（--json）でも、target と各指摘の url からクエリ・フラグメントが消える（リクエストにはクエリを付けて送る）
- reflow の公開URLに vercel.json のセキュリティヘッダー（CSP など）を適用後、ERROR 0・WARN 0・INFO 0（2026-12-08）。画面（Console に CSP 違反なし、テーマ切り替え、各ツール）も確認済み
- travelwest.jp で ERROR 0・WARN 77・INFO 2（2026-12-08）。機密ファイルの検出なし。target-blank-noopener が大半で、同じリンクが重複して出る
- 重複まとめ: groupSecFindings（src/features/seccheck/rules.ts）が、同じ (code, url, detail) の指摘を1件にして ×N で表示する。JSON の findings には count が付く。集計（ERROR・WARN・INFO）はまとめる前の件数のまま。travelwest.jp で79件が36件の表示になることを確認済み（2026-12-08）
- robots.txt で /domestic/air_test を禁止しているサイトで、禁止パスを直接指定すると robots-skipped（INFO）で出て終了コード 0。トップページの検査では禁止パスが対象に入らないので出ない
- IPv6: example.com（AAAA あり）への接続7回すべてが IPv6 アドレスだった（2026-12-08。net.Socket の connect を差し替えて remoteAddress を出して確認）。TLS 証明書の検証が IPv6 でも通ることまでは見ていないが、検査は最後まで通った。travelwest.jp も AAAA があり curl -6 で接続できる
- 未確認: 遅いサーバーでの実際のタイムアウト（モックのテストのみ）

### 注意事項

- 自分が管理するサイト、または許可を得たサイトにだけ使う
- robots.txt はアクセス制御の仕組みではない
- 「検出なし」は安全の保証ではない
