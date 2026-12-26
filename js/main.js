import * as THREE from '../lib/three.module.min.js';
import { TUNING } from './tuning.js';
import { Race, STEP } from './sim.js';
import { BullModel, makeRig, readTeam } from './models.js';
import { buildWorld, HAZE } from './world.js';
import { makeDust, makeStreaks } from './dust.js';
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
renderer.shadowMap.enabled = true; renderer.shadowMap.type = TOUCH ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; scene.background = new THREE.Color(HAZE);
const VIEW = TUNING.course.view, DUST = TOUCH ? 0.6 : 1, dust = makeDust(TOUCH ? 240 : 420), streaks = makeStreaks(TOUCH ? 46 : 80);
const team = new THREE.Group(), bulls = []; let world = null, rig = null;
async function build3D() {
  const T = new THREE.TextureLoader(), img = (n) => T.loadAsync('assets/' + n).then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; });
  const [buf, dirt, grass, sky, atlas] = await Promise.all([fetch('assets/team.bin').then((r) => { if (!r.ok) throw new Error('team.bin ' + r.status); return r.arrayBuffer(); }), img('dirt.webp'), img('grass.webp'), img('sky.webp'), img('atlas.webp')]);
  readTeam(buf); world = buildWorld(scene, { dirt, grass, sky, atlas }, TOUCH);
  bulls.push(new BullModel(0), new BullModel(1)); bulls.forEach((b, i) => { b.root.position.x = i ? 0.95 : -0.95; team.add(b.root); });
  rig = makeRig(); team.add(rig.root); scene.add(team, dust.pts, streaks.o);
}
function pointScale() { const px = H * ratio; dust.u.k.value = px / (2 * Math.tan(camera.fov * Math.PI / 360)); dust.u.cap.value = px * 0.2; }

// ---- 進行 ----
let race = null, kinds = ['calm', 'hasty'], mode = 'title', clock = 0, modeT = 0, acc = 0, introStep = 0;
let fov = 56, kick = 0, shake = 0, resultShown = false, nextGesture = 0, round = 0, syncSum = 0, lastTick = 99, won = 0;
const lead = [0, 0], amp = [0, 0], camPos = new THREE.Vector3(), camAt = new THREE.Vector3(), tp = new THREE.Vector3(), ta = new THREE.Vector3();
const seenZ = () => -race.dist * VIEW; // 見た目の位置

const show = (s) => { app.dataset.screen = s; };
let best = 0; try { best = +localStorage.getItem('karapan.best') || 0; } catch (e) { /* 保存できない環境 */ }
function setup() {
  const flip = Math.random() < 0.5; kinds = flip ? ['hasty', 'calm'] : ['calm', 'hasty'];
  const coat = Math.random() < 0.5 ? 0 : 1; bulls[0].setCoat(coat); bulls[1].setCoat(1 - coat); // 色は性格と関係ない
  race = new Race(kinds, round); acc = 0; kick = shake = 0; lead[0] = lead[1] = amp[0] = amp[1] = 0; resultShown = false; nextGesture = 0; lastTick = 99;
}
function begin(r) {
  round = r; if (r === 0) syncSum = 0;
  setup(); mode = 'intro'; modeT = 0; introStep = 0; show('race'); snapCam(); hudText = ''; $('hRound').textContent = tr('round', { n: r + 1 }); hud();
}
function toTitle() { round = 0; setup(); mode = 'title'; modeT = 0; show('title'); snapCam(); hud(); }

