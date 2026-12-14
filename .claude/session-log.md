# セッションログ

## 2026-12-14 MVP一式実装(Phase 1〜7)

ユーザーから更年期ケアアプリ(仮称)のMVP仕様書(Web版、§1〜11)を受領し、デフォルトのVite+React+TSテンプレートから全画面・PWA・デプロイ準備までを実装した。

### 実装内容
- **Phase 1 土台**: git init、CLAUDE.md作成、`react-router-dom`/`dexie`/`dexie-react-hooks`/`vite-plugin-pwa`/`jspdf`/`express`導入、デザイントークン(`src/styles/tokens.css`)、下部5タブ+ルーティング(`createBrowserRouter`、Record画面の離脱確認で`useBlocker`が必要なため通常の`BrowserRouter`は不採用)、Dexieスキーマ(`src/db/schema.ts`、version管理)、同意ゲート(`ConsentGate`)
- **Phase 2 記録ループ**: Home(+1カウント・Undo・服薬チェック・週グラフ)、Record(8症状・月経・気分・メモ、`?date=`クエリ対応、離脱時の未保存確認)
- **Phase 3 振り返り**: 月カレンダー(4段階色分け、自前SVG)、症状セレクタ、期間切替付き推移グラフ(欠損日は線を途切れさせる)、平均/最大/前期間比較サマリー
- **Phase 4 レポート**: 期間選択・含める項目チェック・A4プレビュー、jsPDFによるテキスト/ベクタ描画PDF生成。日本語表示のため常用漢字2,136字+かな+記号のサブセットフォント(`public/fonts/NotoSansJP-{Regular,Bold}.ttf`、`npm run gen:pdf-font`で再生成可能)を自前ホストで埋め込み。jsPDFの未使用プラグイン(html2canvas/dompurify/canvg)をVite aliasで空モジュールに差し替えてprecache肥大化を回避し、jsPDF自体も遅延importに
- **Phase 5 設定**: 服薬CRUD(複数時刻対応)、通知(リマインド時刻・頻度)、バックアップのJSON書き出し/読み込み、二段階確認付きの全データ削除(実行後`/consent`へ遷移し初期状態化)、受診サイン常設表示、バージョン表記
- **Phase 6 仕上げ**: 呼吸ガイド(4秒吸う/6秒吐くの1分間、`prefers-reduced-motion`対応)、`hasConsecutiveHeavyFlow`/`hasConsecutiveSevereSymptom`(集計関数は実装済みだったが未配線だった)をHomeの穏やかな受診案内バナーとして配線、各画面の見出し階層をh3→h2に修正(h1直下のスキップ解消)、カラートークンのコントラスト比を全組み合わせで検証(4.5:1以上を確認)
- **Phase 7 デプロイ準備**: `server.js`(Express static+SPAフォールバック)、`nginx-yuragi.willoa.net.conf`下書き、README.md整備。PM2でポート3012に起動・`pm2 save`で永続化済み(VPS上で直接作業)。nginx/DNS/証明書(sudoが必要)はユーザー作業として`.claude/next.md`に引き継ぎ

### 技術的な意思決定(仕様書の"推奨"を具体化した箇所)
- フォント(画面表示): Noto Sans JPの自前ホストは不採用、OS標準の日本語フォントスタックを使用(外部リクエストゼロ、precache肥大化回避)。PDF内部だけは埋め込みフォントが必須なため上記サブセットを使用
- 通知: VAPID/Push通知は「サーバーにユーザーデータを持たない」方針と矛盾するため不採用。フォアグラウンド復帰時のbest-effortローカル通知のみ(実際のトリガーロジックは次フェーズ候補、設定画面での時刻/頻度保存までは実装済み)
- 日付は`src/lib/date.ts`で端末ローカル基準に統一(`new Date('YYYY-MM-DD')`のUTCずれを回避)

### テスト・検証
- vitest 55件(データ層CRUD、集計関数、PDF生成、全画面の主要インタラクション)、oxlint、`npm run build`すべて通過
- Playwright等によるヘッドレスブラウザ実行はサンドボックス環境のシステムライブラリ不足(`libatk-1.0.so.0`、sudo無しのためインストール不可)で断念。実機・各ブラウザでの見た目確認は未実施(詳細は`.claude/next.md`)

### git
ローカルコミットのみ(Phase毎に1コミット、計7コミット)。**pushは未実施**(明示指示があるまで待機)。

## 2026-12-14(続き) 本番公開・不具合修正

