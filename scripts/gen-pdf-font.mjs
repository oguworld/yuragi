// jsPDFに埋め込む日本語フォント(常用漢字+かな+記号のサブセット)を生成する。
// Noto Sans JP(Google Fonts配布のバリアブルフォント)をダウンロードし、
// 常用漢字2,136字+ひらがな+カタカナ+ASCII+記号だけを残して軽量化する。
// 文字が足りなくなった場合はEXTRAに追記してから再実行すること。
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';
const require = createRequire(import.meta.url);
const joyo = require('joyo-kanji');

const HIRAGANA = Array.from({ length: 0x3096 - 0x3041 + 1 }, (_, i) => String.fromCodePoint(0x3041 + i)).join('');
const KATAKANA = Array.from({ length: 0x30fa - 0x30a1 + 1 }, (_, i) => String.fromCodePoint(0x30a1 + i)).join('');
const ASCII = Array.from({ length: 0x7e - 0x20 + 1 }, (_, i) => String.fromCodePoint(0x20 + i)).join('');
const EXTRA = 'ー・〜「」『』【】()[]…→℃゛゜ゐゑヴ　、。';

const text = joyo.kanji.join('') + HIRAGANA + KATAKANA + ASCII + EXTRA;

const res = await fetch(
  'https://raw.githubusercontent.com/google/fonts/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf',
);
const srcBuffer = Buffer.from(await res.arrayBuffer());

for (const [name, wght] of [['NotoSansJP-Regular', 400], ['NotoSansJP-Bold', 700]]) {
  const subset = await subsetFont(srcBuffer, text, {
    targetFormat: 'sfnt',
    variationAxes: { wght },
  });
  writeFileSync(`public/fonts/${name}.ttf`, subset);
  console.log(name, subset.length, 'bytes');
}
