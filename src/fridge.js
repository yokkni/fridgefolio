import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createDoorBins } from './doorBins.js';
import { createFreezerContents, createFreezerDoorBins } from './freezer.js';
import { DRAWER, createDrawer } from './drawer.js';
import { createDisplay, DISPLAY } from './display.js';

// 단위는 대략 미터. 원점은 바닥 위, 문 앞면의 가로 중앙이다(z = 0이 문 앞면).
export const SIZE = { width: 1.06, height: 2, depth: 0.8 };

const FOOT = 0.045;
const DOOR_THICKNESS = 0.09;
const DOOR_GAP = 0.008;
const WALL = 0.045;
const HANDLE = { length: 1.2, width: 0.032, reach: 0.06, slope: 0.1, thickness: 0.016, fromSeam: 0.042, y: 1.09 };
const TIERS = 4;
const BOTTOM_TIER_RATIO = 1.2;  // 맨 아래 칸은 나머지 칸보다 1.2배 높다
const SHELF = { thickness: 0.016, setback: 0.16 }; // 문 수납칸이 들어올 자리만큼 선반을 물린다
const ICE_SHELF = 0.25; // 냉동실 맨 위 칸을 둘로 나누는 선반의 높이. 위는 얼음칸, 아래는 돌얼음 자리
const OPEN_ANGLE = THREE.MathUtils.degToRad(112);
// 마우스를 올렸을 때 여는 정도. 문 끝이 앞으로 2cm만 나오면 정면에서는 티가 나지 않아서,
// 정면에서 보이는 두 문 사이의 틈이 2cm 벌어지는 각도로 잡는다: 너비·(1 - cos a) + 두께·sin a = 0.02
const PEEK_GAP = 0.02;
const PEEK = (Math.sqrt(DOOR_THICKNESS ** 2 + SIZE.width * PEEK_GAP) - DOOR_THICKNESS) / (SIZE.width / 2) / OPEN_ANGLE;

// 시작 모션. 문의 위치와 속도는 활짝 연 각도를 1로 본 비율이다
const SLAM = {
  ajar: { freezer: 0.26, refrigerator: 0.36 },
  delay: { freezer: 0.1, refrigerator: 0 },
  pull: 2.3,      // 닫히는 가속도
  bounce: { freezer: 0.38, refrigerator: 0.48 }, // 부딪힌 뒤 되튀는 비율. 냉동실은 두 번, 냉장실은 세 번 튕긴다
  rest: 0.08,     // 이보다 느리게 튀면 닫힌 것으로 본다
  impact: 0.1,    // 충격이 본체로 전해지는 정도
  stiffness: 800, // 본체 흔들림이 되돌아오는 세기
  damping: 13,
};
const STEP = 1 / 240;

const BODY_FRONT = -DOOR_THICKNESS - 0.012;
const BODY_DEPTH = SIZE.depth + BODY_FRONT;
const BODY_HEIGHT = SIZE.height - FOOT;

function roundedRect(target, x, y, w, h, r) {
  target.moveTo(x + r, y);
  target.lineTo(x + w - r, y);
  target.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  target.lineTo(x + w, y + h - r);
  target.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  target.lineTo(x + r, y + h);
  target.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  target.lineTo(x, y + r);
  target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return target;
}

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// 문에서 비스듬히 나와 길게 뻗었다가 다시 문으로 붙는 납작한 바. 원점은 문 앞면 위, 손잡이의 중앙
function createHandle(material) {
  const { length, width, reach, slope, thickness } = HANDLE;
  const half = length / 2, root = -0.004, inner = reach - thickness;
  // 옆에서 본 윤곽(x: 문에서 나온 거리, y: 높이). 꺾이는 곳은 둥글게 잇는다
  const profile = new THREE.Shape();
  profile.moveTo(root, -half);
  profile.lineTo(reach * 0.72, -half + slope * 0.72);
  profile.quadraticCurveTo(reach, -half + slope, reach, -half + slope * 1.4);
  profile.lineTo(reach, half - slope * 1.4);
  profile.quadraticCurveTo(reach, half - slope, reach * 0.72, half - slope * 0.72);
  profile.lineTo(root, half);
  profile.lineTo(root, half - 0.034);
  profile.lineTo(inner * 0.72, half - 0.034 - slope * 0.66);
  profile.quadraticCurveTo(inner, half - 0.034 - slope * 0.92, inner, half - 0.034 - slope * 1.3);
  profile.lineTo(inner, -half + 0.034 + slope * 1.3);
  profile.quadraticCurveTo(inner, -half + 0.034 + slope * 0.92, inner * 0.72, -half + 0.034 + slope * 0.66);
  profile.lineTo(root, -half + 0.034);
  profile.closePath();
  const bevel = 0.003;
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: width - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 16,
  });
  geometry.translate(0, 0, -width / 2 + bevel).rotateY(-Math.PI / 2);
  return mesh(geometry, material);
}

