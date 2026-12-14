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
