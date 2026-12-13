// プレースホルダーのPWAアイコンを生成する(外部ツール不使用、zlibのみでPNGを自前エンコード)。
// 本格的なロゴが決まったら、このスクリプトごと差し替えてよい。
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const ACCENT = [0xa2, 0x4b, 0x58]; // #A24B58
const ACCENT_TINT = [0xe5, 0xbf, 0xc3]; // #E5BFC3
const SURFACE = [0xff, 0xff, 0xff];

function crc32(buf) {
  let c;
  const table = crc32.table ?? (crc32.table = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })());
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makePng(size, { safeZoneRatio }) {
  const width = size;
  const height = size;
  const cx = width / 2;
  const cy = height / 2;
  const outerR = (width / 2) * safeZoneRatio;
  const innerR = outerR * 0.55;

  const raw = Buffer.alloc((width * 3 + 1) * height);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    raw[pos++] = 0; // フィルタなし
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      let color = ACCENT;
      if (dist < innerR) color = SURFACE;
      else if (dist < outerR) color = ACCENT_TINT;
      raw[pos++] = color[0];
      raw[pos++] = color[1];
      raw[pos++] = color[2];
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = deflateSync(raw);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', makePng(192, { safeZoneRatio: 0.9 }));
writeFileSync('public/icons/icon-512.png', makePng(512, { safeZoneRatio: 0.9 }));
// maskable: OSがクロップする可能性があるため安全領域(中心80%)に収める
writeFileSync('public/icons/icon-maskable-512.png', makePng(512, { safeZoneRatio: 0.7 }));
console.log('generated placeholder icons in public/icons/');