// 선반 3장으로 4칸을 만든다. interior의 원점은 칸 바닥 앞쪽 중앙.
// split을 주면 맨 위 칸을 그 높이에서 한 번 더 나눈다.
// 각 칸의 바닥 높이와 유효 높이는 interior.userData.tiers에 아래 칸부터 담긴다.
function addShelves(interior, { width, height, depth, split }, { glass, rim }) {
  const unit = (height - SHELF.thickness * (TIERS - 1)) / (TIERS - 1 + BOTTOM_TIER_RATIO);
  const heights = [unit * BOTTOM_TIER_RATIO, ...Array(TIERS - 1).fill(unit)];
  if (split) heights.splice(-1, 1, split, unit - split - SHELF.thickness);
  const shelfWidth = width - 0.004, shelfDepth = depth - SHELF.setback - 0.004;
  let floor = 0;
  interior.userData.tiers = heights.map((tierHeight, i) => {
    const tier = { floor, height: tierHeight };
    floor += tierHeight + SHELF.thickness;
    if (i === heights.length - 1) return tier;
    const y = floor - SHELF.thickness / 2;
    const plate = mesh(
      new THREE.BoxGeometry(shelfWidth, SHELF.thickness * 0.6, shelfDepth - 0.02),
      glass, 0, y, -SHELF.setback - 0.02 - (shelfDepth - 0.02) / 2,
    );
    plate.castShadow = false;
    interior.add(plate, mesh(
      new RoundedBoxGeometry(shelfWidth, SHELF.thickness, 0.022, 4, 0.005),
      rim, 0, y, -SHELF.setback - 0.011,
    ));
    return tier;
  });
}

