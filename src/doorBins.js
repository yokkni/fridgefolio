import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as L from './labels.js';
import { solid, clear, part, group, cylinder, sticker, backSticker, silhouette, lathe, bottle, gold, jar, taperedBox, scatter, guard, bin, place, BIN, LABEL_TURN } from './kit.js';

// 냉장실 문 안쪽 수납칸. 원점은 문 안쪽 면의 바닥 중앙이고, -z가 냉장고 안쪽(문을 열었을 때 보는 쪽)이다.
const FLOORS = { sauces: 1.6, fresh: 1.335, eggs: 1.19, water: 0.82, drinks: 0.47, alcohol: 0.1 };
const LIPS = { sauces: 0.043, fresh: 0.04, drinks: 0.066, alcohol: 0.052, water: 0.075 }; // 칸 턱 높이

function strawberryJam() {
  const { object, radiusAt } = jar({ r: 0.036, h: 0.118, fill: solid('#8e0f20', 0.22), lid: gold, ajar: 1 });
  object.add(sticker(radiusAt, 0.046, 0.099, 2.5, L.bokumjari));
  object.add(backSticker(radiusAt, 0.046, 0.099, '#fffdf8', '#8a5a3a', '딸기잼'));
  return object;
}

function peanutButter() {
  const { object, radiusAt } = jar({ r: 0.039, h: 0.128, fill: solid('#b9782f', 0.5), lid: solid('#c62a2a', 0.4) });
  object.add(sticker(radiusAt, 0.036, 0.104, 2.4, L.peanutButter));
  object.add(backSticker(radiusAt, 0.036, 0.104, '#f7ead0', '#1f3f7c', 'NUTRITION FACTS'));
  return object;
}

function dillPickles() {
  const h = 0.15;
  const { object, radiusAt } = jar({ r: 0.041, h, fill: clear('#c3cf5e', 0.42), lid: solid('#e2b93a', 0.35) });
  const skins = [solid('#6a8434', 0.5), solid('#7f9640', 0.5)];
  for (let i = 0; i < 7; i++) { // 오이를 비뚤비뚤 세워 담는다
    const a = (i / 7) * Math.PI * 2;
    const cucumber = part(new THREE.CapsuleGeometry(0.0098, 0.09, 6, 14), skins[i % 2], Math.cos(a) * 0.025, 0.062 + (i % 3) * 0.003, Math.sin(a) * 0.025);
    cucumber.rotation.set(Math.sin(i * 1.7) * 0.08, 0, Math.cos(i * 2.1) * 0.08);
    object.add(cucumber);
  }
  // 국물에 뜬 딜 줄기
  const needle = leafGeometry(0.0011, 0.012, 0.0011), fronds = [];
  for (let i = 0; i < 48; i++) {
    const a = -Math.PI / 2 + Math.sin(i * 1.3) * 1.3;
    fronds.push(aim(needle, [Math.cos(a) * 0.037, 0.103 + (i % 8) * 0.002, Math.sin(a) * 0.037], [Math.sin(i * 2.4), 0.8, Math.cos(i * 2.4) * 0.1]));
  }
  object.add(part(mergeGeometries(fronds), solid('#4f7d2c', 0.6)));
  object.add(sticker(radiusAt, 0.046, 0.1, 2.3, L.dillPickle));
  object.add(backSticker(radiusAt, 0.046, 0.1, '#f3ecd0', '#24512c', 'INGREDIENTI'));
  return object;
}

function mapleSyrup() {
  const radiusAt = (y) => { // 어깨가 둥글고 아래가 살짝 좁은 플라스크 모양
    if (y < 0.03) return THREE.MathUtils.lerp(0.025, 0.027, y / 0.03);
    if (y < 0.075) return THREE.MathUtils.lerp(0.027, 0.032, THREE.MathUtils.smoothstep(y, 0.03, 0.075));
    return THREE.MathUtils.lerp(0.032, 0.0115, THREE.MathUtils.smoothstep(y, 0.08, 0.134));
  };
  const g = bottle({
    radiusAt, height: 0.168, level: 0.125,
    glass: clear('#e8c9a0', 0.25), liquid: solid('#4a1d0c', 0.15), cap: solid('#2b3338', 0.45), capHeight: 0.022,
  });
  g.add(
    part(new THREE.TorusGeometry(0.0105, 0.003, 10, 24), clear('#ecdcc4', 0.75), 0.02, 0.14, 0),
    sticker(radiusAt, 0.034, 0.1, 2.15, L.alleghanys, { cutout: true }),
    backSticker(radiusAt, 0.04, 0.088, '#f6ec9c', '#2f4a1e', 'SIROP D’ÉRABLE'),
  );
  return g;
}

