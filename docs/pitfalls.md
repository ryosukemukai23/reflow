# 落とし穴（全文）

詰まったときに読む。README には主要なものだけ残している。

## 5. 落とし穴

- ブラウザは他サイトのHTMLをCORSで読めない。外部URLの取得を Web UI に直接入れない。clone は CLI を dev サーバー経由で呼ぶ。
- Playwright / Puppeteer はブラウザ内で動かない。CLI 側に置く。
- 検査関数は inspect.page.js に1か所だけ定義し、iframe と Playwright が同じソースを評価する（import 禁止の自己完結関数）。
- Web UI の iframe 検証は sandbox でスクリプトを実行しない。外部CSS・JSは読み込まれない。
- cli/bridge.ts は任意コマンド実行の口にしない。許可は clone の実行、clone-out/<英数字> の ZIP 取得、check の実行、sitemap の実行だけ（ZIP の名前は /^\w[\w-]{0,39}$/ で検査し、.. や / は通さない）。引数は検証して spawn の配列で渡す（shell 不使用）。clone の保存先は clone-out/<英数字> に固定。check に画面から渡せる引数は url、pages（1〜20）、delay（3〜600秒）、links（0〜100）の4つだけで、widths と --test-host は渡せない（既定値）。sitemap に渡せる引数は url、pages（1〜200）、delay（3〜600秒）、base（http(s)）、compare の5つだけで、--out は渡せない（sitemap-out/ に固定）。実行の排他（running）は clone、check、sitemap で共有する。Host が localhost 以外、x-reflow ヘッダー無し、他Originは拒否。新しいコマンドを足すときも同じ方針にする。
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

