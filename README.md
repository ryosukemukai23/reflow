# Reflow

人間・全AI共通の引き継ぎ正本。毎回読むのはこのファイルだけ。詳細は必要なときだけ docs/ を読む。作業後は §3・§4 を更新して git commit する。

最終更新: 2026-12-08

## docs/ の使い分け

- docs/spec.md: 多言語対応のルール、構成、ツール別の仕様（cli/sitemap.ts の除外条件、clone の仕様など）。そのツールを触るとき
- docs/pitfalls.md: 落とし穴の全文。詰まったとき
- docs/ideas.md: 機能候補 A〜AD、優先一覧、実装可否の判定。次の機能を決めるとき
- docs/history.md: 実機確認のログと引き継ぎログ。経緯が不明なとき

## 0. 最初にやること

1. この README を読む
2. cd ~/Alfree/reflow（alias: rf）で git log --oneline -10 と git status --short を確認する
3. §4 の一番上から着手する
4. 経緯が不明なら RYOSUKE に聞く。推測で進めない

## 1. 前提

- Vite + React + TypeScript、サーバーレス。公開は Vercel（https://reflow-ashen.vercel.app/）。CI は .github/workflows/ci.yml のみ
- Web UI はブラウザ内で完結。他サイトの取得は CLI（Node）に任せ、dev のときだけ bridge 経由で画面から実行できる。公開版では手順のみ表示
- 日英対応が必須。文言は src/i18n/dict/<ツール>.ts の ja と en に同じキーで足す。ロジックに画面の文を書かない（キーかコードを返す）。詳細は docs/spec.md
- 配色は白黒 + RGB のみ。Bot検知回避・UA偽装・Cookie取得は実装しない。クライアント案件のコードは入れない
- 作業ルール: 確認済みと未確認を混ぜない。編集前に実ファイルを確認する。コマンドはコメントなしで1つずつ貼れる形にする。変更後は npm run check を通してから commit

## 2. コマンド

- 開発 npm run dev / 検査 npm run check / ビルド npm run build
- npm run clone -- <URL> [--out clone-out] [--pages 1] [--delay 5]（ページ数1〜20、間隔3秒以上）
- npm run sitecheck -- <URL> [--pages 5] [--delay 5] [--links 30] [--json]
- npm run sitemap -- <URL> [--pages 50] [--delay 3] [--base https://本番/] [--no-compare] [--json]（ページ数1〜200）
- npm run rfix -- <file.html または URL> --json
- 初回は npx playwright install chromium

## 3. 現状（2026-12-08）

ツール（src/features/<tool>、登録は src/app/tools.ts）:

- privacy: Privacy Scanner。完成、目視確認済み
- cleanup / resize / merge: 使い方の表示のみ確認。機能本体は未確認
- clone: CLI と画面（ZIP 保存まで）確認済み。未対応は srcset とインライン style の url()
- check: 公開前チェック。CLI・bridge・画面とも確認済み
- sitemap: CLI・既存 sitemap との比較・bridge・画面とも確認済み
- responsive-fix: 画面は削除。CLI の rfix は残す（実機テスト未確認）
- clone / check / sitemap: 公開版（bridge なし）の説明を、理由・手順1〜3・npm run dev のかんたんな方法に書き換え（公開版相当 npm run build && npx vite preview で ja の見た目を確認済み。英語表示は未確認）
- path-convert: T パス形式の一括変換を実装中。ブラウザ内でのHTML参照変換を想定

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
- TypeScript・ESLint・Vitest 全30ファイル、383テスト成功
- git diff --check 成功

path-convert の未完了作業:

- missingTarget 警告・解凍後サイズ上限の画面での動作確認（存在しない画像を参照する ZIP、トップフォルダ付き ZIP）

未確認:

- path-convert: 統合処理・画面動作は未確認
- sitemap: 既存 sitemap がある場合の --base 付きの比較、.gz の sitemap
- check: 実際の切断での再試行、本番サイトでの誤検出
- npm audit 6件は開発ツールのみ（--omit=dev は0件）。vitest・vite の更新は見送り中

## 4. 次にやること（上から順）

1. [ ] AB 公開前セキュリティチェックの設計・検討
2. [ ] sitemap の --render（JS 描画のサイト）は必要になってから
3. [ ] clone の改善: srcset、インライン style の url()
4. [ ] 開発ツールの更新（vitest 2→5、vite 5→8）。別ブランチで確認してから
5. [ ] GitHub Actions の Node.js 20 非推奨警告への対応

## 5. 落とし穴（主要6つ。全文は docs/pitfalls.md）

- ターミナルを開いたら最初に rf。~/Alfree で cat > src/... を貼ると別の場所にファイルができる
- 長いコマンドは1つずつ貼る。cat > の貼り付けは途中が抜けることがあるので、wc -l と npm run check で必ず確認する
- bridge（cli/bridge.ts）は任意コマンド実行の口にしない。許可は clone、ZIP 取得、check、sitemap だけで、引数は検証して配列で渡す。新しいコマンドも同じ方針
- page.evaluate に関数を渡すと __name エラーになる。評価コードは文字列で渡す
- vite.config.ts の server.watch.ignored（clone-out・sitemap-out・rfix-out）を外さない。出力先を増やしたらここと .gitignore に足す
- npm run dev を --host で外部に公開しない
