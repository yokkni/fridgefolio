import { createLoader } from './loader.js';

const loader = createLoader();

try {
  await loader.step(10);
  const { createStage } = await import('./stage.js');
  await loader.step(40);

  const canvas = document.getElementById('scene');
  const stage = createStage(canvas);
  await loader.step(55);

  stage.addRoom();
  await loader.step(70);
  stage.addFridge();
  await loader.step(80);

  await stage.compile();
  await loader.step(95);
  stage.start();
  await loader.finish();
  stage.enableControls();
  // 로딩 화면이 걷히며 열린 문이 보이고 나서 털썩 닫힌다
  setTimeout(stage.slamDoors, 650);
} catch (error) {
  console.error(error);
  loader.fail('3D 화면을 시작하지 못했습니다. 브라우저의 WebGL(하드웨어 가속) 설정을 확인한 뒤 새로고침해 주세요.');
}
