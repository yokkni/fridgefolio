import { SERIF, MYUNGJO, ellipse, fill, polygon, text } from './labels.js';

// 냉동실 식품의 포장 그림. labels.js처럼 색·구도·이름을 참고해 직접 그린다.

// 고르지만 매번 같은 0~1 값의 수열
function dice(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

// 얼어붙은 서리: 흰 점과 뿌연 얼룩
function frost(ctx, w, h, amount, seed = 7) {
  const next = dice(seed);
  for (let i = 0; i < amount; i++) {
    const r = (0.002 + next() ** 3 * 0.01) * w;
    ellipse(ctx, next() * w, next() * h, r, r, `rgba(255,255,255,${0.25 + next() * 0.45})`);
  }
}

// 가루·깨·밥알처럼 알갱이로 찬 면
export const grains = (base, colors, count, size, stretch = 1, seed = 11) => (ctx, w, h) => {
  const next = dice(seed);
  fill(ctx, base, 0, 0, w, h);
  for (let i = 0; i < count; i++) {
    ellipse(ctx, next() * w, next() * h, size * stretch * (0.8 + next() * 0.4), size, colors[i % colors.length], null, 0, next() * Math.PI);
  }
};

function plate(ctx, x, y, r) {
  ellipse(ctx, x, y, r, r * 0.42, '#f7f7f2');
  ellipse(ctx, x, y - r * 0.02, r * 0.85, r * 0.33, '#dfe4df');
}

function dumpling(ctx, x, y, s, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.32);
  ctx.bezierCurveTo(-s * 0.9, -s * 0.75, s * 0.9, -s * 0.75, s, s * 0.32);
  ctx.quadraticCurveTo(0, s * 0.62, -s, s * 0.32);
  ctx.fillStyle = '#f6e3b8';
  ctx.fill();
  ctx.strokeStyle = '#c99c54';
  ctx.lineWidth = s * 0.05;
  ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * s * 0.22, -s * (0.46 - Math.abs(i) * 0.05));
    ctx.quadraticCurveTo(i * s * 0.25 + s * 0.06, -s * 0.2, i * s * 0.2, -s * 0.05);
    ctx.stroke();
  }
  ellipse(ctx, 0, s * 0.35, s * 0.7, s * 0.09, '#d9923a');
  ctx.restore();
}

export function mandu(ctx, w, h) {
  const back = ctx.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, '#2f7d3b');
  back.addColorStop(1, '#174d27');
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
  fill(ctx, '#e9e4d2', 0, 0, w, h * 0.045);
  text(ctx, 'bibigo', w / 2, h * 0.13, h * 0.1, '#ffffff', { max: w * 0.5 });
  text(ctx, '비비고', w / 2, h * 0.205, h * 0.045, '#d9efc4');
  text(ctx, '왕교자', w / 2, h * 0.36, h * 0.19, '#ffffff', { weight: 900, max: w * 0.78, stroke: '#123d1f', strokeWidth: 14 });
  text(ctx, '육즙 가득 · 냉동만두', w / 2, h * 0.49, h * 0.044, '#ffe9a8', { max: w * 0.7 });
  plate(ctx, w / 2, h * 0.77, w * 0.43);
  for (const [x, y, t] of [[0.3, 0.7, -0.15], [0.52, 0.68, 0.1], [0.72, 0.72, 0.2], [0.38, 0.79, 0.05], [0.62, 0.8, -0.1]]) dumpling(ctx, w * x, h * y, w * 0.15, t);
  text(ctx, '1.05kg', w * 0.84, h * 0.94, h * 0.04, '#ffffff');
}