- Cloudflareで`yuragi.willoa.net`のDNS設定をユーザーが完了。certbot実行時に誤って`/etc/nginx/sites-available/default`へSSL設定が書き込まれる事故が発生(本来の`sites-available/yuragi.willoa.net`ファイルがまだ無かったため)。`default`を元の状態に復元し、正しい`nginx-yuragi.willoa.net.conf`(既存証明書を再利用、certbot再実行は不要)を配置して解消。`https://yuragi.willoa.net`で正常稼働を確認
- Record画面で保存後にuseBlockerの離脱確認ダイアログが誤って出て画面が止まる不具合を修正(`dirty`をuseStateからuseRefに変更し、setState直後に同期navigateするレースコンディションを解消。修正前のコードで実際に再現することをテストで確認済み)
- ヘッダー・下部タブバーがiOS Safariのバウンス(ラバーバンド)スクロールで一緒に動く不具合を修正(`position:sticky`→`position:fixed`+`overscroll-behavior-y:none`、mamelog等の他Willoaアプリと同じ方式)
- 使い方ガイド(`TutorialModal`)を追加。ホーム初回訪問時に自動表示(localStorageの既読フラグ)、設定画面からも再表示可能

## 2026-12-15 大規模な機能追加・UI刷新

ユーザーからの一連のフィードバックに基づき、MVP仕様から大きく踏み込んだ機能追加を実施。

### データモデル変更
- 症状(`SymptomKey`)を8種→14種に変更: 腰痛・排卵痛・吐き気・倦怠感・胸の圧痛(右/左)を追加、睡眠の質を削除
- `DailyRecord`に`discharge`(おりもの、なし/少ない/普通/多い、月経とは独立)、`maintenance`(メンテナンス、`MaintenanceKey[]`)を追加
- Dexieのスキーマバージョンは変更不要(symptoms/maintenanceはオブジェクトのプロパティであり、indexedな列ではないため)

### Record画面
- 「メンテナンス」セクション追加(エステ/ネイル/受診/整体/美容院の5つを複数選択できるチップ)
- 「ひとことメモ」を「備考」に改め、チェックボックスで入力欄の表示/非表示を切り替える方式に変更(既存メモがある日は自動で表示)

### ホーム画面の全面刷新
- 「ワンタップ記録」「今週のホットフラッシュ」セクションを削除
- `PeriodCalendar`を拡張: 月経の実績(背景色)、次回月経開始予定日(破線、目安)、排卵予定日(点線、目安。黄体期14日の一般的な目安から逆算、`predictNextOvulation`)、備考がある日(★マーク)、症状/メンテナンスの記録がある日(●マーク)を表示
- 日付タップで`DaySummaryModal`(新規)を開き、その日の記録内容(症状・月経/おりもの・気分・メンテナンス・備考)を読み取り専用で表示。「編集する」でRecord画面へ遷移する2段階のフローに変更(以前は直接Recordへ遷移していた)

### 振り返り(Review)タブの廃止
- ユーザー確認の上、「振り返り」タブ・画面(`src/routes/Review.tsx`)と専用の`Calendar`コンポーネントを削除。下部タブは4つ(ホーム/記録/レポート/設定)に。症状別推移グラフ等のReview独自機能は今回のスコープでは再実装していない(ホームのカレンダーに統合された範囲のみ)

### ブランディング
- アプリ名表記を「ゆらぎ」(ひらがな)から「yuragi」(アルファベット小文字)に統一(`APP_NAME`定数経由で全箇所に反映)
- アプリアイコン/faviconを刷新。ユーザーに複数の線画サンプル(丸リング+simple geometric flowers、計5案)を提示し、最終的に手描き風の自然なタッチの花束(`scripts/lib/bouquetSvg.mjs`でSVGパスを組み立て、`@resvg/resvg-js`でPNGにラスタライズ)に確定。ユーザー提供の参考画像(手描きの花束イラスト)を元に、斜め配置・なめらかな曲線の茎・リボンの蝶結びを再現

### 技術的な意思決定・学び
- `@resvg/resvg-js`(WASM/napi-rsベース、システムライブラリ不要)を導入してSVG→PNGラスタライズを実現。従来の「ピクセル単位の距離判定で円を描く」手法では複雑な手描き風デザインの再現が困難だったため、SVGのベジェ曲線パスを直接生成する方式に切り替えた
- テストヘルパー内で`new Date(str).toISOString()`を使ってしまいタイムゾーンずれでテストが落ちる、という「自分たちで禁止したはずのパターン」を一度やってしまい、`src/lib/date.ts`の`addDays`で書き直して修正(CLAUDE.mdのルールの重要性を再確認)

### テスト・検証
- vitest 72件(データ層・集計関数・周期/排卵予測・全画面UI)、oxlint、`npm run build`すべて通過
- 本番(`yuragi.willoa.net`)へ都度ビルド反映・`pm2 restart yuragi`・`pm2 save`実施

### git
ローカルコミットのみ。**pushは未実施**(明示指示があるまで待機)。
