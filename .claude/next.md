# 次回やること

## 未対応・要フォロー

- **【要対応・ユーザー作業】yuragi.willoa.netの公開(2026-12-14時点で未実施)**
  - Cloudflareで`yuragi.willoa.net`のAレコードを`194.233.82.43`に追加(DNS onlyモード、既存の`coffee`等と同じ)
  - DNS伝播後、ユーザー自身の端末でsudo操作が必要(このユーザーはnginx/certbot/systemctlへのpasswordless sudoが無いため): `sudo cp nginx-yuragi.willoa.net.conf /etc/nginx/sites-available/yuragi.willoa.net` → `sudo certbot --nginx -d yuragi.willoa.net` → `sudo ln -s ... sites-enabled/` → `sudo nginx -t` → `sudo systemctl reload nginx`。手順はREADME.md「本番デプロイ」section参照
  - PM2側(`pm2 start server.js --name yuragi`、ポート3012)は実装セッション内で起動・`pm2 save`済み。コード更新時は`npm run build && pm2 restart yuragi`

- **【要確認】実機・複数ブラウザでのビジュアル確認が未実施**
  - このセッションはサンドボックス環境で、Playwright等によるヘッドレスブラウザ実行が`libatk-1.0.so.0`等のシステムライブラリ不足(sudoが無いためインストール不可)により動かなかった。vitest+@testing-library/reactでのDOMレベルの動作確認(55件のテスト、全画面の主要フロー)とビルド成功までは確認済みだが、**実際のiOS Safari / Android Chrome / デスクトップブラウザでの見た目・タッチ操作・PWAインストール動作は未確認**
  - 特に確認してほしい点: カレンダー(`src/components/Calendar.tsx`)の4段階色分けと今日の枠線、下部タブバーの選択状態、Record画面の離脱確認ダイアログ(`useBlocker`)がiOS Safari含め各ブラウザで期待通り動くか、PWAとして「ホーム画面に追加」した際の表示・オフライン動作
  - レポートのPDF生成(`src/report/pdf.ts`)はvitest上でjsPDF実行→バイト列生成までは確認済みだが、実ブラウザでのダウンロード・Web Share API・印刷ダイアログへのフォールバックは未確認

- **【要確認】簡易更年期指数(SMI)の中身**
  - 仕様書どおりレポート画面に項目(チェックボックス)のみ用意し、中身(設問・採点)は未実装。監修医の確認が必要な領域のため、採用する場合は別途設計書を起こすこと

## 完了済み(アーカイブ用メモ)

- Phase 1〜7ですべて実装完了(土台/記録ループ/振り返り/レポートPDF/設定/仕上げ/デプロイ準備)。詳細は`.claude/session-log.md`参照
- vitest 55件・oxlint・`npm run build`すべて通過。PM2でserver.js起動・永続化済み(ローカルの範囲)