function oysterSauce() {
  const radiusAt = silhouette({ r: 0.027, shoulder: 0.092, neck: 0.0105, neckY: 0.178 });
  const g = bottle({
    radiusAt, height: 0.19, level: 0.165,
    glass: clear('#3a1d14', 0.5), liquid: solid('#1f0f0b', 0.18), cap: solid('#cf2a22', 0.35), capHeight: 0.02,
  });
  g.add(backSticker(radiusAt, 0.03, 0.09, '#f3e6b8', '#7a1f1a', '굴소스'));
  g.add(sticker(radiusAt, 0.03, 0.092, 2.7, L.oysterSauce), sticker(radiusAt, 0.142, 0.168, Math.PI * 2, L.oysterNeck));
  return g;
}

// 뚜껑이 아래로 가게 세우는 납작한 스퀴즈 병
function ketchup() {
  const keys = [[0.02, 0.019], [0.032, 0.024], [0.06, 0.0295], [0.09, 0.0285], [0.125, 0.0315], [0.15, 0.0305], [0.162, 0.025], [0.168, 0.012]];
  const radiusAt = (y) => {
    if (y <= keys[0][0]) return keys[0][1];
    const i = keys.findIndex(([ky]) => ky >= y);
    if (i < 0) return keys.at(-1)[1];
    const [[y0, r0], [y1, r1]] = [keys[i - 1], keys[i]];
    return THREE.MathUtils.lerp(r0, r1, THREE.MathUtils.smoothstep(y, y0, y1));
  };
  const body = lathe((y) => radiusAt(y + 0.02), 0.148, solid('#b81a12', 0.25));
  body.position.y = 0.02;
  const g = group(
    cylinder(0.0205, 0.024, solid('#f7f5ef', 0.4), 0, 0.0195),
    body,
    sticker(radiusAt, 0.05, 0.146, 1.75, L.heinz, { cutout: true }),
  );
  g.scale.z = 0.8;
  return group(g);
}

function samdasu(level = 0.262) {
  const r = 0.045;
  const radiusAt = silhouette({ r, shoulder: 0.235, neck: 0.0145, neckY: 0.292 });
  const g = bottle({
    radiusAt, height: 0.32, level,
    glass: clear('#e3f4fb', 0.3), liquid: clear('#b9e4f4', 0.42), cap: solid('#eef4f6', 0.35),
  });
  for (let i = 0; i < 7; i++) { // 아래쪽의 물결 홈
    const rib = part(new THREE.TorusGeometry(r, 0.001, 8, 48), clear('#8fcbea', 0.65), 0, 0.022 + i * 0.016);
    rib.rotation.set(Math.PI / 2 + (i % 2 ? 0.07 : -0.07), 0, 0);
    g.add(rib);
  }
  g.add(sticker(radiusAt, 0.15, 0.222, 3.4, L.samdasu));
  g.add(backSticker(radiusAt, 0.15, 0.222, '#e9f6fb', '#12307c', '먹는샘물'));
  return g;
}

function perrier(level) {
  const radiusAt = (y) => { // 물방울처럼 아래가 통통하고 목까지 매끈하게 좁아진다
    if (y < 0.05) return THREE.MathUtils.lerp(0.025, 0.031, Math.sin((y / 0.05) * Math.PI / 2));
    return THREE.MathUtils.lerp(0.031, 0.0115, THREE.MathUtils.smoothstep(y, 0.05, 0.205));
  };
  const g = bottle({
    radiusAt, height: 0.232, level,
    glass: clear('#0f7f3e', 0.76), liquid: clear('#3fae6b', 0.6), cap: gold, capHeight: 0.013,
  });
  const bubble = new THREE.SphereGeometry(0.0014, 8, 6), foam = solid('#e9fff2', 0.2);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, y = 0.01 + (((i * 37) % 100) / 100) * (level - 0.02);
    g.add(part(bubble, foam, Math.cos(a) * (radiusAt(y) - 0.004), y, Math.sin(a) * (radiusAt(y) - 0.004)));
  }
  g.add(sticker(radiusAt, 0.092, 0.142, 2.9, L.perrier, { cutout: true }));
  return g;
}

