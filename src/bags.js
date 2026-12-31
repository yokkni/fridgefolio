import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { group, part, scatter, solid, tumble } from './kit.js';

// 내용물의 무게와 성질에 따라 모양이 잡히는 비닐봉지
const { lerp, clamp, smoothstep } = THREE.MathUtils;

// 비스듬히 보이는 곳일수록 뿌옇게 빛나는 얇은 비닐
function plastic(color, opacity, edge) {
  const material = solid(color, 0.07, { transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float grazing = 1.0 - abs(dot(normalize(vViewPosition), normal));
      diffuseColor.a = mix(diffuseColor.a, ${edge.toFixed(2)}, pow(grazing, 2.5));
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `film-${edge}`;
  return material;
}

// (i, k) 0~1 격자를 at(i, k) 위치로 옮긴 면
function sheet(columns, rows, at) {
  const geometry = new THREE.PlaneGeometry(1, 1, columns, rows);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i) + 0.5, p.getY(i) + 0.5));
  geometry.computeVertexNormals();
  return geometry;
}

// ---------- 돌얼음

// 큰 얼음을 깨뜨린 듯 면이 크고 비율이 제각각인 덩어리
function iceChunk(r, seed) {
  const geometry = new THREE.IcosahedronGeometry(1, 2), p = geometry.attributes.position, v = new THREE.Vector3();
  // 여러 방향의 평면으로 둥근 덩어리를 잘라 낸다
  const cuts = Array.from({ length: 9 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 9, a = i * 2.4 + scatter(seed, i) * 1.3, w = Math.sqrt(1 - y * y);
    return { normal: new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w), distance: 0.6 + scatter(seed, i + 20) * 0.26 };
  });
  const stretch = [0, 1, 2].map((i) => r * (0.98 + scatter(seed, i + 40) * 0.32));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let k = 1;
    for (const { normal, distance } of cuts) { const d = v.dot(normal); if (d > 0) k = Math.min(k, distance / d); }
    p.setXYZ(i, v.x * k * stretch[0], v.y * k * stretch[1], v.z * k * stretch[2]);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// 얼음을 떨어뜨려 서로 밀어내며 자리 잡게 한 위치. 좌표는 봉지 기준(x: 긴 쪽)
function settle({ count, size, halfX, halfZ, ground, seed }) {
  const balls = Array.from({ length: count }, (_, i) => {
    const n = i + seed * 331;
    return { r: lerp(size[0], size[1], scatter(n, 1)), x: (scatter(n, 2) - 0.5) * 2 * halfX, z: (scatter(n, 3) - 0.5) * 2 * halfZ, y: 0.15 + scatter(n, 4) * 0.12 };
  });
  for (let step = 0; step < 260; step++) {
    for (const b of balls) b.y -= 0.0022;
    for (let i = 0; i < count; i++) for (let k = i + 1; k < count; k++) {
      const a = balls[i], b = balls[k], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
      const gap = (a.r + b.r) * 0.93, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= gap * gap) continue;
      const d = Math.sqrt(d2) || 0.001, push = (gap - d) / d * 0.5;
      a.x -= dx * push; a.y -= dy * push; a.z -= dz * push;
      b.x += dx * push; b.y += dy * push; b.z += dz * push;
    }
    for (const b of balls) { // 비닐이 버티는 둘레 안에 머문다
      const over = (Math.abs(b.x) / (halfX - b.r)) ** 4 + (Math.abs(b.z) / (halfZ - b.r)) ** 4;
      if (over > 1) { const k = over ** -0.25; b.x *= k; b.z *= k; }
      b.y = Math.max(b.y, ground(b.x, b.z) + b.r * 0.9);
    }
  }
  return balls;
}

const BAG = { length: 0.37, width: 0.235, halfX: 0.132, halfZ: 0.111 }; // half는 얼음이 차지하는 범위
const COLUMNS = 92, ROWS = 58;