// 残り時間と進み。足並みのずれは数字にしない
let hudText = ''; const warn = $('warn').children, warnOn = [0, 0];
function hud() {
  const left = Math.ceil(race.left), t = String(left);
  if (t !== hudText) { hudText = t; $('hTime').textContent = t; $('hTime').classList.toggle('hurry', mode === 'run' && left <= TUNING.round.hurry); }
  $('hGoal').style.transform = `scaleX(${clamp(race.dist / TUNING.course.length, 0, 1)})`; $('hPace').style.transform = `translateX(${clamp(race.time / race.limit, 0, 1) * 100}%)`;
  const w = mode === 'run' ? clamp((race.danger - TUNING.round.edgeWarn) / (1 - TUNING.round.edgeWarn), 0, 1) : 0;
  for (const i of [0, 1]) { const v = (race.x > 0 ? 1 : 0) === i ? Math.round(w * 10) / 10 : 0; if (v !== warnOn[i]) { warnOn[i] = v; warn[i].style.opacity = v; } }
}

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
  const z = seenZ(), x = race.x, fast = race.paceGap > 0 ? 0 : 1, gap = Math.abs(race.paceGap);
  if (e.type === 'hoof') {
    const b = race.bulls[e.side], sx = e.side ? 1 : -1, pace = b.pace;
    audio.hoof(e.side, e.beat, pace, race.synced, delay);
    if (race.synced) {
      // そろう：左右同じ大きさの扇
      if (e.side === 0) { const p = 2 + Math.min(4, race.tier) * 0.45, n = Math.ceil(9 * DUST); dust.fan(x - 0.95, z + 0.5, -1, p, n); dust.fan(x + 0.95, z + 0.5, 1, p, n); if (e.beat === 0) shake = 1; }
    } else if (e.side === fast && gap > 0.1) dust.fan(x + sx * 0.95, z + 0.5, sx, 0.9 + gap * 1.6, Math.ceil(6 * DUST)); // ずれ：速い側だけ
    else if (e.beat === 0) dust.fan(x + sx * 0.95, z + 0.5, sx, 0.35, 1);
  } else if (e.type === 'sync') {
    kick = 1; shake = 2;
    audio.play('boom', { gain: 1, delay }); audio.play('gong', { gain: 0.45, delay }); audio.note(1, 0.4, delay);
    const n = Math.ceil(22 * DUST); dust.fan(x - 0.9, z + 0.4, -1, 3, n); dust.fan(x + 0.9, z + 0.4, 1, 3, n);
    if (navigator.vibrate) navigator.vibrate(22);
  } else if (e.type === 'tier') {
    kick = Math.max(kick, 0.6); audio.note(1 + e.tier, 0.42, delay); audio.note(3 + e.tier, 0.3, delay + 0.07);
  } else if (e.type === 'finish') {
    mode = 'goal'; modeT = 0; won = round + 1; syncSum += race.syncTotal; saveBest(); audio.play('gong', { gain: 0.8 });
    [1, 3, 4, 6, 8].forEach((k, i) => audio.note(k, 0.45, i * 0.11));
    dust.fan(x - 0.9, z, -1, 3, Math.ceil(24 * DUST)); dust.fan(x + 0.9, z, 1, 3, Math.ceil(24 * DUST));
  } else if (e.type === 'lose') {
    mode = 'lose'; modeT = 0; won = round; syncSum += race.syncTotal; saveBest(); shake = e.why === 'edge' ? 3 : 0;
    audio.play('boom', { gain: 0.8, rate: 0.7 }); [4, 3, 1, 0].forEach((k, i) => audio.note(k, 0.4, 0.15 + i * 0.2));
    if (e.why === 'edge') { dust.fan(x, z, Math.sign(race.x), 2.6, Math.ceil(26 * DUST)); dust.fan(x, z, -Math.sign(race.x), 1.4, Math.ceil(12 * DUST)); if (navigator.vibrate) navigator.vibrate([40, 40, 80]); }
  }
}
function saveBest() { if (won > best) { best = won; try { localStorage.setItem('karapan.best', best); } catch (e) { /* 保存できない環境 */ } } }
function result() {
  const lose = mode === 'lose', put = (i, k, v) => { $('k' + i).textContent = tr(k); $('v' + i).textContent = v; };
  $('rHead').textContent = tr(lose ? race.lost === 'edge' ? 'edge' : 'late' : 'win');
  if (lose) { put(1, 'won', won); put(2, 'best', best); } else { put(1, 'time', seconds(race.time)); put(2, 'sync', seconds(race.syncTotal)); }
  $('again').textContent = tr(lose ? 'again' : 'next'); show('result');
}

