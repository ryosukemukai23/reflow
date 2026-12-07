# Reflow

各画面幅でレイアウト崩れを検出し、CSSを生成して再検証するツール。サーバーレスのWeb UI（React + TypeScript）と、実ブラウザ検証用CLI（Playwright）の2系統。

## 機能

| ツール             | 内容                                                                                                                         |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Responsive Fix     | 5幅で横スクロール・はみ出し要素・小さい文字/タップ領域を検出 → CSS生成 → 再検証（最大3回）、修正前後プレビュー、git diff表示 |
| CSS クリーンアップ | HTML/JSで使われていないセレクタ・画像・JSファイルを検出。`@media` を保持したまま整形、SCSS（`@use`）へ分割しZIP出力          |
| 画像リサイズ       | フォルダ/複数画像を一括リサイズ・形式変換してZIP出力（ブラウザ内完結）                                                       |
| コード差分         | 行単位LCS差分                                                                                                                |
| Site Archiver      | 自分のサイトを低速保存するPuppeteerスクリプトを生成                                                                          |

## セットアップ

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # typecheck + lint + test
npm run build      # dist/ (GitHub Pagesは .github/workflows/pages.yml で自動デプロイ)
```

`src/app/App.tsx` の `REPO` を自分のURLに変更する。

## ディレクトリ

```
src/
  app/          シェル・ツール登録(tools.ts)・テーマ
  components/   共通UI
  lib/          download / dropzone / format
  styles/       tokens.css(白黒+RGB・ダーク) / app.css
  features/<tool>/  ロジック(純粋関数+テスト) と *Tool.tsx
cli/rfix.ts     CLI。検出・修正ロジックは features/responsive-fix を共有
```

- ロジックはUIから分離した純粋関数にし、`*.test.ts` で検証する。
- 検査関数は `inspect.page.js` に1か所だけ定義。ブラウザ(iframe)とPlaywrightが同じソースを評価する（import禁止の自己完結関数）。
- ツール追加: `features/<name>/` を作り、`app/tools.ts` に1行足す（遅延ロード）。

## CLI

```bash
npx playwright install chromium
npm run rfix -- <file.html|URL> [--widths 1440,1024,768,480,375] [--out rfix-out] [--rounds 3] [--screens] [--write] [--json]
```

| オプション  | 内容                                                                                  |
| ----------- | ------------------------------------------------------------------------------------- |
| `--write`   | ローカルHTMLに viewport meta と `<style id="rfix">` を書き込む（`<file>.bak` を作成） |
| `--json`    | 標準出力にJSONのみ出す                                                                |
| `--screens` | `rfix-out/before-<w>.png` / `after-<w>.png` を保存                                    |

終了コード: `0` 問題なし/修正完了、`1` 問題が残った、`2` 実行エラー。出力: `rfix-out/fix.css`, `rfix-out/report.json`。

## AIエージェント向け手順

1. `npm install && npx playwright install chromium`
2. `npm run rfix -- <対象.html> --json` を実行し、結果JSONを読む
3. `issuesAfter` が 0 なら `--write` 付きで再実行して適用
4. `issuesAfter` > 0 なら `remaining[幅].overflowing[]`（`s`=CSSセレクタ、`kind`=media/table/flex/box）を見て対象のCSSを直接修正し、手順2へ
5. デザインは変更しない。最大3往復で終了し、残件を報告

JSONの主なキー: `issuesBefore` `issuesAfter` `viewportMetaMissing` `steps[{round,before,after}]` `remaining{幅:{horizontalScroll,overflowing[]}}` `written`

## 制限

- Web UIは `<style>` 内CSSのみ評価（外部リソース不可）。実サイトはCLI。
- ルールベース。生成CSSは必ず目視確認する。
- Site Archiver はHTMLのみ保存。Bot検知回避・Cookie取得・UA偽装は含まない。権限のあるサイトにだけ使うこと。
