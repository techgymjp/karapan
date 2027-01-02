import * as THREE from '../lib/three.module.min.js';
import { TUNING } from './tuning.js';
import { Race, STEP, pickKinds, crowdAt } from './sim.js';
import { hillY } from './bend.js';
import { daily, today, seeded, letterCode, readLetter } from './daily.js';
import { ads, NATIVE, plugin } from './ads.js';
import './build-info.js';
import { Rival, easeForTwo } from './rival.js';
import { readTeam, splat } from './models.js';
import { Team } from './team.js';
import { buildWorld, HAZE } from './world.js';
import { makeDust, makeStreaks } from './dust.js';
import { audio } from './audio.js';
import { closet, SLOTS, needOf } from './deco.js';
import { takePhoto } from './photo.js';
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
let ready = false, legal = () => {};
function applyLang(v, save) { sel.value = setLang(v, save); if (ready) $('start').textContent = tr('start'); if (ready) dailyLabel(); if (letter) $('vtime').textContent = seconds(letter.time, 2); legal(); fitTitle(); }
sel.onchange = () => applyLang(sel.value, true);

// ---- 画面の大きさ。縦に持っているときは中身を横向きに回す ----
let W = 1, H = 1, turned = false;
function resize() {
  const w = innerWidth, h = innerHeight; turned = TOUCH && h > w;
  W = turned ? h : w; H = turned ? w : h;
  app.classList.toggle('turn', turned);
  app.style.width = W + 'px'; app.style.height = H + 'px'; app.style.setProperty('--u', H / 100 + 'px'); app.style.setProperty('--v', (H - 54) / 100 + 'px'); // --v: バナーの上に収めるとき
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
const VIEW = TUNING.course.view, DUST = TOUCH ? 0.6 : 1, dust = makeDust(TOUCH ? 420 : 800), streaks = makeStreaks(TOUCH ? 46 : 80);
let world = null, me = null, foe = null;
async function build3D() {
  const T = new THREE.TextureLoader(), img = (n) => T.loadAsync('assets/' + n).then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; });
  const [buf, dirt, grass, sky, atlas] = await Promise.all([fetch('assets/team.bin').then((r) => { if (!r.ok) throw new Error('team.bin ' + r.status); return r.arrayBuffer(); }), img('dirt.webp'), img('grass.webp'), img('sky.webp'), img('atlas.webp')]);
  readTeam(buf); world = buildWorld(scene, { dirt, grass, sky, atlas }, TOUCH);
  me = new Team(false, world); foe = new Team(true, world); scene.add(me.root, foe.root, dust.pts, streaks.o);
}
function pointScale() { const px = H * ratio; dust.u.k.value = px / (2 * Math.tan(camera.fov * Math.PI / 360)); dust.u.cap.value = px * 0.2; }

// ---- 進行 ----
let race = null, rival = null, side = -1, ahead = 0, kinds = ['calm', 'hasty'], mode = 'title', clock = 0, modeT = 0, acc = 0, introStep = 0;
let fov = 56, kick = 0, shake = 0, resultShown = false, nextGesture = 0, round = 0, syncSum = 0, dash = 0, won = 0;
const camPos = new THREE.Vector3(), camAt = new THREE.Vector3(), tp = new THREE.Vector3(), ta = new THREE.Vector3();
const seenZ = () => -race.dist * VIEW; // 見た目の位置

