# 機能候補と優先一覧

次の機能を決めるときだけ読む。

reflow の目的の一つは、転職の面接で見せるポートフォリオ（2026-12-08）。公開URLで動かして見せられるブラウザ内ツールを優先する。Web で実行できないもの（Playwright・CLI・bridge が必須）は作らない・載せない（2026-12-08）。

## 機能候補：優先一覧（2026-12-07・見立てで、実測ではない）

詳細は、下の A〜AD を見る。3つのAI（Claude、Gemini、ChatGPT 系）と、判定基準（速度・正確さ・機密で AI に勝てるか）で絞った。

最初に作る（この順）:
1. Privacy Scanner（Z、AA。ブラウザ内。最優先）← 完成
3. T パス形式の一括変換（AI との比較実験もする）← 実装済み・画面確認済み（比較実験の記録は無い）
4. Data Cleaner（CSV。Z の csv-diff-align と統合）
5. Folder Analyzer（SHA-256 の重複検出）
6. project-vault（O と統合。T の公開ディレクトリ設定の保存先）

次に作る（2026-12-08 決定）: C（cleanup・merge の差分の採用/却下 + Undo/Redo。V の優先案）。4〜6 は、必要になってから判断する。

条件つき: S のうち WebP + srcset、encoding-lint、C/W 比較ビュー・プレビュー（E と W は統合）
後回し: PDF、Document Generator
見送り: A Tailwind 変換、I JS→TS、K jQuery、Q 3D化、media、git-release-note、portfolio-audit、Dependency Auditor、Build Log Analyzer

方針: 機能数より、3〜5個を作り込む（大量処理、差分確認、エラー理由の表示、元データを壊さない、再現性、テスト）。

## 機能候補（未着手・2026-12-07 時点）

- A. CSS/HTML → Tailwind 変換（見送り・2026-12-08。AI でできるため。以下は当初の案: 小さな部品向け。構造セレクタ・擬似要素は手直しが残る）
- C. ビフォー/アフター比較ビュー（cleanup、merge）【次に作る・2026-12-08 決定。差分の採用/却下 + Undo/Redo。V の優先案と同じ】
- D. ツール間の受け渡し（clone → fix → cleanup）
- E. レスポンシブ・プレビュー（375 / 768 / 1280px）
- F. clone 結果のプレビュー
- G. 進捗とキャンセル（Web Worker）
- H. 作業の自動保存・処理履歴（IndexedDB）
- I. JS → TypeScript 変換（見送り寄り）
- K. vanilla JS → jQuery 変換（未着手・設計案のみ、動作は未確認）
  - 方式: acorn か @babel/parser で AST にし、対応表（querySelector→$、addEventListener→.on、classList→addClass 等）に当てはまる箇所だけ書き換える。当てはまらない箇所は元のまま残して一覧で出す
  - 難所: 要素と jQuery オブジェクトの型の違い、querySelectorAll の forEach→.each、アロー関数の this、async/await（残す）
  - WordPress 向け: 出力を (function($){ ... })(jQuery); で包む（noConflict 対応）
  - 逆方向（jQuery → vanilla JS）も、同じ対応表を逆に引いて作れる
- L. フォルダ一括変換（未着手・案のみ）: フォルダを読み込み、選んだルール（cleanup、Tailwind 変換、パス書き換え等）を全ファイルに適用し、差分を確認してから ZIP に出す。決まった手順を、同じ結果で、外に出さずに回すのが価値
- O. 修正ルールの保存（案のみ）: 案件ごとの置換ルール（テストURL→本番URL 等）を IndexedDB に保存して再利用する
- P. ファイルツリー表示と選択処理（案のみ）: フォルダを読み込み、ツリーで選んだファイルだけ処理する。差分は1件ずつ採用/却下できる
- 方針メモ: 自動化の価値は、AI にできない「再現性」「全件検査」「コードを外に出さない」「実際の描画結果の確認」。フォルダ修正は Claude Code 等の AI でも可能なので、手順が決まった繰り返し作業に絞る
- Q. 画像の3D化（見送り・2026-12-08。AI が向いている領域で、reflow の主題（案件の実務ツール）から外れるため。以下は当初の案）
  - SVG（ロゴ・文字）: three.js の SVGLoader + ExtrudeGeometry で厚み・面取り・色を調整。GLB か three.js スニペットで書き出し。確実にできる
  - PNG ロゴ: 輪郭トレースで SVG 化してから同じ手順。単色の単純な形のみ
  - 写真: 本物の3Dは不可。疑似3D（深度推定でのパララックス、板を傾ける、シルエット押し出し）。見栄えは入力次第
  - 実装: ブラウザ内で完結。three.js はこのツールのページだけ遅延読み込みにして、他ツールのバンドルを増やさない
