import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as L from './labels.js';
import * as F from './freezerLabels.js';
import { LABEL_TURN, bin, bottle, clear, cylinder, group, jar, lathe, part, place, scatter, silhouette, solid, sticker, taperedBox } from './kit.js';

// 냉동실 안과 문에 들어가는 것들. 봉지·상자·쟁반은 모두 +z가 앞면이고 바닥이 y = 0이다.
const { lerp } = THREE.MathUtils;
const FLOORS = { spices: 1.6, pints: 1.31, powders: 1.0, bars: 0.7, tubs: 0.42, oils: 0.1 };
const LIPS = { spices: 0.043, pints: 0.036, powders: 0.06, bars: 0.07, tubs: 0.045, oils: 0.06 };

const map = (width, height, draw, roughness = 0.5) => solid('#ffffff', roughness, { map: L.paint(width, height, draw) });
const spread = (i, k) => scatter(i, k) - 0.5; // -0.5 ~ 0.5

// 위아래가 납작하게 봉해진 봉지. standing이면 바닥이 통통해서 세워지는 봉지가 된다
function pouchGeometry(w, h, d, { standing = false, crumple = 0.003, seed = 1 } = {}) {
  const sides = [1, -1].map((side) => {
    const geometry = new THREE.PlaneGeometry(w, h, 32, 32);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (w / 2), t = p.getY(i) / h + 0.5;
      const across = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6));
      const top = Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.3) / 0.64) ** 2.2));
      const bottom = standing ? 1 : Math.sqrt(Math.max(0, 1 - Math.max(0, (0.3 - t) / 0.24) ** 2.2));
      const full = across * top * bottom;
      const folds = Math.sin(u * 9 + seed * 3 + t * 5) * Math.sin(t * 13 + seed + u * 3) + 0.6 * Math.sin(u * 21 - t * 17 + seed * 7);
      p.setXYZ(i, p.getX(i) * (1 - 0.05 * top * bottom), t * h, d / 2 * full + folds * crumple * Math.min(1, full * 1.5) + 0.0004);
    }
    if (side < 0) geometry.rotateY(Math.PI);
    geometry.computeVertexNormals();
    return geometry;
  });
  return mergeGeometries(sides, true);
}

const pouch = (w, h, d, material, options) => part(pouchGeometry(w, h, d, options), [material, material]);

// 모서리가 거친 얼음 덩어리
function chunk(size, seed) {
  const geometry = new THREE.IcosahedronGeometry(size, 1);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { // 같은 자리의 꼭짓점은 같은 만큼 움직여야 틈이 생기지 않는다
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.2 * Math.sin((x * 3 + y * 5 + z * 7) / size + seed * 2.3);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const tumble = (geometry, i, x, y, z) => geometry
  .applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(scatter(i, 1) * 6, scatter(i, 2) * 6, scatter(i, 3) * 6)))
  .translate(x, y, z);

const iceMaterial = solid('#d9f0fb', 0.12, { transparent: true, opacity: 0.82 });
const paleIce = solid('#f3fbff', 0.3, { flatShading: true });
const blueIce = solid('#bfe2f4', 0.16, { flatShading: true });
const film = clear('#eef8fb', 0.22);

// ---------- 얼음칸

function iceBin() {
  const w = 0.43, d = 0.36, h = 0.082, t = 0.005;
  const wall = clear('#a9d5ea', 0.42), cubes = [[], []];
  for (let i = 0; i < 150; i++) {
    const s = 0.024 + scatter(i, 4) * 0.004, layer = i % 3;
    const cube = new RoundedBoxGeometry(s, s, s, 2, 0.004);
    cubes[i % 2].push(tumble(cube, i, spread(i, 5) * (w - 0.05), 0.022 + layer * 0.026 + scatter(i, 6) * 0.008, -0.025 - scatter(i, 7) * (d - 0.05)));
  }
  const front = part(new RoundedBoxGeometry(w, h, 0.008, 3, 0.003), wall, 0, h / 2, 0);
  front.renderOrder = 2;
  const g = group(
    part(mergeGeometries(cubes[0]), iceMaterial), part(mergeGeometries(cubes[1]), solid('#eaf7fd', 0.2)),
    part(new THREE.BoxGeometry(w, t, d), solid('#d5e9f2', 0.4), 0, t / 2, -d / 2),
    front,
    part(new RoundedBoxGeometry(w + 0.004, 0.012, 0.016, 3, 0.004), solid('#eef4f6', 0.4), 0, h, 0.002),
    part(new RoundedBoxGeometry(0.12, 0.012, 0.018, 3, 0.005), solid('#8fb9cc', 0.4), 0, h - 0.018, 0.009), // 손잡이
  );
  for (const side of [-1, 1]) g.add(part(new THREE.BoxGeometry(t, h, d), wall, side * (w / 2 - t / 2), h / 2, -d / 2));
  return g;
}