const FIRST = Math.max(1, Math.min(30, parseInt(new URLSearchParams(location.search).get('round')) || 1)) - 1; // ?round=2 で途中のレースから試せる（最高記録には残さない）
const BANNER = ['title', 'howto', 'pause', 'result']; // バナーを出す画面
const show = (s) => { app.dataset.screen = s; const b = ads.banner && BANNER.includes(s); app.dataset.banner = b ? 1 : ''; ads.setBanner(b); };
let best = 0; try { best = +localStorage.getItem('karapan.best') || 0; } catch (e) { /* 保存できない環境 */ }
function setup() {
  const rnd = seeded(day || seed); stage = mode === 'title' ? 'grass' : day ? DAYS[Math.floor(rnd() * 4)] : TUNING.stage(round);
  const hard = day ? TUNING.daily.round : round; kinds = pickKinds(hard, stage, rnd);
  side = rnd() < 0.5 ? -1 : 1; me.reset(side * TUNING.course.laneX, stage, rnd); foe.reset(-side * TUNING.course.laneX, stage, rnd);
  me.wear(closet.wear); world.setStage(stage); audio.wet = stage === 'mud'; dust.u.mud.value = audio.wet ? 1 : 0; splat.value = 0; risk = false;
  race = new Race(kinds, hard, rnd, stage); rival = new Rival(hard, rnd, stage); rival.race.bumps = race.bumps; if (duo) easeForTwo(race, rival); if (vs) rival.chase(vs.time); world.setBumps(race.bumps); dust.u.tint.value.set(stage === 'fest' ? 0xc08a78 : 0xffffff); foeEnd = false; acc = 0; kick = shake = 0; resultShown = false; shot = false; gift = null; setPhoto(null); nextGesture = 0; dash = TUNING.round.lastDash; ahead = 0;
}
let duo = false, duoBest = 0; try { duoBest = +localStorage.getItem('karapan.duo') || 0; } catch (e) { /* 保存できない環境 */ } // 2人で1組
let vs = null, seed = '', redos = 0, redoing = false; // vs: 挑戦状 {day, time} / seed: 今のレースの乱数の種（やり直すと同じ組になる）
const letter = readLetter(new URLSearchParams(location.search).get('vs'));
let day = '', stage = 'grass', foeEnd = false; const DAYS = ['grass', 'mud', 'hill', 'fest']; // day: 今日の2頭の日付
const place = () => ({ mud: ' · ' + tr('mud'), hill: ' · ' + tr('hill'), fest: ' · ' + tr('fest') }[stage] || '');
function begin(r, { d = '', two = duo, v = null, redo = false } = {}) {
  round = r; day = d; vs = v; duo = two && !d; app.dataset.duo = duo ? 1 : ''; redoing = false;
  if (redo) syncSum -= race.syncTotal; else { seed = String(Math.random()); if (r === FIRST) syncSum = redos = 0; }
  mode = 'intro'; setup(); modeT = 0; introStep = 0; show('race'); snapCam(); hudText = '-'; hud(); $('hRound').textContent = (day ? tr(vs ? 'vs' : 'daily') : (duo ? tr('duo') + ' · ' : '') + tr('round', { n: r + 1 })) + place();
}
function toTitle() { round = 0; day = ''; vs = null; duo = false; app.dataset.duo = ''; mode = 'title'; setup(); modeT = 0; show('title'); snapCam(); hud(); }

// 相手との差と、2組の進み。自分の2頭のずれは数字にしない
let hudText = ''; const warn = $('warn').children, warnOn = [0, 0];
function hud() {
  const d = race.dist - rival.race.dist, m = Math.round(Math.abs(d)), t = mode === 'run' ? (m === 0 ? '±0' : (d > 0 ? '+' : '−') + m) + ' m' : '';
  if (t !== hudText) { hudText = t; $('hTime').textContent = t; $('hTime').className = m === 0 ? '' : d > 0 ? 'up' : 'down'; }
  const at = (r) => `translateX(${clamp(r.dist / TUNING.course.length, 0, 1) * 100}%)`; $('hGoal').style.transform = at(race); $('hPace').style.transform = at(rival.race);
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
      const pan = i ? 0.8 : -0.8, x = me.lane + (i ? 0.95 : -0.95);
      if (kd === 'hasty') {
        audio.play('snort', { gain: 0.75, pan, rate: 1.05 + Math.random() * 0.2 });
        dust.fan(x, race ? -race.dist - 0.4 : 0, i ? 1 : -1, 0.7, 5);
        for (const s of [-1, 1]) dust.add(x + s * 0.06, 1.25, -1.95, s * 0.5, -0.1, -0.9, 0.5, 0.22, 0);
      } else if (kd === 'show') { if (modeT < 0.5 || (modeT > 1.6 && modeT < 2.4)) audio.play('moo', { gain: 0.42, pan, rate: 1.4 }); }
      else if (kd === 'buddy') { if (modeT > 0.7 && modeT < 2.4) audio.play('moo', { gain: 0.26, pan: pan * 0.5, rate: 1.12 + 0.1 * Math.random() }); }
      else if (modeT < 0.5) audio.play('moo', { gain: 0.4, pan });
      else if (modeT > 1.6 && modeT < 2.4) audio.play('sigh', { gain: 0.45, pan });
    });
  }
  if (modeT >= T) {
    first = !!day && (!vs || day === today()) && !daily.get(); keepDaily(null); // 走り出した時点で「今日の挑戦」を使う（途中で抜けてもやり直せない）
    mode = 'run'; modeT = 0; audio.play('boom', { gain: 1 }); audio.play('drum', { gain: 0.9 });
    input.now.forEach((on, s) => { if (on) race.hold(s, true); });
  }
}

