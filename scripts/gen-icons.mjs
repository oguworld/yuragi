// PWAアイコン(192/512/maskable-512)を生成する。
// デザインは scripts/lib/bouquetSvg.mjs(濃いめのピンクの丸リング+手描き風の花束線画)を
// @resvg/resvg-js でラスタライズする。デザインを変えたい場合はbouquetSvg.mjsを編集してから再実行する。
import { writeFileSync, mkdirSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { buildBouquetSvg } from './lib/bouquetSvg.mjs';

function renderPng(size) {
  const svg = buildBouquetSvg(size);
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: size } });
  return resvg.render().asPng();
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', renderPng(192));
writeFileSync('public/icons/icon-512.png', renderPng(512));
// maskable: デザイン自体がすでに安全領域(中心80%)に収まるよう作ってあるので同じ絵を使う
writeFileSync('public/icons/icon-maskable-512.png', renderPng(512));
console.log('generated icons in public/icons/');
