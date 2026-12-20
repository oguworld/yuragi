// アプリアイコン・faviconで共通して使う、手描き風の花束(線画)のSVGを組み立てる。
// 濃いめのピンク背景の丸リングの中に、斜めに傾いた自然な曲線の花束を描く。
// サイズ(size)基準の座標はすべて 0〜size の正方形キャンバスに対する絶対px。

const BG = '#C8697A';
const STROKE = '#FFFFFF';

function petalPath(cx, cy, angleDeg, length, width) {
  const a = (angleDeg * Math.PI) / 180;
  const dirX = Math.cos(a);
  const dirY = Math.sin(a);
  const perpX = -dirY;
  const perpY = dirX;
  const baseX = cx;
  const baseY = cy;
  const tipX = cx + dirX * length;
  const tipY = cy + dirY * length;
  const midX = cx + dirX * length * 0.55;
  const midY = cy + dirY * length * 0.55;
  const c1x = midX + perpX * width;
  const c1y = midY + perpY * width;
  const c2x = midX - perpX * width;
  const c2y = midY - perpY * width;
  return `M ${baseX.toFixed(1)},${baseY.toFixed(1)} Q ${c1x.toFixed(1)},${c1y.toFixed(1)} ${tipX.toFixed(1)},${tipY.toFixed(1)} Q ${c2x.toFixed(1)},${c2y.toFixed(1)} ${baseX.toFixed(1)},${baseY.toFixed(1)} Z`;
}

function flower(cx, cy, petalLen, petalWidth, count, rotOffset, hatch, sw) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = rotOffset + (360 / count) * i;
    parts.push(`<path d="${petalPath(cx, cy, angle, petalLen, petalWidth)}" fill="none" stroke="${STROKE}" stroke-width="${sw}" stroke-linejoin="round"/>`);
  }
  if (hatch) {
    for (let i = 0; i < 3; i++) {
      const a = (rotOffset + 20 + i * 35) * (Math.PI / 180);
      const x1 = cx + Math.cos(a) * petalLen * 0.12;
      const y1 = cy + Math.sin(a) * petalLen * 0.12;
      const x2 = cx + Math.cos(a) * petalLen * 0.38;
      const y2 = cy + Math.sin(a) * petalLen * 0.38;
      parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${STROKE}" stroke-width="${(sw * 0.7).toFixed(2)}" stroke-linecap="round"/>`);
    }
  }
  return parts.join('');
}