- S. 一括処理系の追加候補（未着手・案のみ）
  - 画像（Resize の延長）: WebP/AVIF 変換と容量差の一覧、srcset 用の複数サイズ書き出し（タグも出力）、目標容量への圧縮、EXIF 削除、ファイル名の一括変更、SVG 最適化。ブラウザ内（Canvas、createImageBitmap）で完結。AVIF は対応差に注意
  - HTML/CSS/JS: 未使用 CSS の検出（Cleanup の拡張）、minify と結合、パスの一括置換（テストURL→本番URL）、HTML の整形・検証（閉じ忘れ、重複 id、alt 抜け）、フォントのサブセット化（効果大・実装重め）
  - 公開前: OGP 画像の一括生成、favicon 一式の生成、リダイレクト表（.htaccess 等）の生成、全ページの title/description/h1 の一覧
  - 優先案: (1) WebP 変換 + srcset 書き出し (2) パスの一括置換 (3) メタ情報の一覧 (4) リダイレクト表
  - 価値の基準: ルールが決まっていて、対象が多く、結果が毎回同じ作業
- T. パス形式の一括変換（実装済み・画面確認済み。以下は当初の案。AI との比較実験の記録は無い）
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
  - 納品・対応: 変更履歴レポート（前後ZIPの比較。Merge の diff を流用）、見積もり補助（ページ数・テンプレ数・フォーム数の集計）
  - デザイン連携: Figma トークンと CSS 実値のずれ検出、デザイントークン抽出（色・フォント・余白の使用回数。Cleanup の解析を流用）、文字色と背景色のコントラスト検査
  - SEO・計測: 構造化データ（JSON-LD）の生成・検証、計測タグ（GA4、GTM、広告）の抜け検出、title/description の重複検出
  - WordPress: 読み込まれている CSS/JS の洗い出し、移行時の URL 置換（WP-CLI search-replace を案内。シリアライズ注意）
  - 日々の作業: 案件の引き継ぎメモ生成、スニペット集（出典・ライセンスのメモ付き）
  - 優先案: (1) 変更履歴レポート (2) デザイントークン抽出。いずれも Merge・Cleanup の延長で作れる
  - 方針: 手順が決まった繰り返し作業に絞る。機能を広げすぎると、依存更新と npm audit の保守負担が増える
- V. ポートフォリオ向けの強化（未着手・案のみ）
  - 目的: 面接で「設計の理由を説明できる」React の実装を見せる。機能数より、状態設計・型・テスト・性能の判断を重視
  - 機能案: 差分の採用/却下 + Undo/Redo（useReducer、履歴管理）、ファイルツリーの選択（再帰コンポーネント、親子のチェック連動）、プレビューの即時更新（useDeferredValue/デバウンス）、Web Worker + 進捗とキャンセル、IndexedDB のカスタムフック、ツール間の受け渡し（Context か軽量ストア）
  - 品質: React Testing Library で画面操作テストを数件、アクセシビリティ（キーボード操作、aria、フォーカス）、ErrorBoundary と読み込み/失敗表示、GitHub Actions で npm run check、README に設計メモ（なぜその設計にしたか）と操作GIF
  - 優先案: C（差分の採用/却下）を Undo/Redo つきで作り、コンポーネントテスト・CI・設計メモを足す