export function pizza(ctx, w, h) {
  fill(ctx, '#d3261f', 0, 0, w, h);
  fill(ctx, '#ffd94a', 0, h * 0.42, w, h * 0.022);
  ellipse(ctx, w * 0.15, h * 0.1, w * 0.1, h * 0.06, '#ffd400');
  text(ctx, '오뚜기', w * 0.15, h * 0.102, h * 0.055, '#d3261f', { weight: 900 });
  text(ctx, '콤비네이션', w * 0.5, h * 0.18, h * 0.1, '#ffffff', { weight: 900, max: w * 0.62 });
  text(ctx, '피자', w * 0.5, h * 0.315, h * 0.17, '#ffe04a', { weight: 900, stroke: '#7d0f0c', strokeWidth: 12 });
  text(ctx, 'FROZEN', w * 0.86, h * 0.1, h * 0.036, '#ffffff');
  const x = w / 2, y = h * 0.75, r = w * 0.32, next = dice(5);
  ellipse(ctx, x, y, r, r, '#c98336');
  ellipse(ctx, x, y, r * 0.9, r * 0.9, '#f6c64f');
  for (let i = 0; i < 46; i++) { const a = next() * 6.28, d = Math.sqrt(next()) * r * 0.82; ellipse(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.09, r * 0.05, i % 2 ? '#fbe08f' : '#e79a35', null, 0, a); }
  for (let i = 0; i < 11; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 11) * r * 0.76; ellipse(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.14, r * 0.14, '#b52e22', '#8e1f18', 3); }
  for (let i = 0; i < 14; i++) { const a = next() * 6.28, d = Math.sqrt(next()) * r * 0.78; ellipse(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.075, r * 0.03, i % 3 ? '#3f8a35' : '#2c2622', null, 0, a); }
}

export function pizzaEdge(ctx, w, h) {
  fill(ctx, '#b81d18', 0, 0, w, h);
  text(ctx, '오뚜기 콤비네이션 피자', w / 2, h / 2, h * 0.55, '#ffe04a', { max: w * 0.8 });
}

function berry(ctx, x, y, r, shade) {
  ellipse(ctx, x, y, r, r, shade);
  ellipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.3, '#a9b6e855', null, 0, -0.6);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ellipse(ctx, x + Math.cos(a) * r * 0.24, y + Math.sin(a) * r * 0.24, r * 0.15, r * 0.08, '#1b1f45', null, 0, a); }
}

export function blueberries(ctx, w, h) {
  const next = dice(23);
  fill(ctx, '#e9eefb', 0, 0, w, h);
  fill(ctx, '#3b3f96', 0, 0, w, h * 0.4);
  fill(ctx, '#ffffff', 0, h * 0.065, w, h * 0.008); // 지퍼 자리
  text(ctx, 'FROZEN', w / 2, h * 0.13, h * 0.045, '#c9d3ff');
  text(ctx, '블루베리', w / 2, h * 0.235, h * 0.13, '#ffffff', { weight: 900, max: w * 0.84 });
  text(ctx, 'BLUEBERRIES', w / 2, h * 0.34, h * 0.05, '#ffffff', { max: w * 0.7 });
  for (let i = 0; i < 95; i++) berry(ctx, next() * w, h * (0.47 + (i / 95) * 0.52), w * 0.07, ['#39407f', '#2d3270', '#4a5299'][i % 3]);
  frost(ctx, w, h, 60);
  polygon(ctx, [[w * 0.6, h * 0.42], [w * 0.95, h * 0.42], [w * 0.95, h * 0.5], [w * 0.6, h * 0.5]], '#ffffff');
  text(ctx, '1kg', w * 0.775, h * 0.462, h * 0.055, '#3b3f96', { weight: 900 });
}

// 투명한 봉지 위에 찍힌 글자만 그린다(바탕은 투명)
export function rockIce(ctx, w, h) {
  ctx.beginPath();
  ctx.roundRect(w * 0.16, h * 0.24, w * 0.68, h * 0.42, h * 0.06);
  ctx.fillStyle = '#1769c0';
  ctx.fill();
  text(ctx, '단단하고 천천히 녹는', w / 2, h * 0.31, h * 0.055, '#d3ecff', { max: w * 0.56 });
  text(ctx, '돌얼음', w / 2, h * 0.455, h * 0.21, '#ffffff', { weight: 900, max: w * 0.6 });
  text(ctx, '식용얼음 · 3kg', w / 2, h * 0.6, h * 0.055, '#ffffff');
}

