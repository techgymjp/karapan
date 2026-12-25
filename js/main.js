import * as THREE from '../lib/three.module.min.js';
import { TUNING } from './tuning.js';
import { Race, STEP } from './sim.js';
import { BullModel, makeRig } from './models.js';
import { buildWorld } from './world.js';
import { makeDust } from './dust.js';
import { audio } from './audio.js';
import { bindInput } from './input.js';
import { LANGS, tr, seconds, setLang, firstLang } from './i18n.js';

const SHARE_URL = 'https://techgymjp.github.io/karapan/';
const $ = (id) => document.getElementById(id);
const app = $('app'), canvas = $('view'), rings = $('pad').children;
const TOUCH = matchMedia('(pointer: coarse)').matches;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- 言語 ----
const sel = $('lang');
for (const [k, n] of LANGS) sel.add(new Option(n, k));
let ready = false;
function applyLang(v, save) { sel.value = setLang(v, save); if (ready) $('start').textContent = tr('start'); fitTitle(); }
sel.onchange = () => applyLang(sel.value, true);

// ---- 画面の大きさ。縦に持っているときは中身を横向きに回す ----
let W = 1, H = 1, turned = false;
function resize() {
  const w = innerWidth, h = innerHeight; turned = TOUCH && h > w;
  W = turned ? h : w; H = turned ? w : h;
  app.classList.toggle('turn', turned);
  app.style.width = W + 'px'; app.style.height = H + 'px'; app.style.setProperty('--u', H / 100 + 'px');
  if (renderer) { renderer.setSize(W, H, false); camera.aspect = W / H; pointScale(); }
  fitTitle();
}
function fitTitle() { // 長い題名でも1行に収める
  const el = document.querySelector('h1'); el.style.whiteSpace = 'nowrap'; el.style.fontSize = '';
  const max = W * 0.88, w = el.scrollWidth; if (w > max) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * max / w + 'px';
}
const sideOf = (x, y) => ((turned ? y / innerHeight : x / innerWidth) < 0.5 ? 0 : 1);

// ---- 3D ----
let renderer = null, ratio = Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 2);
const camera = new THREE.PerspectiveCamera(50, 1, 0.4, 420), scene = new THREE.Scene();
renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(ratio);
const world = buildWorld(scene), dust = makeDust(TOUCH ? 200 : 360), DUST = TOUCH ? 0.55 : 1;
scene.add(dust.pts);
const team = new THREE.Group(); scene.add(team);
const bulls = [new BullModel(0), new BullModel(1)], rig = makeRig(), shadows = [];
bulls.forEach((b, i) => { b.root.position.x = i ? 0.95 : -0.95; const s = world.shadow(1.5, 2.9); b.root.add(s); shadows.push(s); team.add(b.root); });
{ const s = world.shadow(1.7, 2.2); s.position.z = 2.1; rig.root.add(s); }
team.add(rig.root);
function pointScale() { const px = H * ratio; dust.u.k.value = px / (2 * Math.tan(camera.fov * Math.PI / 360)); dust.u.cap.value = px * 0.2; }

// ---- 進行 ----
let race = null, kinds = ['calm', 'hasty'], mode = 'title', clock = 0, modeT = 0, acc = 0, beatN = 0, introStep = 0;
let fov = 50, kick = 0, shake = 0, resultShown = false, nextGesture = 0;
const lead = [0, 0], amp = [0, 0], camPos = new THREE.Vector3(), camAt = new THREE.Vector3(), tp = new THREE.Vector3(), ta = new THREE.Vector3();

const show = (s) => { app.dataset.screen = s; };
function setup() {
  const flip = Math.random() < 0.5; kinds = flip ? ['hasty', 'calm'] : ['calm', 'hasty'];
  const coat = Math.random() < 0.5 ? 0 : 1; bulls[0].setCoat(coat); bulls[1].setCoat(1 - coat); // 色は性格と関係ない
  race = new Race(kinds); acc = 0; kick = shake = 0; lead[0] = lead[1] = amp[0] = amp[1] = 0; resultShown = false; nextGesture = 0;
}
function begin() {
  setup(); mode = 'intro'; modeT = 0; introStep = 0; show('race'); snapCam();
}
function toTitle() { setup(); mode = 'title'; modeT = 0; show('title'); snapCam(); }

