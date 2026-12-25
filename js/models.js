// 2頭の牛、木のそり、乗り手。
import * as THREE from '../lib/three.module.min.js';
import { loft, bake, box, ball } from './geo.js';
import { BEATS } from './sim.js';

const GOLD = 0xf2b632, RED = 0xc9252d, DARK = 0x2a1c16, HORN = 0xe9dcc0, WOOD = 0x8a5a30, WOOD2 = 0x6d4423;
const COATS = [
  { main: 0xa4552a, belly: 0xc98a55, leg: 0xf0dfc4, muzzle: 0xefd9bd }, // 赤茶
  { main: 0xe6d7bd, belly: 0xf6eddc, leg: 0xd8c4a2, muzzle: 0x6a5348 }, // 生成り
];
export const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const TAU = Math.PI * 2;

function bullGeos(C) {
  const spine = [[0, 1.12, 0.95, 0.09, 0.12], [0, 1.1, 0.88, 0.23, 0.25], [0, 1.08, 0.66, 0.31, 0.34], [0, 1.02, 0.3, 0.32, 0.34],
    [0, 1.0, -0.1, 0.35, 0.37], [0, 1.06, -0.45, 0.34, 0.41], [0, 1.13, -0.7, 0.27, 0.36], [0, 1.2, -0.88, 0.17, 0.25]];
  const cloth = spine.slice(2, 6).map(([x, y, z, a, b]) => [x, y, z * 0.92 + 0.06, a * 1.07, b * 1.07]);
  const body = bake([
    [loft(spine, 14), (x, y) => (y < 0.82 ? C.belly : C.main)],
    [ball(1, 10, 8), C.main, { p: [0, 1.44, -0.45], s: [0.13, 0.15, 0.25] }],
    [loft(cloth, 10, [0.35, Math.PI - 0.35]), RED],
    [loft(cloth.map(([x, y, z, a, b]) => [x, y, z, a * 1.015, b * 1.015]), 3, [0.33, 0.52]), GOLD],
    [loft(cloth.map(([x, y, z, a, b]) => [x, y, z, a * 1.015, b * 1.015]), 3, [Math.PI - 0.52, Math.PI - 0.33]), GOLD],
    [new THREE.TorusGeometry(0.3, 0.05, 6, 16), RED, { p: [0, 1.17, -0.77], r: [-0.25, 0, 0], s: [0.86, 1.12, 1] }],
    ...[-0.16, 0, 0.16].map((x) => [ball(0.055, 7, 6), GOLD, { p: [x, 0.83 + Math.abs(x) * 0.35, -0.83] }]),
  ]);
  const horn = (s) => loft([[s * 0.08, 0.41, -0.42, 0.045], [s * 0.2, 0.47, -0.42, 0.04], [s * 0.28, 0.6, -0.45, 0.027], [s * 0.27, 0.73, -0.5, 0.008]], 7);
  const head = bake([
    [loft([[0, -0.03, 0.08, 0.2, 0.29], [0, 0.1, -0.2, 0.15, 0.22], [0, 0.23, -0.4, 0.12, 0.16]], 10), (x, y) => (y < -0.05 ? C.belly : C.main)],
    [loft([[0, 0.34, -0.33, 0.08, 0.08], [0, 0.32, -0.43, 0.135, 0.14], [0, 0.25, -0.6, 0.12, 0.125], [0, 0.15, -0.78, 0.085, 0.095], [0, 0.1, -0.9, 0.095, 0.085], [0, 0.085, -0.95, 0.06, 0.05]], 10),
      (x, y, z) => (z < -0.76 ? C.muzzle : C.main)],
    [horn(1), HORN], [horn(-1), HORN],
    ...[1, -1].flatMap((s) => [
      [ball(0.05, 7, 6), RED, { p: [s * 0.275, 0.7, -0.49] }], [ball(0.03, 6, 5), GOLD, { p: [s * 0.27, 0.76, -0.5] }],
      [loft([[s * 0.1, 0.33, -0.4, 0.03, 0.03], [s * 0.22, 0.32, -0.38, 0.03, 0.06], [s * 0.33, 0.27, -0.36, 0.006, 0.01]], 6), C.main],
      [ball(0.027, 7, 6), DARK, { p: [s * 0.118, 0.31, -0.56] }], [ball(0.015, 5, 4), DARK, { p: [s * 0.06, 0.11, -0.95] }],
    ]),
    [box(0.15, 0.17, 0.02), GOLD, { p: [0, 0.4, -0.555], r: [0.55, 0, 0] }], [ball(0.035, 7, 6), RED, { p: [0, 0.41, -0.575] }],
    [new THREE.TorusGeometry(0.105, 0.014, 5, 12), RED, { p: [0, 0.165, -0.75], r: [-0.3, 0, 0] }],
  ]);
  const legCol = (x, y) => (y < -0.36 ? DARK : C.leg);
  const lower = bake([[loft([[0, 0.05, 0, 0.055], [0, -0.05, 0, 0.055], [0, -0.3, 0, 0.042], [0, -0.355, 0, 0.055], [0, -0.365, 0, 0.06], [0, -0.44, -0.015, 0.072]], 8), legCol]]);
  const fore = bake([[loft([[0, 0.2, 0, 0.1, 0.17], [0, 0, 0, 0.1, 0.14], [0, -0.25, 0, 0.07, 0.08], [0, -0.42, 0, 0.058]], 8), C.main]]);
  const hind = bake([[loft([[0, 0.24, 0.02, 0.1, 0.2], [0, 0, 0, 0.12, 0.2], [0, -0.22, 0.02, 0.08, 0.11], [0, -0.42, 0.02, 0.058]], 8), C.main]]);
  const tail = bake([[loft([[0, 0, 0, 0.03], [0, -0.3, 0.05, 0.022], [0, -0.58, 0.04, 0.018]], 5), C.main], [ball(1, 7, 6), DARK, { p: [0, -0.66, 0.04], s: [0.05, 0.13, 0.05] }]]);
  return { body, head, lower, fore, hind, tail };
}

