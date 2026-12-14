# 更年期ケアPWA「yuragi」MVP 実装計画

## Context
ユーザーから詳細なMVP仕様書(Web版、§1〜11)を受け取った。スコープは確定しており、本計画はそれを「どう実装し、どう yuragi.willoa.net に出すか」に落とし込むもの。現状 `/home/masahiko/yuragi` はデフォルトのVite+React+TSテンプレートのままで、git管理もされていない。既存のWilloa姉妹アプリ(`mamelog`=coffee.willoa.net が最も近い前例: アカウント無し・IndexedDBのみ・PWA)の運用規約に合わせ、VPS(Contabo, 194.233.82.43)上の同一nginx+PM2構成に乗せる。

## 技術方針(仕様書の"推奨"を具体化)
| 項目 | 決定 |
|---|---|
| ルーティング | `react-router-dom`(下部5タブ) |
| データ層 | `dexie` + `dexie-react-hooks`(IndexedDBの変更にUIが自動追従) |
| グラフ | 外部ライブラリなし。自前SVG(mamelog同様の「テンプレート文字列でSVG手書き」方式) |
| PDF | `jspdf`のみ(html2canvas不使用。テキスト/ベクタ描画でシャープかつ軽量、完全オフライン)。「共有・印刷」は別途 `window.print()` 用の印刷CSS + Web Share API |
| PWA | `vite-plugin-pwa`(`generateSW`戦略、`registerType:'autoUpdate'`、全アセットprecache) |
| アイコン | 既存の `public/icons.svg` スプライト方式を踏襲し、記号を追加(新規アイコンライブラリ不使用) |
| フォント | Noto Sans JP 400/700 をセルフホスト(`public/fonts`に配置、`@font-face`) |
| テスト | `vitest`(データ層CRUD・レポート集計関数を単体テスト) |
| 本番サーバー | 他Willoaアプリと同じ構成に合わせ、`express.static`でビルド成果物(`dist/`)を配信する最小サーバー(SPA fallback付き)。MVPはAPI不要(サーバーにデータを送らない方針のため) |
| 通知 | Push通知(VAPID等)は「サーバーにユーザーデータを持たない」方針と矛盾するため実装しない。アプリ起動中/フォアグラウンド復帰時にリマインド時刻を過ぎていればローカル通知を出す best-effort 方式のみ。不可の場合はホームの服薬チェックで代替(仕様§2どおり) |
| APP_NAME | `src/config/app.ts` に `APP_NAME = 'ゆらぎ'` を仮置き(ドメイン名・ディレクトリ名と一致し「更年期のゆらぎ」を連想させる仮名称。1箇所の定数差し替えで変更可能) |

### 新規依存パッケージ(CLAUDE.mdに明記し、builderのスコープ外追加を防ぐ)
`react-router-dom`, `dexie`, `dexie-react-hooks`, `vite-plugin-pwa`, `jspdf`, `express`(本番サーバー用)。devDependenciesに `vitest`, `@testing-library/react`, `jsdom`。

## データ層設計
`src/db/schema.ts` に Dexie クラス(DB名 `yuragi`、version管理でマイグレーション可能な形)。ストア: `dailyRecords`(key: date)、`medications`、`medicationLogs`(key: `[date+medId+time]`)、`settings`(単一行、key固定)。仕様書§4の型定義をそのまま `src/db/types.ts` に置く。
- `src/db/records.ts` / `medications.ts` / `settings.ts`: CRUD関数(部分更新対応)
- `src/db/backup.ts`: 全ストアをJSONにexport / import(設定画面のバックアップ機能、受け入れ基準7で検証)
- `src/report/aggregate.ts`: 期間内平均/最大、前同期間比較、服薬遵守率などの純粋関数(vitestで単体テスト必須・仕様§2のテスト要件)

## 画面・ディレクトリ構成
```
src/
  config/app.ts        # APP_NAME, カラートークン等の設定
  db/                   # 上記データ層
  report/aggregate.ts
  routes/
    Consent.tsx          # 5.6 同意ゲート(未同意なら他画面へ進めない)
    Home.tsx              # 5.1
    Record.tsx             # 5.2 (?date= クエリ対応)
    Review.tsx              # 5.3 (カレンダー・グラフ・サマリー)
    Report.tsx               # 5.4 (集計・プレビュー・PDF)
    Settings.tsx              # 5.5
  components/
    BottomTabBar.tsx, SeverityPicker.tsx, Calendar.tsx,
    LineChart.tsx, BarChart.tsx (自前SVG),
    MoodStamps.tsx, BreathingGuide.tsx (5.7, prefers-reduced-motion対応)
  styles/tokens.css      # §3のカラートークン・角丸・フォントをCSS変数化
server.js                # 本番配信用 express static + SPAフォールバック
nginx-yuragi.willoa.net.conf  # mamelog方式のnginx下書き(リポジトリ内に保管)
```

## 実装フェーズ(仕様書§10準拠、フェーズごとに builder→checker を回し、チェックポイントで報告)
1. **土台**: git init、CLAUDE.md作成、依存追加、PWA設定、デザイントークン、ルーティング+下部タブ、Dexieスキーマ、同意画面ゲート
2. **記録ループ**: Record画面(8症状・月経・気分・メモ)、Home画面(+1カウント・Undo・服薬チェック・週グラフ)
3. **振り返り**: カレンダー月表示、症状セレクタ、推移グラフ、サマリー比較
4. **レポート**: 集計プレビュー(A4 1枚)、PDF生成(jsPDF)、印刷/共有
5. **設定**: 服薬CRUD、通知設定、バックアップ書き出し/読み込み、全削除、受診サイン常設表示
6. **仕上げ**: 呼吸ガイド、a11y(見出し構造・ラベル・キーボード操作)、オフライン動作確認、§9受け入れ基準9項目の通し確認
7. **デプロイ準備**: `server.js`・`nginx-yuragi.willoa.net.conf`下書き・README手順をコミット。sudoが必要な手順(nginx配置・certbot・systemctl reload)とCloudflareのDNS追加はユーザー自身の端末で実行してもらう(このユーザーはnginx/certbot/systemctlへのpasswordless sudoが無いため)

