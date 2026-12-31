import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as L from './labels.js';

// 문 수납칸과 선반의 물건이 함께 쓰는 재질·병 모양·칸
export const BIN = { width: 0.4, depth: 0.115 };
export const LABEL_TURN = 0.62; // 문을 열고 볼 때 라벨이 정면으로 오도록 병을 돌려 놓는 각도

export const solid = (color, roughness = 0.45, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
export const clear = (color, opacity) => solid(color, 0.08, { transparent: true, opacity, depthWrite: false });

export function part(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = !material.transparent; // 재질 배열(종이팩)은 그림자를 드리운다
  m.receiveShadow = true;
  return m;
}

export function group(...children) {
  const g = new THREE.Group();
  g.add(...children);
  return g;
}

export const cylinder = (r, h, material, y = 0, top = r) => part(new THREE.CylinderGeometry(top, r, h, 40), material, 0, y + h / 2);

// ---------- 라벨

export const labelInside = solid('#e8eeee', 0.7, { side: THREE.BackSide });

// 병 표면(radiusAt)을 따라 y0~y1 높이에 붙는 라벨. arc는 감싸는 각도이고 가운데가 -z를 향한다
export function sticker(radiusAt, y0, y1, arc, draw, { cutout = false, tilt = 0 } = {}) {
  const steps = 14, points = [];
  for (let i = 0; i <= steps; i++) {
    const y = y0 + ((y1 - y0) * i) / steps;
    points.push(new THREE.Vector2(radiusAt(y) + 0.0009, y));
  }
  const width = 768, height = (width * (y1 - y0)) / (radiusAt((y0 + y1) / 2) * arc);
  const map = L.paint(width, height, draw);
  const material = solid('#ffffff', 0.55, { map, ...(cutout ? { transparent: true, alphaTest: 0.4 } : {}) });
  const m = part(new THREE.LatheGeometry(points, 40, Math.PI - arc / 2, arc), material);
  m.renderOrder = 3;
  if (!cutout) m.add(part(m.geometry, labelInside)); // 투명한 병 너머로는 글자 대신 라벨의 흰 안쪽이 보인다
  m.rotation.z = tilt;
  return m;
}

// 앞 라벨 반대편에 붙는 표시사항 라벨
export function backSticker(radiusAt, y0, y1, background, ink, title) {
  const m = sticker(radiusAt, y0, y1, 1.5, L.backLabel(background, ink, title));
  m.rotation.y = Math.PI;
  return m;
}

// ---------- 병 모양

// 높이 y에서의 반지름: 몸통 → 어깨 곡선 → 목
export const silhouette = ({ r, shoulder, neck, neckY }) => (y) => {
  if (y < 0.006) return r * (0.88 + 0.12 * Math.sqrt(y / 0.006));
  if (y <= shoulder) return r;
  if (y >= neckY) return neck;
  return THREE.MathUtils.lerp(r, neck, THREE.MathUtils.smoothstep(y, shoulder, neckY));
};

export function lathe(radiusAt, height, material, inset = 0) {
  const points = [new THREE.Vector2(0, inset)];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const y = inset + ((height - inset) * i) / steps;
    points.push(new THREE.Vector2(Math.max(0.001, radiusAt(y) - inset), y));
  }
  points.push(new THREE.Vector2(0, height));
  return part(new THREE.LatheGeometry(points, 40), material);
}

export function bottle({ height, level, glass, liquid, cap, capHeight = 0.018, radiusAt }) {
  const shell = lathe(radiusAt, height, glass);
  shell.renderOrder = 1;
  const g = group(lathe(radiusAt, level, liquid, 0.0025), shell);
  if (cap) g.add(cylinder(radiusAt(height) + 0.0025, capHeight, cap, height - capHeight * 0.55));
  return g;
}

// ---------- 내용물

export const glassMaterial = clear('#e9f5f4', 0.28);
export const gold = solid('#d2a758', 0.32, { metalness: 0.45 });