function donSimon() {
  const w = 0.07, h = 0.205, roof = 0.038;
  const kraft = solid('#d8b582', 0.75), green = solid('#17633a', 0.4);
  const art = solid('#ffffff', 0.7, { map: L.paint(512, (512 * h) / w, L.donSimon) });
  const side = solid('#ffffff', 0.7, { map: L.paint(512, (512 * h) / w, L.backLabel('#d8b582', '#17633a', 'NARANJA')) });
  const gable = new THREE.ExtrudeGeometry(
    new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, roof)]),
    { depth: w, bevelEnabled: false },
  ).translate(0, 0, -w / 2).rotateY(Math.PI / 2);
  const cap = cylinder(0.014, 0.016, green);
  cap.geometry.rotateX(-Math.atan2(roof, w / 2));
  cap.position.set(0, h + roof * 0.45, -w * 0.27);
  return group(
    part(new THREE.BoxGeometry(w, h, w), [side, side, kraft, kraft, art, art], 0, h / 2, 0),
    part(gable, kraft, 0, h, 0),
    part(new THREE.BoxGeometry(w, 0.022, 0.004), green, 0, h + roof + 0.008, 0),
    cap,
  );
}

function terraBottle() {
  const radiusAt = silhouette({ r: 0.0305, shoulder: 0.13, neck: 0.0125, neckY: 0.2 });
  const g = bottle({
    radiusAt, height: 0.238, level: 0.2,
    glass: clear('#1c9a3e', 0.55), liquid: solid('#3a8f2a', 0.2), cap: solid('#d9dfdc', 0.3, { metalness: 0.5 }), capHeight: 0.01,
  });
  g.add(
    sticker(radiusAt, 0.036, 0.112, 2.3, L.terraBottle, { cutout: true }),
    backSticker(radiusAt, 0.044, 0.1, '#0c4023', '#d5b45c', 'TERRA'),
    sticker(radiusAt, 0.172, 0.2, 2.6, L.terraBottle, { cutout: true }),
  );
  return g;
}

function asahiCan() {
  const r = 0.0325, h = 0.122;
  const metal = solid('#d5dadb', 0.28, { metalness: 0.6 });
  return group(
    cylinder(r * 0.86, 0.007, metal, 0, r),
    cylinder(r, h - 0.016, metal, 0.007),
    cylinder(r, 0.009, metal, h - 0.009, r * 0.84),
    sticker(() => r, 0.009, h - 0.011, Math.PI * 2, L.asahiCan),
    part(new THREE.BoxGeometry(0.01, 0.0015, 0.018), metal, 0, h + 0.001, 0),
  );
}

function duchesseBottle() {
  const radiusAt = silhouette({ r: 0.0302, shoulder: 0.128, neck: 0.0125, neckY: 0.196 });
  const g = bottle({
    radiusAt, height: 0.235, level: 0.2,
    glass: clear('#4a2413', 0.55), liquid: solid('#3a130c', 0.18), cap: solid('#1f1f1d', 0.4), capHeight: 0.011,
  });
  g.add(backSticker(radiusAt, 0.046, 0.112, '#1d1a14', '#d9c48f', 'VERHAEGHE'));
  g.add(sticker(radiusAt, 0.04, 0.124, 2.3, L.duchesse), sticker(radiusAt, 0.186, 0.216, Math.PI * 2, L.duchesseNeck));
  return g;
}

// 마시다 남아 절반 아래로 줄어든 화이트 와인. 초록 스크루캡
function leftoverWine() {
  const radiusAt = silhouette({ r: 0.0375, shoulder: 0.155, neck: 0.0135, neckY: 0.25 });
  const g = bottle({
    radiusAt, height: 0.31, level: 0.132,
    glass: clear('#7d7a35', 0.42), liquid: solid('#c2a63c', 0.2), cap: null,
  });
  g.add(
    cylinder(0.0155, 0.058, solid('#4fa345', 0.35), 0.257),
    sticker(radiusAt, 0.036, 0.122, 2.4, L.saracco),
    backSticker(radiusAt, 0.044, 0.112, '#f6f1ec', '#22463a', 'SARACCO'),
  );
  return g;
}

// ---------- 버섯과 장류

// 밑동이 원점이고 +y로 뻗는 납작한 잎
const leafGeometry = (width, length, thickness = 0.0012) => new THREE.SphereGeometry(0.5, 10, 8).translate(0, 0.5, 0).scale(width, length, thickness);