function onEvent(e, delay) {
  const z = seenZ(), x = me.lane + race.x, fast = race.paceGap > 0 ? 0 : 1, gap = Math.abs(race.paceGap);
  if (e.type === 'hoof') {
    const b = race.bulls[e.side], sx = e.side ? 1 : -1, pace = b.pace;
    audio.hoof(e.side, e.beat, pace, race.synced, delay);
    if (e.beat === 0 && closet.wear.bell) audio.play(closet.wear.bell === 2 ? 'clank' : 'jingle', { gain: closet.wear.bell === 2 ? 0.16 : 0.2, pan: race.synced ? 0 : sx * 0.8, rate: (e.side ? 0.94 : 1.03) + Math.random() * 0.05, delay });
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
  } else if (e.type === 'bump') {
    audio.bump(e.side); hopAt.push(race.dist + 1.98 / VIEW); dust.fan(x + (e.side ? 0.95 : -0.95), z, e.side ? 1 : -1, 1.1, Math.ceil(6 * DUST));
  } else if (e.type === 'tier') {
    kick = Math.max(kick, 0.6); audio.note(1 + e.tier, 0.42, delay); audio.note(3 + e.tier, 0.3, delay + 0.07);
  } else if (e.type === 'finish') {
    mode = 'goal'; modeT = 0; if (day) keepDaily(race.time); if (audio.wet) splat.value = Math.min(1, splat.value + 0.35); won = round + 1 - FIRST; syncSum += race.syncTotal; saveBest(); if (!FIRST && !day) gift = closet.win(); audio.play('gong', { gain: 0.8 });
    [1, 3, 4, 6, 8].forEach((k, i) => audio.note(k, 0.45, i * 0.11));
    dust.fan(x - 0.9, z, -1, 3, Math.ceil(24 * DUST)); dust.fan(x + 0.9, z, 1, 3, Math.ceil(24 * DUST));
  } else if (e.type === 'lose') {
    mode = 'lose'; modeT = 0; if (day) keepDaily(null); won = round - FIRST; syncSum += race.syncTotal; saveBest(); shake = e.why === 'edge' ? 3 : 0;
    audio.play('boom', { gain: 0.8, rate: 0.7 }); [4, 3, 1, 0].forEach((k, i) => audio.note(k, 0.4, 0.15 + i * 0.2));
    if (e.why === 'edge') { dust.fan(x, z, Math.sign(race.x), 2.6, Math.ceil(26 * DUST)); dust.fan(x, z, -Math.sign(race.x), 1.4, Math.ceil(12 * DUST)); if (navigator.vibrate) navigator.vibrate([40, 40, 80]); }
  }
}
// 挑戦状でも、その日の分なら最初の1回を「今日の2頭」の記録にする（練習してから挑むのを防ぐ）
let first = false; // このレースが今日の1回目か
function keepDaily(time) { if (!first) return; daily.set(day, time); dailyLabel(); }
function saveBest() {
  if (duo) { if (won > duoBest && !FIRST) { duoBest = won; try { localStorage.setItem('karapan.duo', duoBest); } catch (e) { /* 保存できない環境 */ } } return; }
  if (won > best && !FIRST && !day) { best = won; try { localStorage.setItem('karapan.best', best); } catch (e) { /* 保存できない環境 */ } } }
function result() {
  const lose = mode === 'lose', put = (i, k, v) => { $('k' + i).textContent = tr(k); $('v' + i).textContent = v; };
  $('rHead').textContent = tr(lose ? race.lost === 'edge' ? 'edge' : 'late' : 'win');
  if (day) { put(1, 'time', lose ? '–' : seconds(race.time, 2)); if (vs) put(2, 'ctime', seconds(vs.time, 2)); else put(2, 'sync', seconds(race.syncTotal)); }
  else if (lose) { put(1, 'won', won); put(2, 'best', duo ? duoBest : best); } else { put(1, 'time', seconds(race.time)); put(2, 'sync', seconds(race.syncTotal)); }
  if (vs && !lose) { const d = Math.round(race.time * 100) - Math.round(vs.time * 100); $('rHead').textContent = d <= 0 ? tr('cwin') : tr('clate', { s: seconds(d / 100, 2) }); }
  $('again').textContent = tr(vs ? 'again' : day ? 'start' : lose ? 'again' : 'next'); $('got').textContent = vs ? '' : day ? tr('dcome') : gift ? tr('got') : redos ? tr('redos', { n: redos }) : '';
  $('share').textContent = tr(day && !lose || vs ? 'csend' : 'share'); show('result'); fitHead();
}
function fitHead() { const e = $('rHead'); e.style.fontSize = ''; const w = e.scrollWidth, max = $('card').clientWidth; if (w > max) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * max / w + 'px'; }

// 負けたとき（勝ち抜き戦だけ）：走り終わりを見届けてから、広告を見てやり直すかを聞く。答えなければ結果へ
function afterRun() {
  if (redoing) return;
  const R = TUNING.redo, on = app.dataset.screen === 'redo';
  if (mode === 'lose' && !day && redos < R.max && (on || ads.canReward)) {
    if (modeT < R.wait) return;
    if (!on) { $('redoGo').textContent = tr('redob') + ' (' + (R.max - redos) + ')'; show('redo'); }
    if (modeT < R.wait + R.show) return;
  }
  resultShown = true; result();
}