function rockIceBag({ x: cx, z: cz, turn, seed, count, size, tint, below }) {
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const place = (a, b) => [cx + a * cos + b * sin, cz - a * sin + b * cos];
  const under = (a, b) => (below ? below.height(...place(a, b)) : 0);
  // 얼음이 든 부분은 아래 봉지에 얹혀 조금만 휘고, 걸친 쪽 끝으로 갈수록 내려앉는다
  const ground = (a, b) => (below ? Math.max(under(a, b) - 0.006, below.top - 0.012 - 0.03 * Math.abs(a / BAG.halfX) ** 2.6) : 0);
  const balls = settle({ count, size, halfX: BAG.halfX, halfZ: BAG.halfZ, ground, seed });

  // 윗면: 얼음에 걸쳐 팽팽하다가 빈 곳에서는 처지는 막
  const a = (i) => (i / COLUMNS - 0.5) * BAG.length, b = (k) => (k / ROWS - 0.5) * BAG.width;
  const index = (i, k) => k * (COLUMNS + 1) + i;
  const floor = new Float32Array((COLUMNS + 1) * (ROWS + 1)), stop = new Float32Array(floor.length);
  for (let k = 0; k <= ROWS; k++) for (let i = 0; i <= COLUMNS; i++) {
    const free = smoothstep(Math.abs(a(i)), BAG.halfX * 0.97, BAG.halfX + 0.03); // 빈 끝은 아래에 닿을 때까지 늘어진다
    const base = lerp(ground(a(i), b(k)), Math.min(ground(a(i), b(k)), under(a(i), b(k))), free);
    let top = base + 0.0012;
    for (const ball of balls) {
      const d2 = (a(i) - ball.x) ** 2 + (b(k) - ball.z) ** 2, r = ball.r * 1.05;
      if (d2 < r * r) top = Math.max(top, ball.y + Math.sqrt(r * r - d2));
    }
    floor[index(i, k)] = base;
    stop[index(i, k)] = top;
  }
  const film = stop.slice();
  for (let step = 0; step < 420; step++) for (let k = 1; k < ROWS; k++) for (let i = 1; i < COLUMNS; i++) {
    const n = index(i, k);
    film[n] = Math.max(stop[n], (film[n - 1] + film[n + 1] + film[n - COLUMNS - 1] + film[n + COLUMNS + 1]) / 4 - 0.00011);
  }
  const read = (grid, s, t) => {
    const x = clamp(s, 0, 1) * COLUMNS, y = clamp(t, 0, 1) * ROWS, i = Math.min(COLUMNS - 1, Math.floor(x)), k = Math.min(ROWS - 1, Math.floor(y));
    return lerp(lerp(grid[index(i, k)], grid[index(i + 1, k)], x - i), lerp(grid[index(i, k + 1)], grid[index(i + 1, k + 1)], x - i), y - k);
  };

  // 얼음에서 봉해진 끝으로 모이는 주름과, 잘게 구겨진 결
  const at = (grid, up) => (s, t) => {
    const v = t * 2 - 1, u = s * 2 - 1, loose = smoothstep(Math.abs(u), 0.7, 0.92);
    const folds = Math.max(0, Math.sin(v * 8 + seed + Math.sin(u * 5 + seed) * 1.4)) ** 2 * 0.006 * loose * (1 - 0.85 * smoothstep(Math.abs(u), 0.84, 0.98));
    const crinkle = (Math.sin(u * 31 + v * 17 + seed) + Math.sin(v * 37 - u * 23 + seed * 3)) * 0.0005;
    const pinch = 1 - loose * (0.09 + 0.03 * Math.sin(u * 3 + seed));
    const [x, z] = place((s - 0.5) * BAG.length, (t - 0.5) * BAG.width * pinch);
    const edge = 1 - Math.abs(v) ** 14; // 옆은 위아래 면이 한 장으로 이어진다
    const top = read(film, s, t), base = read(floor, s, t);
    return [x, up ? top + folds + crinkle * edge + 0.0008 : lerp(top, base, Math.min(1, edge * 1.6)) + folds * 0.8, z];
  };
  const top = at(film, true), bottom = at(floor, false);
  const strip = (from) => sheet(4, ROWS, (s, t) => { const [x, y, z] = top(from + s * 0.028, t); return [x, y + 0.0006, z]; });

  const hem = (from) => sheet(COLUMNS, 3, (s, t) => { const [x, y, z] = top(s, from + t * 0.022); return [x, y + 0.0006, z]; }); // 옆선
  const lumps = balls.map((ball, i) => {
    const [x, z] = place(ball.x, ball.z);
    return tumble(iceChunk(ball.r, i + seed * 9), i + seed * 77, x, ball.y, z);
  });
  const cores = balls.map((ball, i) => { // 가운데가 뿌옇게 언 심
    const [x, z] = place(ball.x, ball.z);
    return tumble(iceChunk(ball.r * 0.62, i + 40), i + seed * 77, x, ball.y, z);
  });
  const ice = part(mergeGeometries(lumps), solid(tint, 0.08, { flatShading: true, transparent: true, opacity: 0.66 }));
  const shell = part(mergeGeometries([sheet(COLUMNS, ROWS, top), sheet(COLUMNS, ROWS, bottom)]), plastic('#eef9fd', 0.13, 0.72));
  const seals = part(mergeGeometries([strip(0), strip(0.972), hem(0), hem(0.978)]), plastic('#ffffff', 0.42, 0.75)); // 열로 눌러 붙인 끝단
  shell.renderOrder = 1;
  seals.renderOrder = 2;

  const inside = (x, z) => {
    const dx = x - cx, dz = z - cz;
    return [(dx * cos - dz * sin) / BAG.length + 0.5, (dx * sin + dz * cos) / BAG.width + 0.5];
  };
  return {
    object: group(part(mergeGeometries(cores), solid('#f4fbff', 0.6)), ice, shell, seals),
    top: read(film, 0.5, 0.5),
    height(x, z) { const [s, t] = inside(x, z); return s < 0 || s > 1 || t < 0 || t > 1 ? 0 : read(film, s, t); },
  };
}