export function breadLabel(ctx, w, h) {
  fill(ctx, '#fff6df', 0, 0, w, h);
  fill(ctx, '#c9772c', 0, 0, w, h * 0.16);
  fill(ctx, '#c9772c', 0, h * 0.86, w, h * 0.14);
  text(ctx, '우유식빵', w / 2, h * 0.48, h * 0.36, '#7a4316', { font: MYUNGJO, weight: 900, max: w * 0.84, stroke: '#7a4316', strokeWidth: 3 });
  text(ctx, 'MILK BREAD', w / 2, h * 0.74, h * 0.12, '#b98347');
}

export const priceLabel = (title, sub, accent) => (ctx, w, h) => {
  fill(ctx, '#ffffff', 0, 0, w, h);
  fill(ctx, accent, 0, 0, w, h * 0.38);
  text(ctx, title, w / 2, h * 0.2, h * 0.26, '#ffffff', { max: w * 0.9 });
  text(ctx, sub, w / 2, h * 0.52, h * 0.15, '#2b2b2b', { max: w * 0.88 });
  const next = dice(3);
  for (let x = w * 0.12; x < w * 0.86;) { const t = w * (0.006 + next() * 0.014); fill(ctx, '#1b1b1b', x, h * 0.67, t, h * 0.25); x += t + w * 0.012; }
};

// 마블링이 있는 등심. outline은 0~1 좌표의 윤곽
export const steak = (outline) => (ctx, w, h) => {
  const next = dice(41);
  fill(ctx, '#8e2b33', 0, 0, w, h);
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    let x = next() * w, y = next() * h, a = next() * 6.28;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { a += (next() - 0.5) * 1.4; x += Math.cos(a) * w * 0.035; y += Math.sin(a) * w * 0.035; ctx.lineTo(x, y); }
    ctx.strokeStyle = i % 3 ? '#e7b9ae' : '#c9747a';
    ctx.lineWidth = w * (0.003 + next() * 0.007);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(w * 0.66, h * 0.4, w * 0.12, h * 0.05, 0.7, 0, 7);
  ctx.fillStyle = '#f0d9c6';
  ctx.fill();
  polygon(ctx, outline.map(([x, y]) => [x * w, (1 - y) * h]), null, '#f3e2cf', w * 0.065);
  frost(ctx, w, h, 130, 9);
};

// 삼겹살 한 줄: 살코기와 비계가 번갈아 난 물결 띠
export const porkBelly = (seed) => (ctx, w, h) => {
  const bands = [['#f5e4d6', 0], ['#d98583', 0.16], ['#f7e8dc', 0.36], ['#cf7476', 0.5], ['#f5e4d6', 0.7], ['#dc8f8b', 0.82]];
  for (const [color, top] of bands) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 24; i++) ctx.lineTo((i / 24) * w, h * (top + (top ? Math.sin(i * 0.55 + seed + top * 9) * 0.05 : 0)));
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  frost(ctx, w, h, 60, seed + 13);
};

// ---------- 냉동실 문

export function perillaOil(ctx, w, h) {
  fill(ctx, '#f4e3ae', 0, 0, w, h);
  fill(ctx, '#5b3a16', 0, 0, w, h * 0.07);
  fill(ctx, '#5b3a16', 0, h * 0.93, w, h * 0.07);
  text(ctx, '방앗간에서 짠', w / 2, h * 0.2, h * 0.09, '#7b5a22');
  text(ctx, '들기름', w / 2, h * 0.44, h * 0.27, '#4a2b0c', { font: MYUNGJO, weight: 900, max: w * 0.8, stroke: '#4a2b0c', strokeWidth: 4 });
  for (let i = -1; i <= 1; i++) { // 들깻잎
    ellipse(ctx, w * (0.5 + i * 0.13), h * 0.73, h * 0.085, h * 0.115, i ? '#5d8c35' : '#74a343', '#3f6a22', 4, i * 0.5);
  }
}