function step(dt) {
  clock += dt; modeT += dt; dust.u.t.value = clock; dust.drift = mode === 'run' || mode === 'goal' ? -race.speed * VIEW * 0.72 : 0;
  if (mode === 'intro') intro(dt);
  if (mode === 'run') {
    acc += dt;
    for (let k = 0; acc >= STEP && mode === 'run'; k++) { acc -= STEP; race.step(); const n = race.events.length; for (let i = 0; i < n; i++) onEvent(race.events[i], k * STEP); }
    const left = Math.ceil(race.left); // 残りわずか：打楽器で急がせる
    if (mode === 'run' && left < lastTick) { lastTick = left; if (left <= TUNING.round.hurry && left > 0) audio.play('tick', { gain: 0.8, rate: 1.5 - left * 0.08 }); }
  } else if (mode === 'goal' || mode === 'lose') {
    const out = mode === 'lose' && race.lost === 'edge';
    race.speed *= Math.exp(-dt * (out ? 2.6 : 1.15)); race.dist += race.speed * dt; race.heading *= Math.exp(-dt * 3);
    race.x = out ? Math.sign(race.x) * Math.min(TUNING.course.halfWidth - 0.95, Math.abs(race.x) + race.speed * 0.09 * dt) : race.x * Math.exp(-dt * 0.8);
    for (const b of race.bulls) { b.pace = lerp(b.pace, 0.1, dt * 1.2); b.phase = (b.phase + dt * race.speed * 0.3) % 1; }
    if (modeT > (mode === 'goal' ? 1.1 : 0.9) && !resultShown) { resultShown = true; result(); }
  }
  if (mode === 'run' || mode === 'intro') hud(); else if (warnOn[0] || warnOn[1]) hud();
  kick *= Math.exp(-dt * 1.9); shake *= Math.exp(-dt * 9);
  audio.wind(mode === 'run' || mode === 'goal' ? race.speed : 0, race.synced);
  cheer = mode === 'goal' ? 1.2 : mode === 'lose' ? 0.05 : mode === 'run' ? (race.synced ? 0.7 + 0.12 * Math.min(4, race.tier) : 0.35) + clamp(race.danger - 0.5, 0, 0.5) : 0.2;
  audio.crowd(mode === 'title' ? 0 : cheer * 0.42);
}
let cheer = 0.2;