// 얼음칸 위쪽 레일에 걸린 얼음틀 두 개. 앞의 것은 조금 빠져나와 있다
function iceTray() {
  const w = 0.2, d = 0.11, columns = 7, rows = 3, h = 0.03;
  const tray = solid('#7fb4d1', 0.45), ice = [];
  const outline = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, d], [-w / 2, d]].map(([x, y]) => new THREE.Vector2(x, y)));
  const px = (w - 0.012) / columns, pz = (d - 0.012) / rows;
  for (let c = 0; c < columns; c++) for (let r = 0; r < rows; r++) {
    const x = -w / 2 + 0.006 + px * (c + 0.5), z = 0.006 + pz * (r + 0.5), a = px / 2 - 0.002, b = pz / 2 - 0.002;
    outline.holes.push(new THREE.Path([[x - a, z - b], [x - a, z + b], [x + a, z + b], [x + a, z - b]].map(([i, j]) => new THREE.Vector2(i, j))));
    ice.push(new RoundedBoxGeometry(a * 2, 0.014, b * 2, 2, 0.003).translate(x, h - 0.006, -z));
  }
  return group(
    part(new THREE.ExtrudeGeometry(outline, { depth: 0.004, bevelEnabled: false }).rotateX(-Math.PI / 2), tray, 0, h - 0.004, 0),
    part(taperedBox(w - 0.008, h - 0.012, d - 0.008, 0.004, 0.92), tray, 0, 0, -d / 2),
    part(mergeGeometries(ice), solid('#e4f5fc', 0.15)),
  );
}

function rockIceBag(seed) {
  const w = 0.205, h = 0.225, d = 0.1;
  const ice = [[], []];
  for (let i = 0; i < 46; i++) {
    const n = i + seed * 50, u = spread(n, 4) * 1.5, t = 0.1 + scatter(n, 5) * 0.6;
    const room = Math.sqrt(1 - Math.abs(u) ** 2.6) * (d / 2 - 0.03);
    ice[i % 2].push(tumble(chunk(0.017 + scatter(n, 6) * 0.007, n), n, u * (w / 2) * 0.92, t * h, spread(n, 7) * 2 * room));
  }
  const shell = pouch(w, h, d, film, { crumple: 0.0035, seed });
  shell.renderOrder = 1;
  const print = solid('#ffffff', 0.35, { map: L.paint(700, (700 * h) / w, F.rockIce), transparent: true, alphaTest: 0.3 });
  const surface = pouchGeometry(w, h, d + 0.005, { crumple: 0.0035, seed });
  const art = part(surface, [print, new THREE.MeshBasicMaterial({ visible: false })]);
  art.renderOrder = 2;
  return group(part(mergeGeometries(ice[0]), paleIce), part(mergeGeometries(ice[1]), blueIce), shell, art);
}

// ---------- 선반

