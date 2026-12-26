// 走りの計算だけ。画面や音には触れない（node でも動く）。
import { TUNING as T } from './tuning.js';

export const STEP = 1 / 120;
const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);
// 1周期の「ドドドッ」。牛の脚の着地（models.js）と同じ位置
export const BEATS = [0, 0.16, 0.32];

// 観客の多さ 0..1
export const crowdAt = (d) => { let m = 0; for (const [a, b] of T.crowd.zones) m = Math.max(m, Math.min(1, (d - a) / T.crowd.edge + 1, (b - d) / T.crowd.edge + 1)); return Math.max(0, m); };
// 2頭の性格を選ぶ（左・右）
export function pickKinds(round, stage, rnd = Math.random) {
  const pool = T.kinds(round), a = stage === 'fest' ? 'show' : pool[Math.floor(rnd() * pool.length)], SLOW = ['calm', 'buddy'], rest = pool.filter((k) => k !== a && !(SLOW.includes(a) && SLOW.includes(k))), // おとなしい2頭だけの組は、押しっぱなしで勝ててしまうので作らない
    b = rest[Math.floor(rnd() * rest.length)];
  return rnd() < 0.5 ? [a, b] : [b, a];
}
class Bull {
  constructor(kind, rnd, whim) {
    this.kind = kind;
    const c = T.bulls[kind];
    this.c = { ...c, max: c.max + (rnd() * 2 - 1) * c.vary, whim: c.whim * whim };
    this.pace = T.startPace;
    this.phase = 0;           // 0..1 で1周期
    this.held = false;        // 指
    this.called = false;      // 牛に声が届いているか
    this.queue = [];
    this.seed = rnd() * 100;
  }
  update(t, dt, crowd, mate) {
    while (this.queue.length && this.queue[0].t <= t) this.called = this.queue.shift().v;
    const c = this.c;
    const whim = c.whim * (0.6 * Math.sin(t * 2.1 + this.seed) + Math.sin(t * 0.9 + this.seed * 2.1));
    const target = (this.called ? c.max : c.rest) + whim + (c.crowd || 0) * crowd;
    this.pace += (target - this.pace) * (target > this.pace ? c.rise : c.fall) * dt;
    if (c.follow) this.pace += (mate - this.pace) * c.follow * dt;
  }
  get omega() { return TAU * T.step.hz * (T.step.base + T.step.perPace * this.pace); }
}

export class Race {
  // kinds: ['hasty','calm'] のように左・右の順
  constructor(kinds, round = 0, rnd = Math.random, stage = T.stage(round)) {
    this.stage = stage; this.g = T.stages[stage];
    this.bulls = kinds.map((k) => new Bull(k, rnd, T.round.whim(round)));
    this.turnGain = T.turn.gain * this.g.gain * T.round.turn(round);
    this.bulls[1].phase = 0.35 + rnd() * 0.3;
    this.time = 0; this.dist = 0; this.x = 0; this.heading = 0; this.speed = 0;
    this.synced = false; this.syncRun = 0; this.syncTotal = 0; this.tier = 0;
    this.near = 0; this.done = false; this.lost = null; // lost: 'edge' コースの外 / 'late' 相手が先にゴール
    this.factor = 1; this.safe = false;          // 相手の組だけが使う：速さの倍率、端で止まらない
    this.bumps = []; this.nextBump = 0;          // 丘の村のこぶ： [{at, side}]
    if (stage === 'hill') for (let d = T.bumps.first; d < T.bumps.last; d += T.bumps.gap) this.bumps.push({ at: d + rnd() * T.bumps.jitter, side: rnd() < 0.5 ? 0 : 1 });
    this.events = [];         // {type, ...} 1ステップごとに空にする
  }

  hold(side, on) {
    const b = this.bulls[side];
    if (b.held === on) return;
    b.held = on;
    b.queue.push({ t: this.time + b.c.delay, v: on });
  }

  // 左が速いと +
  get paceGap() { return this.bulls[0].pace - this.bulls[1].pace; }

