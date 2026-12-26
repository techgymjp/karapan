// 1組（牛2頭・そり・乗り手）の見た目。自分の組と相手の組で同じ動きを使う。
import * as THREE from '../lib/three.module.min.js';
import { TUNING } from './tuning.js';
import { crowdAt } from './sim.js';
import { BullModel, makeRig } from './models.js';
import { dress } from './deco.js';
import { bake } from './geo.js';
import { bend } from './bend.js';
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Team {
  constructor(light, world) {
    this.root = new THREE.Group(); this.lead = [0, 0]; this.amp = [0, 0]; this.lane = 0; this.t0 = light ? 5.3 : 0;
    this.bulls = [new BullModel(0, light), new BullModel(1, light)]; this.bulls.forEach((b, i) => { b.root.position.x = i ? 0.95 : -0.95; this.root.add(b.root); });
    this.rig = makeRig(light); this.root.add(this.rig.root);
    if (!light) { // 2人で1組：担当の色の目印。#pad の色と同じ
      const g = new THREE.ConeGeometry(0.2, 0.36, 4); this.marks = new THREE.Mesh(bake([[g, 0x2f7ff0, { p: [-0.95, 0, -0.9], r: [Math.PI, 0, 0] }], [g, 0xff8a1f, { p: [0.95, 0, -0.9], r: [Math.PI, 0, 0] }]]), bend(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 'mark'));
      this.marks.visible = false; this.marks.frustumCulled = false; this.root.add(this.marks);
    }
    if (light) this.softShadow(world); // 相手は影の計算をせず、丸い影を敷く
  }
  softShadow(world) {
    {
      this.root.traverse((o) => { o.castShadow = false; });
      for (const x of [-0.8, 1.1]) { const s = world.blob(1.7, 3.2); s.position.set(x + 0.35, 0.02, -0.25); this.root.add(s); }
      const s = world.blob(1.6, 1.8); s.position.set(0.4, 0.02, 1.9); this.root.add(s);
    }
  }
  wear(w) { for (const b of this.bulls) dress(b, w); }
  bump() { this.hopV = 2.3; } // 車輪が跳ねる
  reset(lane, stage = 'grass', rnd = Math.random) {
    const sink = TUNING.stages[stage].sink; this.cart = stage === 'hill'; this.rig.sled.visible = !this.cart; this.rig.cart.visible = this.cart; this.hop = this.hopV = 0;
    this.lane = lane; this.bulls.forEach((b) => { b.root.position.y = -sink; }); this.rig.root.position.y = -sink * 0.3; this.lead.fill(0); this.amp.fill(0); this.root.rotation.y = 0;
    const c = rnd() < 0.5 ? 0 : 1; this.bulls[0].setCoat(c); this.bulls[1].setCoat(1 - c); // 色は性格と関係ない
  }
  // state: idle 走る前 / run / win / lose / coast 流して止まる。calls: [左, 右] に声をかけているか
  pose(race, state, calls, clock, dt) {
    const t = clock + this.t0, moving = state !== 'idle', gap = moving ? clamp(race.paceGap, -0.6, 0.6) : 0, { bulls, rig, lead, amp } = this;
    bulls.forEach((b, i) => {
      const q = race.bulls[i], s = i ? -1 : 1;
      lead[i] = lerp(lead[i], s * gap * 1.25, Math.min(1, dt * 7)); b.root.position.z = -lead[i];
      if (!moving) { b.idle(q.kind, t, i); return; }
      const a = state !== 'run' ? Math.min(1, race.speed / 6) : clamp(0.55 + 0.5 * q.pace, 0.5, 1.15);
      amp[i] = lerp(amp[i], a, Math.min(1, dt * 9)); b.run(q.phase, amp[i], clamp(s * gap, -0.3, 0.5), t);
      if (q.kind === 'show' && state === 'run') { const c = crowdAt(race.dist); b.b.neck.rotation.x += 0.42 * c; b.b.head.rotation.x -= 0.16 * c; } // 観客の前では頭を上げる
    });
    this.root.position.set(this.lane + race.x, 0, -race.dist * TUNING.course.view); this.root.rotation.y = lerp(this.root.rotation.y, -race.heading * 1.15, Math.min(1, dt * 10));
    rig.yoke.rotation.y = Math.atan2(lead[1] - lead[0], 1.9);
    const v = moving ? race.speed : 0, rough = v * 0.002, k6 = Math.min(1, dt * 6), k14 = Math.min(1, dt * 14), B = rig.b, bob = rough * 1.6 * Math.sin(t * 27);
    rig.sled.position.y = rough * Math.abs(Math.sin(t * 31)); rig.sled.rotation.z = rough * 0.5 * Math.sin(t * 23);
    let deck = 0.115;
    if (this.cart) {
      this.hopV -= 13 * dt; this.hop += this.hopV * dt; if (this.hop < 0) { this.hop = 0; this.hopV = this.hopV < -1 ? -this.hopV * 0.35 : 0; }
      rig.cart.position.y = this.hop * 0.55 + rough * 1.5 * Math.abs(Math.sin(t * 27)); rig.cart.rotation.z = 0.12 * this.hop * Math.sin(t * 19); rig.wheels.rotation.x -= v * TUNING.course.view * dt / 0.52; deck = 0.72 + this.hop * 0.9;
    }
    rig.rider.position.y = deck + rough + bob; rig.rider.rotation.z = lerp(rig.rider.rotation.z, race.heading * 0.9 + (state === 'run' ? Math.sign(race.x) * clamp(race.danger - 0.3, 0, 0.7) * 0.55 : 0), k6); // 端に寄ったら、体を反対へ倒して立て直す
    rig.rider.rotation.x = lerp(rig.rider.rotation.x, state === 'run' && race.synced ? -0.2 : 0, k6);
    const slump = state === 'lose', joy = state === 'win';
    B.chest.rotation.x = lerp(B.chest.rotation.x, slump ? -0.35 : 0.06 + (v > 1 ? 0.03 * Math.sin(t * 9) : 0), k6);
    B.head.rotation.x = lerp(B.head.rotation.x, slump ? -0.5 : -0.05, k6); B.head.rotation.y = lerp(B.head.rotation.y, state === 'run' ? clamp(gap * 1.6, -0.5, 0.5) : 0, k6);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, n = i ? 'R' : 'L', U = B[n + 0].rotation, F = B[n + 1].rotation;
      const [ux, uz, fx, fz] = joy ? [2.6 + 0.15 * Math.sin(t * 12), s * 0.1, 0.35, 0] : calls[i] ? [1.35 + 0.12 * Math.sin(t * 13), s * 0.02, 0.35 + 0.35 * Math.sin(t * 13), 0] : slump ? [0.1, 0, 0.1, 0] : [0.62, -s * 0.3, 0.72, -s * 0.12];
      U.x = lerp(U.x, ux, k14); U.z = lerp(U.z, uz, k14); F.x = lerp(F.x, fx, k14); F.z = lerp(F.z, fz, k14);
    }
  }
}