function riceBox(kind, lidColor) {
  const w = 0.138, h = 0.05, d = 0.105;
  const [base, colors] = kind === 'white' ? ['#eeece4', ['#ffffff', '#fbfaf5', '#e2dfd4']] : ['#b79aa0', ['#d9c3c4', '#8d6a78', '#efe3dd', '#5b3d4c']];
  const rice = map(512, 256, F.grains(base, colors, 1500, 5, 2.1), 0.75);
  const glass = part(new RoundedBoxGeometry(w, h, d, 4, 0.01), clear('#dcefee', 0.3), 0, h / 2, 0);
  glass.renderOrder = 1;
  const lid = solid(lidColor, 0.45);
  const g = group(
    part(new RoundedBoxGeometry(w - 0.009, h - 0.013, d - 0.009, 4, 0.007), rice, 0, (h - 0.013) / 2 + 0.004, 0), glass,
    part(new RoundedBoxGeometry(w + 0.005, 0.01, d + 0.005, 3, 0.004), lid, 0, h + 0.002, 0),
    part(new RoundedBoxGeometry(w - 0.02, 0.004, d - 0.02, 3, 0.0018), lid, 0, h + 0.0075, 0),
    part(new RoundedBoxGeometry(0.044, 0.017, 0.003, 2, 0.0014), lid, 0, h - 0.004, d / 2 + 0.004),
  );
  for (const side of [-1, 1]) g.add(part(new RoundedBoxGeometry(0.003, 0.017, 0.036, 2, 0.0014), lid, side * (w / 2 + 0.004), h - 0.004, 0));
  return g;
}
const RICE_STEP = 0.06;

function manduBag(seed) {
  const w = 0.215, h = 0.285;
  return pouch(w, h, 0.075, map(768, (768 * h) / w, F.mandu, 0.32), { standing: true, seed });
}

function blueberryBag() {
  const w = 0.145, h = 0.215;
  return pouch(w, h, 0.07, map(640, (640 * h) / w, F.blueberries, 0.35), { standing: true, seed: 4 });
}

// 비닐에 담긴 채 얼린 식빵. 앞에서 단면이 보이고 봉지 입구는 뒤쪽 위로 묶었다
function breadLoaf() {
  const w = 0.108, slice = 0.0145, count = 11;
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.46, 0);
  shape.lineTo(w * 0.46, 0);
  shape.lineTo(w * 0.46, w * 0.62);
  shape.bezierCurveTo(w * 0.62, w * 0.98, w * 0.22, w * 1.06, 0, w);
  shape.bezierCurveTo(-w * 0.22, w * 1.06, -w * 0.62, w * 0.98, -w * 0.46, w * 0.62);
  shape.closePath();
  const crumbMap = L.paint(256, 256, F.grains('#f7ead0', ['#fff8e8', '#eedcb9', '#ffffff'], 420, 2.4, 1.5));
  crumbMap.wrapS = crumbMap.wrapT = THREE.RepeatWrapping;
  crumbMap.repeat.set(9, 9);
  const crumb = solid('#ffffff', 0.85, { map: crumbMap }), crust = solid('#b8702f', 0.75);
  const toast = new THREE.ExtrudeGeometry(shape, { depth: slice - 0.004, bevelThickness: 0.0012, bevelSize: 0.0014, bevelOffset: -0.0014, bevelSegments: 2, curveSegments: 14 });
  const length = slice * count, g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const s = part(toast, [crumb, crust], spread(i, 1) * 0.003, 0.002, -slice * (i + 1));
    s.rotation.set(spread(i, 2) * 0.05, 0, spread(i, 3) * 0.05);
    g.add(s);
  }
  const wrap = part(new RoundedBoxGeometry(w + 0.012, w + 0.01, length + 0.014, 5, 0.018), clear('#f4fbff', 0.2), 0, (w + 0.01) / 2, -length / 2);
  const label = part(new THREE.PlaneGeometry(0.074, 0.034), map(512, 235, F.breadLabel), 0.004, 0.036, 0.0078);
  wrap.renderOrder = 1;
  label.renderOrder = 2;
  const neck = part(new THREE.ConeGeometry(0.03, 0.05, 20, 1, true), clear('#f4fbff', 0.4), 0, w * 0.75, -length - 0.02);
  neck.rotation.x = Math.PI / 2 - 0.3;
  g.add(wrap, label, neck);
  return g;
}

