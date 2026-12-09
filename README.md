# Reflow

Web 制作の「地味に面倒な作業」を、ブラウザの中だけで片づけるツール集です。ファイルはサーバーに送らず、すべて手元のブラウザ内で処理します。

**公開版: https://reflow-ashen.vercel.app/**

日本語 / English の切り替え、ライト / ダークのテーマ切り替えに対応しています。

## ツール

| ツール          | 内容                                                                       |
| --------------- | -------------------------------------------------------------------------- |
| resize          | 画像のリサイズ                                                             |
| privacy         | HTML・ファイルに残った個人情報やメタデータの検出                           |
| cleanup         | コードの整形・不要部分の整理                                               |
| merge           | 2つのテキストの差分を「変更のまとまり」ごとに採用 / 却下。Undo / Redo 対応 |
| path-convert    | HTML・CSS・ZIP 内の参照パスを、相対 / ルート相対 / 絶対に一括変換          |
| tag-check       | 閉じ忘れ・入れ子の順番違いなど、HTML の閉じタグを行番号つきで検査          |
| comment-remove  | JS / TS / PHP / Python / Ruby / HTML / CSS などのコメント削除              |
| password-base64 | パスワード生成、Base64 変換（UTF-8、URL セーフ形式）                       |
| dummy-text      | 日本語・英語のダミー文章                                                   |
| dummy-image     | ダミー画像の保存、`img` タグ・URL の生成                                   |

手元（`npm run dev`）でだけ使えるツール: サイトの保存（clone）、公開前チェック（check）、sitemap の検査と比較、セキュリティ設定の簡易チェック（seccheck）。他サイトへ通信するため、公開版には出していません。

## 技術スタック

- React + TypeScript + Vite（サーバーレス構成）
- Vitest + Testing Library（単体テスト・画面テスト）
- ESLint + TypeScript によるチェック（`npm run check`）
- GitHub Actions（CI）、Vercel（公開）
- 一部のツールは Node（Playwright など）の CLI として動作

## 工夫した点

**状態管理と Undo / Redo（merge）**
差分を変更のまとまり（hunk）に分ける処理を純粋関数に切り出し、採用 / 却下の状態は reducer で管理しています。履歴を積む設計にして、Undo / Redo とキーボードショートカットに対応しました。ロジックと画面を分けているので、それぞれ単体でテストできます。

**入力を信用しない設計（セキュリティ）**

- 公開 URL で画像を返す `dummy-image` は、サイズ・文字数・色の形式を制限し、文字は必ずエスケープして SVG を返します
- 他サイトを調べる CLI（seccheck など）は、プライベート IP への接続の拒否、DNS 検証済みアドレスへの接続の固定、別オリジンへのリダイレクトの拒否、タイムアウトと取得サイズの上限を入れています
- robots.txt は RFC 9309 に沿って判定し、取得系の CLI で共通化しています
- 本番には CSP などのセキュリティヘッダーを設定しています

**ロジックと表示文言の分離（多言語）**
ロジックは画面の文を持たず、キーかコードを返します。文言は辞書（ja / en）に同じキーで持ち、辞書の整合性もテストで検査しています。

**パス変換の安全性（path-convert）**
ZIP を読み、HTML と CSS だけを書き換えます。参照先が ZIP にない場合の警告、解凍後サイズの上限、危険なパスや文字コードの警告を入れています。

## デザイン

- 配色は紺（#1B2A49）・グレージュ（#B5A999）・白。色は CSS 変数（`src/styles/tokens.css`）にまとめ、ライト / ダークは変数の差し替えだけで切り替えています
- 角丸・影・グラデーションは使わず、細い罫線と余白で区切っています
- 幅 769px 以上は左に縦のナビゲーション、768px 以下はハンバーガーメニューです。開閉の状態は `aria-expanded` で伝え、Esc・項目の選択・画面幅の拡大で閉じます
- 差分の追加と削除、エラーなど、意味を持つ色だけは、彩度を落とした緑と赤を残しています

## 動かし方

Node 22 以上が必要です。

```bash
git clone https://github.com/ryosukemukai23/reflow.git
cd reflow
npm install
npm run dev
```

```bash
npm run check   # 型・Lint・テスト
npm run build   # 本番ビルド
```

手元専用の CLI を使う場合は、初回に `npx playwright install chromium` を実行してください。

## 構成

```
src/
  app/        ツールの登録、レイアウト
  features/   ツールごとの実装（ロジック・画面・テスト）
  i18n/       日英の辞書
api/          Vercel の関数（ダミー画像）
cli/          手元専用の CLI
```

## 作者

向井 諒介（GitHub: [ryosukemukai23](https://github.com/ryosukemukai23)）

Web 開発者。WordPress サイト構築、静的サイトの SCSS 実装、React / Next.js での開発に取り組んでいます。このリポジトリは、日々の制作で感じた不便を自分で解消するために作り、同時に設計とテストの練習の場にしています。