const input = bindInput($('pad'), sideOf, (side, on) => {
  rings[side].classList.toggle('on', on);
  if (mode === 'run' && race) { race.hold(side, on); if (on) callOut(side); }
});
let lastCall = -9;
function callOut(side) { if (clock - lastCall > 0.32) { lastCall = clock; audio.play('call' + side, { gain: 0.34, pan: side ? 0.45 : -0.45, rate: 0.94 + Math.random() * 0.14 }); } }

// 走る前の3秒：しぐさ、短い音楽、太鼓の合図
const TUNE = [0, 2, 3, 5, 3, 2, 4, 3, 5, 6];
function intro(dt) {
  const T = TUNING.introSec, k = Math.floor(modeT / (T / 12));
  while (introStep <= k && introStep < 12) {
    const i = introStep++;
    if (i < 10) audio.note(TUNE[i], 0.26);
    if (i === 0) audio.play('gong', { gain: 0.5 });
    if (i === 6 || i === 8 || i === 10) audio.play('drum', { gain: 0.7, rate: 0.9 + (i - 6) * 0.05 });
  }
  if (modeT >= nextGesture) {
    nextGesture = modeT + 0.84;
    kinds.forEach((kd, i) => {
      const pan = i ? 0.8 : -0.8, x = i ? 0.95 : -0.95;
      if (kd === 'hasty') {
        audio.play('snort', { gain: 0.75, pan, rate: 1.05 + Math.random() * 0.2 });
        dust.fan(x, race ? -race.dist - 0.4 : 0, i ? 1 : -1, 0.7, 5);
        for (const s of [-1, 1]) dust.add(x + s * 0.06, 1.25, -1.95, s * 0.5, -0.1, -0.9, 0.5, 0.22, 0);
      } else if (modeT < 0.5) audio.play('moo', { gain: 0.4, pan });
      else if (modeT > 1.6 && modeT < 2.4) audio.play('sigh', { gain: 0.45, pan });
    });
  }
  if (modeT >= T) {
    mode = 'run'; modeT = 0; audio.play('boom', { gain: 1 }); audio.play('drum', { gain: 0.9 });
    input.now.forEach((on, s) => { if (on) race.hold(s, true); });
  }
}

function onEvent(e, delay) {
  const z = -race.dist, x = race.x, fast = race.paceGap > 0 ? 0 : 1, gap = Math.abs(race.paceGap);
  if (e.type === 'hoof') {
    const b = race.bulls[e.side], sx = e.side ? 1 : -1, pace = race.recover > 0 ? 0.35 : b.pace;
    audio.hoof(e.side, e.beat, pace, race.synced, delay);
    if (race.synced) {
      // そろう：左右同じ大きさの扇
      if (e.side === 0) { const p = 1.7 + Math.min(4, race.tier) * 0.38, n = Math.ceil(8 * DUST); dust.fan(x - 0.95, z + 0.5, -1, p, n); dust.fan(x + 0.95, z + 0.5, 1, p, n); if (e.beat === 0) shake = 1; }
    } else if (e.side === fast && gap > 0.1) dust.fan(x + sx * 0.95, z + 0.5, sx, 0.9 + gap * 1.6, Math.ceil(6 * DUST)); // ずれ：速い側だけ
    else if (e.beat === 0) dust.fan(x + sx * 0.95, z + 0.5, sx, 0.35, 1);
  } else if (e.type === 'sync') {
    kick = 1; shake = 2;
    audio.play('boom', { gain: 1, delay }); audio.play('gong', { gain: 0.45, delay }); audio.note(1, 0.4, delay);
    const n = Math.ceil(22 * DUST); dust.fan(x - 0.9, z + 0.4, -1, 3, n); dust.fan(x + 0.9, z + 0.4, 1, 3, n);
    if (navigator.vibrate) navigator.vibrate(22);
  } else if (e.type === 'tier') {
    kick = Math.max(kick, 0.6); audio.note(1 + e.tier, 0.42, delay); audio.note(3 + e.tier, 0.3, delay + 0.07);
  } else if (e.type === 'edge') {
    audio.play('sigh', { gain: 0.6 }); audio.play('drum', { gain: 0.5, rate: 0.7 }); dust.fan(x, z, -e.side, 1.6, Math.ceil(14 * DUST));
  } else if (e.type === 'finish') {
    mode = 'goal'; modeT = 0; audio.play('gong', { gain: 0.8 });
    [1, 3, 4, 6, 8].forEach((k, i) => audio.note(k, 0.45, i * 0.11));
    dust.fan(x - 0.9, z, -1, 3, Math.ceil(24 * DUST)); dust.fan(x + 0.9, z, 1, 3, Math.ceil(24 * DUST));
    $('rTime').textContent = seconds(race.time); $('rSync').textContent = seconds(race.syncTotal);
  }
}

