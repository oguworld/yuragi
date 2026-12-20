# yuragi(仮称、yuragi.willoa.net) - CLAUDE.md

本ファイルは毎ターン自動で読み込まれるため、**現在の仕様と守るべきルールだけ**を書く。詳細な経緯は `.claude/plan.md`(設計書1)を参照。

## プロジェクト概要
更年期の症状を記録し、振り返り、受診時に医師へ見せられるようにするWeb PWA。ブランド: Willoa(mamelog/sg-bus-navi等の姉妹アプリ)。アプリ名は未定、コード内では `src/config/app.ts` の `APP_NAME`(現在は仮で `'yuragi'`、アルファベット小文字表記)にまとめてあり、1箇所の差し替えで変更可能。UI言語は日本語固定。

## 方針(最重要)
- **アカウント不要・データは端末内IndexedDBのみ**。サーバーに健康データを一切送らない。外部通信は原則なし。
- 診断・治療の助言はしない。グラフ/サマリーの文言は事実の表示に留める(「先月より増加」等。「悪化しています」「更年期です」のような断定表現は禁止)。
- 完全オフラインで全機能(PDF生成含む)が動作すること。

## アプリの位置づけ(姉妹アプリとの関係)
`mamelog`(Bean Diary、coffee.willoa.net)が最も近い前例(アカウント無し・IndexedDBのみ・PWA)。技術スタック・デプロイ方式はこちらを踏襲するが、**デザイン(配色)は独自**(本仕様書§3のカラートークンを使う)。完全に独立したプロジェクト・ドメイン・サーバープロセス。

## 技術スタック
- Vite + React 19 + TypeScript
- ルーティング: `react-router-dom`(下部4タブ: ホーム/記録/レポート/設定。旧「振り返り」タブは廃止し、カレンダー・症状推移・周期予測などの機能はすべてホームに統合済み)
- データ層: `dexie` + `dexie-react-hooks`(DB名 `yuragi`、`src/db/schema.ts` でバージョン管理。スキーマ変更は `db.version(N+1).stores(...).upgrade(...)` を追加する形で行う)
- グラフ: 外部ライブラリ不使用、自前SVG
- PDF: `jspdf`のみ(html2canvas不使用)。印刷/共有は別途 `window.print()` 用CSS + Web Share API
- PWA: `vite-plugin-pwa`(generateSW、`registerType:'autoUpdate'`)
- アイコン: `public/icons.svg` のスプライト方式(`<use href="/icons.svg#id">`)。新規アイコンライブラリは追加しない
- PWAアプリアイコン/favicon: 濃いめのピンク(`#C8697A`、ホーム画面での視認性のため2026-12-20に淡色から変更)の丸リングの中に、手描き風の線画の花束(ユーザー確認済みデザイン)。`scripts/lib/bouquetSvg.mjs`でSVGを組み立て、`npm run gen:icons`(`@resvg/resvg-js`でラスタライズ)で`public/icons/*.png`と`public/favicon.svg`を再生成する。デザインを変える場合は`bouquetSvg.mjs`を編集してから再実行する
- フォント(画面表示): **セルフホストのNoto Sans JPは採用せず、OS標準の日本語フォントスタック**(`src/styles/tokens.css` の `--font-sans`)を使用する。理由: Noto Sans JPをフルセットで自前ホストすると数MB〜のprecacheになり初回表示3秒以内の要件と衝突する。システムフォントは追加リクエストが一切不要で「外部通信原則なし」に最も忠実。変更したい場合は`tokens.css`の1箇所
- フォント(PDF内部): jsPDFは画面のCSSフォントを使えず自前でフォントを埋め込む必要があるため、`public/fonts/NotoSansJP-{Regular,Bold}.ttf`(常用漢字2,136字+かな+ASCII+記号だけのサブセット、各約930KB)を同梱し`src/report/pdf.ts`で`doc.addFont()`する。生成・再生成は`npm run gen:pdf-font`(`scripts/gen-pdf-font.mjs`、Google Fonts配布のNoto Sans JPをダウンロードして`subset-font`で軽量化)。収録文字を増やす場合はそのスクリプトのEXTRA定数に追記してから再実行する
- 通知: VAPID/Push通知は「サーバーにユーザーデータを持たない」方針と矛盾するため実装しない。フォアグラウンド復帰時にリマインド時刻超過をチェックしてローカル通知を出すbest-effort方式のみ。不可の場合はホームの服薬チェックで代替
- テスト: `vitest`(+`fake-indexeddb`でIndexedDBをモック)。データ層CRUD・`src/report/aggregate.ts` の集計関数は単体テスト必須
- 日付はすべて `src/lib/date.ts` 経由で扱う(端末ローカルの `YYYY-MM-DD`)。`new Date('YYYY-MM-DD')`やUTCの`toISOString()`を直接使うとタイムゾーンによって日付がずれるため禁止