// 윤곽을 두께 있게 밀어내고 앞면 전체에 그림을 입힌다
function relief(outline, w, h, depth, draw) {
  const curve = new THREE.CatmullRomCurve3(outline.map(([x, y]) => new THREE.Vector3((x - 0.5) * w, y * h, 0)), true);
  const shape = new THREE.Shape(curve.getPoints(60).map(({ x, y }) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelThickness: 0.002, bevelSize: 0.002, bevelOffset: -0.002, bevelSegments: 3 });
  const p = geometry.attributes.position, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h);
  return part(geometry, map(512, (512 * h) / w, draw, 0.5));
}

const RIBEYE = [[0.06, 0.45], [0.12, 0.8], [0.36, 0.95], [0.62, 0.9], [0.86, 0.95], [0.96, 0.66], [0.84, 0.36], [0.62, 0.22], [0.4, 0.06], [0.16, 0.14]];
const STRIP = [[0.01, 0.5], [0.04, 0.9], [0.3, 0.96], [0.6, 0.9], [0.95, 0.96], [0.99, 0.5], [0.95, 0.06], [0.6, 0.1], [0.3, 0.02], [0.04, 0.1]];
const TRAY = { width: 0.19, height: 0.145, depth: 0.022 };

function meatTray(color, meats, price) {
  const { width: w, height: h, depth: d } = TRAY;
  const wrap = part(new RoundedBoxGeometry(w + 0.003, h + 0.003, d + 0.006, 4, 0.01), clear('#ffffff', 0.13), 0, h / 2, 0.003);
  wrap.renderOrder = 1;
  const label = part(new THREE.PlaneGeometry(0.066, 0.046), map(480, 334, price), w / 2 - 0.043, h - 0.03, 0.0072 + d / 2);
  label.renderOrder = 2;
  const rim = solid(color, 0.7), t = 0.007;
  const g = group(part(new RoundedBoxGeometry(w, h, d * 0.45, 4, 0.004), rim, 0, h / 2, -d * 0.27), ...meats, wrap, label);
  for (const s of [-1, 1]) g.add(
    part(new RoundedBoxGeometry(t, h, d, 3, 0.003), rim, s * (w / 2 - t / 2), h / 2, 0),
    part(new RoundedBoxGeometry(w, t, d, 3, 0.003), rim, 0, h / 2 + s * (h / 2 - t / 2), 0),
  );
  return g;
}

function steakPack() {
  const meat = relief(RIBEYE, 0.158, 0.12, 0.009, F.steak(RIBEYE));
  meat.position.set(-0.006, 0.011, -0.002);
  return meatTray('#23262a', [meat], F.priceLabel('스테이크', '등심 · 냉동', '#8e1f2a'));
}

function porkPack() {
  const strips = [0, 1, 2, 3].map((i) => {
    const strip = relief(STRIP, 0.166, 0.034, 0.006, F.porkBelly(i * 1.7));
    strip.position.set(spread(i, 1) * 0.006, 0.01 + i * 0.03, -0.001 + (i % 2) * 0.002);
    strip.rotation.z = spread(i, 2) * 0.05;
    return strip;
  });
  return meatTray('#f4f4f0', strips, F.priceLabel('돼지고기', '한돈 삼겹살 · 냉동', '#d2607a'));
}

function basket(w, h, d) {
  const wall = clear('#cfe6ee', 0.32), rim = solid('#dfeaec', 0.4), g = new THREE.Group();
  g.add(part(new THREE.BoxGeometry(w, 0.004, d), solid('#dcebf0', 0.5), 0, 0.002, -d / 2));
  for (const z of [0, -d]) {
    const face = part(new THREE.BoxGeometry(w, h, 0.004), wall, 0, h / 2, z);
    face.renderOrder = 3;
    g.add(face, part(new RoundedBoxGeometry(w + 0.004, 0.008, 0.008, 3, 0.003), rim, 0, h, z));
  }
  for (const s of [-1, 1]) g.add(
    part(new THREE.BoxGeometry(0.004, h, d), wall, s * w / 2, h / 2, -d / 2),
    part(new RoundedBoxGeometry(0.008, 0.008, d, 3, 0.003), rim, s * w / 2, h, -d / 2),
  );
  return g;
}

