// 左右の指。指ごと（pointerId）に担当の側を覚え、何本同時に触れても正しく数える。
export function bindInput(area, sideOf, onChange) {
  const fingers = new Map(), keys = new Map(), now = [false, false];
  const sync = () => {
    const v = [false, false];
    for (const s of fingers.values()) v[s] = true;
    for (const s of keys.values()) v[s] = true;
    for (const s of [0, 1]) if (v[s] !== now[s]) { now[s] = v[s]; onChange(s, v[s]); }
  };
  area.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button > 0) return;
    e.preventDefault();
    fingers.set(e.pointerId, sideOf(e.clientX, e.clientY)); sync();
  });
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, (e) => { if (fingers.delete(e.pointerId)) sync(); });
  // iOS の長押しメニューや二本指の拡大を止める
  for (const t of ['touchstart', 'touchmove', 'contextmenu']) area.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  const KEY = { ArrowLeft: 0, KeyA: 0, ArrowRight: 1, KeyD: 1 };
  window.addEventListener('keydown', (e) => {
    if (!(e.code in KEY) || e.target.tagName === 'SELECT') return;
    if (!e.repeat) { keys.set(e.code, KEY[e.code]); sync(); }
  });
  window.addEventListener('keyup', (e) => { if (keys.delete(e.code)) sync(); });
  const clear = () => { fingers.clear(); keys.clear(); sync(); };
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  return { now };
}