## 許可済み依存パッケージ(これ以外を追加する場合は本ファイルに追記してから)
dependencies: `react-router-dom`, `dexie`, `dexie-react-hooks`, `jspdf`, `express`(本番サーバー用)
devDependencies: `vite-plugin-pwa`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`, `fake-indexeddb`, `subset-font`, `joyo-kanji`(どちらも`gen:pdf-font`スクリプト専用)、`@resvg/resvg-js`(`gen:icons`スクリプト専用、SVG→PNGラスタライズ)。いずれもアプリ本体の実行時には使わない

## データモデル(IndexedDB、`src/db/types.ts`)
`DailyRecord`(主キー`date`。症状14種・月経・おりもの・気分・メンテナンス5種・備考を保持)、`Medication`、`MedicationLog`(複合キー`[date+medId+time]`)、`Settings`(単一行、`id:'settings'`固定)。CRUDは `src/db/records.ts` / `medications.ts` / `settings.ts`。バックアップ書き出し/読み込み・全削除は `src/db/backup.ts`。

## 画面構成
`src/routes/`: Consent(同意ゲート、`/consent`)/ Home(`/`)/ Record(`/record`)/ Report(`/report`)/ Settings(`/settings`)/ Breathe(`/breathe`)。`ConsentGate`(`src/components/ConsentGate.tsx`)が未同意ユーザーを`/consent`へリダイレクトする。`AppShell`がヘッダー+下部4タブの共通レイアウト。
- Home: カレンダー(`PeriodCalendar`)を画面いっぱいの1ページで表示する専用レイアウト(`AppShell`が`/`のときだけ`.app-main--full`を付与し、`height:100dvh`のflex columnにしてページ自体はスクロールさせない)。カレンダーは月経実績・生理N日目・月経予定日/妊娠しやすい期間(目安、`src/report/periodPrediction.ts`)・症状の一文字略号(`SYMPTOM_ABBR`)・備考あり(★)・メンテナンスあり(●)を表示。マス目の下に選択中の日の`DayDetailPanel`(読み取り専用の要約→「記録する/編集する」でRecordへ)を常時表示。服薬チェック・呼吸ガイド入口・「今日の記録をつける」導線はRecord側に統合済み
- Record: 冒頭に今日の服薬チェック・呼吸ガイドへの入口、その下に症状14種(選択式、severityなし)、月経(あり/なし/不正出血+出血量)、おりもの(なし/少ない/普通/多い、月経とは独立)、気分スタンプ、メンテナンス5種(複数選択)、備考(チェックで表示切り替え、任意入力)。`?date=`クエリで過去日の記録を編集可能

## サーバー・運用
- VPS: Contabo(194.233.82.43)、ユーザー`masahiko`、パス`/home/masahiko/yuragi/`(他Willoaアプリと同じVPS)
- ドメイン: `yuragi.willoa.net`
- ポート: **3012**(`server.js`のデフォルト値。変える場合のみ環境変数`PORT`で上書き。2026-12-14時点でVPS上のPM2確認済み: 3000=sg-weekend/dosuru.app、3001=willoa本体、3010=sg-bus-navi、3011=mamelog/coffee。3012は未使用だったため採用)
- PM2プロセス名: `yuragi`(2026-12-14に`pm2 start server.js --name yuragi`→`pm2 save`で起動・永続化済み。再起動は`pm2 restart yuragi`)
- スタック: `server.js`(Express、`express.static('dist')`+SPAフォールバックのみ。**APIエンドポイントは無い**、健康データを送受信しないため)
- nginx設定は本リポジトリ内に`nginx-yuragi.willoa.net.conf`として下書きを保管し、DNS伝播後に`/etc/nginx/sites-available/`へコピー→`certbot --nginx`→`nginx -t`→reloadの手順を取る(mamelogと同じ安全フロー)。**このユーザーにはnginx/certbot/systemctlへのpasswordless sudoが無い**ため、該当コマンドはユーザー自身のターミナルで実行してもらう
- DNS: Cloudflareで`yuragi`のAレコードを`willoa.net`ゾーンに追加(DNS onlyモード、既存の`coffee`等と同じ)

## スコープ外(MVPで作らないもの、仕様書§1より)
トリガー分析、ウェアラブル連携、コミュニティ、医療機関検索、運動・食事・CBTコンテンツ、パートナー共有、ステージ判定、AIアドバイス、ログイン/クラウド同期、Push通知(上記理由)。

## 開発フロー
新機能・複数ファイルに跨る修正はplanner→orchestrator(builder→checker→closer)の順。設計の経緯は`.claude/plan.md`に末尾追記(「設計書N」の連番)。**git pushは行わない**(明示指示があるまでローカルコミットで停止)。
