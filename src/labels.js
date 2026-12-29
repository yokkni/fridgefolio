import * as THREE from 'three';

// 브랜드 라벨을 캔버스에 직접 그린다. 공식 로고 파일이 아니라 색·구도·이름을 참고한 그림이다.
export const SANS = '"Apple SD Gothic Neo", "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';
export const MYUNGJO = '"AppleMyungjo", "Nanum Myeongjo", Batang, serif';
const NARROW = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif';

export function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  draw(canvas.getContext('2d'), canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function text(ctx, string, x, y, size, color, { font = SANS, weight = 800, style = '', max = Infinity, stroke, strokeWidth = 0, squash = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.font = `${style} ${weight} ${size}px ${font}`;
  const scale = Math.min(squash, max / ctx.measureText(string).width);
  ctx.scale(scale, 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = stroke;
    ctx.strokeText(string, 0, 0);
  }
  ctx.fillStyle = color;
  ctx.fillText(string, 0, 0);
  ctx.restore();
}

export function fill(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function polygon(ctx, points, color, stroke, width) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (color) { ctx.fillStyle = color; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.stroke(); }
}

export function ellipse(ctx, x, y, rx, ry, color, stroke, width, turn = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  if (color) { ctx.fillStyle = color; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function strawberry(ctx, x, y, s, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.fillStyle = '#d8232f';
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.bezierCurveTo(-s * 1.15, s * 0.2, -s * 0.9, -s * 0.75, 0, -s * 0.55);
  ctx.bezierCurveTo(s * 0.9, -s * 0.75, s * 1.15, s * 0.2, 0, s);
  ctx.fill();
  ctx.fillStyle = '#ffe39a';
  for (const [a, b] of [[-0.4, -0.1], [0, -0.2], [0.4, -0.1], [-0.2, 0.2], [0.22, 0.2], [0, 0.52]]) {
    ctx.beginPath();
    ctx.ellipse(a * s, b * s, s * 0.045, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = -2; i <= 2; i++) ellipse(ctx, i * s * 0.2, -s * 0.6, s * 0.12, s * 0.28, '#4f9a35', null, 0, i * 0.5);
  ctx.restore();
}

function orangeHalf(ctx, x, y, r) {
  ellipse(ctx, x, y, r, r, '#f08a12');
  ellipse(ctx, x, y, r * 0.9, r * 0.9, '#fff0c9');
  ctx.fillStyle = '#f9a52b';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a + 0.31) * r * 0.1, y + Math.sin(a + 0.31) * r * 0.1);
    ctx.arc(x, y, r * 0.82, a + 0.05, a + 0.57);
    ctx.fill();
  }
}

export function bokumjari(ctx, w, h) {
  fill(ctx, '#fffdf8', 0, 0, w, h);
  fill(ctx, '#d9bd84', 0, 0, w, h * 0.46);
  for (const [x, y, s, t] of [[0.68, 0.1, 0.13, 0.3], [0.8, 0.27, 0.15, -0.2], [0.93, 0.12, 0.14, 0.4], [0.06, 0.12, 0.12, -0.4]]) {
    ellipse(ctx, w * x - h * 0.12, h * y - h * 0.03, h * 0.1, h * 0.055, '#6aa53e', null, 0, 0.5);
    strawberry(ctx, w * x, h * y, h * s, t);
  }
  ellipse(ctx, w * 0.36, h * 0.27, w * 0.2, h * 0.23, '#fffdf8');
  text(ctx, '정성가득한', w * 0.36, h * 0.13, h * 0.055, '#8a6a36', { font: MYUNGJO });
  text(ctx, '복음자리', w * 0.36, h * 0.28, h * 0.17, '#5b3a1c', { font: MYUNGJO, weight: 900, max: w * 0.34, stroke: '#5b3a1c', strokeWidth: 3 });
  text(ctx, '딸기잼', w * 0.42, h * 0.7, h * 0.3, '#c41f36', { font: MYUNGJO, weight: 900, max: w * 0.6, stroke: '#c41f36', strokeWidth: 5 });
  text(ctx, 'strawberry jam', w * 0.42, h * 0.91, h * 0.08, '#a88453', { font: SERIF, weight: 400 });
}

export function peanutButter(ctx, w, h) {
  fill(ctx, '#f7ead0', 0, 0, w, h);
  fill(ctx, '#1f3f7c', 0, 0, w, h * 0.27);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) text(ctx, '★', w * (0.06 + i * 0.11), h * 0.07, h * 0.08, '#ffffff');
  text(ctx, 'ALL-AMERICAN', w / 2, h * 0.185, h * 0.12, '#ffffff', { max: w * 0.8 });
  text(ctx, 'PEANUT', w / 2, h * 0.43, h * 0.24, '#b5231f', { max: w * 0.8, weight: 900 });
  text(ctx, 'BUTTER', w / 2, h * 0.64, h * 0.24, '#b5231f', { max: w * 0.8, weight: 900 });
  text(ctx, 'CREAMY · PRODUCT OF USA', w / 2, h * 0.8, h * 0.075, '#5b3514', { max: w * 0.85 });
  for (let i = 0; i < 5; i++) fill(ctx, i % 2 ? '#ffffff' : '#c62a2a', 0, h * (0.875 + i * 0.025), w, h * 0.026);
}

// 원호를 따라 글자를 늘어놓는다. spread는 전체 글자가 차지하는 각도
function arcText(ctx, string, x, y, radius, spread, size, color, font = SERIF) {
  ctx.save();
  ctx.font = `800 ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const widths = [...string].map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let passed = 0;
  [...string].forEach((c, i) => {
    const a = ((passed + widths[i] / 2) / total - 0.5) * spread;
    passed += widths[i];
    ctx.save();
    ctx.translate(x + Math.sin(a) * radius, y - Math.cos(a) * radius);
    ctx.rotate(a);
    ctx.fillText(c, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

// 알레가니: 연노랑 둥근 라벨 가운데에 호수 풍경
export function alleghanys(ctx, w, h) {
  const cx = w / 2, cy = h * 0.5, r = Math.min(w, h) * 0.27;
  ellipse(ctx, cx, cy, w * 0.48, h * 0.485, '#f6ec9c', '#55702a', 10);
  arcText(ctx, 'ORGANIC MAPLE SYRUP', cx, cy + h * 0.02, h * 0.375, 2.5, h * 0.085, '#26351a');
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + h * 0.02, r, 0, Math.PI * 2);
  ctx.clip();
  fill(ctx, '#bfe3f2', 0, 0, w, h);
  polygon(ctx, [[cx - r, cy], [cx - r * 0.45, cy - r * 0.38], [cx, cy - r * 0.08], [cx + r * 0.5, cy - r * 0.42], [cx + r, cy], [cx + r, cy + r * 0.3], [cx - r, cy + r * 0.3]], '#4a6fb0');
  fill(ctx, '#5fb2dd', cx - r, cy + r * 0.12, r * 2, r * 0.6);
  polygon(ctx, [[cx - r, cy + r * 0.5], [cx, cy + r * 0.72], [cx + r, cy + r * 0.45], [cx + r, cy + r * 1.2], [cx - r, cy + r * 1.2]], '#5e9b3a');
  for (const [x, turn] of [[-0.78, 0.12], [0.8, -0.12]]) {
    ellipse(ctx, cx + r * x, cy + r * 0.2, r * 0.06, r * 0.75, '#6a4526', null, 0, turn);
    for (let i = 0; i < 5; i++) ellipse(ctx, cx + r * (x + Math.sin(i * 2) * 0.24), cy - r * (0.35 + (i % 3) * 0.17), r * 0.26, r * 0.15, i % 2 ? '#7fb545' : '#4c8a35');
  }
  text(ctx, 'ALLEGHANYS', cx, cy - r * 0.62, r * 0.27, '#fffbe0', { font: SERIF, max: r * 1.45, stroke: '#2f4a1e', strokeWidth: 9 });
  ctx.restore();
  ellipse(ctx, cx, cy + h * 0.02, r, r, null, '#2f4a1e', 9);
  text(ctx, 'CANADA · GRADE A', cx, h * 0.86, h * 0.062, '#b3271f', { max: w * 0.5 });
}

// 딜 피클: 이탈리아산 삼색 띠에 딜 한 줄기
export function dillPickle(ctx, w, h) {
  fill(ctx, '#24512c', 0, 0, w, h);
  ctx.strokeStyle = '#e3c04a';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#a9cf62';
  for (const side of [-1, 1]) { // 양쪽의 딜 줄기
    const x = w / 2 + side * w * 0.39;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.72);
    ctx.lineTo(x, h * 0.16);
    for (let i = 0; i < 6; i++) for (const d of [-1, 1]) {
      const y = h * (0.62 - i * 0.075), reach = w * 0.06 * (1 - i * 0.1);
      ctx.moveTo(x, y);
      ctx.lineTo(x + d * reach, y - h * 0.09);
    }
    ctx.stroke();
  }
  text(ctx, 'DILL', w / 2, h * 0.27, h * 0.29, '#ffe27a', { font: SERIF, weight: 900, max: w * 0.55 });
  text(ctx, 'PICKLES', w / 2, h * 0.55, h * 0.25, '#ffffff', { font: SERIF, weight: 900, max: w * 0.62 });
  ['#0b8a43', '#ffffff', '#cf2a34'].forEach((c, i) => fill(ctx, c, w * (0.2 + i * 0.2), h * 0.74, w * 0.2, h * 0.035));
  text(ctx, 'PRODOTTO IN ITALIA', w / 2, h * 0.86, h * 0.09, '#f3ecd0', { max: w * 0.7 });
}

// 이금기 프리미엄 굴소스: 하늘색 바탕의 배와 굴, 분홍 띠
export function oysterSauce(ctx, w, h) {
  fill(ctx, '#d3322b', 0, 0, w, h);
  ellipse(ctx, w / 2, h * 0.42, w * 0.44, h * 0.42, '#8fd0ea', '#e0b94a', 9);
  fill(ctx, '#3f93bf', w * 0.1, h * 0.47, w * 0.8, h * 0.24);
  polygon(ctx, [[w * 0.2, h * 0.5], [w * 0.8, h * 0.5], [w * 0.7, h * 0.65], [w * 0.3, h * 0.65]], '#7a4a24', '#4a2a12', 5);
  for (let i = 0; i < 6; i++) ellipse(ctx, w * (0.33 + i * 0.068), h * (0.49 - (i % 2) * 0.03), w * 0.05, h * 0.032, i % 2 ? '#5c6468' : '#39424a', '#dfe6e6', 3, i);
  for (const side of [-1, 1]) { // 노 젓는 두 사람
    const x = w / 2 + side * w * 0.27;
    polygon(ctx, [[x - w * 0.035, h * 0.5], [x + w * 0.035, h * 0.5], [x + w * 0.025, h * 0.38], [x - w * 0.025, h * 0.38]], side < 0 ? '#f2d24b' : '#3f6fc0');
    ellipse(ctx, x, h * 0.35, w * 0.022, h * 0.032, '#f0c9a0');
  }
  text(ctx, '李錦記', w / 2, h * 0.2, h * 0.2, '#c81f1f', { font: MYUNGJO, weight: 900, stroke: '#ffe58a', strokeWidth: 14 });
  fill(ctx, '#f3a9c8', 0, h * 0.72, w, h * 0.17);
  text(ctx, '프리미엄 굴소스', w / 2, h * 0.805, h * 0.125, '#8a1250', { weight: 900, max: w * 0.82 });
  fill(ctx, '#2f8a4a', 0, h * 0.89, w, h * 0.11);
}

export function oysterNeck(ctx, w, h) {
  fill(ctx, '#c9241f', 0, 0, w, h);
  fill(ctx, '#e0b94a', 0, 0, w, h * 0.07);
  fill(ctx, '#e0b94a', 0, h * 0.93, w, h * 0.07);
  ellipse(ctx, w / 2, h / 2, h * 0.3, h * 0.36, '#2f7d4f', '#f1cf62', 12);
  text(ctx, '李', w / 2, h / 2, h * 0.42, '#ffe9a0', { font: MYUNGJO });
}

// 병 뒷면이나 종이팩 옆면의 표시사항: 제목, 잔글씨, 바코드
export const backLabel = (background, ink, title = '') => (ctx, w, h) => {
  fill(ctx, background, 0, 0, w, h);
  if (title) text(ctx, title, w / 2, h * 0.11, Math.min(h * 0.1, w * 0.12), ink, { max: w * 0.8 });
  const unit = Math.min(w, h);
  ctx.globalAlpha = 0.6;
  for (let i = 0, y = h * 0.22; y < h * 0.66; i++, y += unit * 0.075) fill(ctx, ink, w * 0.12, y, w * (0.58 + ((i * 7) % 5) * 0.045), unit * 0.026);
  ctx.globalAlpha = 1;
  const bw = w * 0.5, bh = Math.min(h * 0.2, w * 0.3), x = w * 0.38, y = h * 0.94 - bh;
  fill(ctx, '#ffffff', x, y, bw, bh);
  for (let i = 0; i < 24; i++) fill(ctx, '#1b1b1b', x + bw * (0.07 + i * 0.036), y + bh * 0.1, bw * (0.01 + ((i * 5) % 4) * 0.005), bh * 0.8);
};

// 방패(키스톤) 모양. 바깥은 투명하게 둔다
export function heinz(ctx, w, h) {
  const shape = (m) => [
    [w * 0.14 + m, m], [w * 0.86 - m, m], [w * 0.86 - m, h * 0.13], [w - m, h * 0.2], [w * 0.86 - m, h - m], [w * 0.14 + m, h - m], [m, h * 0.2], [w * 0.14 + m, h * 0.13],
  ];
  polygon(ctx, shape(4), '#f7f4e6', '#c9b26a', 8);
  polygon(ctx, shape(w * 0.05), null, '#2f7d3b', 9);
  text(ctx, 'HEINZ', w / 2, h * 0.17, h * 0.15, '#161616', { font: SERIF, weight: 900, max: w * 0.62 });
  text(ctx, 'ESTD 1869', w / 2, h * 0.275, h * 0.04, '#b3231d');
  text(ctx, 'TOMATO', w / 2, h * 0.39, h * 0.15, '#161616', { font: NARROW, weight: 900, max: w * 0.66 });
  text(ctx, 'KETCHUP', w / 2, h * 0.535, h * 0.15, '#161616', { font: NARROW, weight: 900, max: w * 0.68 });
  text(ctx, '57 VARIETIES', w / 2, h * 0.64, h * 0.04, '#2f7d3b');
  ellipse(ctx, w * 0.36, h * 0.74, w * 0.1, h * 0.03, '#3f8f3f', null, 0, 0.5);
  ellipse(ctx, w * 0.62, h * 0.72, w * 0.1, h * 0.03, '#3f8f3f', null, 0, -0.6);
  ellipse(ctx, w / 2, h * 0.8, w * 0.12, h * 0.075, '#cf2318');
  ellipse(ctx, w * 0.46, h * 0.775, w * 0.03, h * 0.016, '#f0897d');
  text(ctx, '✶', w / 2, h * 0.735, h * 0.08, '#2f7d3b');
}

export function samdasu(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0f78c4');
  sky.addColorStop(0.55, '#9ad9ee');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  polygon(ctx, [[0, h * 0.78], [w * 0.18, h * 0.66], [w * 0.4, h * 0.56], [w * 0.5, h * 0.6], [w * 0.62, h * 0.55], [w * 0.84, h * 0.68], [w, h * 0.76], [w, h], [0, h]], '#3f9b46');
  polygon(ctx, [[0, h * 0.9], [w * 0.3, h * 0.78], [w * 0.6, h * 0.86], [w, h * 0.8], [w, h], [0, h]], '#8cc63f');
  fill(ctx, '#0a5a9c', 0, 0, w, h * 0.06);
  text(ctx, '제주', w * 0.27, h * 0.2, h * 0.16, '#d5261f', { style: 'italic', stroke: '#ffffff', strokeWidth: 12 });
  text(ctx, '삼다수', w * 0.52, h * 0.42, h * 0.34, '#12307c', { style: 'italic', weight: 900, max: w * 0.74, stroke: '#ffffff', strokeWidth: 24 });
  text(ctx, '먹는샘물 · 2L', w / 2, h * 0.92, h * 0.09, '#ffffff');
}

export function perrier(ctx, w, h) {
  polygon(ctx, [[0, h * 0.3], [w * 0.3, h * 0.2], [w * 0.7, h * 0.2], [w, h * 0.3], [w, h * 0.72], [w * 0.7, h * 0.82], [w * 0.3, h * 0.82], [0, h * 0.72]], '#e9d84b', '#ffffff', 8);
  ellipse(ctx, w / 2, h / 2, w * 0.31, h * 0.47, '#0d4a33', '#d9c877', 9);
  text(ctx, 'SOURCE', w / 2, h * 0.2, h * 0.085, '#e9d84b');
  text(ctx, 'perrier', w / 2, h * 0.47, h * 0.4, '#ffffff', { font: '"Cooper Black", Georgia, serif', weight: 900, max: w * 0.6, stroke: '#0d4a33', strokeWidth: 16 });
  text(ctx, 'VERGÈZE · FRANCE', w / 2, h * 0.76, h * 0.075, '#ffffff', { max: w * 0.4 });
}

function terraMark(ctx, w, cy, s) {
  const tri = (k) => [[w / 2 - s * k, cy - s * 0.62 * k], [w / 2 + s * k, cy - s * 0.62 * k], [w / 2, cy + s * 1.05 * k]];
  polygon(ctx, tri(1), '#0c4023', '#d5b45c', s * 0.07);
  polygon(ctx, [[w / 2 - s * 0.42, cy + s * 0.22], [w / 2, cy + s * 0.78], [w / 2 + s * 0.42, cy + s * 0.22], [w / 2 + s * 0.24, cy + s * 0.22], [w / 2, cy + s * 0.52], [w / 2 - s * 0.24, cy + s * 0.22]], '#d5b45c');
  text(ctx, 'TERRA', w / 2, cy - s * 0.2, s * 0.62, '#ffffff', { weight: 900, font: NARROW, max: s * 2.1, stroke: '#0c4023', strokeWidth: s * 0.13 });
  text(ctx, 'FROM AGM', w / 2, cy + s * 0.12, s * 0.13, '#ffffff');
}

// 캔은 돌아가도 로고가 보이도록 앞뒤로 두 번 넣는다
export function asahiCan(ctx, w, h) {
  const silver = ctx.createLinearGradient(0, 0, 0, h);
  silver.addColorStop(0, '#d4d9db');
  silver.addColorStop(0.5, '#eef1f2');
  silver.addColorStop(1, '#c2c9cc');
  ctx.fillStyle = silver;
  ctx.fillRect(0, 0, w, h);
  for (const cx of [w / 4, (w * 3) / 4]) {
    const a = w * 0.19;
    polygon(ctx, [[cx - a * 0.8, h * 0.13], [cx + a * 0.8, h * 0.13], [cx + a, h * 0.2], [cx + a, h * 0.8], [cx + a * 0.8, h * 0.87], [cx - a * 0.8, h * 0.87], [cx - a, h * 0.8], [cx - a, h * 0.2]], '#e4e9ea', '#23272a', 6);
    text(ctx, 'SUPER', cx, h * 0.205, h * 0.05, '#d0222a', { font: SERIF, style: 'italic' });
    text(ctx, '"DRY"', cx, h * 0.285, h * 0.095, '#d0222a', { font: SERIF, style: 'italic' });
    text(ctx, 'Asahi', cx, h * 0.45, h * 0.22, '#141618', { font: '"Arial Black", Impact, sans-serif', style: 'italic', weight: 900, max: a * 1.85 });
    text(ctx, '辛口', cx, h * 0.625, h * 0.1, '#141618', { weight: 900 });
    text(ctx, 'スーパードライ', cx, h * 0.75, h * 0.055, '#d0222a', { max: a * 1.5 });
  }
}

export function terraBottle(ctx, w, h) {
  terraMark(ctx, w, h * 0.41, Math.min(w * 0.44, h * 0.52));
}

export function saracco(ctx, w, h) {
  fill(ctx, '#f6f1ec', 0, 0, w, h);
  fill(ctx, '#1d2a20', 0, 0, w, h * 0.4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h * 0.4);
  ctx.clip();
  const colors = ['#e4c43a', '#4f8f3d', '#f1ead2', '#8fb84a', '#2f6d6a', '#d9962e'];
  for (let i = 0; i < 70; i++) { // 스테인드글라스 같은 포도 넝쿨 무늬
    const x = ((i * 0.7549) % 1) * w, y = ((i * 0.5698) % 1) * h * 0.4, r = h * (0.03 + ((i * 7) % 5) * 0.009);
    ellipse(ctx, x, y, r * 1.35, r, colors[i % 6], '#10160f', h * 0.011, i * 1.3);
    if (i % 3 === 0) ellipse(ctx, x, y, r * 0.55, r * 0.4, colors[(i + 2) % 6], '#10160f', h * 0.007, i);
  }
  ctx.restore();
  text(ctx, 'SARACCO', w / 2, h * 0.56, h * 0.15, '#22463a', { font: SERIF, weight: 700, max: w * 0.7 });
  text(ctx, "MOSCATO D'ASTI", w / 2, h * 0.77, h * 0.085, '#3c3a36', { weight: 600, max: w * 0.66 });
  text(ctx, 'DENOMINAZIONE DI ORIGINE', w / 2, h * 0.88, h * 0.045, '#77736c', { weight: 500, max: w * 0.6 });
}

export function donSimon(ctx, w, h) {
  fill(ctx, '#d8b582', 0, 0, w, h);
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 160; i++) fill(ctx, i % 2 ? '#8d6535' : '#fff3da', ((i * 0.618) % 1) * w, ((i * 0.377) % 1) * h, 14, 2);
  ctx.globalAlpha = 1;
  ellipse(ctx, w / 2, h * 0.17, w * 0.4, h * 0.115, '#17633a', '#f5ecd6', 9);
  text(ctx, 'DON', w / 2, h * 0.125, h * 0.065, '#ffffff', { font: SERIF });
  text(ctx, 'SIMON', w / 2, h * 0.195, h * 0.09, '#ffffff', { font: SERIF, max: w * 0.64 });
  text(ctx, 'ORANGE JUICE', w / 2, h * 0.35, h * 0.068, '#17633a', { max: w * 0.86, weight: 900 });
  text(ctx, '100% SQUEEZED', w / 2, h * 0.41, h * 0.036, '#7a4a18', { max: w * 0.7 });
  ellipse(ctx, w * 0.2, h * 0.52, w * 0.14, w * 0.14, '#17633a');
  text(ctx, '100%', w * 0.2, h * 0.52, h * 0.036, '#ffffff');
  ellipse(ctx, w * 0.72, h * 0.83, w * 0.3, w * 0.3, '#ef8a17');
  ellipse(ctx, w * 0.62, h * 0.67, w * 0.15, h * 0.02, '#4d8f3a', null, 0, -0.5);
  orangeHalf(ctx, w * 0.36, h * 0.77, w * 0.33);
}

// 두체스 드 부르고뉴: 어두운 배경의 귀부인 초상
export function duchesse(ctx, w, h) {
  const back = ctx.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, '#3a4030');
  back.addColorStop(1, '#17150f');
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
  const cx = w * 0.52;
  ellipse(ctx, cx, h * 0.72, w * 0.3, h * 0.3, '#a9742a');                    // 금빛 드레스
  polygon(ctx, [[cx - w * 0.09, h * 0.43], [cx + w * 0.09, h * 0.43], [cx, h * 0.62]], '#efd3b4');
  ellipse(ctx, cx, h * 0.24, w * 0.135, h * 0.17, '#241812');                 // 머리
  polygon(ctx, [[cx + w * 0.05, h * 0.1], [cx + w * 0.2, h * 0.3], [cx + w * 0.22, h * 0.58], [cx + w * 0.1, h * 0.4]], '#d9d2bd');
  ellipse(ctx, cx - w * 0.01, h * 0.285, w * 0.095, h * 0.135, '#f3dcc0');
  fill(ctx, '#efd3b4', cx - w * 0.04, h * 0.38, w * 0.08, h * 0.08);
  for (const d of [-1, 1]) ellipse(ctx, cx - w * 0.01 + d * w * 0.038, h * 0.275, w * 0.014, h * 0.009, '#33241a');
  ellipse(ctx, cx - w * 0.01, h * 0.355, w * 0.022, h * 0.009, '#b04a40');
  ellipse(ctx, cx - w * 0.29, h * 0.44, w * 0.045, h * 0.075, '#7d6a4a', null, 0, 0.5); // 손에 앉은 매
  text(ctx, 'DUCHESSE', w / 2, h * 0.73, h * 0.16, '#ffffff', { font: SERIF, weight: 700, max: w * 0.88, stroke: '#17150f', strokeWidth: 12 });
  text(ctx, 'DE BOURGOGNE', w / 2, h * 0.86, h * 0.08, '#f1e3c0', { font: SERIF, max: w * 0.72 });
}

export function duchesseNeck(ctx, w, h) {
  fill(ctx, '#191a16', 0, 0, w, h);
  fill(ctx, '#b99650', 0, 0, w, h * 0.05);
  fill(ctx, '#b99650', 0, h * 0.95, w, h * 0.05);
  text(ctx, 'DUCHESSE', w / 2, h * 0.5, h * 0.32, '#ffffff', { font: SERIF, max: w * 0.62 });
}

// 청정원 순창 장류의 공통 틀: 크림색 바탕, 왼쪽 위 검은 순창 표시, 오른쪽에 제품 이름
function sunchang(ctx, w, h, top, name, kind, accent, picture) {
  fill(ctx, '#f6ecd6', 0, 0, w, h);
  picture();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.37, 0);
  ctx.bezierCurveTo(w * 0.38, h * 0.42, w * 0.3, h * 0.6, 0, h * 0.62);
  ctx.closePath();
  ctx.fillStyle = '#171413';
  ctx.fill();
  ellipse(ctx, w * 0.065, h * 0.14, h * 0.055, h * 0.055, null, '#e23b3b', h * 0.035);
  text(ctx, '청정원', w * 0.21, h * 0.14, h * 0.12, '#ffffff');
  text(ctx, '순창', w * 0.165, h * 0.38, h * 0.27, '#ffffff', { font: MYUNGJO, weight: 900, stroke: '#ffffff', strokeWidth: 3 });
  text(ctx, top, w * 0.67, h * 0.17, h * 0.13, accent, { max: w * 0.5 });
  text(ctx, name, w * 0.67, h * 0.4, h * 0.27, '#1d1714', { weight: 900, max: w * 0.58, stroke: '#f6ecd6', strokeWidth: 10 });
  text(ctx, kind, w * 0.8, h * 0.62, h * 0.13, '#1d1714', { stroke: '#f6ecd6', strokeWidth: 8 });
}

const bowl = (ctx, x, y, r, paste) => {
  ellipse(ctx, x, y, r, r * 0.62, '#4a2a1a');
  ellipse(ctx, x, y - r * 0.08, r * 0.84, r * 0.47, paste);
  ellipse(ctx, x - r * 0.2, y - r * 0.2, r * 0.3, r * 0.1, '#ffffff55', null, 0, -0.3);
};

export function gochujang(ctx, w, h) {
  sunchang(ctx, w, h, '100% 현미', '태양초', '찰고추장', '#b3231d', () => {
    fill(ctx, '#8f1614', 0, h * 0.74, w, h * 0.26);
    for (let i = 0; i < 9; i++) { // 바닥에 깔린 붉은 고추
      ellipse(ctx, w * (0.32 + i * 0.08), h * (0.84 + (i % 3) * 0.045), w * 0.075, h * 0.036, i % 2 ? '#d62a20' : '#b81d18', null, 0, -0.5 + (i % 4) * 0.35);
    }
    bowl(ctx, w * 0.17, h * 0.8, w * 0.13, '#b5201a');
  });
}

export function ssamjang(ctx, w, h) {
  sunchang(ctx, w, h, '고소하고 맛있는', '양념듬뿍', '쌈장', '#c8322a', () => {
    for (let i = 0; i < 12; i++) ellipse(ctx, w * (0.86 + (i % 4) * 0.045), h * (0.05 + Math.floor(i / 4) * 0.075), w * 0.045, h * 0.055, i % 2 ? '#8dc04a' : '#5c9a34', null, 0, i);
    bowl(ctx, w * 0.18, h * 0.8, w * 0.15, '#a5451f');
  });
}

// 통에 붙인 종이테이프에 손으로 쓴 이름
export const handwrittenTape = (name) => (ctx, w, h) => {
  fill(ctx, '#f3e6bd', 0, 0, w, h);
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 14; i++) fill(ctx, '#c9b37a', (i * w) / 14, 0, 3, h);
  ctx.globalAlpha = 1;
  text(ctx, name, w / 2, h * 0.52, h * 0.8, '#23232b', { font: '"Nanum Pen Script", "Apple SD Gothic Neo", cursive', weight: 800, style: 'italic', max: w * 0.86 });
};