function pizzaBox() {
  const s = 0.29, d = 0.034;
  const front = map(900, 900, F.pizza), edge = map(900, 106, F.pizzaEdge), side = solid('#b81d18', 0.6);
  return part(new THREE.BoxGeometry(s, s, d).translate(0, s / 2, 0), [side, side, edge, edge, front, side]);
}

// 선반 위에 놓는다. lean은 뒤로 기댄 각도, turn은 옆으로 돌아간 각도
function set(target, item, x, y, z, { turn = 0, lean = 0, roll = 0 } = {}) {
  item.position.set(x, y, z);
  item.rotation.set(-lean, turn, roll, 'YXZ');
  target.add(item);
}

// tiers는 아래 칸부터. 문 수납칸 자리(z > -0.16)는 비워 둔다
export function createFreezerContents(tiers) {
  const g = new THREE.Group();
  g.name = 'freezer-contents';
  const [meat, bags, rice, rock, ice] = tiers.map(({ floor }) => floor + 0.0005);

  set(g, iceBin(), 0, ice, -0.185);
  set(g, iceTray(), -0.112, ice + 0.112, -0.2, { turn: 0.03 });
  set(g, iceTray(), 0.108, ice + 0.112, -0.235, { turn: -0.02 });
  for (const s of [-1, 0, 1]) { // 얼음틀이 얹힌 레일
    g.add(part(new THREE.BoxGeometry(s ? 0.02 : 0.026, 0.004, 0.3), solid('#c3cfcf', 0.4), s * 0.218, ice + 0.11, -0.34));
  }

  set(g, rockIceBag(1), -0.112, rock, -0.25, { turn: 0.08, lean: 0.08 });
  set(g, rockIceBag(2), 0.108, rock, -0.275, { turn: -0.12, lean: 0.1, roll: -0.02 });

  // 냉동밥 여섯 통: 세 개씩 두 줄. 마지막에 넣은 것일수록 삐뚤다
  const lids = ['#7fb0c4', '#7fb0c4', '#e9eeec', '#e9eeec', '#7fb0c4', '#d99a86'];
  lids.forEach((color, i) => {
    const column = i % 2, level = Math.floor(i / 2);
    set(g, riceBox(i === 1 || i === 4 ? 'mixed' : 'white', color), -0.148 + column * 0.153 + spread(i, 8) * 0.004, rice + level * RICE_STEP, -0.235 - scatter(i, 9) * 0.012, { turn: spread(i, 6) * 0.07 * (level + 1) });
  });
  set(g, blueberryBag(), 0.152, rice, -0.225, { turn: -0.1, lean: 0.05 });

  set(g, manduBag(1), -0.112, bags, -0.225, { turn: 0.07, lean: 0.07 });
  set(g, manduBag(2), -0.085, bags, -0.32, { turn: -0.05, lean: 0.07 });
  set(g, breadLoaf(), 0.112, bags, -0.21, { turn: 0.55 });

  set(g, basket(0.436, 0.05, 0.14), 0, meat, -0.17);
  set(g, porkPack(), 0.122, meat + 0.005, -0.198, { turn: -0.05, lean: 0.2 });
  set(g, steakPack(), -0.108, meat + 0.005, -0.198, { turn: 0.06, lean: 0.2 });
  set(g, steakPack(), -0.085, meat + 0.005, -0.24, { turn: -0.03, lean: 0.2 });
  set(g, porkPack(), 0.105, meat + 0.005, -0.24, { turn: 0.04, lean: 0.2 });
  set(g, pizzaBox(), -0.06, meat, -0.37, { turn: 0.04, lean: 0.12 });
  set(g, pizzaBox(), 0.06, meat, -0.42, { turn: -0.03, lean: 0.12 });
  return g;
}

// ---------- 문

const chiliArt = F.grains('#b8281a', ['#d23a22', '#8f1a12', '#e0532c', '#a52016'], 5200, 2.4, 1.6);
const sesameArt = F.grains('#c89a55', ['#e9cd94', '#dcb876', '#b98743', '#f1dcae'], 3400, 4, 1.9);

