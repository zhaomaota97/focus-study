// 用 sharp 把"藏青 + 金 ✦ 徽记"矢量栅格化成 @capacitor/assets 所需的源图。
// 仓库里只存这段矢量定义，CI 里现栅格化到 assets/（assets/ 已 gitignore）。
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const NAVY1 = '#2a3650';
const NAVY2 = '#1b2436';
const GOLD = '#c9a23f';
const CREAM = '#f7f4ec';

// 四角星（✦ sparkle）：外尖 R，腰部 r = R*0.16，四段二次曲线形成内凹
function star(cx, cy, R) {
  const r = R * 0.16;
  return (
    `M ${cx} ${cy - R} ` +
    `Q ${cx + r} ${cy - r} ${cx + R} ${cy} ` +
    `Q ${cx + r} ${cy + r} ${cx} ${cy + R} ` +
    `Q ${cx - r} ${cy + r} ${cx - R} ${cy} ` +
    `Q ${cx - r} ${cy - r} ${cx} ${cy - R} Z`
  );
}

function navyBg(size, id) {
  return (
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${NAVY1}"/>` +
    `<stop offset="1" stop-color="${NAVY2}"/>` +
    `</linearGradient></defs>` +
    `<rect width="${size}" height="${size}" fill="url(#${id})"/>`
  );
}

// 金色徽记：细圆环 + 中心四角星
function emblem(size, R, ringR, sw, color = GOLD) {
  const c = size / 2;
  return (
    (ringR
      ? `<circle cx="${c}" cy="${c}" r="${ringR}" fill="none" stroke="${color}" stroke-width="${sw}" opacity="0.92"/>`
      : '') + `<path d="${star(c, c, R)}" fill="${color}"/>`
  );
}

function svg(size, inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inner}</svg>`;
}

async function png(svgStr, file) {
  await sharp(Buffer.from(svgStr)).png().toFile(file);
  console.log('✓', file);
}

await mkdir('assets', { recursive: true });

const S = 1024;
// 自适应图标背景：满版藏青渐变
await png(svg(S, navyBg(S, 'bg')), 'assets/icon-background.png');
// 自适应图标前景：透明 + 金徽记（控制在安全区内）
await png(
  svg(S, emblem(S, S * 0.22, S * 0.3, S * 0.014)),
  'assets/icon-foreground.png',
);
// 完整图标（藏青底 + 徽记），供旧版/圆形启动器
await png(
  svg(S, navyBg(S, 'bg') + emblem(S, S * 0.26, S * 0.345, S * 0.016)),
  'assets/icon-only.png',
);

// 启动图 2732：浅色 + 居中小徽记；以及深色版
const SP = 2732;
await png(
  svg(SP, `<rect width="${SP}" height="${SP}" fill="${CREAM}"/>` +
    emblem(SP, SP * 0.06, SP * 0.083, SP * 0.004)),
  'assets/splash.png',
);
await png(
  svg(SP, navyBg(SP, 'bg') + emblem(SP, SP * 0.06, SP * 0.083, SP * 0.004)),
  'assets/splash-dark.png',
);

console.log('图标/启动图源文件已生成到 assets/');
