# 履歴（確認ログと引き継ぎログ）

必要なときだけ読む。README の §3・§6 から移した全文。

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
- sitemap の bridge と画面（f27d49c、978499e、157c0d7、fb36f9a、0b6a151）は2026-12-08に目視確認済み（RYOSUKE）: 日英の切り替えで結果が残りラベルだけ変わる。本番サイト（https://medibody.info/、3ページ）で既存 sitemap が見つかり、1ファイル・10URL・一致2件、追加候補1件（/hypoxic/）、上限による未確認8件が出る。test.medibody.info（3ページ、出力ドメイン指定）は noindex 3件で「載せる0」、robots.txt に足す1行が本番ドメインになる。npm run check 通過（11ファイル・78件）。未確認: 既存 sitemap がある場合の --base 付きの比較、.gz の sitemap。出力ドメイン欄の説明（パスは使われない）、比較の見出し、0件の「なし」表示は仕上げ済みで、目視確認済み（RYOSUKE）。
- CI は .github/workflows/ci.yml だけ（deploy なし。公開は Vercel）。539ccdb の実行は成功。Node.js 20 の非推奨警告のみ残っている。
- check の未確認: 接続エラーの再試行（1回再試行し、それでも接続できなければ warn）は、npm run check の通過のみで、実際の切断での動作は未確認。初回の実行では、profile/ と golf/ で ECONNRESET が起きたが、2回目は再現しなかった（原因は未確認）。リンク切れが 404 で出るケース、本番サイトでの誤検出の有無も未確認。
- rfix CLI の実機テストは未確認。
- npm audit は6件（moderate 3、high 1、critical 2）。すべて開発ツール（vitest、vite、esbuild、tinypool）の依存で、npm audit --omit=dev は0件。本番のコードには影響しない。直すには vitest 2→5、vite 5→8 のメジャー更新が要るため、今は見送り（2026-12-07 判断）。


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