const sets = COATS.map(bullGeos);
// 脚：[横, 前後, 後ろ脚か, 着地の位置]。着地は足音 BEATS と一致させる
const LEGS = [[-0.17, 0.62, 1, BEATS[0]], [0.17, 0.62, 1, BEATS[1]], [-0.17, -0.55, 0, BEATS[1]], [0.17, -0.55, 0, BEATS[2]]];

export class BullModel {
  constructor(coat) {
    this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner);
    this.body = new THREE.Mesh(sets[coat].body, mat); this.inner.add(this.body);
    this.head = new THREE.Mesh(sets[coat].head, mat); this.head.position.set(0, 1.2, -0.8); this.inner.add(this.head);
    this.tail = new THREE.Mesh(sets[coat].tail, mat); this.tail.position.set(0, 1.2, 0.93); this.inner.add(this.tail);
    this.legs = LEGS.map(([x, z, hind, at]) => {
      const up = new THREE.Mesh(sets[coat][hind ? 'hind' : 'fore'], mat), lo = new THREE.Mesh(sets[coat].lower, mat);
      up.position.set(x, 0.85, z); lo.position.set(0, -0.42, hind ? 0.02 : 0); up.add(lo); this.inner.add(up);
      return { up, lo, hind, at };
    });
    this.head.rotation.order = 'YXZ';
  }
  setCoat(coat) {
    const s = sets[coat];
    this.body.geometry = s.body; this.head.geometry = s.head; this.tail.geometry = s.tail;
    for (const l of this.legs) { l.up.geometry = l.hind ? s.hind : s.fore; l.lo.geometry = s.lower; }
  }
  // 走り。amp は脚の振りの大きさ
  run(phase, amp, push, t) {
    for (const l of this.legs) {
      const a = (phase - l.at) * TAU;
      l.up.rotation.x = (0.08 + 0.62 * Math.cos(a)) * amp;
      l.lo.rotation.x = -Math.max(0, -Math.sin(a)) * 1.25 * amp - 0.05;
    }
    const w = (phase - 0.16) * TAU;
    this.inner.position.y = 0.075 * amp * (0.5 - 0.5 * Math.cos(w));
    this.inner.rotation.x = 0.075 * amp * Math.sin(w + 0.6);
    this.head.rotation.set(-0.1 - 0.16 * amp * Math.sin(w) - push * 0.35, 0, 0);
    this.tail.rotation.set(-0.3 - 0.45 * amp - 0.15 * Math.sin(w), 0, 0.2 * Math.sin(t * 5));
  }
  // 走る前のしぐさ。色ではなく動きで性格を伝える
  idle(kind, t, side) {
    for (const l of this.legs) { l.up.rotation.x = 0; l.lo.rotation.x = -0.04; }
    this.inner.rotation.x = 0;
    if (kind === 'hasty') {
      const s = Math.max(0, Math.sin(t * 7.5)), f = this.legs[side ? 3 : 2];  // 前脚で土をかく
      f.up.rotation.x = 0.15 + 0.6 * Math.sin(t * 7.5); f.lo.rotation.x = -0.9 * s - 0.1;
      this.inner.position.y = 0.025 * Math.abs(Math.sin(t * 7.5));
      this.head.rotation.set(-0.1 + 0.28 * Math.sin(t * 5.2), 0.14 * Math.sin(t * 9), 0);
      this.tail.rotation.set(-0.3, 0, 0.9 * Math.sin(t * 9));
    } else {
      this.inner.position.y = 0.012 * Math.sin(t * 1.6);
      const look = Math.sin(t * 0.9 + 0.4);                                    // ゆっくりよそ見
      this.head.rotation.set(-0.42 + 0.1 * Math.sin(t * 1.3), (side ? -1 : 1) * 0.75 * look, 0.05 * Math.sin(t * 2.2));
      this.tail.rotation.set(-0.08, 0, 0.16 * Math.sin(t * 1.4));
    }
  }
}