function sesameJar() {
  const { object, radiusAt } = jar({ r: 0.036, h: 0.125, fill: map(900, 512, sesameArt, 0.7), lid: solid('#e7ece8', 0.4) });
  object.add(sticker(radiusAt, 0.05, 0.1, 2.2, F.sesame));
  return object;
}

function chiliJar() {
  const { object, radiusAt } = jar({ r: 0.034, h: 0.105, fill: map(900, 512, chiliArt, 0.8), lid: solid('#c3372c', 0.4) });
  object.add(sticker(radiusAt, 0.056, 0.08, 1.7, L.handwrittenTape('고춧가루'), { tilt: 0.05 }));
  return object;
}

function chocoCan() {
  const r = 0.04, h = 0.135;
  return group(
    cylinder(r, h, solid('#ffd21f', 0.45)),
    sticker(() => r, 0.002, h - 0.002, Math.PI * 2, F.chocoPowder),
    cylinder(r + 0.002, 0.02, solid('#5a2c14', 0.45), h - 0.006),
  );
}

// 속이 비치는 지퍼백에 담긴 가루. 앞면은 +z
function zipBag(w, h, d, contents, label, seed) {
  const inner = pouch(w - 0.01, h * 0.72, d - 0.014, contents, { standing: true, seed, crumple: 0.0015 });
  const shell = pouch(w, h, d, film, { standing: true, seed });
  shell.renderOrder = 1;
  const tag = part(new THREE.PlaneGeometry(w * 0.6, w * 0.36), map(600, 360, label), 0.002, h * 0.53, d / 2 + 0.004);
  tag.rotation.z = -0.04;
  tag.renderOrder = 2;
  return group(inner, shell, tag, part(new RoundedBoxGeometry(w * 0.97, 0.005, 0.004, 2, 0.0015), solid('#4e8fc7', 0.4), 0, h * 0.93, 0));
}

const wider = (bottom, top, h) => (y) => lerp(bottom, top, y / h); // 위로 갈수록 넓어지는 종이컵

function iceCreamCup(bottom, top, h, draw, lidColor) {
  const radiusAt = wider(bottom, top, h), lid = solid(lidColor, 0.4);
  return group(
    lathe(radiusAt, h, solid('#f8f1e4', 0.6)),
    sticker(radiusAt, 0.002, h - 0.002, Math.PI * 2, draw),
    cylinder(top + 0.0025, 0.011, lid, h - 0.007), cylinder(top - 0.003, 0.003, lid, h + 0.004),
  );
}

const pint = (flavour, accent) => iceCreamCup(0.038, 0.045, 0.096, F.haagenDazs(flavour, accent), '#6d1230');
const miniCup = (flavour, accent) => iceCreamCup(0.029, 0.035, 0.048, F.haagenDazs(flavour, accent), '#6d1230');

function cone() {
  const h = 0.165, radiusAt = wider(0.004, 0.031, h);
  return group(
    lathe(radiusAt, h, solid('#1f3f94', 0.4)),
    sticker(radiusAt, 0.012, h - 0.001, Math.PI * 2, F.worldCone),
    cylinder(0.0325, 0.006, solid('#d42a2a', 0.4), h - 0.003),
  );
}

const melonaBar = (seed) => pouch(0.062, 0.168, 0.026, map(360, 975, F.melona, 0.3), { seed, crumple: 0.0015 });
const samanco = (seed) => pouch(0.088, 0.165, 0.032, map(480, 900, F.samanco, 0.3), { seed, crumple: 0.0018 });

// 소주병에 짜 온 들기름과, 방앗간 라벨이 붙은 병
function oilInSojuBottle() {
  const radiusAt = silhouette({ r: 0.032, shoulder: 0.115, neck: 0.0125, neckY: 0.178 });
  const g = bottle({ radiusAt, height: 0.215, level: 0.15, glass: clear('#2f9d62', 0.5), liquid: solid('#8a5a14', 0.18), cap: solid('#d7dcda', 0.35, { metalness: 0.4 }), capHeight: 0.014 });
  g.add(sticker(radiusAt, 0.06, 0.084, 1.7, L.handwrittenTape('들기름'), { tilt: -0.04 }));
  return g;
}

