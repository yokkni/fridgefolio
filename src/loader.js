// 실제 준비 단계가 끝날 때마다 목표치가 올라가고, 화면의 숫자는 그 목표치를 부드럽게 따라간다.
const FILL_PER_SECOND = 75;

export function createLoader() {
  const root = document.getElementById('loader');
  const track = document.getElementById('track');
  const bar = document.getElementById('bar');
  const percent = document.getElementById('percent');
  const message = document.getElementById('message');
  let shown = 0, target = 0, last = performance.now(), failed = false, onFull;
  const full = new Promise((resolve) => { onFull = resolve; });

  function tick(now) {
    if (failed) return;
    // 무거운 작업으로 화면이 잠깐 멈춰도 숫자가 건너뛰지 않게 한 프레임의 증가량을 제한한다
    const dt = Math.min((now - last) / 1000, 0.12);
    shown = Math.min(target, shown + dt * FILL_PER_SECOND);
    last = now;
    const value = Math.floor(shown);
    bar.style.transform = `scaleX(${shown / 100})`;
    percent.textContent = `${value}%`;
    track.setAttribute('aria-valuenow', value);
    if (shown >= 100) onFull();
    else requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return {
    // 목표치를 올린 뒤, 무거운 다음 작업 전에 브라우저가 화면을 그릴 틈을 준다.
    async step(value) {
      target = value;
      await new Promise((resolve) => setTimeout(resolve, 30));
    },
    async finish() {
      target = 100;
      await full;
      await new Promise((resolve) => setTimeout(resolve, 200));
      root.classList.add('done');
    },
    fail(text) {
      failed = true;
      message.textContent = text;
    },
  };
}
