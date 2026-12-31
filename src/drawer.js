import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clear, group, part, solid } from './kit.js';

// 맨 아래 칸의 투명 플라스틱 서랍. 원점은 앞면 바닥 중앙이고 안쪽(-z)으로 뻗는다.
export const DRAWER = {
  setback: 0.172, // 칸 앞에서 물러난 거리. 문 수납칸과 손잡이가 닿지 않는 자리
  gap: 0.007,     // 양옆 벽과의 틈. 레일이 지나간다
  headroom: 0.03, // 위 선반과의 틈
  floor: 0.012,   // 담긴 물건이 놓이는 높이
};

export function createDrawer(cavityWidth, tierHeight, cavityDepth) {
  const w = cavityWidth - DRAWER.gap * 2, h = tierHeight - DRAWER.headroom, d = cavityDepth - DRAWER.setback - 0.02;
  const t = 0.005, lift = 0.006;
  const wall = clear('#cfe8ef', 0.2), face = clear('#d8eef4', 0.24);
  const edge = clear('#a6cbd8', 0.78); // 두꺼운 모서리는 빛을 머금어 더 짙게 보인다
  const shine = clear('#ffffff', 0.22), rail = solid('#d3dddd', 0.45);
  const g = new THREE.Group();
  const add = (order, ...parts) => { for (const p of parts) { p.renderOrder = order; g.add(p); } };

  // 바닥과 옆·뒷벽
  add(3,
    part(new RoundedBoxGeometry(w, t, d, 2, 0.002), clear('#cfe8ef', 0.45), 0, lift + t / 2, -d / 2),
    part(new THREE.BoxGeometry(w, h - lift, t), wall, 0, (h + lift) / 2, -d + t / 2),
    ...[-1, 1].map((s) => part(new THREE.BoxGeometry(t, h - lift, d - t), wall, s * (w / 2 - t / 2), (h + lift) / 2, -d / 2)),
  );
  // 옆벽과 뒷벽의 윗테두리
  add(4,
    part(new RoundedBoxGeometry(w, 0.008, 0.01, 3, 0.003), edge, 0, h, -d + 0.005),
    ...[-1, 1].map((s) => part(new RoundedBoxGeometry(0.01, 0.008, d, 3, 0.003), edge, s * (w / 2 - 0.005), h, -d / 2)),
  );

  // 앞판: 투명한 판에 도톰한 테두리, 위쪽에는 손을 거는 가로 손잡이
  const grip = h - 0.062;
  add(5, part(new RoundedBoxGeometry(w, h - lift, 0.009, 4, 0.004), face, 0, (h + lift) / 2, 0));
  add(6,
    part(new RoundedBoxGeometry(w, 0.018, 0.018, 4, 0.006), edge, 0, h - 0.007, 0),
    part(new RoundedBoxGeometry(w, 0.014, 0.015, 4, 0.005), edge, 0, lift + 0.006, 0),
    ...[-1, 1].map((s) => part(new RoundedBoxGeometry(0.011, h - lift - 0.012, 0.015, 4, 0.005), edge, s * (w / 2 - 0.0055), (h + lift) / 2, 0)),
    part(new RoundedBoxGeometry(w * 0.62, 0.036, 0.007, 4, 0.0032), clear('#8fbccc', 0.6), 0, grip, 0.004),
    part(new RoundedBoxGeometry(w * 0.62, 0.012, 0.022, 4, 0.005), solid('#e9f2f4', 0.35), 0, grip + 0.018, 0.01),
  );
  // 플라스틱에 비친 창문 같은 빛줄기
  const glint = (x, width) => {
    const low = 0.05, high = grip - 0.035, lean = 0.06;
    const shape = new THREE.Shape([[x, low], [x + width, low], [x + width + lean, high], [x + lean, high]].map(([a, b]) => new THREE.Vector2(a, b)));
    const m = part(new THREE.ShapeGeometry(shape), shine, 0, 0, 0.0052);
    m.receiveShadow = false;
    return m;
  };
  add(7, glint(w * 0.22, 0.02), glint(w * 0.22 + 0.03, 0.007));

  // 서랍이 미끄러지는 레일은 칸 벽에 붙어 있다
  const rails = [-1, 1].map((s) => part(new RoundedBoxGeometry(DRAWER.gap - 0.001, 0.012, d - 0.01, 2, 0.002), rail, s * (cavityWidth / 2 - DRAWER.gap / 2), h * 0.55, -d / 2 - 0.005));
  return group(g, ...rails);
}