function step(dt) {
  clock += dt; modeT += dt; dust.u.t.value = clock; dust.drift = mode === 'run' || mode === 'goal' ? -race.speed * 0.45 : 0;
  if (mode === 'intro') intro(dt);
  if (mode === 'run') {
    acc += dt;
    for (let k = 0; acc >= STEP && mode === 'run'; k++) { acc -= STEP; race.step(); const n = race.events.length; for (let i = 0; i < n; i++) onEvent(race.events[i], k * STEP); }
  } else if (mode === 'goal') {
    race.speed *= Math.exp(-dt * 1.15); race.dist += race.speed * dt; race.heading *= Math.exp(-dt * 3); race.x *= Math.exp(-dt * 0.8);
    for (const b of race.bulls) { b.pace = lerp(b.pace, 0.1, dt * 1.2); b.phase = (b.phase + dt * race.speed * 0.22) % 1; }
    if (modeT > 1.1 && !resultShown) { resultShown = true; show('result'); }
  }
  kick *= Math.exp(-dt * 2.2); shake *= Math.exp(-dt * 11);
  audio.wind(mode === 'run' || mode === 'goal' ? race.speed : 0, race.synced);
}

// ---- 絵の更新 ----
function pose(dt) {
  const moving = mode === 'run' || mode === 'goal', gap = moving ? clamp(race.paceGap, -0.6, 0.6) : 0;
  bulls.forEach((b, i) => {
    const q = race.bulls[i], s = i ? -1 : 1;
    lead[i] = lerp(lead[i], race.recover > 0 ? 0 : s * gap * 1.15, Math.min(1, dt * 7)); b.root.position.z = -lead[i];
    if (!moving) { b.idle(kinds[i], clock, i); return; }
    const a = race.recover > 0 ? 0.35 : mode === 'goal' ? Math.min(1, race.speed / 6) : clamp(0.45 + 0.5 * q.pace, 0.4, 1.05);
    amp[i] = lerp(amp[i], a, Math.min(1, dt * 9));
    b.run(q.phase, amp[i], clamp(s * gap, -0.3, 0.5), clock);
  });
  shadows.forEach((s, i) => { const k = 1 - bulls[i].inner.position.y * 2.5; s.scale.set(k, k, 1); });
  team.position.set(race.x, 0, -race.dist); team.rotation.y = lerp(team.rotation.y, -race.heading * 1.15, Math.min(1, dt * 10));
  rig.yoke.rotation.y = Math.atan2(lead[1] - lead[0], 1.9); rig.yoke.position.y = (bulls[0].inner.position.y + bulls[1].inner.position.y) / 2;
  const rough = moving ? race.speed * 0.0016 : 0;
  rig.sled.position.y = rough * Math.sin(clock * 31); rig.rider.position.y = 0.19 + rough * 1.5 * Math.sin(clock * 27);
  rig.rider.rotation.z = lerp(rig.rider.rotation.z, race.heading * 0.9, Math.min(1, dt * 6));
  rig.rider.rotation.x = lerp(rig.rider.rotation.x, moving ? (race.synced ? -0.3 : 0.06) : 0, Math.min(1, dt * 6));
  rig.arms.forEach((m, i) => {
    const s = i ? 1 : -1, on = input.now[i] && (mode === 'run' || mode === 'intro'), w = Math.min(1, dt * 14);
    const joy = mode === 'goal';
    m.rotation.x = lerp(m.rotation.x, joy ? 2.9 + 0.2 * Math.sin(clock * 12) : on ? 1.95 + 0.22 * Math.sin(clock * 13) : 0.95, w);
    m.rotation.z = lerp(m.rotation.z, s * (joy ? 0.35 : on ? 0.5 : 0.12), w);
  });
}
function aim() {
  const z = -race.dist, x = race.x;
  if (mode === 'title') { const a = 0.62 + 0.16 * Math.sin(clock * 0.22); tp.set(Math.sin(a) * 4.9, 1.35, -0.8 - Math.cos(a) * 4.9); ta.set(0, 1.15, 0); }
  else if (mode === 'intro') { const k = clamp((modeT - 1.9) / 1.1, 0, 1), e = k * k * (3 - 2 * k); tp.set(lerp(2.7, 0.3, e), lerp(2.5, 2.95, e), lerp(3.3, 5.5, e)); ta.set(0.04, lerp(1.0, 0.75, e), lerp(-0.8, -3.2, e)); }
  else if (mode === 'goal') { const k = Math.min(1, modeT / 1.6), e = k * k * (3 - 2 * k), a = Math.PI - 0.22 - e * 1.95, r = lerp(5.7, 5.4, e); tp.set(x + Math.sin(a) * r, lerp(2.9, 1.5, e), z - Math.cos(a) * r); ta.set(x, lerp(0.75, 1.35, e), z - lerp(3.2, -0.4, e)); }
  else { tp.set(x * 0.9 + 0.3, 2.95, z + 5.5 + kick * 0.7); ta.set(x * 0.94 + 0.04 + race.heading * 1.5, 0.75, z - 3.2); }
}
function snapCam() { aim(); camPos.copy(tp); camAt.copy(ta); team.rotation.y = 0; }
function moveCam(dt) {
  aim(); const k = mode === 'run' ? 1 - Math.exp(-dt * 9) : 1;
  camPos.set(lerp(camPos.x, tp.x, k), tp.y, tp.z); camAt.set(lerp(camAt.x, ta.x, k), ta.y, ta.z);
  camera.position.copy(camPos); camera.position.y += Math.sin(clock * 60) * 0.022 * shake; camera.lookAt(camAt);
  const f = 50 + (mode === 'run' ? clamp(race.speed - 5, 0, 8) * 1.3 + kick * 7 : 0);
  fov = lerp(fov, f, Math.min(1, dt * 7));
  camera.fov = W / H < 1.6 ? fov * 1.12 : fov; camera.updateProjectionMatrix(); pointScale();
}