// 도형을 at에 놓고 +y축이 direction을 향하게 돌린 복사본. roll은 축을 중심으로 돌린 각도
function aim(geometry, at, direction, roll = 0) {
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...direction).normalize());
  turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll));
  return geometry.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), turn, new THREE.Vector3(1, 1, 1)));
}

function mushrooms() {
  const w = 0.132, d = 0.084, h = 0.03, t = 0.003;
  const tray = solid('#5d8a99', 0.55);
  const g = group(
    part(new THREE.BoxGeometry(w, t, d), tray, 0, t / 2, 0),
    part(new THREE.BoxGeometry(w, h, t), tray, 0, h / 2, -d / 2),
    part(new THREE.BoxGeometry(w, h, t), tray, 0, h / 2, d / 2),
    part(new THREE.BoxGeometry(t, h, d), tray, -w / 2, h / 2, 0),
    part(new THREE.BoxGeometry(t, h, d), tray, w / 2, h / 2, 0),
  );
  const r = 0.0185;
  const cap = new THREE.LatheGeometry([[0, 0.002], [0.6, 0.001], [0.88, -0.003], [1, 0.003], [0.97, 0.009], [0.8, 0.0165], [0.5, 0.0212], [0, 0.023]]
    .map(([x, y]) => new THREE.Vector2(x * r, y)), 28);
  const stem = new THREE.CylinderGeometry(0.0062, 0.0078, 0.018, 16).translate(0, -0.007, 0);
  const cream = [solid('#f7f0e2', 0.7), solid('#efe5d2', 0.7)], stalk = solid('#e9dcc4', 0.8);
  const spots = [];
  for (let c = 0; c < 3; c++) for (let row = 0; row < 2; row++) spots.push([(c - 1) * 0.041, 0.029, (row - 0.5) * 0.039]);
  spots.push([-0.04, 0.05, 0.004], [-0.002, 0.052, -0.014], [0.038, 0.05, -0.016], [0.02, 0.05, 0.02], [-0.016, 0.071, 0.004]);
  spots.forEach(([x, y, z], i) => {
    const m = group(part(cap, cream[i % 2]), part(stem, stalk));
    m.position.set(x, y, z);
    m.rotation.set(Math.sin(i * 2.7) * 0.4, i, i === 8 ? 1.5 : Math.cos(i * 1.9) * 0.4); // 하나는 옆으로 누워 기둥이 보인다
    g.add(m);
  });
  return g;
}

// 고추장·쌈장이 담긴 500g 사각 통
const TUB = { width: 0.11, depth: 0.078, height: 0.07, taper: 0.87, stack: 0.0815 };

function pasteTub(color, lidColor, draw) {
  const { width, depth, height, taper } = TUB;
  const plastic = solid(color, 0.38), lid = solid(lidColor, 0.4);
  const labelHeight = 0.045, labelWidth = 0.084, y = 0.0405;
  const label = part(new THREE.PlaneGeometry(labelWidth, labelHeight).rotateY(Math.PI), solid('#ffffff', 0.5, { map: L.paint(768, (768 * labelHeight) / labelWidth, draw) }));
  label.position.set(0, y, (-depth / 2) * THREE.MathUtils.lerp(taper, 1, y / height) - 0.0007);
  label.rotation.x = -Math.atan(((1 - taper) * depth) / 2 / height);
  return group(
    part(taperedBox(width, height, depth, 0.011, taper), plastic),
    label,
    part(new RoundedBoxGeometry(width + 0.007, 0.013, depth + 0.007, 4, 0.005), lid, 0, height + 0.0005, 0),
    part(new RoundedBoxGeometry(width - 0.012, 0.006, depth - 0.012, 3, 0.0025), lid, 0, height + 0.0075, 0),
    part(new RoundedBoxGeometry(0.022, 0.007, 0.004, 2, 0.0015), lid, 0, height - 0.006, -depth / 2 - 0.003),
  );
}

const gochujang = () => pasteTub('#c3201c', '#eeb13a', L.gochujang);
const ssamjang = () => pasteTub('#8fb63c', '#6f9a2d', L.ssamjang);

