// 飾り：角・布・鈴。勝った数で増える。見た目だけで、速さは変えない。
import * as THREE from '../lib/three.module.min.js';
import { loft, bake, box, ball } from './geo.js';
import { attach, bullData, muddy, canvasTex, shiny } from './models.js';

export const SLOTS = ['cloth', 'horn', 'bell'], KINDS = 3;
// 通算の勝ち数で1つずつ手に入る： [勝ち数, 部位, 番号]
export const GIFTS = [[1, 'cloth', 1], [2, 'horn', 1], [3, 'bell', 1], [5, 'cloth', 2], [7, 'horn', 2], [10, 'bell', 2], [14, 'cloth', 3], [18, 'horn', 3], [24, 'bell', 3]];
export const needOf = (slot, k) => (k ? GIFTS.find((g) => g[1] === slot && g[2] === k)[0] : 0);

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 保存できない環境 */ } };
const ALL = new URLSearchParams(location.search).get('deco') === 'all'; // ?deco=all で全部を試せる（保存しない）
export const closet = {
  wins: +load('karapan.wins', load('karapan.best', 0)) || 0, wear: { cloth: 0, horn: 0, bell: 0 },
  has(slot, k) { return ALL || this.wins >= needOf(slot, k); },
  put(slot, k) { this.wear[slot] = k; if (!ALL) save('karapan.wear', this.wear); },
  // 1勝した。新しい飾りがあれば身に着けて返す
  win() { this.wins++; if (ALL) return null; save('karapan.wins', this.wins); const g = GIFTS.find((q) => q[0] === this.wins); if (g) this.put(g[1], g[2]); return g || null; },
};
{ const w = load('karapan.wear', {}) || {}; for (const s of SLOTS) { const k = Math.floor(+w[s]) || 0; if (k > 0 && k <= KINDS && closet.has(s, k)) closet.wear[s] = k; } }