- W. 画面プレビュー（未着手・案のみ、動作は未確認）
  - 方式: (1) iframe の srcDoc（最初はこれ） (2) Blob URL（複数ファイルのサイトを、パスを書き換えて表示。clone の fixRef とパス変換 T を流用） (3) Service Worker で仮想サーバー（重く、保守負担が大きいので後回し）
  - 機能: 幅の切り替え（375/768/1280px）、ビフォー/アフターの2画面並べ（スクロール同期）、差分の採用/却下を反映した HTML の即時表示、postMessage で iframe 内の要素クリックから差分・セレクタを強調、clone 結果のページめくり
  - 安全: sandbox を必ず付ける（既定は sandbox=""）。allow-scripts と allow-same-origin を同時に付けない。取得したコードの外部通信は CSP の meta で制限できる
  - 注意: JS 描画のサイトは取得した HTML だけでは正しく出ない。大きな HTML は再描画をデバウンスする。ブラウザ内の処理なので Vercel 上でも動く
  - 面接の材料: ref での iframe 操作、postMessage、状態から表示用 HTML を作る設計、sandbox の判断理由
- X. サードパーティで実現する候補（未着手・案のみ。名前・用途は記憶による。採用時に npm とライセンスを確認する）
  - pixelmatch（ブラウザ内。画像2枚をアップロードして差分表示）: 変換前後の見た目の差分検出。
  - Satori + resvg: OGP 画像の一括生成
  - ブラウザ内（Vercel 上でも動く）: SVGO、jSquash（WebP/AVIF）、Monaco/CodeMirror（差分表示）、Prettier standalone、lightningcss WASM、PostCSS/acorn/Babel（AST 書き換え）、fflate
  - 重いもの: harfbuzzjs/subset-font（日本語フォントのサブセット）、Transformers.js（深度推定）、Tesseract.js（OCR）、WebContainers（商用条件を確認）
  - 採用基準: Node 専用は devDependencies（npm audit --omit=dev を0件に保つ）。ブラウザ内は遅延読み込み。ライセンスは商用可（MIT、Apache-2.0 等）。npm audit fix --force は使わない
- Y. ダミー画像の作成とURL（未着手・案のみ、動作は未確認）
  - 作成: 幅・高さ・背景色・文字色・テキスト・形式（SVG/PNG/WebP）を指定。ブラウザ内で生成（SVG は文字列、PNG/WebP は Canvas の toBlob）。複数サイズの一括生成を ZIP で出力（dummy-600x400.png 形式）。srcset 用の同比率の複数サイズにも対応
  - URL の出し方: (1) 外部サービス形式（placehold.co 等）のURLと img タグを出す。手軽だが外部依存で、本番に残る事故に注意 (2) 画像ファイルを作り、相対パスの img タグを出す。パス形式は T で選べる。案件向きで最優先 (3) 自前のサーバーレス関数（api/ph/600x400.svg）で配信。公開URLで誰でも使える口になるため、サイズと文字数の上限を検査し、無料枠に注意。後回し
  - 注意: 日本語テキストは端末のフォントで描かれる。背景は単色/グラデーションのみ（他社の画像は使わない）
- Z. 他AI（Gemini）からの候補と判定（2026-12-07・見立てで、実測ではない。ライブラリは実在するが最新版は未確認）
  - 作る: pii-mask（メール・電話・住所・APIキー等の検出と伏せ字。ブラウザ内。AIに貼る前の安全装置。保証ではない旨を明記。最優先）、csv-diff-align（キー列基準の差分、文字コード・改行コードの統一。papaparse、encoding-japanese）、project-vault（案件ごとの設定保管。O と統合。IndexedDB、JSON バックアップ必須、データ削除ボタン）
  - 条件つき: encoding-lint（文字コード・BOM・不可視文字の検出を中心に。全角半角の自動書き換えはコードを壊しやすいので避ける。フォルダ読み込みならブラウザ内でも可）
  - 後回し: pdf-bundle（pdf-lib。機密性は妥当だが、既存ツールが多く主題から遠い）
  - 見送り寄り: media-trim（ffmpeg Wasm が重い。fluent-ffmpeg は保守状況を要確認）、git-release-note（要約は AI が得意）、portfolio-audit（質の評価は AI の領域）
  - 重複: css-var-audit は U のデザイントークン抽出に統合
  - 取り入れる指摘: reflow の核を一文で言えるようにする（ローカル完結で、再現性・速度・機密性を守る、案件の実務ツール）。「送らない＝安全」ではないので、限界の明記と削除ボタンを入れる