// ---- 結果の写真：ゴール直後に正面から1枚。同じ画面の描画を一瞬だけ借りる ----
let shot = false, gift = null, photo = null, photoURL = '';
function setPhoto(b) { photo = b; if (photoURL) URL.revokeObjectURL(photoURL); photoURL = b ? URL.createObjectURL(b) : ''; if (b) { $('photo').src = photoURL; } else $('photo').removeAttribute('src'); }
const lens = new THREE.PerspectiveCamera(29, 1.5, 0.3, 420);
function snapshot() {
  shot = true; const id = race, x = me.lane + race.x, z = seenZ(), S = -side;
  const shoot = (w, h) => {
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); lens.position.set(x + S * 0.9, 2.35, z - 8.0); lens.lookAt(x + S * 0.02, 1.13, z); lens.updateMatrixWorld();
    lens.position.y += hillY(z - 8) + (me.cart ? 0.5 : 0); lens.lookAt(x + S * 0.02, 1.13 + hillY(z) + (me.cart ? 0.22 : 0), z); lens.updateMatrixWorld();
    dust.u.k.value = h / (2 * Math.tan(lens.fov * Math.PI / 360)); dust.u.cap.value = h * 0.2; streaks.o.visible = false;
    world.update(lens, clock, x, z, cheer); renderer.render(scene, lens); return canvas;
  };
  const line = (duo ? tr('duo') + ' · ' : '') + (day ? tr(vs ? 'vs' : 'daily') + ' ' + day.slice(5).replace('-', '/') : tr('round', { n: round + 1 })) + place() + (mode === 'goal' ? ' · ' + seconds(race.time, day ? 2 : 1) : '');
  takePhoto(shoot, { title: tr('title'), line, url: SHARE_URL, mud: audio.wet }).then((b) => { if (race === id && b) setPhoto(b); });
  renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); pointScale(); audio.play('shutter', { gain: 0.5 });
}
const wantShot = () => !shot && ((mode === 'goal' && modeT > 0.34) || (mode === 'lose' && modeT > 0.8));

function step(dt) {
  clock += dt; modeT += dt; dust.u.t.value = clock; dust.drift = mode === 'run' || mode === 'goal' ? -race.speed * VIEW * 0.72 : 0;
  if (mode === 'intro') intro(dt);
  if (mode === 'run') {
    acc += dt;
    for (let k = 0; acc >= STEP && mode === 'run'; k++) { acc -= STEP; race.step(); const n = race.events.length; for (let i = 0; i < n; i++) onEvent(race.events[i], k * STEP); if (mode === 'run') { if (!rival.race.done) stepFoe(); if (rival.race.done && !day) { race.lose('late'); onEvent({ type: 'lose', why: 'late' }, 0); } else pass(); } }
    if (mode === 'run' && race.dist > dash) { dash += race.speed * 0.28; audio.play('tick', { gain: 0.7, rate: 0.9 + (race.dist - 100) * 0.018 }); } // 最後の30m：太鼓が急がせる
  }
  if (mode === 'goal' || mode === 'lose') {
    const out = mode === 'lose' && race.lost === 'edge';
    race.speed *= Math.exp(-dt * (out ? 2.6 : 1.15)); race.dist += race.speed * dt; race.heading *= Math.exp(-dt * 3);
    race.x = out ? Math.sign(race.x) * Math.min(TUNING.course.halfWidth - 0.9, Math.abs(race.x) + race.speed * 0.09 * dt) : race.x * Math.exp(-dt * 0.8);
    for (const b of race.bulls) { b.pace = lerp(b.pace, 0.1, dt * 1.2); b.phase = (b.phase + dt * race.speed * 0.3) % 1; }
    foeAcc += dt; while (foeAcc >= STEP) { foeAcc -= STEP; if (!rival.race.done) stepFoe(); }
  }
  if (mode === 'run' || mode === 'goal' || mode === 'lose') { // 先に着いた相手は、流して止まる
    if (rival.race.done) { const r = rival.race; r.speed *= Math.exp(-dt * 1.0); r.dist += r.speed * r.factor * dt; r.heading *= Math.exp(-dt * 3); for (const b of r.bulls) { b.pace = lerp(b.pace, 0.1, dt * 1.2); b.phase = (b.phase + dt * r.speed * 0.3) % 1; } }
    if (mode !== 'run' && modeT > (mode === 'goal' ? 1.3 : 1.2) && !resultShown) afterRun();
  }
  if (mode === 'run' || mode === 'intro') hud(); else if (warnOn[0] || warnOn[1]) hud();
  while (hopAt.length && race.dist >= hopAt[0]) { hopAt.shift(); me.bump(); }
  if (audio.wet && (mode === 'run' || mode === 'goal')) splat.value = Math.min(1, splat.value + dt * race.speed * (race.synced ? 0.012 : 0.006));
  if (mode === 'run') { // 端から立て直したら、観客がわく
    if (race.danger > 0.68) risk = true; else if (risk && race.danger < 0.42) { risk = false; roar = Math.max(roar, 0.8); audio.note(3, 0.4); audio.note(5, 0.4, 0.09); }
  }
  kick *= Math.exp(-dt * 1.9); shake *= Math.exp(-dt * 9);
  audio.wind(mode === 'run' || mode === 'goal' ? race.speed : 0, race.synced);
  cheer = mode === 'goal' ? 1.2 : mode === 'lose' ? 0.05 : mode === 'run' ? (race.synced ? 0.7 + 0.12 * Math.min(4, race.tier) : 0.35) + roar + clamp(1 - Math.abs(race.dist - rival.race.dist) / 6, 0, 1) * 0.3 * (race.dist / 130) : 0.2;
  if (mode === 'run') cheer += 0.3 * crowdAt(race.dist) + (stage === 'fest' ? 0.12 : 0);
  roar *= Math.exp(-dt * 1.3);
  audio.crowd(mode === 'title' ? 0 : cheer * 0.42);
}
let cheer = 0.2, foeAcc = 0;

