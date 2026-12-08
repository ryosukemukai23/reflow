# Reflow

人間・全AI共通の引き継ぎ正本です。作業終了時は §3「現状」・§4「次にやること」・§6「引き継ぎログ」を更新してください。終わった項目は追記せず削除し、常に最新だけを残します。

最終更新: 2026-12-08 / 更新者: Claude

## 0. 最初にやること

1. この README を全文読む
2. cd ~/Alfree/reflow && find src cli -maxdepth 3 | sort で実ファイルを確認し、README との差分があれば直す。git log --oneline -10 と git status --short で直近の変更と未コミットも確認する
3. §4「次にやること」の一番上から着手する
4. 経緯が不明なら RYOSUKE に聞く（推測で進めない）

引き継ぎ時の最初のメッセージ:

> reflow の続きをお願いします。README.md を全文読み、実ファイルとの差分を修正し、§4 の一番上から着手してください。作業後は README.md の §3・§4・§6 を更新し、git add -A && git commit -m "<内容>" まで行ってください。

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

## 3. 現状

- 2026-12-08: Privacy Scanner（src/features/privacy）を追加。検出と伏せ字・復元のロジックはテスト15件で確認済み。画面は目視確認済み（RYOSUKE、2026-12-08）。検出結果のチェックボックスが1行を占めて文字が次の行に回る崩れを、input に width: auto を付けて修正（eeb8c07、目視確認済み）。
- 2026-12-08: 日英切り替え（src/i18n）を全5ツール・メニュー名・使い方・共通UI（CodeBlock）・clone の入力エラー・resize のログに対応。npm run check 通過（8ファイル・47件）。英語表示は目視確認済み（RYOSUKE、2026-12-08）。英訳は Claude の訳なので、不自然なら src/i18n/dict/*.ts と usage.ts を直接直してよい。
- 2026-12-08: Responsive Fix の画面を削除（RYOSUKE 判断）。CLI の rfix と features/responsive-fix のロジックは残してある。
- 各ツールの上に「使い方」を表示（Usage.tsx、tools.ts）。
- clone: CLI で example.com と https://test.medibody.info/（9ページ・219アセット）を取得して確認済み。画面の「ローカルで実行」から1ページ・9ページの実行と [exit 0] まで確認済み。保存した9ページ同士のリンク（page_N.html）と、未保存ページの絶対URL化は、ブラウザで動作確認済み（RYOSUKE の目視）。
- clone の未対応: srcset、インライン style の url()。元のJSが残るサイトは、開いたときに表示が崩れることがある。画面からの ZIP ダウンロードは実装済みで、保存と中身を目視確認済み（RYOSUKE）。ZIP の上限は約300MB。
- vite.config.ts の server.watch.ignored で clone-out/・sitemap-out/・rfix-out/ を監視から外している（保存中にページがリロードされ、出力欄が消えるのを防ぐため）。この設定はいつからか vite.config.ts から無くなっていて、2026-12-08 に戻した（ce3f9f1）。dev 中に clone を実行しても画面の入力が残ることを確認済み（RYOSUKE）。lint も clone-out/ を対象外にしている。
- 画面の目視確認は、clone の動作と、cleanup・resize・merge の使い方の表示のみ。Privacy Scanner の日本語表示は確認済み（2026-12-08）。全ツールの英語表示も確認済み（2026-12-08）。cleanup・resize・merge の機能本体は未確認。
- check CLI は2026-12-08に実機確認済み。意図的に引っかかるHTML（noindex、テストURL2件、900px要素）で、noindex・test-url・横スクロール（375/768で検出、1280で非検出）が出ることを確認。example.com は指摘0件。test.medibody.info では noindex（X-Robots-Tag）が3ページで出た。
- check のメタ情報・alt 抜け（156a535、使い方の日英は c36105a）: npm run check 通過（9ファイル・60件）。意図的に引っかかるHTML（2ページ、title・description が同一、og:* なし、alt なし1枚と alt="" 1枚）で、og:title・og:description・og:image の欠落、title・description の重複（各2ページ）、alt 抜け各1件（alt="" は数えない）が出ることを CLI で確認。test.medibody.info（3ページ）では og:image の欠落だけが3ページで出た。ソースにも og:image は無い（curl で確認。og: は type・site_name・locale・title・description の5つだけ）ので、指摘は正しい。画面も目視確認済み（RYOSUKE、2026-12-08）: test.medibody.info（5ページ）で noindex 5件と /record/ の 404 が「重大」、og:image の欠落5件が「警告」に出て、日英を切り替えても結果が残りラベルだけ変わる。
- check の画面は2026-12-08に目視確認済み（RYOSUKE）。example.com は「指摘なし」。test.medibody.info（5ページ・リンク5件）は noindex 5件と、/record/ の 404（リンク切れ）1件が「重大」に出た。English に切り替えても結果が残り、ラベルだけ切り替わる。ftp://x で赤字のエラーが出て、同意があっても実行ボタンは押せない。同意を外すと押せない。
- 公開URL（https://reflow-ashen.vercel.app/）は2026-12-08に目視確認済み（RYOSUKE）: 日英の切り替え、全ツールの英語表示（Privacy Scanner、CSS Cleanup、Image Resize、Code Diff、Site Clone、Pre-launch Check）、Privacy Scanner の伏せ字とチェックボックス、#check で実行ボタンが出ず案内と手順だけが表示されること（日英）。
- sitemap CLI（740c1d2、75c7d30）は2026-12-08に実機確認済み。意図的に引っかかるHTML（localhost の6リンク）で、載せる2件（/ と a.html）、除外4件（クエリ付き、noindex、canonical が別URL、404）、別ホストのリンク1件、# 付きリンクを同じページとして扱うことを確認。test.medibody.info（5ページ）は全ページ noindex で「載せた0」になり、--base で robots-line.txt が本番ドメインになることを確認。npm run check 通過（10ファイル・71件）。bridge と画面は未着手。
- sitemap の既存 sitemap との比較（3317948）は2026-12-08に実機確認済み。localhost の fixture（robots.txt、sitemap index と子、リンクされていないページ、リダイレクトするフォルダ、別ホストの URL）で、--pages 10 では読んだ sitemap 2ファイル・URL 7件、一致3件、既存にあるが除外された3件（noindex、404、リダイレクト元）、追加候補1件（/sub/）、リンクされていない2件、別ホスト1件が出ることを確認。--pages 3 では「未確認（--pages の上限）」が3件出て、上限で止まる案内も出ることを確認（比較の5種類すべて確認）。npm run check 通過（10ファイル・74件）。未確認: --base を付けた比較、.gz の sitemap、実サイトでの比較。
- sitemap の bridge と画面（f27d49c、978499e、157c0d7、fb36f9a、0b6a151）は2026-12-08に目視確認済み（RYOSUKE）: 日英の切り替えで結果が残りラベルだけ変わる。本番サイト（https://medibody.info/、3ページ）で既存 sitemap が見つかり、1ファイル・10URL・一致2件、追加候補1件（/hypoxic/）、上限による未確認8件が出る。test.medibody.info（3ページ、出力ドメイン指定）は noindex 3件で「載せる0」、robots.txt に足す1行が本番ドメインになる。npm run check 通過（11ファイル・78件）。未確認: 既存 sitemap がある場合の --base 付きの比較、.gz の sitemap、比較の見出しの見た目（h3 が大きい）。
- CI は .github/workflows/ci.yml だけ（deploy なし。公開は Vercel）。539ccdb の実行は成功。Node.js 20 の非推奨警告のみ残っている。
- check の未確認: 接続エラーの再試行（1回再試行し、それでも接続できなければ warn）は、npm run check の通過のみで、実際の切断での動作は未確認。初回の実行では、profile/ と golf/ で ECONNRESET が起きたが、2回目は再現しなかった（原因は未確認）。リンク切れが 404 で出るケース、本番サイトでの誤検出の有無も未確認。
- rfix CLI の実機テストは未確認。
- npm audit は6件（moderate 3、high 1、critical 2）。すべて開発ツール（vitest、vite、esbuild、tinypool）の依存で、npm audit --omit=dev は0件。本番のコードには影響しない。直すには vitest 2→5、vite 5→8 のメジャー更新が要るため、今は見送り（2026-12-07 判断）。

## 4. 次にやること（上から順）

1. [ ] sitemap（R）の続き: 出力ドメイン欄にパスを入れても使われない点の扱い（文言か検査）、比較の見出しの見た目、0件の見出しの扱い。--render（JavaScript 描画のサイト）は必要になってから。AB セキュリティチェックは別に着手する。
2. [ ] clone の改善: srcset、インライン style の url()。
3. [ ] ZIP 読み込み（使い道は、responsive-fix の画面を消したため要再検討）。
4. [ ] 他の機能を bridge 経由で画面から実行できるようにするか判断する（追加するときは §5 の方針に従う）。
5. [ ] 開発ツールの更新を検討（vitest 2→5、vite 5→8。破壊的変更あり）。別ブランチで npm run check と npm run dev、clone の画面実行を確認してから入れる。npm audit fix --force は使わない。
6. [ ] GitHub Actions の Node.js 20 非推奨警告への対応（actions/checkout、actions/setup-node のバージョンを上げる。新しい版の存在は未確認なので、公式の最新版を確認してから）。

## 5. 落とし穴

- ブラウザは他サイトのHTMLをCORSで読めない。外部URLの取得を Web UI に直接入れない。clone は CLI を dev サーバー経由で呼ぶ。
- Playwright / Puppeteer はブラウザ内で動かない。CLI 側に置く。
- 検査関数は inspect.page.js に1か所だけ定義し、iframe と Playwright が同じソースを評価する（import 禁止の自己完結関数）。
- Web UI の iframe 検証は sandbox でスクリプトを実行しない。外部CSS・JSは読み込まれない。
- cli/bridge.ts は任意コマンド実行の口にしない。許可は clone の実行、clone-out/<英数字> の ZIP 取得、check の実行、sitemap の実行だけ（ZIP の名前は /^\w[\w-]{0,39}$/ で検査し、.. や / は通さない）。引数は検証して spawn の配列で渡す（shell 不使用）。clone の保存先は clone-out/<英数字> に固定。check に画面から渡せる引数は url、pages（1〜20）、delay（3〜600秒）、links（0〜100）の4つだけで、widths と --test-host は渡せない（既定値）。sitemap に渡せる引数は url、pages（1〜200）、delay（3〜600秒）、base（http(s)）、compare の5つだけで、--out は渡せない（sitemap-out/ に固定）。実行の排他（running）は clone と check で共有する。Host が localhost 以外、x-reflow ヘッダー無し、他Originは拒否。新しいコマンドを足すときも同じ方針にする。
- bridge は dev サーバー専用（apply: serve）。ビルド後・公開版（Vercel）には含まれない。公開版では実行ボタンが出ず、コマンドと手順だけが表示される。
- Vite が clone-out/ を監視すると、保存のたびにページがリロードされる。vite.config.ts の server.watch.ignored（clone-out・sitemap-out・rfix-out）を外さない。CLI の出力先を新しく作ったら、ここと .gitignore に足す。
- clone-out/ は ESLint の対象外にする（package.json の lint に --ignore-pattern 'clone-out/**'）。保存したサイトの minify 済み JS で数千件のエラーが出て npm run check が落ちた。
- 同じ保存名で clone を再実行すると、中身が上書きされる。残したいものは保存名を変えるか、先にコピーする。
- clone は1ページごとに十数秒かかり、2ページ目以降は間隔（既定5秒）も空ける。9ページで数分かかる。ログが (1/9) で止まって見えても実行中のことが多い。止めるときは画面の「停止」。裏に残ったら pkill -f cli/clone.ts と pkill -f chromium。
- dev を起動したまま別のターミナルで npm run dev を実行すると、5174 など別ポートで起動する。pkill -f vite で止めてから起動し直す。
- 長いコマンドは1行ずつ貼る。ターミナルの折り返しで2つのコマンドが連結され、保存先が clone-out/site-linkednpm になったことがある。
- ターミナルに cat > や python3 - を含む長いコマンドを貼ると、途中が抜けてファイルが作られないことがある。バッククォートを含むコードは特に切れやすい（heredoc> で待機したら Ctrl+C）。貼ったあとに ls と grep と npm run check で必ず確認する（clone.ts と command.test.ts がこれで一度抜けた）。
- page.evaluate に関数（特にアロー関数を含むもの）を渡すと、tsx（esbuild）が __name という補助コードを差し込み、ブラウザ側で ReferenceError: __name is not defined になる。cli/check.ts では、評価コードを文字列（INFO_SRC、WIDTH_SRC、META_SRC）で渡して避けた。rfix は inspect.page.js を文字列で渡している。
- Python の編集スクリプトで、TS の文字列に入る文言へ \" を書くと、書き込まれるのはただの " になり、TS の文字列が途中で閉じる（usage.ts で TS1005 が出た）。辞書や使い方の文言には " を使わない。
- zsh では grep の --include=*.ts がファイル名の展開と解釈されて失敗する。引用符で囲む。
- ターミナルのコマンドにコメント（#）を付けない（zsh で command not found: # になる）。
- README を触る前は git status --short で未コミットを確認する。壊れたら git restore README.md。
- VS Code で ~/Alfree 全体を開くとアプリが落ちることがある。案件ごとに code reflow のように開く。
- npm のコマンドは reflow フォルダの中で実行する（~/Alfree には package.json がない）。
- cat > src/... のコマンドも reflow フォルダの中で実行する。~/Alfree で貼ると ~/Alfree/src/ が別に作られ、App.tsx などの書き込みが失敗する（2026-12-08 に3回発生。mv で reflow に移した）。ターミナルを開き直したら、最初に rf（alias rf='cd ~/Alfree/reflow'。~/.zshrc に追加済み）。
- コミットの前に npm run check を通す。エディタで開いたファイルにターミナルの文字（npm run dev など）が混ざることがあり、cleanup.test.ts の import 行の先頭に混入して typecheck が落ちたことがある。
- npm run dev を --host で外部に公開しない。bridge は localhost 以外を拒否する作りで、開発サーバーの脆弱性（vite/esbuild）の前提も変わる。

## 機能候補：優先一覧（2026-12-07・見立てで、実測ではない）

詳細は、下の A〜AB を見る。3つのAI（Claude、Gemini、ChatGPT 系）と、判定基準（速度・正確さ・機密で AI に勝てるか）で絞った。

最初に作る（この順）:
1. Privacy Scanner（Z、AA。ブラウザ内。最優先）
2. J ヘルスチェック + AB セキュリティチェック（巡回結果を共有。R sitemap、メタ一覧、タグ抜けも同じ巡回で）
3. T パス形式の一括変換（AI との比較実験もする）
4. Data Cleaner（CSV。Z の csv-diff-align と統合）
5. Folder Analyzer（SHA-256 の重複検出）
6. project-vault（O と統合。T の公開ディレクトリ設定の保存先）

条件つき: A Tailwind 変換、S のうち WebP + srcset、encoding-lint、C/W 比較ビュー・プレビュー（E と W は統合）
後回し: PDF、Document Generator、B 部品一覧（規約確認が先）
見送り: I JS→TS、K jQuery、Q 3D化、media、git-release-note、portfolio-audit、Dependency Auditor、Build Log Analyzer

方針: 機能数より、3〜5個を作り込む（大量処理、差分確認、エラー理由の表示、元データを壊さない、再現性、テスト）。画面に「ブラウザ完結 / 手元でのみ」のバッジを出す。

## 機能候補（未着手・2026-12-07 時点）

- A. CSS/HTML → Tailwind 変換（小さな部品向け。構造セレクタ・擬似要素は手直しが残る）
- B. 部品一覧（カード、ボタン）。出典URL・取得日・ライセンスのメモ必須。取得間隔は3秒以上、robots.txt を守る
- C. ビフォー/アフター比較ビュー（cleanup、merge）
- D. ツール間の受け渡し（clone → fix → cleanup）
- E. レスポンシブ・プレビュー（375 / 768 / 1280px）
- F. clone 結果のプレビュー
- G. 進捗とキャンセル（Web Worker）
- H. 作業の自動保存・処理履歴（IndexedDB）
- I. JS → TypeScript 変換（見送り寄り）
- J. 公開前ヘルスチェック（Playwright。未着手・設計案のみ、動作は未確認）
  - チェック項目: リンク切れ、画像/CSS/JSの404、コンソールエラー、混在コンテンツ、alt 抜け
  - 公開前の事故: noindex の残り、title/description/OGP/favicon、robots.txt/sitemap.xml、テストURL（test.xxx.info、localhost）の残り、ダミーテキスト（lorem ipsum、ダミー、TODO）、フォーム送信先
  - 見た目: 375/768/1280px で横スクロール検出（scrollWidth > innerWidth）、はみ出し要素の一覧、スクリーンショット
  - 品質: axe-core でアクセシビリティ違反、重い画像の一覧
  - 実装方法: cli/check.ts を作り、clone と同じ形の引数（URL、--pages、--delay）で Playwright を動かす。結果は JSON と、画面で読める一覧（エラー/警告/情報）で出す
  - bridge: cmd=check を許可コマンドに追加し、引数は clone と同じく厳しく検査する。許可は clone、clone-out の ZIP 取得、check だけ（§5 の方針を守る）
  - 制約: Playwright は Node で動くため、Vercel 上の画面では実行できない。手元の npm run dev のときだけ実行ボタンを出し、Vercel では手順のみ表示する
  - 依存: playwright は devDependencies にし、本番ビルドに入れない。追加後は npm audit --omit=dev が0件のままか確認する。npm audit fix --force は使わない
  - 取得の手加減: --delay は3秒以上を維持し、robots.txt を守る。対象は自分の案件サイトに限る
  - 最初に作る範囲: (1) リンク切れ・読み込み失敗 (2) noindex とテストURLの残り (3) 横スクロール検出（3幅）
- K. vanilla JS → jQuery 変換（未着手・設計案のみ、動作は未確認）
  - 方式: acorn か @babel/parser で AST にし、対応表（querySelector→$、addEventListener→.on、classList→addClass 等）に当てはまる箇所だけ書き換える。当てはまらない箇所は元のまま残して一覧で出す
  - 難所: 要素と jQuery オブジェクトの型の違い、querySelectorAll の forEach→.each、アロー関数の this、async/await（残す）
  - WordPress 向け: 出力を (function($){ ... })(jQuery); で包む（noConflict 対応）
  - 逆方向（jQuery → vanilla JS）も、同じ対応表を逆に引いて作れる
- L. フォルダ一括変換（未着手・案のみ）: フォルダを読み込み、選んだルール（cleanup、Tailwind 変換、パス書き換え等）を全ファイルに適用し、差分を確認してから ZIP に出す。決まった手順を、同じ結果で、外に出さずに回すのが価値
- M. セクション・スクショ撮影（Playwright。未着手・案のみ）: URL・セレクタ・幅（375/768/1280）を指定し、locator.screenshot() で該当セクションを撮る。手元の bridge/CLI 限定。本番とテストの並べ比較にも使う。待ち時間と固定ヘッダーの写り込みに注意
- N. 全ページ一括検査（案のみ）: J のヘルスチェックを clone-out のフォルダ全体に適用する
- O. 修正ルールの保存（案のみ）: 案件ごとの置換ルール（テストURL→本番URL 等）を IndexedDB に保存して再利用する
- P. ファイルツリー表示と選択処理（案のみ）: フォルダを読み込み、ツリーで選んだファイルだけ処理する。差分は1件ずつ採用/却下できる
- 方針メモ: 自動化の価値は、AI にできない「再現性」「全件検査」「コードを外に出さない」「実際の描画結果の確認」。フォルダ修正は Claude Code 等の AI でも可能なので、手順が決まった繰り返し作業に絞る
- Q. 画像の3D化（未着手・案のみ、動作は未確認）
  - SVG（ロゴ・文字）: three.js の SVGLoader + ExtrudeGeometry で厚み・面取り・色を調整。GLB か three.js スニペットで書き出し。確実にできる
  - PNG ロゴ: 輪郭トレースで SVG 化してから同じ手順。単色の単純な形のみ
  - 写真: 本物の3Dは不可。疑似3D（深度推定でのパララックス、板を傾ける、シルエット押し出し）。見栄えは入力次第
  - 実装: ブラウザ内で完結。three.js はこのツールのページだけ遅延読み込みにして、他ツールのバンドルを増やさない
- R. sitemap.xml 自動作成（CLI、既存 sitemap との比較、bridge、画面は実装済み・2026-12-08。以下は当初の案）
  - 方式: URL を入れて、robots.txt と既存 sitemap（WordPress は /wp-sitemap.xml）を確認し、内部リンクをたどってページ一覧を作り、sitemap.xml と robots.txt 用の Sitemap 行を出力する
  - 除外: 404、別ドメインへのリダイレクト、noindex、canonical が別URL、# やクエリ違い、/wp-admin/ など
  - 実装: cli/sitemap.ts（clone の取得処理を流用）、bridge に cmd=sitemap を許可（引数は厳しく検査。許可は clone、ZIP 取得、check、sitemap だけ）。Vercel 上では実行できず、手順のみ表示
  - 取得の手加減: --delay は3秒以上、robots.txt を守る。ページ数の上限は clone（20）とは別に決める（例: 500）。対象は自分の案件サイトに限る
  - 注意: JS 描画のサイトは Playwright が要る。lastmod は既定で付けない。priority/changefreq は出さない。テスト環境を巡回した場合は、出力時に本番ドメインへ置換するオプションを付ける
  - J（公開前ヘルスチェック）と同じ巡回結果を使い、sitemap 生成と検査を1回の取得で出す
- S. 一括処理系の追加候補（未着手・案のみ）
  - 画像（Resize の延長）: WebP/AVIF 変換と容量差の一覧、srcset 用の複数サイズ書き出し（タグも出力）、目標容量への圧縮、EXIF 削除、ファイル名の一括変更、SVG 最適化。ブラウザ内（Canvas、createImageBitmap）で完結。AVIF は対応差に注意
  - HTML/CSS/JS: 未使用 CSS の検出（Cleanup の拡張）、minify と結合、パスの一括置換（テストURL→本番URL）、HTML の整形・検証（閉じ忘れ、重複 id、alt 抜け）、フォントのサブセット化（効果大・実装重め）
  - 公開前: OGP 画像の一括生成、favicon 一式の生成、リダイレクト表（.htaccess 等）の生成、全ページの title/description/h1 の一覧
  - 優先案: (1) WebP 変換 + srcset 書き出し (2) パスの一括置換 (3) メタ情報の一覧 (4) リダイレクト表
  - 価値の基準: ルールが決まっていて、対象が多く、結果が毎回同じ作業
- T. パス形式の一括変換（未着手・案のみ、動作は未確認）
  - 3種類: 相対（../assets/a.png）、ルート相対（/assets/a.png）、絶対URL（https://example.com/assets/a.png）から1つ選び、プロジェクト（フォルダ/ZIP）単位で全ファイルを書き換える。絶対を選ぶときはドメインを入力
  - 対象: HTML（href、src、srcset、poster、action、link、og:image）、CSS（url()、@import）。JS 内の文字列は既定で対象外（オプション）
  - 方式: フォルダ全体を読み込み、ファイルの位置から ../ の数を計算して変換。差分と件数を表示し、確認後に ZIP へ出力。clone の fixRef を土台にできる
  - 注意: 外部URL（CDN、Google Fonts）は変換しない。自分のドメインの絶対URLだけを対象にする。index.html の扱い（/about/ か /about/index.html か）を選べる。#、クエリは保つ。<base> タグを検出したら警告
  - 用途: テストURL→本番URLの置換（公開前の事故防止）、ドメイン変更、フォルダ移動。S の「パスの一括置換」は、この T に統合する
  - 精度を上げる入力（設計案）: 公開URL、ドキュメントルート（FTP上のパス。例 /public_html/）、サブディレクトリ（basePath。例 /blog/）、アップロード元フォルダ、index の扱い、追加の自ドメイン（www、旧テストURL）
  - 効果: ルート相対の / が指す場所が決まる。サブディレクトリ運用で basePath を補える。旧テストURLを自ドメインとして認識して置換漏れを減らせる。変換後に参照先ファイルの存在を確認し、無いパスを警告できる
  - 安全: FTP のパスワード・ID・ホストは入力させず、保存もしない（保存するのはURLとパスの文字列だけ）。設定はブラウザ内（IndexedDB）かローカルの設定ファイルに置き、Vercel には送らない。設定ファイルは .gitignore に入れる。入力欄に「パスワードは入力しないでください」と明記
  - 案件ごとの設定保存は O（修正ルールの保存）と共通の仕組みにする
- U. フロント以外の広がり（未着手・案のみ）
  - 納品・対応: 納品チェックリスト自動作成（J の結果から）、変更履歴レポート（前後ZIPの比較。Merge の diff を流用）、見積もり補助（ページ数・テンプレ数・フォーム数の集計）、全ページ3幅のスクショ資料（M の応用）
  - デザイン連携: Figma トークンと CSS 実値のずれ検出、デザイントークン抽出（色・フォント・余白の使用回数。Cleanup の解析を流用）、文字色と背景色のコントラスト検査
  - SEO・計測: 構造化データ（JSON-LD）の生成・検証、計測タグ（GA4、GTM、広告）の抜け検出、title/description の重複検出
  - WordPress: 読み込まれている CSS/JS の洗い出し、移行時の URL 置換（WP-CLI search-replace を案内。シリアライズ注意）、フォーム入力・送信の自動確認（Playwright）
  - 日々の作業: 案件の引き継ぎメモ生成、スニペット集（出典・ライセンスのメモ付き）
  - 優先案: (1) 変更履歴レポート (2) 納品チェックリスト (3) デザイントークン抽出 (4) 計測タグの抜け検出。いずれも Merge・Cleanup・J の延長で作れる
  - 方針: 手順が決まった繰り返し作業に絞る。機能を広げすぎると、依存更新と npm audit の保守負担が増える
- V. ポートフォリオ向けの強化（未着手・案のみ）
  - 目的: 面接で「設計の理由を説明できる」React の実装を見せる。機能数より、状態設計・型・テスト・性能の判断を重視
  - 機能案: 差分の採用/却下 + Undo/Redo（useReducer、履歴管理）、ファイルツリーの選択（再帰コンポーネント、親子のチェック連動）、プレビューの即時更新（useDeferredValue/デバウンス）、Web Worker + 進捗とキャンセル、IndexedDB のカスタムフック、ツール間の受け渡し（Context か軽量ストア）
  - 品質: React Testing Library で画面操作テストを数件、アクセシビリティ（キーボード操作、aria、フォーカス）、ErrorBoundary と読み込み/失敗表示、GitHub Actions で npm run check、README に設計メモ（なぜその設計にしたか）と操作GIF
  - 優先案: C（差分の採用/却下）を Undo/Redo つきで作り、コンポーネントテスト・CI・設計メモを足す
  - 注意: clone/bridge/Playwright は Node 中心で React の力が見えにくい。説明できる範囲だけ実装し、1〜2個を作り込む
- W. 画面プレビュー（未着手・案のみ、動作は未確認）
  - 方式: (1) iframe の srcDoc（最初はこれ） (2) Blob URL（複数ファイルのサイトを、パスを書き換えて表示。clone の fixRef とパス変換 T を流用） (3) Service Worker で仮想サーバー（重く、保守負担が大きいので後回し）
  - 機能: 幅の切り替え（375/768/1280px）、ビフォー/アフターの2画面並べ（スクロール同期）、差分の採用/却下を反映した HTML の即時表示、postMessage で iframe 内の要素クリックから差分・セレクタを強調、clone 結果のページめくり
  - 安全: sandbox を必ず付ける（既定は sandbox=""）。allow-scripts と allow-same-origin を同時に付けない。取得したコードの外部通信は CSP の meta で制限できる
  - 注意: JS 描画のサイトは取得した HTML だけでは正しく出ない。大きな HTML は再描画をデバウンスする。ブラウザ内の処理なので Vercel 上でも動く
  - 面接の材料: ref での iframe 操作、postMessage、状態から表示用 HTML を作る設計、sandbox の判断理由
- X. サードパーティで実現する候補（未着手・案のみ。名前・用途は記憶による。採用時に npm とライセンスを確認する）
  - Playwright + pixelmatch: 見た目の差分検出。変換前後（Tailwind 変換、cleanup、パス変換）の検証、本番/テストの比較。Node 側（bridge）で動かし、結果画像を React で並べて表示。最優先
  - axe-core: アクセシビリティ検査（J に追加）
  - Lighthouse / Unlighthouse: 性能・SEO・ベストプラクティス（J の品質項目を置き換え）
  - Satori + resvg: OGP 画像の一括生成
  - ブラウザ内（Vercel 上でも動く）: SVGO、jSquash（WebP/AVIF）、Monaco/CodeMirror（差分表示）、Prettier standalone、lightningcss WASM、PostCSS/acorn/Babel（AST 書き換え）、fflate
  - 重いもの: harfbuzzjs/subset-font（日本語フォントのサブセット）、Transformers.js（深度推定）、Tesseract.js（OCR）、Crawlee（巡回）、WebContainers（商用条件を確認）
  - 採用基準: Node 専用は devDependencies（npm audit --omit=dev を0件に保つ）。ブラウザ内は遅延読み込み。ライセンスは商用可（MIT、Apache-2.0 等）。npm audit fix --force は使わない
- Y. ダミー画像の作成とURL（未着手・案のみ、動作は未確認）
  - 作成: 幅・高さ・背景色・文字色・テキスト・形式（SVG/PNG/WebP）を指定。ブラウザ内で生成（SVG は文字列、PNG/WebP は Canvas の toBlob）。複数サイズの一括生成を ZIP で出力（dummy-600x400.png 形式）。srcset 用の同比率の複数サイズにも対応
  - URL の出し方: (1) 外部サービス形式（placehold.co 等）のURLと img タグを出す。手軽だが外部依存で、本番に残る事故に注意 (2) 画像ファイルを作り、相対パスの img タグを出す。パス形式は T で選べる。案件向きで最優先 (3) 自前のサーバーレス関数（api/ph/600x400.svg）で配信。公開URLで誰でも使える口になるため、サイズと文字数の上限を検査し、無料枠に注意。後回し
  - 連携: J（ヘルスチェック）に、ダミー画像サービスのドメイン（placehold.co 等）が本番に残っていないか検出する項目を足す
  - 注意: 日本語テキストは端末のフォントで描かれる。背景は単色/グラデーションのみ（他社の画像は使わない）
- Z. 他AI（Gemini）からの候補と判定（2026-12-07・見立てで、実測ではない。ライブラリは実在するが最新版は未確認）
  - 作る: pii-mask（メール・電話・住所・APIキー等の検出と伏せ字。ブラウザ内。AIに貼る前の安全装置。保証ではない旨を明記。最優先）、csv-diff-align（キー列基準の差分、文字コード・改行コードの統一。papaparse、encoding-japanese）、project-vault（案件ごとの設定保管。O と統合。IndexedDB、JSON バックアップ必須、データ削除ボタン）
  - 条件つき: encoding-lint（文字コード・BOM・不可視文字の検出を中心に。全角半角の自動書き換えはコードを壊しやすいので避ける。フォルダ読み込みならブラウザ内でも可）
  - 後回し: pdf-bundle（pdf-lib。機密性は妥当だが、既存ツールが多く主題から遠い）
  - 見送り寄り: media-trim（ffmpeg Wasm が重い。fluent-ffmpeg は保守状況を要確認）、git-release-note（要約は AI が得意）、portfolio-audit（質の評価は AI の領域）
  - 重複: css-var-audit は U のデザイントークン抽出に統合
  - 取り入れる指摘: reflow の核を一文で言えるようにする（ローカル完結で、再現性・速度・機密性を守る、案件の実務ツール）。画面に「ブラウザ完結 / 手元でのみ」のバッジを出す。「送らない＝安全」ではないので、限界の明記と削除ボタンを入れる
- AA. 他AI（ChatGPT 系）からの候補と判定（2026-12-07・見立てで、実測ではない。ライブラリは名前のみ確認、版とライセンスは未確認）
  - 一致（Gemini と共通）: Privacy Scanner（最優先）、Data Cleaner（CSV。Excel は ExcelJS が重いので後から）、Text Inspector（検出中心）、PDF Toolkit（後回し）、Media Converter（見送り寄り。FFmpeg.wasm が重い）、Worklog Tracker（project-vault と統合）
  - 新規: Folder Analyzer（容量、拡張子、SHA-256 の重複検出。ブラウザの File System Access API で作れる可能性あり、要確認。作る）、Document Generator（見積・請求の計算と出力。インボイス・端数処理が重く後回し）
  - 見送り: Dependency Auditor（npm audit と license-checker を包むだけ）、Build Log Analyzer（ログの貼り付けは AI が得意）
  - 反論: sitemap・スクショは単体ではなく J の一部にする（clone の巡回結果を共有できるのが価値）。フォルダ再編（tools/engines/workers）は、機能が増えて困ってからでよい。処理ロジックを画面から分ける方針は継続（core.ts、diff.ts と同じ）
  - 3つのAIを合わせた優先順: (1) Privacy Scanner (2) J ヘルスチェック (3) T パス形式の一括変換 (4) Data Cleaner (5) Folder Analyzer (6) project-vault
  - 取り入れる指摘: 機能数より、3〜5個を作り込む（大量処理、差分確認、エラー理由の表示、元データを壊さない、再現性、テスト）
- AB. 公開前セキュリティチェック（未着手・案のみ、動作は未確認）
  - 範囲: 受け身のチェックのみ（通常の GET で分かる設定ミスの検出）。攻撃の試行（SQLインジェクション、総当たり、脆弱性の悪用）は作らない。ハッキング可能かの判定ではなく、公開前に直す点の一覧
  - ヘッダー: CSP、HSTS、X-Frame-Options、X-Content-Type-Options、Referrer-Policy、Permissions-Policy の有無と弱さ。Server / X-Powered-By のバージョン露出
  - Cookie・通信: Secure/HttpOnly/SameSite、証明書の期限、http→https、混在コンテンツ
  - HTML: 外部スクリプトの SRI、target=_blank の rel=noopener、残った console.log・コメント・テストURL、JS/ソースマップ内の秘密情報（Privacy Scanner のルールを流用）
  - 露出: /.git/、/.env、wp-config.php.bak、debug.log、phpinfo.php、ディレクトリ一覧、.js.map
  - WordPress: /wp-json/wp/v2/users と ?author=1 のユーザー名露出、xmlrpc.php、readme.html のバージョン露出、?ver= から読める古いプラグイン・テーマの目安、wp-login.php
  - 出力: 重大/警告/情報に分け、修正例（.htaccess、Vercel の headers 設定など）を添える
  - 実装: 手元の Node（bridge か CLI、fetch）。ブラウザは CORS でヘッダーを読めない。Vercel 上では手順のみ表示。J と巡回結果を共有。間隔3秒以上、ページ数に上限
  - 守ること: 対象は自分が管理するサイト、または書面で許可を得たサイトのみ。画面に明記し、実行前に確認チェックを入れる。検出した秘密情報は伏せて表示。「問題なし」は安全の保証ではない旨を表示。外部診断サービスにURLを送る方式は避ける。ZAP/nuclei 等は組み込まず案内に留める

- AC. スマホ用 Mini DevTools（未着手・案のみ、動作は未確認）
  - 目的: スマホの Chrome では source を見られない・触れないので、スマホだけで HTML・CSS・JS を軽く確認・編集できるようにする。reflow をスマホで開いて使うため、Vercel 上で動く前提（bridge は dev 専用で使えない）
  - 機能: HTML/CSS 編集とライブプレビュー、JS 実行、Console（console.log とエラー表示）、DOM 構造の確認、要素をタップして選択、選択要素の色・余白の変更、CSS コピー、変更リセット。中優先: 画面幅の切り替え、localStorage の確認。低優先: Network
  - 実現方法の3案: (1) reflow 内で HTML/CSS/JS を貼って編集し、iframe でプレビュー。ブラウザ内で完結し、最初に作る (2) URL を入れて他サイトを取得して表示 (3) ブックマークレットや外部スクリプトで対象サイトの DOM を直接操作
  - 制約: ブラウザは他サイトのHTMLを CORS で読めず、別ドメインの iframe の DOM も触れない（Same-Origin Policy）。X-Frame-Options や CSP で iframe 表示を禁止するサイトもある。スマホ Chrome ではブックマークレットの操作性にも制限がある
  - (2) の注意: 取得を Vercel のサーバーレス関数で行うと、誰でも使える中継口になり、内部アドレスへの接続（SSRF）や乱用の恐れがある。§5 の「外部URLの取得を Web UI に直接入れない」方針と衝突するため、入れるなら許可リスト・サイズ上限・回数制限を先に決める。認証が必要なサイトや JS 描画のサイトは取得した HTML だけでは再現できない
  - 実装メモ: W（画面プレビュー）の iframe srcDoc を流用。sandbox は allow-scripts と allow-same-origin を同時に付けない。Console と要素選択は、srcDoc に差し込んだスクリプトから postMessage で親に送る。ブラウザ内の処理なので Vercel 上でも動く
  - 方向は決定（RYOSUKE、2026-12-08）: URL を入力して、そのサイトの HTML・CSS を取得し、スマホで確認・編集する形（上の3案の (2)）。あわせて Console で JavaScript を実行できるようにする。JS の実行は、取得した HTML を sandbox の iframe に組み直して、その中で行う（元サイトの DOM を直接操作するわけではない）。取得の経路（手元の bridge か Vercel の関数か）と制限（許可リスト、サイズ上限、回数制限）は、§5 の方針と上の SSRF の注意を踏まえて実装前に決める。Monaco Editor などのエディタは未決
  - 注意: モバイルUI（小さい画面でのコード編集、タップ操作）が主題になる。1ツールとして作り込むか、他ツールのビューとして足すかは、(1) を作ってから決める

- AD. Animation Extractor（未着手・案のみ、動作は未確認。2026-12-08 に他AIとの会話で出た案）
  - 目的: 参考サイトの URL か、HTML・CSS・JS の貼り付けから、実装されているアニメーションを検出し、ローカルで同じように動く再利用可能なテンプレート（HTML/CSS/JS、React + TS）にする
  - 検出対象: CSS の @keyframes・animation・transition、IntersectionObserver、GSAP・ScrollTrigger、SVG アニメーション、パララックス、スライダー
  - 入力: (A) コードの貼り付け。ブラウザ内で完結し、Vercel 上でも動く。最初に作る (B) URL を Playwright で開いて解析。手元の bridge/CLI 限定で、Vercel では手順のみ表示
  - 最初の範囲: CSS アニメーション（@keyframes、transition）の検出・抽出・プレビュー。JS 系（GSAP など）は検出して一覧に出すだけにする
  - 線引き: 他サイトのコード・画像・SVG をそのまま複製して配る道具にしない。出力は動きと値を一般的なパターンとして組み直したものにし、素材は含めない。B 部品一覧と同じく出典URL・取得日を記録する。GSAP などの外部ライブラリはライセンスを確認する
  - ポートフォリオとしての見立て（他AIの意見、未検証）: DOM・CSS 解析とコード生成を扱えるので説明材料になる。ただし、機能数より3〜5個を作り込む方針（V、優先一覧）は変えない
  - 優先度は未定。優先一覧には入れていない

## 実装可否の判定（2026-12-07・見立てで、実測ではない）

基準: AI が遅い（対象が多い、繰り返し）、不正確（ルールで正解が決まる、実測が要る）、機密（案件のコードを外に出せない）。

- 作る価値が高い: J ヘルスチェック、N 全ページ検査、T パス形式の一括変換、R sitemap、S 画像の一括処理、X Playwright + pixelmatch、M セクション・スクショ、L フォルダ一括変換、変更履歴レポート、メタ情報一覧・計測タグ抜け検出、フォントのサブセット化
- 条件つき（機械的な部分だけ道具にする）: A Tailwind 変換、K vanilla JS → jQuery、B 部品一覧、C/W 比較ビュー・プレビュー、Y ダミー画像
- 作らない（AI が向いている）: I JS → TypeScript、Q 写真の3D化、見積もり・引き継ぎメモの文章、JSON-LD の文面
- 別基準（使い勝手・ポートフォリオ）: D、E、F、G、H、O、P、V
- 確認: T で、30ファイル前後を AI に書き換えさせた結果（抜け・誤りの件数）と、ルールベースの結果を比べ、数字で記録する

## 6. 引き継ぎログ（直近のみ）

| 日付 | 担当AI | やったこと | 次の担当への申し送り |
| --- | --- | --- | --- |
| 2026-12-08 | Claude | sitemap の bridge（cmd=sitemap）と画面（SitemapTool.tsx、日英）を追加。引数の検査は command.ts（テスト4件）、--json に xml と robotsLine を追加。メニューに登録 | npm run check 通過（11ファイル・78件）。画面は目視確認済み（本番と test）。未確認は既存 sitemap がある場合の --base 付きの比較と .gz。次は §4 の1番 |
| 2026-12-08 | Claude | sitemap CLI に既存 sitemap との比較を追加（robots.txt の Sitemap 行、/sitemap.xml、/sitemap_index.xml、/wp-sitemap.xml、index の子、.gz）。比較は5種類（除外された、追加候補、リンクされていない、未確認、別ホスト）。除外の理由に redirect（リダイレクト元）を足し、--no-compare を追加。rules.ts に純粋関数とテスト3件を追加 | npm run check 通過（10ファイル・74件）。fixture で5種類すべて実機確認済み。未確認は --base 付きの比較、.gz、実サイト。bridge と画面は未着手。次は §4 の1番 |
| 2026-12-08 | Claude | sitemap の CLI（cli/sitemap.ts、npm run sitemap）と判定の純粋関数（src/features/sitemap/rules.ts、テスト11件）を追加。vite.config.ts の監視の除外（clone-out・sitemap-out・rfix-out）を戻した。README に Mini DevTools の方向と Animation Extractor の案（AD）を追加 | npm run check 通過（10ファイル・71件）。fixture と test.medibody.info で実機確認済み。bridge と画面、既存 sitemap との比較は未着手。次は §4 の1番 |
| 2026-12-08 | Claude | check に bridge（cmd=check）と画面（CheckTool.tsx、日英）を追加。メタ情報（title・description・OGP の欠落、ページ間の重複）と alt 抜けの検出を追加（metaFindings、duplicateMeta、META_SRC）。GitHub Pages のデプロイを外し CI だけにした（ci.yml） | npm run check 通過（9ファイル・60件）。CI は 539ccdb で成功。check の画面（従来の項目）は目視確認済み。メタ情報の画面表示と og:image のソース確認は済み（RYOSUKE）。公開URLも全項目を目視確認済み（RYOSUKE）。43c5a57 の CI は成功。Privacy Scanner のチェックボックスの崩れを修正（eeb8c07）。次は §4 の1番 |
| 2026-12-08 | Claude | J ヘルスチェックの最初の範囲を CLI で実装（cli/check.ts、cli/robots.ts、src/features/check/rules.ts とテスト10件）。評価コードを文字列で渡して __name エラーを回避。接続エラーは1回再試行し、確定しない失敗は warn にした | npm run check 通過（9ファイル・57件）。意図的に引っかかるHTMLで実機確認済み。再試行の実効性は未確認。bridge と画面は未着手。次は §4 の2番 |
| 2026-12-08 | Claude | cleanup・resize・merge・clone、共通UI、メニュー名、使い方を日英対応にした（src/i18n/dict/ に分割、usage.ts に統一して src/app/usage.ts を削除）。formatSize に locale を渡す。validateClone はエラーキーを返し、resize の例外はコードにした | npm run check 通過（8ファイル・47件）。英語表示は目視確認済み（RYOSUKE）。push 済み。公開URLでの確認は未記録。次は §4 の1番 |
| 2026-12-08 | Claude | Privacy Scanner（検出・伏せ字・復元、日英）と src/i18n を追加。Responsive Fix の画面と、画面専用だった sample.ts・scan.ts を削除（CLI の rfix は残す）。優先一覧の1番に着手 | Privacy Scanner の画面は目視確認済み（RYOSUKE）。push 済み（90c3785）。公開URLでの確認は未記録 |
| 2026-12-07 | Claude | archiver を packer に置き換え（pack.ts + テスト + UI + ZIP出力 + フォルダD&D）。clone CLI、Site Clone 画面、dev 用の橋渡し（cli/bridge.ts）を追加。clone のリンク書き換え（fixRef）を追加。vite.config.ts と lint から clone-out を除外。README を引き継ぎ形式に再構成 | npm run check 通過（5ファイル・26件）。clone は test.medibody.info で9ページ取得、画面実行、ページ間リンクまで確認済み。packer は削除済み。使い方の表示は5ツールとも確認済み。次は §4 の1番 |
| 2026-12-07 | Claude | clone の結果を画面から ZIP でダウンロードできるようにした（bridge に GET /__reflow/zip、CloneTool にボタン）。使い方の説明に1行追加 | ZIP のダウンロードは目視確認済み（RYOSUKE）。次は §4 の1番 |
| 2026-12-07 | Claude | GitHub（https://github.com/ryosukemukai23/reflow）に push、Vercel にデプロイ（Vite、npm run build、dist）。REPO とセットアップ手順を実URLに更新 | デプロイ先: https://reflow-ashen.vercel.app。git push で自動再デプロイ。npm run build は手元で通過済み。公開URLでの画面確認（5ツール、#clone にボタンが出ないこと）は未記録 |