// 집에서 담근 된장을 덜어 둔 투명 밀폐용기
function homemadeDoenjang() {
  const w = 0.092, d = 0.08, h = 0.092, level = 0.068;
  const paste = solid('#92601f', 0.68), bean = solid('#a87838', 0.7), lid = solid('#f1f3ef', 0.45), clip = solid('#8fb4c4', 0.45);
  const lumps = [], beans = [];
  for (let i = 0; i < 26; i++) { // 숟가락으로 떠낸 듯 울퉁불퉁한 윗면
    const r = 0.008 + scatter(i, 1) * 0.007;
    lumps.push(new THREE.SphereGeometry(r, 12, 8).scale(1.3, 0.55, 1.1).translate((scatter(i, 2) - 0.5) * 0.056, level + (scatter(i, 3) - 0.6) * 0.006, (scatter(i, 4) - 0.5) * 0.046));
  }
  for (let i = 0; i < 38; i++) { // 벽에 비치는 덜 으깨진 콩알
    const across = scatter(i, 5) - 0.5, y = 0.01 + scatter(i, 6) * (level - 0.016), side = i % 4;
    const [x, z] = side < 2 ? [across * 0.07, (side ? 1 : -1) * (d / 2 - 0.0042)] : [(side === 2 ? 1 : -1) * (w / 2 - 0.0042), across * 0.058];
    beans.push(new THREE.SphereGeometry(0.0021 + scatter(i, 7) * 0.0012, 8, 6).scale(1.25, 0.9, 1).translate(x, y, z));
  }
  const box = part(new RoundedBoxGeometry(w, h, d, 5, 0.01), clear('#e2eeee', 0.26), 0, h / 2, 0);
  box.renderOrder = 1;
  const tape = part(new THREE.PlaneGeometry(0.062, 0.023).rotateY(Math.PI), solid('#ffffff', 0.8, { map: L.paint(512, 190, L.handwrittenTape('집된장')) }), 0.002, 0.061, -d / 2 - 0.0007);
  tape.rotation.z = 0.06;
  tape.renderOrder = 3;
  const g = group(
    part(new RoundedBoxGeometry(w - 0.006, level, d - 0.006, 5, 0.008), paste, 0, level / 2 + 0.003, 0),
    part(mergeGeometries(lumps), paste), part(mergeGeometries(beans), bean),
    box, tape,
    part(new RoundedBoxGeometry(w + 0.006, 0.013, d + 0.006, 4, 0.004), lid, 0, h + 0.003, 0),
  );
  for (const side of [-1, 1]) g.add( // 네 면의 잠금 날개
    part(new RoundedBoxGeometry(0.034, 0.02, 0.003, 2, 0.0014), clip, 0, h - 0.003, side * (d / 2 + 0.0045)),
    part(new RoundedBoxGeometry(0.003, 0.02, 0.03, 2, 0.0014), clip, side * (w / 2 + 0.0045), h - 0.003, 0),
  );
  return g;
}