// 相手の1歩分。足音は小さく遠く、砂ぼこりは足並みどおりに
function stepFoe() {
  rival.step(race.dist); const r = rival.race, x = foe.lane + r.x, z = -r.dist * VIEW, d = Math.abs(race.dist - r.dist);
  for (const e of r.events) {
    if (e.type === 'hoof') {
      if (e.beat === 0) audio.play('hoof1', { gain: 0.32 / (1 + d * 0.15), pan: -side * 0.95, rate: 0.72 });
      const sx = e.side ? 1 : -1, fast = r.paceGap > 0 ? 0 : 1; if (z < seenZ() + 3 && (r.synced || e.side === fast) && e.beat !== 1) dust.fan(x + sx * 0.95, z + 0.5, sx, r.synced ? 1.7 : 1, Math.ceil(5 * DUST), -r.speed * VIEW * 0.72);
    } else if (e.type === 'bump') foe.bump();
    else if (e.type === 'sync' && d < 12) audio.play('call1', { gain: 0.16, pan: -side * 0.8, rate: 0.85 });
  }
}
// 抜いた、抜かれた
function pass() {
  const d = race.dist - rival.race.dist; if (Math.abs(d) < 0.8 || Math.sign(d) === ahead) return;
  const first = ahead === 0; ahead = Math.sign(d); if (first) return;
  $('hTime').animate?.([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  if (ahead > 0) { audio.note(4, 0.5); audio.note(6, 0.45, 0.08); audio.note(8, 0.45, 0.16); kick = Math.max(kick, 0.7); roar = 1; } else { audio.note(2, 0.4); audio.note(0, 0.4, 0.12); roar = 0.6; }
}
let roar = 0, risk = false; const hopAt = [];

// ---- 絵の更新 ----
function pose(dt) {
  world.uni.teams.value.set(me.lane + race.x, seenZ(), foe.lane + rival.race.x, -rival.race.dist * VIEW);
  const go = mode === 'title' || mode === 'intro' ? 'idle' : null, R = rival.race;
  me.pose(race, go || (mode === 'run' ? 'run' : mode === 'goal' ? 'win' : 'lose'), mode === 'run' || mode === 'intro' ? input.now : NONE, clock, dt);
  me.marks.visible = duo && (mode === 'intro' || (mode === 'run' && modeT < 1.6)); me.marks.position.y = 2.32 + 0.07 * Math.sin(clock * 6); // どちらの牛の担当か
  app.dataset.tags = me.marks.visible ? 1 : '';
  foe.pose(R, go || (!R.done ? 'run' : race.lost === 'late' ? 'win' : 'lose'), !go && !R.done ? [R.bulls[0].held, R.bulls[1].held] : NONE, clock, dt);
}
const NONE = [false, false];
function aim() {
  const z = seenZ(), x = me.lane + race.x, ease = (k) => k * k * (3 - 2 * k), S = -side; // S: 相手のいる側
  if (app.dataset.screen === 'closet') { const a = 0.62 + 0.1 * Math.sin(clock * 0.4), R = 4.5; tp.set(x + Math.sin(a) * R, 1.75, -0.5 - Math.cos(a) * R); ta.set(x + Math.cos(a) * -1.25, 1.15, -0.5 - Math.sin(a) * 1.25); }
  else if (mode === 'title') { const a = 0.6 + 0.14 * Math.sin(clock * 0.22); tp.set(x + Math.sin(a) * 5.2, 1.2, -0.7 - Math.cos(a) * 5.2); ta.set(x, 1.35, 0); }
  else if (mode === 'intro') { const e = ease(clamp((modeT - 1.9) / 1.1, 0, 1)); tp.set(x + lerp(-S * 2.6, S * 0.35, e), lerp(2.2, 2.15, e), lerp(3.6, 4.6, e)); ta.set(x + S * lerp(0.5, 0.75, e), 1.0, lerp(-0.8, -3.2, e)); }
  else if (mode === 'goal') { const e = ease(Math.min(1, modeT / 1.6)), a = Math.PI - S * (0.1 + e * 2.0), r = lerp(4.6, 6.0, e); tp.set(x + Math.sin(a) * r, lerp(2.15, 1.3, e), z - Math.cos(a) * r); ta.set(x, lerp(1, 1.75, e), z - lerp(3.2, -0.2, e)); }
  else {
    const e = mode === 'lose' ? ease(Math.min(1, modeT / 1.4)) : 0, out = race.lost === 'edge' ? Math.sign(race.x) : 0;
    tp.set(x - race.x * 0.1 + S * 0.35 - e * out * 2.2, 2.15 - 0.2 * boost + e * 0.2, z + 4.6 - 0.7 * boost + kick * 0.7 - e * 0.4); ta.set(x - race.x * 0.06 + S * 0.75 * (1 - e) + race.heading * 1.8 * (1 - e), 1.0, z - 3.2 + e * 2.2);
  }
}
let boost = 0; // 0..1 そろって伸びている度合い
function snapCam() { aim(); camPos.copy(tp); camAt.copy(ta); }
const look = new THREE.Vector3();
function moveCam(dt) {
  boost = lerp(boost, mode === 'run' && race.synced ? 0.55 + 0.45 * Math.min(1, race.tier / 4) : 0, Math.min(1, dt * 4));
  aim(); const k = mode === 'run' ? 1 - Math.exp(-dt * 9) : 1;
  camPos.set(lerp(camPos.x, tp.x, k), tp.y, tp.z); camAt.set(lerp(camAt.x, ta.x, k), ta.y, ta.z); camera.position.copy(camPos); const up = me.cart && mode !== 'title' ? 0.72 : 0; camera.position.y += hillY(camPos.z) + up; look.copy(camAt); look.y += hillY(camAt.z) + up * 0.7;
  const v = mode === 'run' ? race.speed : 0, j = v * 0.0011 * (1 + boost); // 速いほど細かく揺れる
  camera.position.y += Math.sin(clock * 47) * j + Math.sin(clock * 60) * 0.02 * shake; camera.position.x += Math.sin(clock * 39) * j;
  camera.lookAt(look); camera.rotateZ(mode === 'run' ? -race.heading * 0.22 : 0);
  const f = mode === 'run' ? 62 + clamp(race.speed - 4, 0, 9) * 1.8 + boost * 8 + kick * 9 : mode === 'title' ? 50 : 56;
  fov = lerp(fov, f, Math.min(1, dt * 7));
  camera.fov = W / H < 1.6 ? Math.min(100, fov * 1.1) : fov; camera.updateProjectionMatrix(); pointScale();
  streaks.update(me.lane + race.x, camera.position.z, v * VIEW, clamp((v - 5) / 7, 0, 1) * 0.16 + boost * 0.3);
}

// ---- 重い端末では、細かさを自動で下げる。効き目がなければ戻す ----
let sum = 0, cnt = 0, before = 0, settled = false, small = false;
function adapt(ms) {
  if (settled || ms > 250) return;
  sum += ms; if (++cnt < 45) return;
  const avg = sum / cnt; sum = cnt = 0;
  if (before) { if (avg > before * 0.93) { ratio /= 0.8; settled = true; before = 0; apply(); return; } before = 0; }
  if (avg > 24 && !small) { small = true; world.sun.shadow.mapSize.setScalar(256); world.sun.shadow.map?.dispose(); world.sun.shadow.map = null; }
  if (avg > 28 && ratio <= 0.9 && world.sun.castShadow) { world.sun.castShadow = false; me.softShadow(world); } // それでも重い端末は、影を丸い影に替える
  if (avg > 19.5 && ratio > 0.9) { before = avg; ratio *= 0.8; apply(); }
}
function apply() { renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }

let last = 0, running = false;
function frame(now) {
  if (!running) return; requestAnimationFrame(frame);
  const ms = now - last; last = now; const dt = clamp(ms / 1000, 0, 0.1);
  if (paused) { if (thaw > 0 && (thaw -= dt) <= 0) paused = false; } else { step(dt); pose(dt); moveCam(dt); } if (wantShot()) snapshot(); world.update(camera, clock, me.lane + race.x, seenZ(), cheer); adapt(ms); renderer.render(scene, camera);
}
function run(on) { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!on) running = false; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); run(false); audio.suspend(); } else { if (!(paused && !thaw) && !ads.showing) audio.resume(); run(true); } });