export function jar({ r, h, fill, lid, ajar = 0 }) {
  const radiusAt = silhouette({ r, shoulder: h * 0.84, neck: r * 0.88, neckY: h * 0.94 });
  const shell = lathe(radiusAt, h, glassMaterial);
  shell.renderOrder = 1;
  const top = cylinder(r * 0.95, 0.017, lid);
  top.geometry.translate(0, 0.0085, 0);
  top.position.set(ajar * 0.012, h - 0.006 + ajar * 0.004, 0);
  top.rotation.z = -ajar * 0.16; // 대충 얹어 둔 뚜껑
  return { object: group(lathe(radiusAt, h * 0.86, fill, 0.0025), shell, top), radiusAt };
}

// 위로 갈수록 넓어지는 둥근 사각 통. y는 바닥에서 시작한다
export function taperedBox(width, height, depth, radius, taper) {
  const geometry = new RoundedBoxGeometry(width, height, depth, 5, radius).translate(0, height / 2, 0);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = THREE.MathUtils.lerp(taper, 1, p.getY(i) / height);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// 고르지만 규칙적이지 않은 0~1 값
export const scatter = (i, k) => (((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1;

// ---------- 문 수납칸

export const rail = solid('#c3cfcf', 0.4);
export const acrylic = clear('#d3e9ea', 0.34);

// 앞과 양옆에 두르는 투명한 턱과 테두리
export function guard(height) {
  const { width, depth } = BIN, t = 0.005;
  const g = group(
    part(new THREE.BoxGeometry(width, height, t), acrylic, 0, height / 2, -depth + t / 2),
    part(new RoundedBoxGeometry(width + 0.002, 0.009, 0.009, 3, 0.003), rail, 0, height, -depth + t / 2),
  );
  for (const side of [-1, 1]) {
    g.add(
      part(new THREE.BoxGeometry(t, height, depth - t), acrylic, side * (width / 2 - t / 2), height / 2, -(depth - t) / 2),
      part(new RoundedBoxGeometry(0.009, 0.009, depth, 3, 0.003), rail, side * (width / 2 - t / 2), height, -depth / 2),
    );
  }
  for (const child of g.children) if (child.material === acrylic) child.renderOrder = 2;
  return g;
}

export function bin(lipHeight) {
  const { width, depth } = BIN, t = 0.005;
  return group(part(new THREE.BoxGeometry(width, t, depth), solid('#e6eeed', 0.5), 0, -t / 2, -depth / 2), guard(lipHeight));
}

// 물건 하나를 칸에 놓는다. x: 가로 위치(+가 보는 쪽에서 왼쪽), z: 앞뒤 위치, turn: 돌아간 정도,
// face: 보는 사람 쪽으로 미리 돌려 놓는 각도(왼쪽 문은 부호가 반대),
// lean: 옆으로 기댄 각도(+면 +x 쪽), r: 바닥 반지름, lying: 옆으로 누운 상태
export function place(target, item, { x, z = -0.058, turn = 0, face = LABEL_TURN, lean = 0, r = 0.03, lying = false, scale = 1 }) {
  item.rotation.y = face + turn;
  const holder = group(item);
  if (lying) {
    item.rotation.y = turn;
    item.position.y = -lying / 2;
    holder.rotation.set(0, lean, Math.PI / 2, 'YXZ');
    holder.position.set(x, r, z);
  } else {
    holder.rotation.z = -lean;
    holder.position.set(x, r * Math.sin(Math.abs(lean)), z);
  }
  holder.scale.setScalar(scale);
  target.add(holder);
}

// i마다 다른 방향으로 굴려 (x, y, z)에 놓은 도형
export const tumble = (geometry, i, x, y, z) => geometry
  .applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(scatter(i, 1) * 6, scatter(i, 2) * 6, scatter(i, 3) * 6)))
  .translate(x, y, z);
