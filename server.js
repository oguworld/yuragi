// 本番配信用の最小サーバー。APIエンドポイントは持たない(健康データを送受信しないため、
// vite buildの成果物(dist/)を配信するだけでよい)。SPAなのでクライアントサイドルーティングに
// フォールバックする。
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, 'dist');
const port = process.env.PORT ?? 3012;

const app = express();

// service workerはキャッシュさせず、常に最新を取りに行かせる
app.use((req, res, next) => {
  if (req.path === '/sw.js' || req.path === '/registerSW.js' || req.path === '/manifest.webmanifest') {
    res.setHeader('Cache-Control', 'no-cache');
  }
  next();
});

app.use(express.static(distDir));

app.use((req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, () => {
  console.log(`yuragi server listening on port ${port}`);
});