export function makeRig() {
  const g = new THREE.Group();
  const yoke = new THREE.Mesh(bake([
    [loft([[-1.36, 1.55, -0.95, 0.045], [-0.95, 1.51, -0.95, 0.06], [0, 1.56, -0.95, 0.065], [0.95, 1.51, -0.95, 0.06], [1.36, 1.55, -0.95, 0.045]], 7), WOOD],
    ...[-1.36, 1.36].map((x) => [ball(0.075, 7, 6), GOLD, { p: [x, 1.55, -0.95] }]),
    ...[-1.22, -0.68, 0.68, 1.22].map((x) => [loft([[x, 1.52, -0.95, 0.022], [x, 1.02, -0.92, 0.018]], 5), WOOD2]),
  ]), mat);
  const S = (s) => [loft([[s * 0.1, 1.5, -0.95, 0.04], [s * 0.16, 1.0, 0.2, 0.045], [s * 0.3, 0.34, 1.2, 0.05], [s * 0.42, 0.09, 1.75, 0.055], [s * 0.46, 0.07, 2.6, 0.05]], 7), WOOD];
  const sled = new THREE.Mesh(bake([
    S(1), S(-1),
    ...[1.7, 1.95, 2.2, 2.45].map((z) => [box(1.0, 0.045, 0.2), WOOD2, { p: [0, 0.17, z] }]),
    [loft([[-0.36, 0.2, 1.55, 0.03], [-0.3, 1.0, 1.5, 0.028]], 6), WOOD], [loft([[0.36, 0.2, 1.55, 0.03], [0.3, 1.0, 1.5, 0.028]], 6), WOOD],
    [loft([[-0.42, 1.0, 1.5, 0.032], [0.42, 1.0, 1.5, 0.032]], 6), RED],
    ...[-0.42, 0.42].map((x) => [ball(0.05, 7, 6), GOLD, { p: [x, 1.0, 1.5] }]),
  ]), mat);
  g.add(yoke, sled);

  const SKIN = 0x9a6238, stripe = (x, y) => (Math.floor(y * 15) % 2 ? RED : 0xfff4e2);
  const rider = new THREE.Group(); rider.position.set(0, 0.19, 1.95);
  const torso = new THREE.Mesh(bake([
    ...[-1, 1].map((s) => [loft([[s * 0.17, 0.04, 0.02, 0.055], [s * 0.17, 0.4, -0.06, 0.07], [s * 0.09, 0.78, 0.05, 0.1]], 8), (x, y) => (y < 0.16 ? SKIN : 0x231f2b)]),
    ...[-1, 1].map((s) => [box(0.09, 0.05, 0.2), SKIN, { p: [s * 0.17, 0.02, -0.03] }]),
    [loft([[0, 0.72, 0.05, 0.15, 0.11], [0, 0.8, 0.045, 0.155, 0.115], ...[0.87, 0.93, 1.0, 1.07, 1.13, 1.2].map((y, i) => [0, y, 0.03 - i * 0.012, 0.155 + i * 0.008, 0.11]), [0, 1.27, -0.04, 0.1, 0.08]], 12), stripe],
    [loft([[0, 1.24, -0.04, 0.05], [0, 1.34, -0.05, 0.05]], 7), SKIN],
    [ball(1, 12, 10), SKIN, { p: [0, 1.45, -0.06], s: [0.115, 0.14, 0.125] }],
    [new THREE.CylinderGeometry(0.115, 0.13, 0.1, 12), RED, { p: [0, 1.53, -0.05] }], [new THREE.TorusGeometry(0.122, 0.022, 6, 14), GOLD, { p: [0, 1.5, -0.055], r: [1.57, 0, 0] }],
    [loft([[0.03, 1.5, 0.08, 0.03], [0.07, 1.38, 0.15, 0.035, 0.012]], 5), RED],
  ]), mat);
  const arm = bake([[loft([[0, 0, 0, 0.06], [0, -0.16, 0, 0.055]], 7), stripe], [loft([[0, -0.15, 0, 0.042], [0, -0.42, 0, 0.034]], 7), SKIN], [ball(0.05, 7, 6), SKIN, { p: [0, -0.46, 0] }]]);
  const arms = [-1, 1].map((s) => { const m = new THREE.Mesh(arm, mat); m.position.set(s * 0.2, 1.2, -0.03); m.rotation.order = 'YXZ'; rider.add(m); return m; });
  rider.add(torso); g.add(rider);
  return { root: g, yoke, sled, rider, arms };
}
