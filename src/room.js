import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SIZE } from './fridge.js';

export const WALL_Z = -SIZE.depth - 0.05; // 냉장고 뒤로 5cm만 띄운다

const WALL = '#e1f6f7';
const TILE = [126, 198, 195];
const GROUT = '#64a5a2';
const TILE_SIZE = 0.5;
const TILES = 8;

// 타일 무늬를 캔버스에 그린다. color: 색, height: 줄눈이 파인 높이(요철)
function tileTextures(anisotropy) {
  const size = 2048, cell = size / TILES, gap = 5;
  const make = (background, fill) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < TILES; y++) for (let x = 0; x < TILES; x++) {
      ctx.fillStyle = fill(x, y);
      ctx.beginPath();
      ctx.roundRect(x * cell + gap, y * cell + gap, cell - gap * 2, cell - gap * 2, 8);
      ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = anisotropy;
    return texture;
  };
  const color = make(GROUT, (x, y) => {
    const shift = ((x * 37 + y * 71 + x * y * 13) % 9) - 4; // 타일마다 아주 조금 다른 색
    return `rgb(${TILE.map((c) => c + shift).join()})`;
  });
  color.colorSpace = THREE.SRGBColorSpace;
  return { color, height: make('#000', () => '#fff') };
}

function contactShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 256, 256);
  ctx.filter = 'blur(16px)';
  ctx.fillStyle = '#fff';
  ctx.fillRect(52, 52, 152, 152);
  return new THREE.CanvasTexture(canvas);
}

export function createRoom({ anisotropy }) {
  const room = new THREE.Group();
  const width = 14, height = 8, back = WALL_Z, front = 9, depth = front - back;

  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color: WALL, roughness: 0.95, side: THREE.BackSide }),
  );
  walls.position.set(0, height / 2 - 0.01, back + depth / 2);
  walls.receiveShadow = true;

  const { color, height: bump } = tileTextures(anisotropy);
  for (const t of [color, bump]) t.repeat.set(width / (TILE_SIZE * TILES), depth / (TILE_SIZE * TILES));
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({ map: color, bumpMap: bump, bumpScale: 1.5, roughness: 0.32 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = back + depth / 2;
  floor.receiveShadow = true;

  // 냉장고와 바닥이 맞닿는 곳의 어두운 그늘
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 1.25),
    new THREE.MeshBasicMaterial({ color: '#1d5557', alphaMap: contactShadow(), transparent: true, opacity: 0.5, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, 0.003, -0.4);

  room.add(walls, floor, contact, createPower());
  return room;
}

// 냉장고 오른쪽 벽의 2구 콘센트, 꽂혀 있는 플러그, 냉장고 뒤로 이어지는 전선
function createPower() {
  const power = new THREE.Group();
  const plate = new THREE.MeshStandardMaterial({ color: '#fbfbf8', roughness: 0.45 });
  const socket = new THREE.MeshStandardMaterial({ color: '#e3e7e6', roughness: 0.6 });
  const hole = new THREE.MeshStandardMaterial({ color: '#2c3536', roughness: 0.9 });
  const cable = new THREE.MeshStandardMaterial({ color: '#4c5a5c', roughness: 0.6 });
  const add = (geometry, material, x, y, z, turn = false) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, WALL_Z + z);
    if (turn) m.rotation.x = Math.PI / 2; // 원기둥을 벽에서 앞으로 눕힌다
    m.castShadow = m.receiveShadow = true;
    power.add(m);
  };

  const x = 1.04, y = 0.5, pitch = 0.078;
  add(new RoundedBoxGeometry(0.185, 0.12, 0.014, 4, 0.006), plate, x, y, 0.007);
  for (const side of [-1, 1]) {
    const cx = x + (side * pitch) / 2;
    add(new THREE.TorusGeometry(0.031, 0.003, 10, 40), socket, cx, y, 0.014);
    add(new THREE.CircleGeometry(0.031, 40), socket, cx, y, 0.0146);
    for (const pin of [-1, 1]) add(new THREE.CircleGeometry(0.0042, 16), hole, cx + pin * 0.0105, y, 0.0152);
  }

  const plugX = x - pitch / 2;
  add(new THREE.CylinderGeometry(0.023, 0.027, 0.036, 32), cable, plugX, y, 0.033, true);
  add(new THREE.CapsuleGeometry(0.011, 0.03, 6, 16), cable, plugX, y - 0.026, 0.04);

  const path = new THREE.CatmullRomCurve3([
    [plugX, y - 0.035, 0.04], [plugX - 0.002, y - 0.12, 0.04], [plugX - 0.03, 0.2, 0.045],
    [plugX - 0.11, 0.035, 0.055], [plugX - 0.24, 0.012, 0.06], [0.58, 0.012, 0.035], [0.42, 0.05, 0.025], [0.36, 0.2, 0.025],
  ].map(([px, py, pz]) => new THREE.Vector3(px, py, WALL_Z + pz)), false, 'centripetal');
  add(new THREE.TubeGeometry(path, 120, 0.0065, 12), cable, 0, 0, -WALL_Z);
  power.children.at(-1).position.set(0, 0, 0);
  return power;
}