// ---- 重い端末では、細かさを自動で下げる。効き目がなければ戻す ----
let sum = 0, cnt = 0, before = 0, settled = false;
function adapt(ms) {
  if (settled || ms > 250) return;
  sum += ms; if (++cnt < 45) return;
  const avg = sum / cnt; sum = cnt = 0;
  if (before) { if (avg > before * 0.93) { ratio /= 0.8; settled = true; before = 0; apply(); return; } before = 0; }
  if (avg > 19.5 && ratio > 0.9) { before = avg; ratio *= 0.8; apply(); }
}
function apply() { renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }

let last = 0, running = false;
function frame(now) {
  if (!running) return; requestAnimationFrame(frame);
  const ms = now - last; last = now; const dt = clamp(ms / 1000, 0, 0.1);
  step(dt); pose(dt); moveCam(dt); world.update(camera, clock); adapt(ms); renderer.render(scene, camera);
}
function run(on) { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!on) running = false; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { run(false); audio.suspend(); } else { audio.resume(); run(true); } });

// ---- ボタン ----
let busy = false;
$('start').onclick = async () => {
  if (!ready || busy) return; busy = true;
  if (TOUCH && document.documentElement.requestFullscreen) goWide();
  await audio.unlock(); busy = false; begin();
};
async function goWide() { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch (e) { /* 使えない端末はそのまま */ } }
$('how').onclick = () => { show('howto'); $('howto').scrollTop = 0; };
$('back').onclick = () => show('title');
$('again').onclick = () => { audio.resume(); begin(); };
$('home').onclick = toTitle;
$('share').onclick = async () => {
  const text = tr('msg', { t: seconds(race.time), s: seconds(race.syncTotal) }) + ' #techgym';
  if (navigator.share && TOUCH) { try { await navigator.share({ text, url: SHARE_URL }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + SHARE_URL); toast(tr('copied')); }
  catch (e) { location.href = 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(SHARE_URL); }
};
let toastT = 0; function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1600); }
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && app.dataset.screen === 'result' && document.activeElement?.tagName !== 'BUTTON') $('again').click(); });

addEventListener('resize', resize);
if (new URLSearchParams(location.search).has('debug')) window.__game = { get race() { return race; }, get mode() { return mode; }, get ratio() { return ratio; }, renderer };

// ---- 起動：音と絵の用意がすべて終わってから「はじめる」を押せるようにする ----
applyLang(firstLang()); setup(); resize(); snapCam();
(async () => {
  dust.fan(0, 0, 1, 0.01, 2); renderer.compile(scene, camera); run(true);
  await audio.prepare();
  ready = true; $('start').disabled = false; $('start').textContent = tr('start');
})();
