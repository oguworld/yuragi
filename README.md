# yuragi(仮称)

更年期の症状を記録し、振り返り、受診時に医師へ見せられるようにするWeb PWA。

- アカウント不要。記録はすべて端末内のIndexedDBに保存され、サーバーには送信されません。
- 診断・治療の助言は行いません。記録のためのアプリです。

詳しい方針・データモデル・運用ルールは [CLAUDE.md](./CLAUDE.md) を参照してください。

## 開発

```bash
npm install
npm run dev      # 開発サーバー
npm run test     # vitest(データ層・集計ロジックの単体テスト)
npm run lint     # oxlint
npm run build    # 型チェック + 本番ビルド(dist/)
```

PDFに埋め込む日本語フォントのサブセットを作り直す場合:

```bash
npm run gen:pdf-font
```

## 本番デプロイ(yuragi.willoa.net)

本番サーバーは `server.js`(Express、`dist/`を配信するだけの最小サーバー)をPM2で動かし、nginxでリバースプロキシする構成。他のWilloa系アプリ(mamelog等)と同じVPS・同じ方式。

1. ビルド: `npm run build`
2. PM2で起動(初回のみ): `pm2 start server.js --name yuragi && pm2 save`
   以後の更新は `npm run build && pm2 restart yuragi`
3. DNS: Cloudflareで `yuragi.willoa.net` のAレコードを `194.233.82.43` に追加(DNS onlyモード)
4. DNS伝播後、以下はsudoが必要なため各自の端末で実行:
   ```bash
   sudo cp nginx-yuragi.willoa.net.conf /etc/nginx/sites-available/yuragi.willoa.net
   sudo certbot --nginx -d yuragi.willoa.net
   sudo ln -s /etc/nginx/sites-available/yuragi.willoa.net /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

現在の状態: `server.js` は PM2(プロセス名 `yuragi`、ポート3012)で起動・永続化済み。nginx/DNS/証明書の設定(手順3・4)は未実施。