// ---- 絵の更新 ----
function pose(dt) {
  const moving = mode === 'run' || mode === 'goal' || mode === 'lose', gap = moving ? clamp(race.paceGap, -0.6, 0.6) : 0;
  bulls.forEach((b, i) => {
    const q = race.bulls[i], s = i ? -1 : 1;
    lead[i] = lerp(lead[i], s * gap * 1.25, Math.min(1, dt * 7)); b.root.position.z = -lead[i];
    if (!moving) { b.idle(kinds[i], clock, i); return; }
    const a = mode !== 'run' ? Math.min(1, race.speed / 6) : clamp(0.55 + 0.5 * q.pace, 0.5, 1.15);
    amp[i] = lerp(amp[i], a, Math.min(1, dt * 9)); b.run(q.phase, amp[i], clamp(s * gap, -0.3, 0.5), clock);
  });
  team.position.set(race.x, 0, seenZ()); team.rotation.y = lerp(team.rotation.y, -race.heading * 1.15, Math.min(1, dt * 10));
  rig.yoke.rotation.y = Math.atan2(lead[1] - lead[0], 1.9);
  const v = moving ? race.speed : 0, rough = v * 0.002;
  rig.sled.position.y = rough * Math.abs(Math.sin(clock * 31)); rig.sled.rotation.z = rough * 0.5 * Math.sin(clock * 23);
  const k6 = Math.min(1, dt * 6), k14 = Math.min(1, dt * 14), B = rig.b, bob = rough * 1.6 * Math.sin(clock * 27);
  rig.rider.position.y = 0.115 + rough + bob; rig.rider.rotation.z = lerp(rig.rider.rotation.z, race.heading * 0.9, k6);
  rig.rider.rotation.x = lerp(rig.rider.rotation.x, moving && race.synced ? -0.2 : 0, k6);
  const slump = mode === 'lose' ? 1 : 0; B.chest.rotation.x = lerp(B.chest.rotation.x, slump ? -0.35 : 0.06 + 0.03 * Math.sin(clock * 9) * (v > 1), k6);
  B.head.rotation.x = lerp(B.head.rotation.x, slump ? -0.5 : -0.05, k6);
  B.head.rotation.y = lerp(B.head.rotation.y, mode === 'run' ? clamp(gap * 1.6, -0.5, 0.5) : 0, k6);
  ['L', 'R'].forEach((n, i) => {
    const s = i ? 1 : -1, on = input.now[i] && (mode === 'run' || mode === 'intro'), joy = mode === 'goal', U = B[n + 0].rotation, F = B[n + 1].rotation;
    const [ux, uz, fx, fz] = joy ? [2.6 + 0.15 * Math.sin(clock * 12), s * 0.1, 0.35, 0] : on ? [1.35 + 0.12 * Math.sin(clock * 13), s * 0.02, 0.35 + 0.35 * Math.sin(clock * 13), 0] : slump ? [0.1, 0, 0.1, 0] : [0.62, -s * 0.3, 0.72, -s * 0.12];
    U.x = lerp(U.x, ux, k14); U.z = lerp(U.z, uz, k14); F.x = lerp(F.x, fx, k14); F.z = lerp(F.z, fz, k14);
  });
}
function aim() {
  const z = seenZ(), x = race.x, ease = (k) => k * k * (3 - 2 * k);
  if (mode === 'title') { const a = 0.6 + 0.14 * Math.sin(clock * 0.22); tp.set(Math.sin(a) * 5.2, 1.2, -0.7 - Math.cos(a) * 5.2); ta.set(0, 1.35, 0); }
  else if (mode === 'intro') { const e = ease(clamp((modeT - 1.9) / 1.1, 0, 1)); tp.set(lerp(2.7, 0.22, e), lerp(2.1, 2.05, e), lerp(3.1, 4.3, e)); ta.set(0.04, lerp(1.0, 1.0, e), lerp(-0.8, -3.2, e)); }
  else if (mode === 'goal') { const e = ease(Math.min(1, modeT / 1.6)), a = Math.PI - 0.1 - e * 2.0, r = lerp(4.5, 6.0, e); tp.set(x + Math.sin(a) * r, lerp(2.2, 1.3, e), z - Math.cos(a) * r); ta.set(x, lerp(1, 1.75, e), z - lerp(3.2, -0.2, e)); }
  else { const e = mode === 'lose' ? ease(Math.min(1, modeT / 1.4)) : 0; tp.set(x * 0.9 + 0.22 - e * Math.sign(x) * 2.2, 2.05 - 0.2 * boost + e * 0.2, z + 4.3 - 0.75 * boost + kick * 0.7 - e * 0.4); ta.set(x * 0.94 + 0.04 + race.heading * 1.8 * (1 - e), 1.0, z - 3.2 + e * 2.2); }
}
let boost = 0; // 0..1 そろって伸びている度合い
function snapCam() { aim(); camPos.copy(tp); camAt.copy(ta); team.rotation.y = 0; }
function moveCam(dt) {
  boost = lerp(boost, mode === 'run' && race.synced ? 0.55 + 0.45 * Math.min(1, race.tier / 4) : 0, Math.min(1, dt * 4));
  aim(); const k = mode === 'run' ? 1 - Math.exp(-dt * 9) : 1;
  camPos.set(lerp(camPos.x, tp.x, k), tp.y, tp.z); camAt.set(lerp(camAt.x, ta.x, k), ta.y, ta.z); camera.position.copy(camPos);
  const v = mode === 'run' ? race.speed : 0, j = v * 0.0011 * (1 + boost); // 速いほど細かく揺れる
  camera.position.y += Math.sin(clock * 47) * j + Math.sin(clock * 60) * 0.02 * shake; camera.position.x += Math.sin(clock * 39) * j;
  camera.lookAt(camAt); camera.rotateZ(mode === 'run' ? -race.heading * 0.22 : 0);
  const f = mode === 'run' ? 60 + clamp(race.speed - 4, 0, 9) * 1.8 + boost * 8 + kick * 9 : mode === 'title' ? 50 : 56;
  fov = lerp(fov, f, Math.min(1, dt * 7));
  camera.fov = W / H < 1.6 ? Math.min(100, fov * 1.1) : fov; camera.updateProjectionMatrix(); pointScale();
  streaks.update(race.x, camera.position.z, v * VIEW, clamp((v - 5) / 7, 0, 1) * 0.16 + boost * 0.3);
}