const GOLD = 0xe0a92f, RED = 0xb3242a, TEAL = 0x1f8577, NAVY = 0x27407c, WHITE = 0xf1e8d6, PINK = 0xd5527c;
const PAL = [RED, GOLD, TEAL, WHITE, PINK, NAVY];
const both = (f) => [-1, 1].flatMap(f);
// 毛糸の玉
const pom = (r) => { const g = new THREE.SphereGeometry(r, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + 0.07 * Math.sin(x * 9) * Math.sin(y * 8 + 1) * Math.sin(z * 9 + 2); p.setXYZ(i, x * r * k, y * r * k, z * r * k); } return g; };
const HORN = [[0.1, 1.592, -1.203], [0.17, 1.63, -1.21], [0.202, 1.685, -1.23], [0.225, 1.74, -1.25], [0.225, 1.785, -1.275], [0.222, 1.836, -1.303]];
const at = (s, u) => { const f = u * 5, i = Math.min(4, Math.floor(f)), a = HORN[i], b = HORN[i + 1], t = f - i; return [s * (a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const streamer = (p, side, len, c, k) => [loft(Array.from({ length: 8 }, (_, i) => { const u = i / 7; return [p[0] + side * (0.03 + 0.1 * u + 0.03 * Math.sin(u * 7 + k)), p[1] - len * u * u - 0.02, p[2] + 0.05 + len * 0.9 * u + 0.02 * Math.sin(u * 9 + k * 2), 0.022, 0.004]; }), 6), c];
const HORNS = {
  1: () => [ // 金のさや
    ...both((s) => [[loft([0.42, 0.55, 0.7, 0.85, 1].map((u, i) => [...at(s, u), [0.027, 0.0245, 0.021, 0.016, 0.009][i]]), 9), GOLD], ...[0.12, 0.27, 0.42].map((u, i) => [ball(0.034 - i * 0.002, 9, 6), i % 2 ? RED : GOLD, { p: at(s, u), s: [1, 0.6, 1] }]), [ball(0.02, 9, 7), GOLD, { p: at(s, 1) }]]),
    [ball(0.045, 10, 7), GOLD, { p: [0, 1.6, -1.29], s: [1, 1, 0.5] }],
  ],
  2: () => both((s) => [ // 色とりどりのリボン
    [ball(0.045, 8, 6), PINK, { p: at(s, 0.88), s: [1, 0.7, 1] }], ...[RED, GOLD, TEAL, WHITE, NAVY].map((c, i) => streamer(at(s, 0.86), s, 0.34 + 0.07 * ((i * 2) % 5), c, i * 1.3)), ...[0.3, 0.55].map((u, i) => [ball(0.036, 8, 6), i ? TEAL : RED, { p: at(s, u), s: [1, 0.55, 1] }]),
  ]),
  3: () => [ // 毛糸の玉の冠
    ...both((s) => [[pom(0.062), RED, { p: at(s, 1) }], [pom(0.048), GOLD, { p: at(s, 0.68) }], [pom(0.045), TEAL, { p: at(s, 0.38) }], streamer(at(s, 0.95), s, 0.5, GOLD, 1), streamer(at(s, 0.95), s, 0.42, PINK, 2.4)]),
    ...[-2, -1, 0, 1, 2].map((i) => [pom(0.046 - Math.abs(i) * 0.005), PAL[Math.abs(i) * 2], { p: [i * 0.055, 1.645 - Math.abs(i) * 0.02, -1.245] }]),
  ],
};
const RING = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return f(i, [Math.cos(a) * 0.172, 1.245 + Math.sin(a) * 0.22, -0.845 + Math.sin(a) * 0.1], a); }).flat(1);
const belt = (c, r) => [loft(RING(25, (i, p) => [[...p, r]]).concat([[0.172, 1.245, -0.845, r]]), 6), c];
const bell = (x, y, z, r) => [[loft([[x, y, z, r * 0.3], [x, y - r * 0.35, z, r * 0.75], [x, y - r * 1.2, z, r * 0.88], [x, y - r * 1.8, z, r * 1.2]], 12), GOLD], [ball(r * 0.32, 7, 6), 0x5c4217, { p: [x, y - r * 1.95, z] }]];
const BELLS = {
  1: () => [belt(0x6e2320, 0.017), ...RING(16, (i, p) => [[ball(0.029, 9, 7), GOLD, { p: [p[0] * 1.1, p[1] - 0.02, p[2] - 0.015] }]])], // 小さな鈴の輪
  2: () => [belt(RED, 0.026), ...RING(12, (i, p) => [[ball(0.017, 7, 5), WHITE, { p: [p[0] * 1.12, p[1], p[2] - 0.022] }]]), ...bell(0, 1.0, -0.975, 0.085)], // 大きな鐘
  3: () => [...RING(17, (i, p) => [[pom(0.05), PAL[i % 6], { p }]]), ...[-0.09, 0, 0.09].flatMap((x) => bell(x, 0.985 - (x ? 0 : 0.02), -0.965, 0.04))], // 毛糸の玉と鐘
};

// 布の柄。u は体の周り（0.5 が背すじ）、v は前後。ふちの外は透明
const CLOTHS = {
  1: ['#a8232a', (g) => { g.strokeStyle = '#e3b13c'; g.lineWidth = 9; g.strokeRect(40, 24, 432, 208); g.lineWidth = 3; g.strokeRect(56, 40, 400, 176); g.fillStyle = '#e3b13c'; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) dia(g, 86 + i * 42.5, 65 + j * 42, 9); }],
  2: ['#23386f', (g) => { g.fillStyle = '#efe6d2'; for (const y of [30, 214]) g.fillRect(34, y, 444, 10); for (const x of [40, 462]) g.fillRect(x, 24, 10, 208); for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(70 + i * 32, 74); g.lineTo(86 + i * 32, 50); g.lineTo(102 + i * 32, 74); g.fill(); g.beginPath(); g.moveTo(70 + i * 32, 182); g.lineTo(86 + i * 32, 206); g.lineTo(102 + i * 32, 182); g.fill(); } for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#d4a13a' : '#efe6d2'; dia(g, 96 + i * 64, 128, 27); g.fillStyle = '#23386f'; dia(g, 96 + i * 64, 128, 14); } }],
  3: ['#1f8577', (g) => { const C = ['#b3242a', '#e0a92f', '#27407c', '#d5527c', '#1f8577', '#efe6d2']; for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) { g.fillStyle = C[(i * 2 + j * 5 + (i * j) % 3) % 6]; g.fillRect(36 + i * 40, 28 + j * 40, 40, 40); g.fillStyle = C[(i + j * 3 + 1) % 6]; dia(g, 56 + i * 40, 48 + j * 40, 12); } g.strokeStyle = '#e0a92f'; g.lineWidth = 10; g.strokeRect(38, 24, 436, 208); }],
};
function dia(g, x, y, r) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.fill(); }
const clothMat = (k) => {
  const [base, draw] = CLOTHS[k];
  const map = canvasTex(512, 256, (g) => {
    g.fillStyle = '#e0a92f'; for (let y = 20; y < 236; y += 9) { g.fillRect(4, y, 508 - 4, 5); } // 房
    g.fillStyle = base; g.fillRect(32, 18, 448, 220); draw(g);
    g.globalAlpha = 0.09; g.fillStyle = '#000'; for (let x = 32; x < 480; x += 4) g.fillRect(x, 18, 2, 220); g.globalAlpha = 1;
  });
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  return muddy(new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide }), 1.1);
};
// 牛の背中の面をそのまま写し取り、少し浮かせて布にする。体と一緒に曲がる
let clothGeo = null;
function backCloth() {
  if (clothGeo) return clothGeo;
  const src = bullData().bull[0], P = src.attributes.position, N = src.attributes.normal, I = src.index, SI = src.attributes.skinIndex, SW = src.attributes.skinWeight, map = new Map();
  const pos = [], nor = [], uv = [], si = [], sw = [], idx = [], inside = (i) => P.getY(i) > 0.8 && P.getZ(i) > -0.24 && P.getZ(i) < 0.8;
  const put = (i) => {
    if (map.has(i)) return map.get(i);
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = [N.getX(i), N.getY(i), N.getZ(i)], id = pos.length / 3;
    pos.push(x + n[0] * 0.014, y + n[1] * 0.014, z + n[2] * 0.014); nor.push(...n); uv.push(Math.atan2(x, y - 0.92) / 3.0 + 0.5, (z + 0.16) / 0.86);
    for (let k = 0; k < 4; k++) { si.push(SI.getComponent(i, k)); sw.push(SW.getComponent(i, k)); } map.set(i, id); return id;
  };
  for (let t = 0; t < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (inside(a) && inside(b) && inside(c)) idx.push(put(a), put(b), put(c)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); return (clothGeo = g);
}
const cache = {}, once = (k, f) => cache[k] || (cache[k] = f());

export function dress(bull, wear) {
  const on = bull.on || (bull.on = {});
  for (const s of SLOTS) {
    const k = wear[s]; if ((on[s]?.k || 0) === k) continue;
    if (on[s]) { on[s].o.parent.remove(on[s].o); on[s] = null; }
    if (s === 'bell') bull.beads.visible = !k;
    if (!k) continue;
    let o;
    if (s === 'cloth') { o = new THREE.SkinnedMesh(backCloth(), once('c' + k, () => clothMat(k))); o.frustumCulled = false; o.castShadow = true; bull.root.add(o); o.bind(bull.mesh.skeleton, bull.mesh.bindMatrix); }
    else o = attach(s === 'horn' ? bull.b.head : bull.b.neck, null, shiny, once(s + k, () => bake((s === 'horn' ? HORNS : BELLS)[k]())));
    on[s] = { k, o };
  }
}
