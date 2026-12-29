import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const DISPLAY = { width: 0.27, height: 0.13 };

//      a
//    f   b
//      g
//    e   c
//      d
const SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', '-': 'g' };

function drawDigit(ctx, char, x, y, w, h) {
  const t = 13, gap = 3, half = h / 2;
  const bar = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  ctx.lineWidth = t;
  ctx.lineCap = 'butt';
  const inset = t / 2 + gap;
  const draw = {
    a: () => bar(x + inset, y, x + w - inset, y),
    b: () => bar(x + w, y + inset, x + w, y + half - inset),
    c: () => bar(x + w, y + half + inset, x + w, y + h - inset),
    d: () => bar(x + inset, y + h, x + w - inset, y + h),
    e: () => bar(x, y + half + inset, x, y + h - inset),
    f: () => bar(x, y + inset, x, y + half - inset),
    g: () => bar(x + inset, y + half, x + w - inset, y + half),
  };
  for (const name of SEGMENTS[char]) draw[name]();
}

function screenTexture({ freezer, refrigerator }, anisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * DISPLAY.height) / DISPLAY.width);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0b0f11';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const font = 'system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif';
  const zone = (center, label, value) => {
    ctx.fillStyle = '#9fb4b8';
    ctx.font = `500 60px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText(label, center, 118);

    ctx.strokeStyle = ctx.fillStyle = '#e4fbff';
    const w = 72, h = 150, space = 34, chars = [...String(value)];
    const widthOf = (char) => (char === '1' ? 10 : char === '-' ? 52 : w); // 1과 -는 좁게 차지한다
    const total = chars.reduce((sum, char) => sum + widthOf(char), (chars.length - 1) * space);
    let x = center - total / 2;
    for (const char of chars) {
      const own = widthOf(char);
      if (char === '1') drawDigit(ctx, char, x + own - w, 180, w, h);
      else drawDigit(ctx, char, x, 180, own, h);
      x += own + space;
    }
    ctx.font = `500 44px ${font}`;
    ctx.textAlign = 'left';
    ctx.fillText('°C', center + total / 2 + 24, 208);
  };
  zone(262, '냉동', freezer);
  zone(752, '냉장', refrigerator);
  ctx.fillStyle = '#2b3639';
  ctx.fillRect(511, 84, 2, 262);

  ctx.fillStyle = '#7f9498';
  ctx.font = `500 46px ${font}`;
  ctx.textAlign = 'center';
  ['특냉', '온도조절', '잠금'].forEach((text, i) => ctx.fillText(text, 200 + i * 312, 438));

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

// 원점은 문 앞면 위, 스크린의 중앙
export function createDisplay({ temperatures, anisotropy }) {
  const display = new THREE.Group();
  const glass = new THREE.Mesh(
    new RoundedBoxGeometry(DISPLAY.width + 0.008, DISPLAY.height + 0.008, 0.008, 4, 0.0035),
    new THREE.MeshStandardMaterial({ color: '#0b0f11', roughness: 0.25 }),
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(DISPLAY.width, DISPLAY.height),
    new THREE.MeshBasicMaterial({ map: screenTexture(temperatures, anisotropy), toneMapped: false }),
  );
  screen.position.z = 0.0045;
  glass.receiveShadow = true;
  display.add(glass, screen);
  return display;
}