export function sesame(ctx, w, h) {
  fill(ctx, '#fff8e6', 0, 0, w, h);
  fill(ctx, '#d38b2a', 0, 0, w, h * 0.2);
  text(ctx, '볶음', w / 2, h * 0.1, h * 0.13, '#ffffff');
  text(ctx, '통깨', w / 2, h * 0.53, h * 0.46, '#6a3e10', { font: MYUNGJO, weight: 900, stroke: '#6a3e10', strokeWidth: 4 });
  grainsAlong(ctx, w, h * 0.88);
}

function grainsAlong(ctx, w, y) {
  const next = dice(8);
  for (let i = 0; i < 44; i++) ellipse(ctx, next() * w, y + (next() - 0.5) * w * 0.05, w * 0.012, w * 0.006, i % 2 ? '#e0bd7c' : '#c89a50', null, 0, next() * 3);
}

export function chiliPowder(ctx, w, h) {
  fill(ctx, '#fff3e6', 0, 0, w, h);
  fill(ctx, '#b51f17', 0, h * 0.78, w, h * 0.22);
  text(ctx, '국산 태양초', w / 2, h * 0.18, h * 0.16, '#b51f17');
  text(ctx, '고춧가루', w / 2, h * 0.5, h * 0.36, '#b51f17', { weight: 900, max: w * 0.86 });
  text(ctx, '김치용 · 양념용', w / 2, h * 0.89, h * 0.12, '#ffffff');
}

export function chocoPowder(ctx, w, h) {
  fill(ctx, '#ffd21f', 0, 0, w, h);
  const cx = w / 2;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.72);
  ctx.bezierCurveTo(w * 0.3, h * 0.55, w * 0.6, h * 0.92, w, h * 0.66);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fillStyle = '#5a2c14';
  ctx.fill();
  text(ctx, 'Nesquik', cx, h * 0.22, h * 0.19, '#2458b8', { weight: 900, max: w * 0.4, stroke: '#ffffff', strokeWidth: 16 });
  text(ctx, '초코맛', cx, h * 0.42, h * 0.14, '#5a2c14', { weight: 900 });
  polygon(ctx, [[cx - w * 0.05, h * 0.54], [cx + w * 0.05, h * 0.54], [cx + w * 0.04, h * 0.9], [cx - w * 0.04, h * 0.9]], '#ffffff'); // 초코우유 잔
  polygon(ctx, [[cx - w * 0.045, h * 0.61], [cx + w * 0.045, h * 0.61], [cx + w * 0.036, h * 0.88], [cx - w * 0.036, h * 0.88]], '#a9683a');
}

export const haagenDazs = (flavour, accent) => (ctx, w, h) => {
  fill(ctx, '#f8f1e4', 0, 0, w, h);
  fill(ctx, '#6d1230', 0, 0, w, h * 0.13);
  fill(ctx, accent, 0, h * 0.72, w, h * 0.28);
  for (const x of [0.25, 0.75]) { // 앞뒤로 한 번씩
    ellipse(ctx, w * x, h * 0.42, w * 0.17, h * 0.24, '#6d1230', '#c8a050', h * 0.025);
    text(ctx, 'Häagen-Dazs', w * x, h * 0.42, h * 0.17, '#ffffff', { font: SERIF, weight: 700, style: 'italic', max: w * 0.29 });
    text(ctx, flavour, w * x, h * 0.855, h * 0.12, '#ffffff', { max: w * 0.36 });
  }
};