// ---- 重い端末では、細かさを自動で下げる。効き目がなければ戻す ----
let sum = 0, cnt = 0, before = 0, settled = false, small = false;
function adapt(ms) {
  if (settled || ms > 250) return;
  sum += ms; if (++cnt < 45) return;
  const avg = sum / cnt; sum = cnt = 0;
  if (before) { if (avg > before * 0.93) { ratio /= 0.8; settled = true; before = 0; apply(); return; } before = 0; }
  if (avg > 24 && !small) { small = true; world.sun.shadow.mapSize.setScalar(256); world.sun.shadow.map?.dispose(); world.sun.shadow.map = null; }
  if (avg > 19.5 && ratio > 0.9) { before = avg; ratio *= 0.8; apply(); }
}
function apply() { renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }

let last = 0, running = false;
function frame(now) {
  if (!running) return; requestAnimationFrame(frame);
  const ms = now - last; last = now; const dt = clamp(ms / 1000, 0, 0.1);
  step(dt); pose(dt); moveCam(dt); world.update(camera, clock, race.x, seenZ(), cheer); adapt(ms); renderer.render(scene, camera);
}
function run(on) { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!on) running = false; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { run(false); audio.suspend(); } else { audio.resume(); run(true); } });

// ---- ボタン ----
let busy = false;
$('start').onclick = async () => {
  if (!ready || busy) return; busy = true;
  if (TOUCH && document.documentElement.requestFullscreen) goWide();
  await audio.unlock(); busy = false; begin(0);
};
async function goWide() { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch (e) { /* 使えない端末はそのまま */ } }
$('how').onclick = () => { show('howto'); $('howto').scrollTop = 0; };
$('back').onclick = () => show('title');
$('again').onclick = () => { audio.resume(); begin(mode === 'goal' ? round + 1 : 0); };
$('home').onclick = toTitle;
$('share').onclick = async () => {
  const text = tr('msg', { n: won, s: seconds(syncSum) }) + ' #techgym';
  if (navigator.share && TOUCH) { try { await navigator.share({ text, url: SHARE_URL }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + SHARE_URL); toast(tr('copied')); }
  catch (e) { location.href = 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(SHARE_URL); }
};
let toastT = 0; function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1600); }
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && app.dataset.screen === 'result' && document.activeElement?.tagName !== 'BUTTON') $('again').click(); });

addEventListener('resize', resize);
if (new URLSearchParams(location.search).has('debug')) window.__game = { get race() { return race; }, get mode() { return mode; }, get ratio() { return ratio; }, renderer, stop: () => run(false), sim: (dt) => { step(dt); pose(dt); moveCam(dt); }, draw: () => { world.update(camera, clock, race.x, seenZ(), cheer); renderer.render(scene, camera); } };

// ---- 起動：音と絵の用意がすべて終わってから「はじめる」を押せるようにする ----
applyLang(firstLang()); resize();
(async () => {
  await build3D(); setup(); resize(); snapCam(); hud();
  dust.fan(0, 0, 1, 0.01, 2); renderer.compile(scene, camera); run(true);
  await audio.prepare();
  ready = true; $('start').disabled = false; $('start').textContent = tr('start');
})();