function perillaOil(level) {
  const radiusAt = silhouette({ r: 0.031, shoulder: 0.14, neck: 0.0125, neckY: 0.2 });
  const g = bottle({ radiusAt, height: 0.232, level, glass: clear('#d8b46a', 0.3), liquid: solid('#9a6414', 0.16), cap: solid('#c8912c', 0.35), capHeight: 0.022 });
  g.add(sticker(radiusAt, 0.036, 0.112, 2.3, F.perillaOil));
  return g;
}

export function createFreezerDoorBins() {
  const bins = new THREE.Group();
  bins.name = 'freezer-door-bins';
  const face = -LABEL_TURN;                         // 병: 왼쪽 문이라 반대로 돌려 놓는다
  const flat = (turn) => ({ face: Math.PI, turn }); // 봉지: 앞면(+z)을 보는 쪽으로 돌린다

  const spices = bin(LIPS.spices);
  place(spices, sesameJar(), { x: 0.138, z: -0.06, turn: 0.25, face });
  place(spices, chocoCan(), { x: 0.024, z: -0.056, turn: -0.3, face });
  place(spices, chiliJar(), { x: -0.1, z: -0.064, turn: 0.45, face });

  const pints = bin(LIPS.pints);
  const upper = miniCup('마카다미아', '#c8963e');
  upper.position.y = 0.0555;
  place(pints, pint('바닐라', '#d9b45a'), { x: 0.142, z: -0.06, turn: -0.85, face });
  place(pints, pint('스트로베리', '#d4567a'), { x: 0.036, z: -0.056, turn: -1.9, face });
  place(pints, miniCup('녹차', '#6d9a45'), { x: -0.104, z: -0.058, turn: -1.2, face });
  place(pints, upper, { x: -0.1, z: -0.06, turn: 2.0, face });

  const powders = bin(LIPS.powders);
  place(powders, zipBag(0.185, 0.215, 0.075, map(900, 900, chiliArt, 0.85), F.chiliPowder, 2), { x: 0.09, z: -0.058, ...flat(-0.06) });
  place(powders, zipBag(0.14, 0.175, 0.062, map(700, 700, sesameArt, 0.75), F.sesame, 5), { x: -0.098, z: -0.06, ...flat(0.1), lean: -0.03 });

  const bars = bin(LIPS.bars);
  place(bars, melonaBar(1), { x: 0.155, z: -0.074, ...flat(-0.08), lean: 0.05 });
  place(bars, melonaBar(2), { x: 0.118, z: -0.038, ...flat(0.1), lean: -0.06 });
  place(bars, samanco(3), { x: 0.052, z: -0.07, ...flat(0.05), lean: -0.03 });
  place(bars, samanco(4), { x: 0.012, z: -0.032, ...flat(-0.08), lean: -0.08 });
  place(bars, cone(), { x: -0.085, z: -0.062, turn: -0.9, face, lean: 0.06, r: 0.004 });
  place(bars, cone(), { x: -0.158, z: -0.05, turn: -1.7, face, lean: -0.03, r: 0.004 });

  const tubs = bin(LIPS.tubs);
  place(tubs, iceCreamCup(0.043, 0.0505, 0.115, F.together, '#f3bf2e'), { x: 0.118, z: -0.058, turn: -1.35, face });
  place(tubs, miniCup('초콜릿', '#5a3422'), { x: 0.01, z: -0.054, turn: -1.4, face });
  place(tubs, pint('그린티', '#6d9a45'), { x: -0.112, z: -0.06, turn: 1.75, face });

  const oils = bin(LIPS.oils);
  place(oils, perillaOil(0.175), { x: 0.145, z: -0.06, turn: 0.35, face });
  place(oils, oilInSojuBottle(), { x: 0.052, z: -0.05, turn: -0.35, face, lean: -0.03 });
  place(oils, perillaOil(0.07), { x: -0.11, z: -0.064, turn: 1.2, face });

  for (const [name, row] of Object.entries({ spices, pints, powders, bars, tubs, oils })) {
    row.position.y = FLOORS[name];
    bins.add(row);
  }
  return bins;
}