export function createFridge({ anisotropy }) {
  const fridge = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: '#f7f5ef', roughness: 0.42 });
  const trim = new THREE.MeshStandardMaterial({ color: '#b8b6ad', roughness: 0.5 }); // 하단 받침: 본체 색에서 명도만 낮춘 색
  const grip = new THREE.MeshStandardMaterial({ color: '#c3c9c8', metalness: 0.3, roughness: 0.36 }); // 문보다 한 톤만 짙은 새틴 실버
  const gasket = new THREE.MeshStandardMaterial({ color: '#b9cbc7', roughness: 0.8 });

  const shelfMaterials = {
    glass: new THREE.MeshStandardMaterial({ color: '#d3e6e6', roughness: 0.15, transparent: true, opacity: 0.6 }),
    rim: new THREE.MeshStandardMaterial({ color: '#c3cfcf', roughness: 0.4 }),
  };

  const left = -SIZE.width / 2;
  const seam = 0; // 두 문의 너비가 같다
  const right = SIZE.width / 2;

  // 칸 정의. 음식은 각 칸의 interior 그룹(원점: 칸 바닥 앞쪽 중앙)에 추가하면 된다.
  const specs = [
    { name: 'freezer', from: left, to: seam, hinge: 'left', color: '#dcebf5', light: '#cfe6ff' },
    { name: 'refrigerator', from: seam, to: right, hinge: 'right', color: '#f6f6f1', light: '#fff1d6' },
  ];
  const cavityBottom = FOOT + WALL;
  const cavityHeight = BODY_HEIGHT - WALL * 2;
  const cavityDepth = BODY_DEPTH - WALL;
  const cavityOf = ({ hinge, from, to }) => {
    const x0 = from + (hinge === 'left' ? WALL : WALL / 2);
    const x1 = to - (hinge === 'left' ? WALL / 2 : WALL);
    return { x: x0, width: x1 - x0, center: (x0 + x1) / 2 };
  };

  // 본체: 두 칸이 뚫린 둥근 사각형을 뒤로 밀어낸 형태
  const outline = roundedRect(new THREE.Shape(), left, FOOT, SIZE.width, BODY_HEIGHT, 0.03);
  for (const spec of specs) {
    const c = cavityOf(spec);
    outline.holes.push(roundedRect(new THREE.Path(), c.x, cavityBottom, c.width, cavityHeight, 0.012));
  }
  fridge.add(mesh(
    new THREE.ExtrudeGeometry(outline, { depth: BODY_DEPTH, bevelEnabled: false, curveSegments: 10 }),
    shell, 0, 0, BODY_FRONT - BODY_DEPTH,
  ));
  fridge.add(mesh(
    new RoundedBoxGeometry(SIZE.width - 0.02, BODY_HEIGHT - 0.02, 0.02, 3, 0.008),
    shell, 0, FOOT + BODY_HEIGHT / 2, BODY_FRONT - BODY_DEPTH,
  ));
  fridge.add(mesh(
    new THREE.BoxGeometry(SIZE.width - 0.06, FOOT - 0.006, SIZE.depth - 0.04),
    trim, 0, (FOOT - 0.006) / 2, -SIZE.depth / 2 + 0.012,
  ));

  const doors = {};
  for (const spec of specs) {
    const cavity = cavityOf(spec);
    const side = spec.hinge === 'left' ? 1 : -1; // 경첩에서 손잡이로 향하는 방향

    const liner = new THREE.MeshStandardMaterial({
      color: spec.color, roughness: 0.6, side: THREE.BackSide, emissive: spec.light, emissiveIntensity: 0,
    });
    const walls = mesh(
      new THREE.BoxGeometry(cavity.width - 0.002, cavityHeight - 0.002, cavityDepth - 0.004),
      liner, cavity.center, cavityBottom + cavityHeight / 2, BODY_FRONT - cavityDepth / 2,
    );
    walls.castShadow = false;

    const interior = new THREE.Group();
    interior.name = `${spec.name}-interior`;
    interior.position.set(cavity.center, cavityBottom, BODY_FRONT);
    const lamp = new THREE.PointLight(spec.light, 0, 1.6, 1.6);
    lamp.position.set(0, cavityHeight - 0.12, -0.16);
    interior.add(lamp);
    addShelves(interior, { width: cavity.width, height: cavityHeight, depth: cavityDepth, split: spec.name === 'freezer' && ICE_SHELF }, shelfMaterials);
    const drawer = createDrawer(cavity.width, interior.userData.tiers[0].height, cavityDepth);
    drawer.name = `${spec.name}-drawer`;
    drawer.position.z = -DRAWER.setback;
    interior.add(drawer);
    if (spec.name === 'freezer') interior.add(createFreezerContents(interior.userData.tiers));

    // 문: 바깥쪽 모서리의 경첩을 축으로 회전한다
    const width = spec.to - spec.from - DOOR_GAP / 2;
    const height = BODY_HEIGHT;
    const pivot = new THREE.Group();
    pivot.name = `${spec.name}-door`;
    pivot.userData.door = spec.name;
    pivot.position.set(spec.hinge === 'left' ? left : right, FOOT, -DOOR_THICKNESS);
    pivot.add(mesh(
      new RoundedBoxGeometry(width, height, DOOR_THICKNESS, 6, 0.022),
      shell, side * width / 2, height / 2, DOOR_THICKNESS / 2,
    ));
    const cavityX = cavity.center - pivot.position.x;
    pivot.add(mesh(
      new THREE.BoxGeometry(cavity.width + 0.03, cavityHeight + 0.03, 0.012),
      gasket, cavityX, height / 2, -0.004,
    ));
    const panel = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.6 });
    pivot.add(mesh(
      new RoundedBoxGeometry(cavity.width - 0.05, cavityHeight - 0.05, 0.03, 4, 0.012),
      panel, cavityX, height / 2, -0.012,
    ));

    const handle = createHandle(grip);
    handle.position.set(side * (width - HANDLE.fromSeam), HANDLE.y, DOOR_THICKNESS);
    pivot.add(handle);
    const bins = spec.name === 'freezer' ? createFreezerDoorBins() : createDoorBins();
    bins.position.set(cavityX, 0, -0.027);
    pivot.add(bins);
    if (spec.name === 'freezer') {
      const display = createDisplay({ temperatures: { freezer: -18, refrigerator: 3 }, anisotropy });
      display.position.set(width - 0.088 - DISPLAY.width / 2, 1.24, DOOR_THICKNESS);
      pivot.add(display);
    }

    fridge.add(walls, interior, pivot);
    doors[spec.name] = { pivot, liner, lamp, side, target: 0, amount: 0, peek: false, swing: null };
  }

  function pose(door) {
    door.pivot.rotation.y = -door.side * OPEN_ANGLE * door.amount;
    const glow = Math.min(1, door.amount * 2);
    door.lamp.intensity = 0.45 * glow;
    door.liner.emissiveIntensity = 0.16 * glow;
  }

  // 문이 닫히며 부딪힌 충격으로 본체가 뒤로 살짝 밀렸다가 흔들리며 멎는다
  const rock = { angle: 0, speed: 0 };
  function rockBody(dt) {
    rock.speed += (-SLAM.stiffness * rock.angle - SLAM.damping * rock.speed) * dt;
    rock.angle += rock.speed * dt;
  }

  // 털썩 닫히는 문: 점점 빨라지다가 부딪히고, 점점 작게 몇 번 튕기다 멎는다
  function fall(door, dt) {
    door.swing.wait -= dt;
    if (door.swing.wait > 0) return;
    door.swing.speed += SLAM.pull * dt;
    door.amount -= door.swing.speed * dt;
    if (door.amount > 0) return;
    door.amount = 0;
    rock.speed -= door.swing.speed * SLAM.impact;
    door.swing.speed *= -door.swing.bounce;
    if (door.swing.speed > -SLAM.rest) door.swing = null;
  }

  return {
    object: fridge,
    doors,
    toggle(name) {
      doors[name].swing = null;
      doors[name].target = doors[name].target ? 0 : 1;
    },
    anyOpen: () => Object.values(doors).some((door) => door.target),
    // 시작 모션 준비: 두 문을 조금 열어 둔 채 slam()을 기다린다
    leaveAjar() {
      for (const [name, door] of Object.entries(doors)) {
        door.amount = SLAM.ajar[name];
        door.swing = { speed: 0, wait: Infinity, bounce: SLAM.bounce[name] };
        pose(door);
      }
    },
    slam() {
      for (const [name, door] of Object.entries(doors)) if (door.swing) door.swing.wait = SLAM.delay[name];
    },
    // 마우스가 올라간 문만 살짝 연다. null이면 모두 닫는다
    peek(name) {
      for (const [key, door] of Object.entries(doors)) door.peek = key === name;
    },
    // 문을 목표 위치로 움직인다. 아직 움직이는 중이면 true
    update(dt) {
      let moving = false;
      for (const door of Object.values(doors)) {
        if (door.swing) {
          if (door.swing.wait === Infinity) continue;
          for (let t = dt; t > 0 && door.swing; t -= STEP) fall(door, Math.min(t, STEP));
        } else {
          const goal = door.target || (door.peek ? PEEK : 0);
          if (door.amount === goal) continue;
          const small = !door.target && door.amount < PEEK * 1.5; // 살짝 여닫는 움직임은 더 빠르게 반응한다
          door.amount += (goal - door.amount) * (1 - Math.exp(-(small ? 12 : 5) * dt));
          if (Math.abs(goal - door.amount) < 0.0002) door.amount = goal;
        }
        pose(door);
        moving = true;
      }
      if (rock.angle || rock.speed) {
        for (let t = dt; t > 0; t -= STEP) rockBody(Math.min(t, STEP));
        if (Math.abs(rock.angle) < 0.00004 && Math.abs(rock.speed) < 0.001) rock.angle = rock.speed = 0;
        fridge.rotation.x = rock.angle;
        moving = true;
      }
      return moving;
    },
  };
}