function bud(cx, cy, len, width, angleDeg, sw) {
  return `<path d="${petalPath(cx, cy, angleDeg, len, width)}" fill="none" stroke="${STROKE}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

function leaf(cx, cy, angleDeg, len, width, sw) {
  return `<path d="${petalPath(cx, cy, angleDeg, len, width)}" fill="none" stroke="${STROKE}" stroke-width="${(sw * 0.9).toFixed(2)}" stroke-linejoin="round"/>`;
}

/** @param {number} size キャンバスの一辺のpx数 */
export function buildBouquetSvg(size) {
  const scale = size / 300; // 元のデザインは300px基準で作ったので、他サイズへは比例スケール
  const sw = 4.8 * scale;
  const cx = size / 2;
  const tieX = cx - 6 * scale;
  const tieY = 200 * scale;

  const parts = [];
  parts.push(`<rect width="${size}" height="${size}" fill="${BG}"/>`);
  parts.push(`<circle cx="${cx}" cy="${size / 2}" r="${0.42 * size}" fill="none" stroke="${STROKE}" stroke-width="${(3.6 * scale).toFixed(2)}"/>`);

  const stems = [
    { x: cx - 32 * scale, y: 108 * scale },
    { x: cx + 4 * scale, y: 92 * scale },
    { x: cx + 34 * scale, y: 120 * scale },
    { x: cx + 46 * scale, y: 150 * scale },
  ];
  for (const s of stems) {
    const midX = (s.x + tieX) / 2 + (s.x < tieX ? -10 * scale : 14 * scale);
    const midY = (s.y + tieY) / 2;
    parts.push(
      `<path d="M ${s.x.toFixed(1)},${s.y.toFixed(1)} Q ${midX.toFixed(1)},${midY.toFixed(1)} ${tieX.toFixed(1)},${tieY.toFixed(1)}" fill="none" stroke="${STROKE}" stroke-width="${(sw * 0.85).toFixed(2)}" stroke-linecap="round"/>`,
    );
  }

  parts.push(leaf(cx - 14 * scale, 168 * scale, 200, 26 * scale, 7 * scale, sw));
  parts.push(leaf(cx + 18 * scale, 178 * scale, -20, 24 * scale, 7 * scale, sw));

  parts.push(flower(cx - 30 * scale, 104 * scale, 24 * scale, 13 * scale, 6, 10, true, sw));
  parts.push(flower(cx + 8 * scale, 128 * scale, 18 * scale, 10 * scale, 5, -8, false, sw));

  parts.push(
    `<path d="M ${(cx + 20 * scale).toFixed(1)},${(116 * scale).toFixed(1)} Q ${(cx + 34 * scale).toFixed(1)},${(100 * scale).toFixed(1)} ${(cx + 38 * scale).toFixed(1)},${(86 * scale).toFixed(1)}" fill="none" stroke="${STROKE}" stroke-width="${(sw * 0.7).toFixed(2)}" stroke-linecap="round"/>`,
  );
  parts.push(bud(cx + 38 * scale, 86 * scale, 13 * scale, 7 * scale, -75, sw));
  parts.push(
    `<path d="M ${(cx + 30 * scale).toFixed(1)},${(128 * scale).toFixed(1)} Q ${(cx + 46 * scale).toFixed(1)},${(118 * scale).toFixed(1)} ${(cx + 52 * scale).toFixed(1)},${(108 * scale).toFixed(1)}" fill="none" stroke="${STROKE}" stroke-width="${(sw * 0.7).toFixed(2)}" stroke-linecap="round"/>`,
  );
  parts.push(bud(cx + 52 * scale, 108 * scale, 11 * scale, 6 * scale, -55, sw));

  const bowSw = (sw * 0.8).toFixed(2);
  parts.push(
    `<path d="M ${(tieX - 16 * scale).toFixed(1)},${tieY.toFixed(1)} C ${(tieX - 22 * scale).toFixed(1)},${(tieY - 10 * scale).toFixed(1)} ${(tieX - 6 * scale).toFixed(1)},${(tieY - 10 * scale).toFixed(1)} ${tieX.toFixed(1)},${tieY.toFixed(1)} C ${(tieX + 6 * scale).toFixed(1)},${(tieY - 10 * scale).toFixed(1)} ${(tieX + 22 * scale).toFixed(1)},${(tieY - 10 * scale).toFixed(1)} ${(tieX + 16 * scale).toFixed(1)},${tieY.toFixed(1)} C ${(tieX + 22 * scale).toFixed(1)},${(tieY + 10 * scale).toFixed(1)} ${(tieX + 6 * scale).toFixed(1)},${(tieY + 10 * scale).toFixed(1)} ${tieX.toFixed(1)},${tieY.toFixed(1)} C ${(tieX - 6 * scale).toFixed(1)},${(tieY + 10 * scale).toFixed(1)} ${(tieX - 22 * scale).toFixed(1)},${(tieY + 10 * scale).toFixed(1)} ${(tieX - 16 * scale).toFixed(1)},${tieY.toFixed(1)} Z" fill="none" stroke="${STROKE}" stroke-width="${bowSw}" stroke-linejoin="round"/>`,
  );
  parts.push(
    `<path d="M ${(tieX - 4 * scale).toFixed(1)},${(tieY + 4 * scale).toFixed(1)} Q ${(tieX - 10 * scale).toFixed(1)},${(tieY + 30 * scale).toFixed(1)} ${(tieX - 16 * scale).toFixed(1)},${(tieY + 54 * scale).toFixed(1)}" fill="none" stroke="${STROKE}" stroke-width="${(sw * 0.7).toFixed(2)}" stroke-linecap="round"/>`,
  );
  parts.push(
    `<path d="M ${(tieX + 4 * scale).toFixed(1)},${(tieY + 4 * scale).toFixed(1)} Q ${(tieX + 8 * scale).toFixed(1)},${(tieY + 30 * scale).toFixed(1)} ${(tieX + 4 * scale).toFixed(1)},${(tieY + 54 * scale).toFixed(1)}" fill="none" stroke="${STROKE}" stroke-width="${(sw * 0.7).toFixed(2)}" stroke-linecap="round"/>`,
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${parts.join('')}</svg>`;
}