各フェーズ完了後、🔴Criticalがあれば停止して報告、🟡🟢は報告の上で次へ進む(既存orchestratorのルールに準拠)。全フェーズ完了後にcloser相当の作業(session-log.md・CLAUDE.md追記・next.md・ローカルgit commit)を行う。**git pushは行わない**(明示指示があるまで)。

## デプロイ手順(ユーザーに依頼する部分)
- ポート `3012`(3000/3001/3010/3011が既存使用中のため次の空き番号)、PM2プロセス名 `yuragi`
- Cloudflareで `yuragi.willoa.net` のAレコードを `194.233.82.43` に追加(DNS onlyモード、既存`coffee`等と同じ)
- DNS伝播後、ユーザー自身の端末で: `sudo cp nginx-yuragi.willoa.net.conf /etc/nginx/sites-available/yuragi.willoa.net` → `sudo certbot --nginx -d yuragi.willoa.net` → `sudo ln -s ... sites-enabled/` → `sudo nginx -t` → `sudo systemctl reload nginx`
- こちら側では `pm2 start server.js --name yuragi` → `pm2 save` まで実行可能

## 検証方法
- データ層・集計関数: `npm run test`(vitest)
- 画面動作: `npm run dev` で起動し、§9の受け入れ基準1〜9を手動で一通り確認(同意ゲート、+1カウント反映、記録の保存復元、カレンダー/グラフ整合、PDF生成のオフライン動作、服薬チェックの翌日リセット、バックアップ書き出し→全削除→読み込みの完全復元、全削除後にIndexedDBに健康データが残らないこと、診断的文言が無いこと)
- ビルド: `npm run build` が通ること、`vite-plugin-pwa`生成物(manifest/sw)を機内モード相当(DevToolsのoffline)で確認
- lint: `npm run lint`(oxlint)

## 未決事項への暫定対応(仕様書§11)
- アプリ名: `APP_NAME='yuragi'`(2026-12-15、ひらがな「ゆらぎ」からアルファベット小文字表記に変更)
- 気分スタンプ絵柄: シンプルな自前SVG(差し替え可能なコンポーネント構造)
- 記録画面のレイアウト: 1画面スクロール方式を採用(MVPとしてシンプル、ステップ式は後日検討)
- 簡易更年期指数(SMI): 仕様書どおり項目のみ用意し中身はLater(監修医確認待ち)
- 公開形態: 本計画はyuragi.willoa.netへの技術的な公開準備までを範囲とし、一般公開/限定モニターの判断はユーザー側で決定

## 設計書2(2026-12-15): 機能拡張とUI刷新

初版MVP公開後、ユーザーからのフィードバックにより以下を追加・変更した(詳細は`.claude/session-log.md`「2026-12-15」参照)。

- **症状**: 8種→14種(腰痛・排卵痛・吐き気・倦怠感・胸の圧痛(右/左)を追加、睡眠の質を削除)。`SYMPTOM_KEYS`配列を編集するだけで全画面に反映される設計のため、画面側の変更は不要だった
- **おりもの**: `DailyRecord.discharge`(なし/少ない/普通/多い)を月経とは独立した欄として追加
- **メンテナンス**: `DailyRecord.maintenance: MaintenanceKey[]`(エステ/ネイル/受診/整体/美容院の複数選択)を追加
- **備考**: 「ひとことメモ」から名称変更し、チェックボックスで入力欄を表示する方式に変更
- **ホーム画面の刷新**: 「ワンタップ記録」「今週のホットフラッシュ」を削除し、カレンダー(`PeriodCalendar`)を中心に据えた。月経実績・月経/排卵予定日(目安)・備考★・症状/メンテナンス●を表示し、日付タップで`DaySummaryModal`(読み取り専用)→「編集する」でRecordへ、という2段階の導線に変更
- **振り返りタブの廃止**: ユーザー確認の上、`/review`ルートと専用`Calendar`コンポーネントを削除。下部タブは4つ(ホーム/記録/レポート/設定)に
- **排卵予測**: `predictNextOvulation`(`src/report/periodPrediction.ts`)= 次回月経開始予定日の14日前(黄体期の一般的な目安)。個人差が大きいため画面上に「目安」である旨を明記
- **ブランド**: `APP_NAME`を「yuragi」(アルファベット小文字)に変更
- **アプリアイコン**: ユーザーと複数回やり取りして、淡いピンクの丸リング+手描き風の自然な線画の花束(斜め配置・なめらかな曲線の茎)に確定。`scripts/lib/bouquetSvg.mjs`でSVGパスを生成し`@resvg/resvg-js`(新規devDependency)でラスタライズする方式に変更(従来のピクセル距離判定方式では複雑な曲線の表現が困難だったため)

### 今回のスコープに含めなかったもの
- レポート(PDF)へのおりもの・メンテナンス情報の追加は未実施(依頼が無かったため)。必要なら次回確認
- 旧Review画面にあった「症状別の推移グラフ・前期間比較」は、ホームへの統合範囲では再実装していない