function eggGeometry(r) {
  const geometry = new THREE.SphereGeometry(r, 28, 20);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / r;            // -1 아래 ~ 1 위
    const narrow = 1 - 0.13 * Math.max(0, t); // 위쪽이 살짝 좁은 달걀형
    p.setXYZ(i, p.getX(i) * narrow, p.getY(i) * (t > 0 ? 1.4 : 1.15), p.getZ(i) * narrow);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function eggTray() {
  const { width, depth } = BIN;
  const columns = 8, rows = 2, eggR = 0.0205, holeR = 0.0195, deck = 0.034;
  const pitchX = width / columns, pitchZ = depth / rows;
  const empty = new Set(['5,0', '6,0', '7,0']); // [열, 행] 행 0이 보는 쪽
  const shell = solid('#f3f6f4', 0.5);
  const cupMaterial = solid('#8da1a0', 0.7, { side: THREE.BackSide });
  const eggs = ['#d9a577', '#d19a69', '#e0b088'].map((color) => solid(color, 0.62));
  const egg = eggGeometry(eggR);
  const cup = new THREE.SphereGeometry(holeR, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);

  const top = new THREE.Shape([[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2((x * width) / 2, y * depth)));
  const g = new THREE.Group();
  for (let c = 0; c < columns; c++) for (let row = 0; row < rows; row++) {
    const x = width / 2 - pitchX * (c + 0.5), z = -depth + pitchZ * (row + 0.5);
    top.holes.push(new THREE.Path().absarc(x, -z, holeR, 0, Math.PI * 2, true));
    g.add(part(cup, cupMaterial, x, deck, z));
    if (!empty.has(`${c},${row}`)) {
      const m = part(egg, eggs[(c * 2 + row * 5) % 3], x, deck + 0.006, z);
      g.add(m);
    }
  }
  const plate = new THREE.ExtrudeGeometry(top, { depth: 0.004, bevelEnabled: false, curveSegments: 28 }).rotateX(-Math.PI / 2);
  g.add(
    part(plate, shell, 0, deck - 0.004, 0),
    part(new RoundedBoxGeometry(width, deck + 0.004, 0.006, 3, 0.002), shell, 0, deck / 2, -depth + 0.003),
    part(new THREE.BoxGeometry(width, 0.004, depth), shell, 0, 0.002, -depth / 2),
  );
  for (const side of [-1, 1]) g.add(part(new THREE.BoxGeometry(0.005, deck, depth), shell, side * (width / 2 - 0.0025), deck / 2, -depth / 2));
  const lip = guard(0.018); // 달걀이 굴러 나오지 않게 두른 투명한 턱
  lip.position.y = deck;
  g.add(lip);
  return g;
}

export function createDoorBins() {
  const bins = new THREE.Group();
  bins.name = 'refrigerator-door-bins';

  // turn이 0이면 라벨이 보는 사람을 정면으로 향한다. 일부러 제각각 돌려 놓는다.
  // 정돈된 상태를 100이라 할 때 70쯤 되도록 간격·방향·기울기를 흐트러뜨린 배치
  const sauces = bin(LIPS.sauces);
  const scale = 0.92; // 여섯 병이 한 칸에 들어가는 크기
  place(sauces, strawberryJam(), { x: 0.159, z: -0.07, turn: 0.95, scale });
  place(sauces, peanutButter(), { x: 0.0895, z: -0.06, turn: -0.2, scale });
  place(sauces, mapleSyrup(), { x: 0.024, z: -0.066, turn: -0.7, scale });
  place(sauces, dillPickles(), { x: -0.043, z: -0.054, turn: 0.65, scale });
  place(sauces, oysterSauce(), { x: -0.1055, z: -0.062, turn: 1.95, scale });
  place(sauces, ketchup(), { x: -0.163, z: -0.052, turn: -0.6, lean: 0.03, r: 0.02, scale });

  const fresh = bin(LIPS.fresh);
  place(fresh, mushrooms(), { x: 0.122, z: -0.058, turn: -LABEL_TURN + 0.05 });
  // 고추장 위에 쌈장을 조금 어긋나게 올리고, 옆에 집된장 통을 둔다
  const upper = ssamjang();
  upper.position.y = TUB.stack;
  place(fresh, gochujang(), { x: -0.009, z: -0.057, turn: 0.04 - LABEL_TURN });
  place(fresh, upper, { x: -0.015, z: -0.0555, turn: -0.07 - LABEL_TURN });
  place(fresh, homemadeDoenjang(), { x: -0.131, z: -0.057, turn: 0.09 - LABEL_TURN });

  const drinks = bin(LIPS.drinks);
  place(drinks, perrier(0.19), { x: 0.152, z: -0.066, turn: -1.05 });
  place(drinks, perrier(0.075), { x: 0.074, z: -0.046, turn: 1.7 });
  place(drinks, donSimon(), { x: -0.024, z: -0.056, turn: 0.6 });
  place(drinks, asahiCan(), { x: -0.142, z: -0.066, turn: 2.5 }); // 자리를 잘못 찾은 맥주캔

  const alcohol = bin(LIPS.alcohol);
  place(alcohol, terraBottle(), { x: 0.16, z: -0.068, turn: 1.25 });
  place(alcohol, duchesseBottle(), { x: 0.088, z: -0.054, turn: -0.75, lean: 0.06 });
  place(alcohol, asahiCan(), { x: -0.022, z: -0.062, turn: 2.75, lean: 0.1, r: 0.0325, lying: 0.122 });
  place(alcohol, leftoverWine(), { x: -0.135, z: -0.052, turn: 0.4 });

  const water = bin(LIPS.water);
  place(water, samdasu(), { x: 0.144, z: -0.062, turn: -1.35 });
  place(water, samdasu(), { x: 0.032, z: -0.053, turn: 0.15 });
  place(water, samdasu(0.13), { x: -0.118, z: -0.06, turn: 2.5 }); // 마시던 병

  const rows = { sauces, fresh, eggs: eggTray(), drinks, alcohol, water };
  for (const [name, row] of Object.entries(rows)) {
    row.position.y = FLOORS[name];
    bins.add(row);
  }
  return bins;
}