export function together(ctx, w, h) {
  fill(ctx, '#f3bf2e', 0, 0, w, h);
  fill(ctx, '#fff4cf', 0, h * 0.8, w, h * 0.2);
  for (const x of [0.25, 0.75]) {
    text(ctx, '빙그레', w * x, h * 0.13, h * 0.1, '#c22a22');
    text(ctx, '투게더', w * x, h * 0.42, h * 0.38, '#5b2b10', { weight: 900, max: w * 0.36, stroke: '#fff4cf', strokeWidth: 14 });
    text(ctx, '바닐라맛 아이스크림', w * x, h * 0.9, h * 0.1, '#5b2b10', { max: w * 0.34 });
    for (const [dx, dy] of [[-0.03, 0.72], [0.035, 0.72], [0, 0.66]]) ellipse(ctx, w * (x + dx), h * dy, w * 0.04, h * 0.09, '#fffaf0', '#ead9a4', 3);
  }
}

export function melona(ctx, w, h) {
  fill(ctx, '#8fce5a', 0, 0, w, h);
  for (let i = 0; i < 9; i++) { ctx.strokeStyle = '#a9dd78'; ctx.lineWidth = w * 0.02; ctx.beginPath(); ctx.moveTo(w * (i * 0.2 - 0.4), h); ctx.lineTo(w * (i * 0.2), 0); ctx.stroke(); }
  text(ctx, '빙그레', w / 2, h * 0.12, h * 0.045, '#ffffff');
  for (const [i, letter] of [...'메로나'].entries()) text(ctx, letter, w * (0.44 + (i % 2) * 0.12), h * (0.25 + i * 0.15), h * 0.17, '#ffffff', { weight: 900, stroke: '#23752d', strokeWidth: 18 });
  ctx.beginPath(); // 멜론 한 조각
  ctx.arc(w / 2, h * 0.73, w * 0.36, 0.1, Math.PI - 0.1);
  ctx.fillStyle = '#e8f3a8';
  ctx.fill();
  ctx.strokeStyle = '#3f8f35';
  ctx.lineWidth = w * 0.06;
  ctx.stroke();
}

export function samanco(ctx, w, h) {
  fill(ctx, '#f7c531', 0, 0, w, h);
  fill(ctx, '#c9281f', 0, 0, w, h * 0.12);
  fill(ctx, '#c9281f', 0, h * 0.88, w, h * 0.12);
  text(ctx, '붕어', w / 2, h * 0.25, h * 0.15, '#c9281f', { weight: 900, stroke: '#ffffff', strokeWidth: 14 });
  text(ctx, '싸만코', w / 2, h * 0.41, h * 0.15, '#c9281f', { weight: 900, max: w * 0.82, stroke: '#ffffff', strokeWidth: 14 });
  const y = h * 0.68;
  polygon(ctx, [[w * 0.68, y], [w * 0.93, y - h * 0.09], [w * 0.88, y], [w * 0.93, y + h * 0.09]], '#c9823a', '#8a4f1d', 6);
  ellipse(ctx, w * 0.44, y, w * 0.33, h * 0.11, '#d9954a', '#8a4f1d', 6);
  ellipse(ctx, w * 0.24, y - h * 0.02, w * 0.03, w * 0.03, '#4a2810');
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(w * (0.42 + (i % 3) * 0.1), y + (i < 3 ? -0.035 : 0.035) * h, w * 0.05, -1.4, 1.4); ctx.stroke(); }
}

export function worldCone(ctx, w, h) {
  fill(ctx, '#1f3f94', 0, 0, w, h);
  fill(ctx, '#d42a2a', 0, 0, w, h * 0.12);
  for (const x of [0.25, 0.75]) {
    text(ctx, '월드콘', w * x, h * 0.27, h * 0.13, '#ffffff', { weight: 900, max: w * 0.34, stroke: '#d42a2a', strokeWidth: 12 });
    text(ctx, '바닐라', w * x, h * 0.4, h * 0.055, '#ffe06a');
  }
  ctx.strokeStyle = '#e8b85c';
  ctx.lineWidth = w * 0.008;
  for (let i = -6; i < 16; i++) for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo((i * w) / 10, h * 0.5); ctx.lineTo((i * w) / 10 + d * w * 0.3, h); ctx.stroke(); }
}
