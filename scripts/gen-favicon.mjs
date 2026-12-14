// public/favicon.svg を、public/icons/のアプリアイコンと同じ花束デザインで生成する。
import { writeFileSync } from 'node:fs';
import { buildBouquetSvg } from './lib/bouquetSvg.mjs';

writeFileSync('public/favicon.svg', buildBouquetSvg(100));
console.log('generated public/favicon.svg');