// ---- 一時停止 ----
let paused = false, thaw = 0; // thaw: 再開を押してから動き出すまでの秒数
function pause() { if (mode !== 'run' && mode !== 'intro' || app.dataset.screen !== 'race') return; paused = true; thaw = 0; audio.suspend(); show('pause'); }
async function resume() { if (busy || !paused) return; busy = true; await ads.inter(); busy = false; if (document.hidden) return; audio.resume(); show('race'); thaw = 0.8; }
ads.hooks(() => audio.suspend(), () => { if (!document.hidden && !paused) audio.resume(); });
$('stop').onclick = pause; $('resume').onclick = resume;

// ---- ボタン ----
let busy = false;
// 走り出す前に全画面広告（アプリだけ）。音の許可は押した瞬間に取る
async function go(r, opt) {
  if (busy) return; busy = true;
  if (TOUCH && document.documentElement.requestFullscreen && !document.fullscreenElement) goWide();
  await audio.unlock(); await ads.inter(); busy = false; audio.resume(); begin(r, opt);
}
async function leave(to) { if (busy) return; busy = true; await ads.inter(); busy = false; paused = false; audio.resume(); to(); }
const play = (two) => () => {
  if (ready) go(FIRST, { two });
};
$('start').onclick = play(false); $('duo').onclick = play(true);
async function goWide() { if (NATIVE) return; try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch (e) { /* 使えない端末はそのまま */ } }
$('how').onclick = () => { show('howto'); $('howto').scrollTop = 0; };
$('back').onclick = () => leave(() => show('title'));
$('again').onclick = () => go(!day && mode === 'goal' ? round + 1 : FIRST, vs ? { d: vs.day, v: vs } : {});
$('home').onclick = $('quit').onclick = () => leave(toTitle);
$('accept').onclick = () => { if (ready) go(FIRST, { d: letter.day, v: letter }); };
$('later').onclick = () => show('title');
$('redoGo').onclick = async () => {
  if (busy || redoing || resultShown) return; busy = redoing = true; const ok = await ads.reward(); busy = redoing = false; audio.resume();
  if (ok) { redos++; begin(round, { redo: true }); } else { resultShown = true; result(); }
};
$('redoNo').onclick = () => { if (!busy && !resultShown) { resultShown = true; result(); } };
// 飾りの棚。その場で牛に付けて見せる
const PAINT = { cloth: ['', 'linear-gradient(#a8232a 60%,#e3b13c 60% 72%,#a8232a 72%)', 'linear-gradient(#23386f 40%,#efe6d2 40% 60%,#23386f 60%)', 'conic-gradient(#b3242a 25%,#e0a92f 0 50%,#1f8577 0 75%,#d5527c 0)'], horn: ['', '#e0a92f', 'linear-gradient(90deg,#b3242a 20%,#e0a92f 0 40%,#1f8577 0 60%,#f1e8d6 0 80%,#27407c 0)', 'radial-gradient(#b3242a 30%,#e0a92f 32% 55%,#1f8577 57%)'], bell: ['', 'radial-gradient(#6e2320 45%,#e0a92f 47%)', 'radial-gradient(#e0a92f 45%,#b3242a 47%)', 'conic-gradient(#d5527c 17%,#e0a92f 0 33%,#1f8577 0 50%,#f1e8d6 0 67%,#27407c 0 83%,#b3242a 0)'] };
function shelf() {
  const box = $('shelf'); box.replaceChildren(); $('wins').textContent = tr('wins', { n: closet.wins }) + ' — ' + tr('h8');
  for (const s of SLOTS) {
    const l = document.createElement('span'); l.textContent = tr(s); box.append(l);
    for (let k = 0; k < 4; k++) {
      const b = document.createElement('button'), ok = closet.has(s, k); b.className = (ok ? '' : 'lock') + (closet.wear[s] === k ? ' on' : ''); b.textContent = ok ? (k ? '' : '–') : '🔒' + needOf(s, k); if (ok && k) b.style.background = PAINT[s][k];
      b.setAttribute('aria-label', tr(s) + ' ' + k); b.setAttribute('aria-pressed', closet.wear[s] === k);
      b.onclick = () => { if (!ok) { toast(tr('wins', { n: needOf(s, k) })); return; } closet.put(s, k); me.wear(closet.wear); shelf(); };
      box.append(b);
    }
  }
}
const dailyLabel = () => { const v = daily.get(); $('daily').textContent = tr('daily') + (v ? (v.time ? ' ✓ ' + seconds(v.time, 2) : ' ✓') : ''); };
$('daily').onclick = () => {
  if (!ready || busy) return; const v = daily.get();
  if (v && v.time) { $('dtime').textContent = seconds(v.time, 2); show('done1'); return; } // 走り終えた日は、記録と「挑戦状を送る」を出す
  if (v) { toast(tr('dcome')); return; }
  go(FIRST, { d: today() });
};
$('deco').onclick = () => { if (!ready) return; shelf(); foe.root.visible = false; show('closet'); };
$('done').onclick = () => { foe.root.visible = true; show('title'); };
$('save').onclick = () => { if (!photo) return; const a = document.createElement('a'); a.href = photoURL; a.download = `karapan-${round + 1}.jpg`; a.click(); };
const letterText = (time) => tr('cmsg', { s: seconds(time, 2) }) + ' #techgym', letterURL = (d, time) => SHARE_URL + '?vs=' + letterCode(d, time);
$('dsend').onclick = () => { const v = daily.get(); if (v && v.time) send(letterText(v.time), letterURL(v.day, v.time)); else show('title'); };
$('dback').onclick = () => show('title');
$('share').onclick = () => {
  // 今日の2頭でゴールしたら、自分の記録に挑める URL を付ける。挑戦状で負けたときは、もとの記録をそのまま回す
  const mine = day && !race.lost ? race.time : 99, top = Math.min(mine, vs ? vs.time : 99), dare = day && top < 99;
  const url = dare ? letterURL(day, top) : SHARE_URL;
  const text = dare ? letterText(top) : (day ? tr('dmsg', { s: '–' }) : tr(duo ? 'duomsg' : 'msg', { n: won, s: seconds(syncSum) }) + (redos ? ' ' + tr('redos', { n: redos }) : '')) + ' #techgym';
  send(text, url);
};
async function send(text, url) {
  if (NATIVE) { await shareNative(text, url); return; }
  if (navigator.share && TOUCH) {
    const f = photo && new File([photo], 'karapan.jpg', { type: 'image/jpeg' }), withPhoto = { text: text + '\n' + url, files: [f] }; // 写真を添えられる端末では一緒に送る
    if (f && navigator.canShare?.(withPhoto)) { try { await navigator.share(withPhoto); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text + '\n' + url); toast(tr('copied'), 3500); }
  catch (e) { location.href = 'https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url); }
}
// アプリ：Android の共有メニュー。写真は端末の一時フォルダに置いて添える
async function shareNative(text, url) {
  const Share = plugin('Share'), Files = plugin('Filesystem'); if (!Share) return; let files;
  if (photo && Files) try {
    const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(photo); });
    files = [(await Files.writeFile({ path: 'karapan.jpg', data, directory: 'CACHE' })).uri];
  } catch (e) { files = undefined; }
  try { await Share.share(files ? { title: tr('title'), text: text + '\n' + url, files } : { title: tr('title'), text, url }); } catch (e) { /* 取りやめ */ }
}
let toastT = 0; function toast(s, ms = 1600) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && app.dataset.screen === 'result' && document.activeElement?.tagName !== 'BUTTON') $('again').click(); });