// 같은 제품이라 봉지 크기는 같다. 위 봉지는 비켜서 틀어 얹고, 얼음은 봉지마다 다르게 담는다
export function rockIcePile() {
  const lower = rockIceBag({ x: -0.034, z: 0.026, turn: 0.06, seed: 1, count: 40, size: [0.022, 0.03], tint: '#e3f3fb' });
  const upper = rockIceBag({ x: 0.032, z: -0.022, turn: -0.14, seed: 4, count: 82, size: [0.014, 0.024], tint: '#a9d6ee', below: lower });
  return group(lower.object, upper.object);
}

// ---------- 세워 둔 지퍼백

// level: 내용물이 찬 높이, belly: 아래로 몰려 불룩한 정도(가루·알곡은 크고 언 덩어리는 0),
// tilt: 윗면이 기운 정도, flop: 빈 윗부분이 넘어가는 각도(+면 앞으로), grid: 눌러 나눈 칸 자국
export function zipBag({ w, h, d, level, belly, tilt = 0, flop = 0, grid = false, lump = 0, contents, label, seed }) {
  const line = (u) => level + tilt * u + 0.02 * Math.sin(u * 3 + seed) - 0.03 * u * u; // 가운데가 솟고 가장자리가 낮은 윗면
  const point = (u, t, side, offset) => {
    const full = line(u);
    const across = Math.max(0, 1 - Math.abs(u) ** (belly ? 2.3 : 7)) ** 0.6;
    const rise = Math.sqrt(1 - (1 - Math.min(1, t / (belly ? 0.16 : 0.05))) ** 2);
    const settled = 1 - belly * smoothstep(t, 0.12, Math.max(0.2, full)); // 위로 갈수록 얇아진다
    const empty = smoothstep(t, full - 0.03, full + 0.17);
    let thick = (d / 2) * across * rise * settled * (1 - empty);
    if (grid) thick *= 1 - 0.55 * Math.max(0, 1 - Math.min(...[-0.34, 0.34].map((g) => Math.abs(u - g) * w / 2), ...[0.27, 0.53].map((g) => Math.abs(t - g) * h)) / 0.0035);
    thick += lump * across * (1 - empty) * (Math.sin(u * 7 + t * 9 + seed) * Math.sin(t * 15 - u * 4 + seed * 2));
    // 빈 비닐은 힘이 없어 세로 주름이 지고 한쪽으로 넘어간다
    const slack = smoothstep(t, full, full + 0.12), wave = slack * (Math.sin(u * 6 + seed * 2 + t * 3) * 0.0042 + Math.sin(u * 13 + seed) * 0.0014);
    const k = Math.max(0, t - level) / (1 - level), arm = (1 - level) * h, a = flop * k;
    const y = Math.min(t, level) * h + (Math.abs(flop) < 0.01 ? k * arm : (arm / flop) * Math.sin(a));
    const z = Math.abs(flop) < 0.01 ? 0 : (arm / flop) * (1 - Math.cos(a));
    const corner = belly ? (1 - smoothstep(t, 0, 0.16)) * Math.abs(u) ** 5 * 0.013 : 0; // 아래 모서리는 들린다
    const x = u * (w / 2) * (1 - (belly ? 0.09 : 0.01) * rise * (1 - empty)) * (1 - 0.03 * slack);
    return [x, y + corner, z + wave + side * (Math.max(0, thick) + 0.0006 + offset)];
  };
  const face = (side, from, to, offset, columns = 44, rows = 48) => sheet(columns, rows, (i, k) => {
    const u = (i * 2 - 1) * side * 0.999, t = lerp(from(u), to(u), k);
    return point(u, t, side, offset);
  });
  const zero = () => 0.002, one = () => 1;
  const inner = part(mergeGeometries([1, -1].map((side) => face(side, zero, (u) => line(u) + 0.01, -0.0012))), contents);
  const shell = part(mergeGeometries([1, -1].map((side) => face(side, () => 0, one, 0.0004))), plastic('#eef8fb', 0.13, 0.55));
  const zip = part(mergeGeometries([1, -1].map((side) => face(side, () => 0.905, () => 0.93, 0.0012, 44, 3))), solid('#4e8fc7', 0.4, { side: THREE.DoubleSide }));
  const cx = -0.12, cy = level * 0.62, half = [0.023 / (w / 2), 0.0145 / h];
  const tag = part(sheet(12, 8, (i, k) => point(cx + (i * 2 - 1) * half[0] + (k - 0.5) * 0.04, cy + (k * 2 - 1) * half[1], 1, 0.0014)), label);
  shell.renderOrder = 1;
  tag.renderOrder = 2;
  return group(inner, shell, zip, tag);
}