  step(dt = STEP) {
    const ev = this.events; ev.length = 0;
    const [a, b] = this.bulls;
    if (!this.done) this.time += dt;
    const t = this.time;

    const crowd = crowdAt(this.dist), pa = a.pace, pb = b.pace; a.update(t, dt, crowd, pb); b.update(t, dt, crowd, pa);
    if (this.synced) {
      const m = (a.pace + b.pace) / 2, k = T.sync.help * dt;
      a.pace += (m - a.pace) * k; b.pace += (m - b.pace) * k;
    }
    this.stepFeet(dt, true);
    this.stepSync(dt);

    const S = T.speed, mean = (a.pace + b.pace) / 2;
    const boost = this.synced ? Math.min(S.boostMax, S.boostNow + S.boostPerSec * Math.floor(this.syncRun)) : 0;
    const want = S.base * this.g.base * mean * (this.synced ? 1 + boost : S.loose);
    this.speed += (want - this.speed) * S.response * this.g.response * dt;

    const U = T.turn, gap = this.paceGap;
    const over = Math.sign(gap) * Math.max(0, Math.abs(gap) - U.dead);
    this.heading += over * this.turnGain * dt;
    this.heading -= this.heading * (this.synced ? U.straightenSync : U.straighten) * this.g.straighten * dt;
    this.heading = Math.max(-U.max, Math.min(U.max, this.heading));
    this.x += Math.sin(this.heading) * this.speed * dt;
    this.dist += Math.cos(this.heading) * this.speed * this.factor * dt;

    while (this.nextBump < this.bumps.length && this.dist >= this.bumps[this.nextBump].at) { const q = this.bumps[this.nextBump++]; this.bulls[q.side].pace *= T.bumps.slow; ev.push({ type: 'bump', side: q.side }); }
    if (!this.done && this.dist >= T.course.length) { this.done = true; ev.push({ type: 'finish' }); return; }

    if (this.done) return;
    if (this.safe) { const m = (T.course.halfWidth - T.course.teamHalfWidth) * 0.6; if (Math.abs(this.x) > m) { this.x = Math.sign(this.x) * m; this.heading *= 0.9; } }
    else if (this.danger >= 1) this.lose('edge');
  }

  // 0 = まん中、1 = 端
  get danger() { return Math.abs(this.x) / (T.course.halfWidth - T.course.teamHalfWidth); }
  lose(why) { this.done = true; this.lost = why; this.breakSync(); this.events.push({ type: 'lose', why }); }

  stepFeet(dt, pull) {
    const [a, b] = this.bulls;
    const d = wrap((a.phase - b.phase) * TAU);
    const k = pull ? T.step.pull * Math.sin(d) / 2 : 0;
    for (let i = 0; i < 2; i++) {
      const q = this.bulls[i], from = q.phase;
      let to = from + (q.omega + (i ? k : -k)) * dt / TAU;
      for (let n = 0; n < 3; n++) {
        const at = BEATS[n];
        if ((from <= at && to > at) || to > at + 1) this.events.push({ type: 'hoof', side: i, beat: n });
      }
      q.phase = to % 1;
    }
    this.gap = Math.abs(wrap((a.phase - b.phase) * TAU));
  }

  stepSync(dt) {
    const Y = T.sync, [a, b] = this.bulls;
    const fast = (a.pace + b.pace) / 2 >= Y.minPace;
    if (!this.synced) {
      this.near = this.gap < Y.enter && fast ? this.near + dt : 0;
      if (this.near >= Y.holdToCount && !this.done) {
        this.synced = true; this.syncRun = 0; this.tier = 0; this.speed += T.speed.surge;
        this.events.push({ type: 'sync' });
      }
    } else if (this.gap > Y.exit || !fast) {
      this.breakSync();
    } else if (!this.done) {
      this.syncRun += dt; this.syncTotal += dt;
      const tier = Math.floor(this.syncRun);
      if (tier > this.tier) { this.tier = tier; this.events.push({ type: 'tier', tier }); }
    }
  }

  breakSync() {
    if (this.synced) this.events.push({ type: 'break' });
    this.synced = false; this.near = 0; this.syncRun = 0;
  }
}