addEventListener('keydown', (e) => { if (e.code === 'Escape' && !e.repeat) { if (paused) resume(); else pause(); } });
// アプリ：戻るボタン、バージョン、プライバシーポリシー、広告の設定
$('gplay').hidden = NATIVE; // Google Play へのリンクは Web 版だけ
if (NATIVE) {
  app.dataset.native = 1;
  plugin('App')?.addListener('backButton', () => {
    const s = app.dataset.screen; if (busy) return;
    if (s === 'race') pause(); else if (s === 'pause') resume(); else if (s === 'howto') $('back').click(); else if (s === 'closet') $('done').click(); else if (s === 'invite' || s === 'done1') show('title'); else if (s === 'redo') $('redoNo').click(); else plugin('App').exitApp();
  });
  const a = document.createElement('a'), v = document.createElement('span'), b = document.createElement('button');
  a.target = '_blank'; a.rel = 'noopener'; b.hidden = true; b.onclick = () => ads.privacyForm(); v.textContent = window.APP_VERSION; $('legal').append(v, a, b);
  legal = () => { a.textContent = tr('privacy'); a.href = 'https://techgym.jp/' + (sel.value === 'ja' ? 'privacy-policy/' : 'privacy-policy-en/'); b.textContent = tr('adset'); };
  ads.started.then(() => { b.hidden = !ads.privacy; });
}
addEventListener('resize', resize);
if (new URLSearchParams(location.search).has('debug')) /* @web-only */ window.__game = { get race() { return race; }, get rival() { return rival; }, get mode() { return mode; }, get ratio() { return ratio; }, renderer, THREE, scene, camera, get parts() { return { me, foe, world }; }, stop: () => run(false), sim: (dt) => { step(dt); pose(dt); moveCam(dt); }, draw: () => { if (wantShot()) snapshot(); world.update(camera, clock, me.lane + race.x, seenZ(), cheer); renderer.render(scene, camera); } };

// ---- 起動：音と絵の用意がすべて終わってから「はじめる」を押せるようにする ----
applyLang(firstLang()); resize(); show(letter ? 'invite' : 'title');
(async () => {
  await build3D(); setup(); resize(); snapCam(); hud();
  dust.fan(0, 0, 1, 0.01, 2); me.wear({ cloth: 1, horn: 1, bell: 1 }); renderer.compile(scene, camera); me.wear(closet.wear); run(true);
  await audio.prepare();
  ready = true; dailyLabel(); $('accept').disabled = $('start').disabled = $('daily').disabled = $('duo').disabled = false; $('start').textContent = tr('start');
})();