- AA. 他AI（ChatGPT 系）からの候補と判定（2026-12-07・見立てで、実測ではない。ライブラリは名前のみ確認、版とライセンスは未確認）
  - 一致（Gemini と共通）: Privacy Scanner（最優先）、Data Cleaner（CSV。Excel は ExcelJS が重いので後から）、Text Inspector（検出中心）、PDF Toolkit（後回し）、Media Converter（見送り寄り。FFmpeg.wasm が重い）、Worklog Tracker（project-vault と統合）
  - 新規: Folder Analyzer（容量、拡張子、SHA-256 の重複検出。ブラウザの File System Access API で作れる可能性あり、要確認。作る）、Document Generator（見積・請求の計算と出力。インボイス・端数処理が重く後回し）
  - 見送り: Dependency Auditor（npm audit と license-checker を包むだけ）、Build Log Analyzer（ログの貼り付けは AI が得意）
  - 反論: フォルダ再編（tools/engines/workers）は、機能が増えて困ってからでよい。処理ロジックを画面から分ける方針は継続（core.ts、diff.ts と同じ）
  - 3つのAIを合わせた優先順: (1) Privacy Scanner (2) T パス形式の一括変換 (3) Data Cleaner (4) Folder Analyzer (5) project-vault
  - 取り入れる指摘: 機能数より、3〜5個を作り込む（大量処理、差分確認、エラー理由の表示、元データを壊さない、再現性、テスト）

- AC. スマホ用 Mini DevTools（見送り・2026-12-08。既存の Eruda（ブックマークレット、Firefox Android の拡張）で足りるため。URL 取得を作るなら、許可リスト・サイズ上限・回数制限の設計が先に要る。必要になったら (1) の貼り付け編集 + iframe プレビューから）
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
  - 入力: (A) コードの貼り付け。ブラウザ内で完結し、Vercel 上でも動く。最初に作る
  - 最初の範囲: CSS アニメーション（@keyframes、transition）の検出・抽出・プレビュー。JS 系（GSAP など）は検出して一覧に出すだけにする
  - 線引き: 他サイトのコード・画像・SVG をそのまま複製して配る道具にしない。出力は動きと値を一般的なパターンとして組み直したものにし、素材は含めない。出典URL・取得日を記録する。GSAP などの外部ライブラリはライセンスを確認する
  - ポートフォリオとしての見立て（他AIの意見、未検証）: DOM・CSS 解析とコード生成を扱えるので説明材料になる。ただし、機能数より3〜5個を作り込む方針（V、優先一覧）は変えない
  - 優先度は未定。優先一覧には入れていない

## 実装可否の判定（2026-12-07・見立てで、実測ではない）

基準: AI が遅い（対象が多い、繰り返し）、不正確（ルールで正解が決まる、実測が要る）、機密（案件のコードを外に出せない）。

- 作る価値が高い: T パス形式の一括変換、S 画像の一括処理、X pixelmatch、L フォルダ一括変換、変更履歴レポート、フォントのサブセット化
- 条件つき（機械的な部分だけ道具にする）: K vanilla JS → jQuery、C/W 比較ビュー・プレビュー、Y ダミー画像
- 作らない（AI が向いている）: A Tailwind 変換、I JS → TypeScript、Q 写真の3D化、見積もり・引き継ぎメモの文章、JSON-LD の文面
- 別基準（使い勝手・ポートフォリオ）: D、E、F、G、H、O、P、V
- 確認: T で、30ファイル前後を AI に書き換えさせた結果（抜け・誤りの件数）と、ルールベースの結果を比べ、数字で記録する

