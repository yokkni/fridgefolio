import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRoom } from './room.js';
import { createFridge, SIZE } from './fridge.js';

const FOV = 30;
const SCREEN_HEIGHT = 0.95;                       // 첫 화면에서 냉장고가 차지하는 높이 (95vh)
const MAX_PAN = THREE.MathUtils.degToRad(30);     // 좌우 각각 30도
const MAX_TILT = THREE.MathUtils.degToRad(15);    // 위아래 각각 15도
const DRAG_FOR_FULL_PAN = 0.35;                   // 화면 너비의 35%를 끌면 30도
const DRAG_FOR_FULL_TILT = 0.3;                   // 화면 높이의 30%를 끌면 15도
const CLOSE_DISTANCE = 1.9;
const CLOSE_MIN_WIDTH = 0.8;                      // 클로즈업에서 최소한 보여줄 가로 폭(m)
const CLOSE_MARGIN = 0.05;                        // 클로즈업에서 위아래 끝의 여백(m)
const DOOR_VIEW = { pan: THREE.MathUtils.degToRad(17), shift: 0.26 }; // 한쪽 문만 열었을 때 문 안쪽이 보이도록 트는 정도
const EYE_MIN = 0.04;                             // 올려다볼 때 카메라가 바닥 밑으로 내려가지 않는 높이
const CLICK_SLOP = 6;                             // 이보다 적게 움직이면 드래그가 아니라 클릭
const { clamp, lerp } = THREE.MathUtils;

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e3f5f4');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight('#ffffff', '#bfe6e4', 1.2));
  const sun = new THREE.DirectionalLight('#fffaf0', 1.5);
  sun.position.set(-2.6, 5.2, 5);
  sun.target.position.set(0, 0.8, -0.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 });
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
  // close: 0 전체 보기, 1 클로즈업 / scroll: 클로즈업에서 맨 위로부터 내려간 거리(m) / focus: 클로즈업의 가로 중심
  const view = {
    pan: 0, panTarget: 0, tilt: 0, tiltTarget: 0, close: 0, closeTarget: 0, scroll: 0, scrollTarget: 0, focus: 0, focusTarget: 0,
  };
  let fridge, farDistance = 4, closeDistance = CLOSE_DISTANCE, closeHeight = 1, dirty = true;
  const maxScroll = () => Math.max(0, SIZE.height + CLOSE_MARGIN * 2 - closeHeight);

  function placeCamera() {
    const { pan, tilt, close } = view;
    // 비스듬히 볼 때 가까워지는 모서리가 잘리지 않도록 그만큼 물러난다
    const far = farDistance + (SIZE.width / 2) * Math.abs(Math.sin(pan)) + (SIZE.height / 2) * Math.abs(Math.sin(tilt));
    const distance = far * Math.pow(closeDistance / far, close);
    const middle = SIZE.height / 2;
    const top = maxScroll() ? SIZE.height + CLOSE_MARGIN - closeHeight / 2 : middle;
    const x = view.focus * close;
    let y = lerp(middle, top - view.scroll, close);
    y += Math.max(0, EYE_MIN - (y + Math.sin(tilt) * distance));
    camera.position.set(
      x + Math.sin(pan) * Math.cos(tilt) * distance,
      y + Math.sin(tilt) * distance,
      Math.cos(pan) * Math.cos(tilt) * distance,
    );
    camera.lookAt(x, y, 0);
  }

  function resize() {
    const width = window.innerWidth, height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    // 세로로 좁은 화면에서는 너비가 넘치지 않는 쪽을 따른다
    farDistance = Math.max(
      SIZE.height / (2 * tan * SCREEN_HEIGHT),
      SIZE.width / (2 * tan * SCREEN_HEIGHT * camera.aspect),
    );
    closeDistance = Math.min(farDistance, Math.max(CLOSE_DISTANCE, CLOSE_MIN_WIDTH / (2 * tan * camera.aspect)));
    closeHeight = 2 * tan * closeDistance;
    view.scrollTarget = Math.min(view.scrollTarget, maxScroll());
    dirty = true;
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    for (const key of ['pan', 'tilt', 'close', 'scroll', 'focus']) {
      const follow = 1 - Math.exp(-(key === 'close' ? 4.5 : 9) * dt);
      const target = view[`${key}Target`];
      if (view[key] === target) continue;
      view[key] += (target - view[key]) * follow;
      if (Math.abs(target - view[key]) < 0.0002) view[key] = target;
      dirty = true;
    }
    if (fridge.update(dt)) dirty = true;
    if (!dirty) return; // 변화가 없으면 다시 그리지 않는다
    dirty = false;
    placeCamera();
    renderer.render(scene, camera);
  }

  const raycaster = new THREE.Raycaster();
  function hit(event) {
    const point = new THREE.Vector2(
      (event.clientX / window.innerWidth) * 2 - 1,
      1 - (event.clientY / window.innerHeight) * 2,
    );
    raycaster.setFromCamera(point, camera);
    let object = raycaster.intersectObject(fridge.object, true)[0]?.object;
    const onFridge = Boolean(object);
    while (object && !object.userData.door) object = object.parent;
    return { door: object?.userData.door, onFridge };
  }

  function enableControls() {
    let drag = null, justClicked = null;
    // 닫힌 문에 마우스를 올리면 살짝 열어 누를 수 있음을 알린다. 방금 클릭한 문은 마우스가 떠났다가 돌아와야 다시 반응한다
    const hover = (door) => {
      if (door !== justClicked) justClicked = null;
      canvas.classList.toggle('on-door', Boolean(door));
      fridge.peek(justClicked ? null : door);
    };
    const scrollBy = (pixels) => {
      if (!view.closeTarget) return;
      const metres = (pixels / window.innerHeight) * closeHeight;
      view.scrollTarget = clamp(view.scrollTarget + metres, 0, maxScroll());
    };
    // 한쪽만 열려 있으면 그 문 안쪽을 향하고, 양쪽 다 열려 있으면 정면을 본다
    const faceDoors = (half) => {
      const side = fridge.doors.refrigerator.target - fridge.doors.freezer.target;
      view.panTarget = -side * DOOR_VIEW.pan;
      view.focusTarget = side * Math.max(half, DOOR_VIEW.shift);
    };
    const zoomIn = (door) => {
      const visibleWidth = closeHeight * camera.aspect;
      const half = visibleWidth < SIZE.width ? (SIZE.width - visibleWidth) / 2 + CLOSE_MARGIN : 0;
      if (door) faceDoors(half);
      if (view.closeTarget) return;
      Object.assign(view, { closeTarget: 1, scrollTarget: 0, tiltTarget: 0 });
      if (!door) view.panTarget = 0;
      if (view.close < 0.01) view.scroll = 0;
    };
    const zoomOut = () => { view.closeTarget = 0; };

    // 문 클릭: 열면서 상단으로 클로즈업, 모두 닫히면 전체 보기로. 바깥 클릭: 전체 보기로.
    const click = (event) => {
      const { door, onFridge } = hit(event);
      if (door) {
        fridge.toggle(door);
        fridge.peek(null);
        justClicked = door;
        if (fridge.doors[door].target) zoomIn(door);
        else if (!fridge.anyOpen()) zoomOut();
        else if (view.closeTarget) zoomIn(door);
      } else if (!onFridge) zoomOut();
      else if (!view.closeTarget) zoomIn();
    };

    canvas.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || drag) return;
      canvas.setPointerCapture(event.pointerId);
      drag = {
        id: event.pointerId, x: event.clientX, y: event.clientY, lastY: event.clientY,
        pan: view.panTarget, tilt: view.tiltTarget, moved: false,
      };
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!drag) {
        if (event.pointerType !== 'touch') hover(hit(event).door);
        return;
      }
      if (event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
      drag.moved = true;
      fridge.peek(null);
      canvas.classList.add('dragging');
      const turn = (dx / (window.innerWidth * DRAG_FOR_FULL_PAN)) * MAX_PAN;
      view.panTarget = clamp(drag.pan - turn, -MAX_PAN, MAX_PAN);
      if (event.pointerType === 'touch' && view.closeTarget) {
        scrollBy(drag.lastY - event.clientY); // 휠이 없는 터치에서는 세로로 밀어 스크롤한다
      } else {
        const tilt = (dy / (window.innerHeight * DRAG_FOR_FULL_TILT)) * MAX_TILT;
        view.tiltTarget = clamp(drag.tilt + tilt, -MAX_TILT, MAX_TILT);
      }
      drag.lastY = event.clientY;
    });

    const release = (event) => {
      if (event.pointerId !== drag?.id) return;
      if (event.type === 'pointerup' && !drag.moved) click(event);
      drag = null;
      canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', () => { if (!drag) hover(undefined); });

    // 스크롤은 클로즈업에서 위아래로 훑어볼 때만 쓴다
    window.addEventListener('wheel', (event) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      scrollBy(event.deltaY * unit);
    }, { passive: false });
    window.addEventListener('keydown', (event) => { if (event.key === 'Escape') zoomOut(); });
  }

  const stage = {
    addRoom() {
      scene.add(createRoom({ anisotropy: renderer.capabilities.getMaxAnisotropy() }));
    },
    addFridge() {
      fridge = createFridge({ anisotropy: renderer.capabilities.getMaxAnisotropy() });
      scene.add(fridge.object);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) fridge.leaveAjar();
    },
    async compile() {
      resize();
      placeCamera();
      await renderer.compileAsync(scene, camera);
    },
    start() {
      window.addEventListener('resize', resize);
      renderer.setAnimationLoop(frame);
    },
    slamDoors: () => fridge.slam(),
    enableControls,
  };
  if (import.meta.env.DEV) window.__stage = { get fridge() { return fridge; }, view, camera, SIZE, scene, renderer };
  return stage;
}
