// 2頭の牛、木のそり、乗り手。体の形は tools/sculpt.py が作った assets/team.bin を読む。
import * as THREE from '../lib/three.module.min.js';
import { loft, bake, box, ball } from './geo.js';
import { BEATS } from './sim.js';
import { bend } from './bend.js';

const GOLD = 0xd9a030, RED = 0x9e1f22, TEAL = 0x1f7a6d, TAU = Math.PI * 2;
export const mat = bend(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'mat');
export const shiny = bend(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x8a7a60 }), 'shiny');
const TYPES = { i2: Int16Array, i1: Int8Array, u2: Uint16Array, u1: Uint8Array, f4: Float32Array };
let data = null;

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// 泥はね：走るほど、下から上へ汚れていく。amount は 0..1
export const splat = { value: 0 };
export function muddy(m, top) {
  m.onBeforeCompile = (s) => {
    s.uniforms.splat = splat;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float splat; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float splat; varying vec3 vRest;').replace('#include <color_fragment>', `#include <color_fragment>
      if(splat>0.){ vec3 q=vRest*vec3(19.,15.,19.); float n=sin(q.x+1.7*sin(q.y*.8))*sin(q.y+1.3*sin(q.z*.9))*sin(q.z+1.9*sin(q.x*.7)); n+=.5*sin(q.x*2.3+q.y)*sin(q.y*2.1-q.z)*sin(q.z*2.7+1.);
        float line=${top.toFixed(2)}*splat*(.55+.45*n); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.048,.026),.9*max(smoothstep(-.05,.07,line-vRest.y*.8),smoothstep(1.02,1.12,n+splat*.42)*step(.25,splat))); }`);
  };
  return bend(m, 'mud' + top);
}
export function readTeam(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const get = (k) => { const [t, o, len] = head[k]; return new TYPES[t](buf.slice(4 + n + o, 4 + n + o + len * TYPES[t].BYTES_PER_ELEMENT)); };
  const geo = (k, ci) => {
    const g = new THREE.BufferGeometry(), p = get(k + '.pos'), f = new Float32Array(p.length);
    for (let i = 0; i < p.length; i++) f[i] = p[i] / 10000;
    const c = get(k + '.c' + ci), col = new Float32Array(c.length); for (let i = 0; i < c.length; i++) col[i] = (c[i] / 255) ** 2.2;
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', new THREE.BufferAttribute(get(k + '.nor'), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(get(k + '.uv'), 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(get(k + '.si'), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(get(k + '.sw'), 4, true));
    g.setIndex(new THREE.BufferAttribute(get(k + '.idx'), 1)); return g;
  };
  const R = Math.random;
  const fur = canvasTex(256, 256, (g) => {
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { const v = 170 + R() * 85 | 0, x = R() * 256, y = R() * 256, l = 5 + R() * 12; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + 1 + R() * 3); g.stroke(); }
  });
  const stripes = (color) => canvasTex(64, 64, (g) => { // 左半分は白（影響なし）、右半分は赤白のしま
    g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = color; g.fillRect(32, 0, 32, 30);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(60,30,20,${R() * 0.12})`; g.fillRect(32 + R() * 32, R() * 64, 1, 3); }
  });
  data = {
    bull: [geo('bull', 0), geo('bull', 1)], rider: geo('rider', 0), bullL: [geo('bullL', 0), geo('bullL', 1)], riderL: geo('riderL', 0), bones: { bull: head['bull.bones'], rider: head['rider.bones'] },
    furMat: muddy(new THREE.MeshPhongMaterial({ vertexColors: true, map: fur, shininess: 22, specular: 0x33281c }), 1.25),
    cloth: muddy(new THREE.MeshLambertMaterial({ vertexColors: true, map: stripes('#a3262a') }), 0.95),
    clothL: muddy(new THREE.MeshLambertMaterial({ vertexColors: true, map: stripes('#1f6b62') }), 0.95),
  };
}
function skinned(kind, geo, m) {
  const mesh = new THREE.SkinnedMesh(geo, m), bones = [], by = {};
  for (const [name, par, p] of data.bones[kind]) {
    const b = new THREE.Bone(), q = par < 0 ? [0, 0, 0] : data.bones[kind][par][2]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    (par < 0 ? mesh : bones[par]).add(b); bones.push(b); by[name] = b; b.userData.rest = p;
  }
  mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.frustumCulled = false; mesh.castShadow = true;
  return { mesh, by };
}
export const bullData = () => data;
export const attach = (bone, parts, m = mat, geo = null) => { const o = new THREE.Mesh(geo || bake(parts), m), r = bone.userData.rest; o.position.set(-r[0], -r[1], -r[2]); o.castShadow = true; bone.add(o); return o; };

const LEGS = [['hL', BEATS[0], 1], ['hR', BEATS[1], 1], ['fL', BEATS[1], 0], ['fR', BEATS[2], 0]]; // 着地は足音と一致

export class BullModel {
  constructor(coat, light = false) {
    this.root = new THREE.Group(); const s = skinned('bull', data[light ? 'bullL' : 'bull'][coat], data.furMat); this.light = light; this.mesh = s.mesh; this.b = s.by; this.root.add(s.mesh);
    this.b.head.rotation.order = this.b.neck.rotation.order = 'YXZ';
    // 頭飾り、角の先、目、首の鈴
    attach(this.b.head, [
      ...[-1, 1].flatMap((k) => [[ball(0.024, 9, 7), 0x0c0706, { p: [k * 0.098, 1.408, -1.372] }], [ball(0.021, 7, 6), GOLD, { p: [k * 0.222, 1.825, -1.297] }], [ball(0.034, 7, 6), light ? TEAL : RED, { p: [k * 0.224, 1.775, -1.27], s: [1, 0.8, 1] }]]),
      [box(0.1, 0.13, 0.012), GOLD, { p: [0, 1.5, -1.365], r: [0.62, 0, 0] }], [ball(0.022, 8, 6), RED, { p: [0, 1.505, -1.375] }],
      [loft([[-0.1, 1.55, -1.31, 0.014], [0, 1.575, -1.325, 0.016], [0.1, 1.55, -1.31, 0.014]], 5), RED],
    ], shiny);
    const ring = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; ring.push([ball(0.03, 6, 5), i % 4 ? (light ? TEAL : RED) : GOLD, { p: [Math.cos(a) * 0.168, 1.245 + Math.sin(a) * 0.215, -0.845 + Math.sin(a) * 0.1] }]); }
    this.beads = attach(this.b.neck, ring, shiny);
  }
  setCoat(c) { this.mesh.geometry = data[this.light ? 'bullL' : 'bull'][c]; }
  // 走り。後ろ脚は「ひざ」と「かかと」が逆向きに曲がる
  run(phase, amp, push, t) {
    const B = this.b, w = (phase - 0.16) * TAU;
    for (const [n, at, hind] of LEGS) {
      const a = (phase - at) * TAU, c = Math.cos(a), up = Math.max(0, -Math.sin(a)), back = Math.max(0, Math.sin(a));
      if (hind) {
        B[n + 0].rotation.x = (0.12 + 0.68 * c) * amp + 0.25 * up * amp; B[n + 1].rotation.x = (-0.95 * up + 0.2 * back) * amp;
        B[n + 2].rotation.x = (1.05 * up - 0.28 * back) * amp; B[n + 3].rotation.x = (-0.95 * up + 0.35 * back) * amp;
      } else {
        B[n + 0].rotation.x = (0.05 + 0.72 * c) * amp + 0.22 * up * amp; B[n + 1].rotation.x = -1.55 * up * amp; B[n + 2].rotation.x = (-0.9 * up + 0.4 * back) * amp;
      }
    }
    B.pelvis.position.y = 1.08 + 0.085 * amp * (0.5 - 0.5 * Math.cos(w)) - 0.03 * amp;
    B.pelvis.rotation.x = 0.1 * amp * Math.sin(w + 0.7); B.chest.rotation.x = -0.15 * amp * Math.sin(w + 0.2);
    B.neck.rotation.set(-0.1 + 0.13 * amp * Math.sin(w - 0.4) - push * 0.3, 0, 0); B.head.rotation.set(-0.04 + 0.12 * amp * Math.sin(w - 0.9) - push * 0.15, 0, 0);
    B.tail1.rotation.set(-0.45 - 0.55 * amp - 0.12 * Math.sin(w), 0, 0.14 * Math.sin(t * 5)); B.tail2.rotation.set(0.25 * Math.sin(w - 1), 0, 0.2 * Math.sin(t * 5 - 1));
  }
  // 走る前のしぐさ。色ではなく動きで性格を伝える
  idle(kind, t, side) {
    const B = this.b; for (const [n, , h] of LEGS) for (let i = 0; i < (h ? 4 : 3); i++) B[n + i].rotation.x = 0;
    B.pelvis.rotation.x = B.chest.rotation.x = 0;
    if (kind === 'hasty') {
      const s = Math.sin(t * 7.5), l = side ? 'fR' : 'fL', u = Math.max(0, Math.cos(t * 7.5)); // 前脚で土をかく
      B[l + 0].rotation.x = 0.22 + 0.45 * s; B[l + 1].rotation.x = -0.25 - 0.95 * u; B[l + 2].rotation.x = -0.4 * u;
      B.pelvis.position.y = 1.08 + 0.018 * Math.abs(s); B.chest.rotation.x = 0.03 * s;
      B.neck.rotation.set(0.02 + 0.17 * Math.sin(t * 5.2), 0.08 * Math.sin(t * 8), 0); B.head.rotation.set(0.16 * Math.sin(t * 5.2 - 0.8), 0.12 * Math.sin(t * 9), 0);
      B.tail1.rotation.set(-0.35, 0, 0.6 * Math.sin(t * 9)); B.tail2.rotation.set(-0.1, 0, 0.7 * Math.sin(t * 9 - 1));
    } else if (kind === 'show') { // 見えっぱり：頭を高く上げ、足踏みして観客を見回す
      const s = t * 4.2, a = Math.max(0, Math.sin(s)), b = Math.max(0, -Math.sin(s)), look = Math.sin(t * 1.5);
      B.fL0.rotation.x = 0.75 * a; B.fL1.rotation.x = -1.25 * a; B.fR0.rotation.x = 0.75 * b; B.fR1.rotation.x = -1.25 * b;
      B.pelvis.position.y = 1.08 + 0.02 * Math.abs(Math.sin(s)); B.chest.rotation.x = 0.08;
      B.neck.rotation.set(0.42 + 0.04 * Math.sin(s * 2), 0.22 * look, 0); B.head.rotation.set(-0.2, 0.42 * look, 0.05 * look);
      B.tail1.rotation.set(-0.75, 0, 0.25 * Math.sin(t * 4)); B.tail2.rotation.set(0.5, 0, 0.3 * Math.sin(t * 4 - 1));
    } else if (kind === 'buddy') { // 仲良し：相棒のほうへ顔を寄せて、うなずく
      const q = side ? 1 : -1, nod = Math.sin(t * 2.6);
      B.pelvis.position.y = 1.08 + 0.008 * Math.sin(t * 2); B.neck.rotation.set(-0.04 + 0.05 * nod, q * (0.5 + 0.05 * Math.sin(t * 1.1)), 0); B.head.rotation.set(0.05 + 0.13 * nod, q * 0.38, q * 0.1);
      B.tail1.rotation.set(-0.2, 0, 0.45 * Math.sin(t * 5)); B.tail2.rotation.set(0, 0, 0.5 * Math.sin(t * 5 - 0.8));
    } else {
      const look = Math.sin(t * 0.9 + 0.4) * (side ? -1 : 1); // ゆっくりよそ見
      B.pelvis.position.y = 1.08 + 0.008 * Math.sin(t * 1.6);
      B.neck.rotation.set(-0.42 + 0.06 * Math.sin(t * 1.3), 0.38 * look, 0); B.head.rotation.set(0.12, 0.4 * look, 0.04 * Math.sin(t * 5));
      B.tail1.rotation.set(-0.05, 0, 0.12 * Math.sin(t * 1.4)); B.tail2.rotation.set(0, 0, 0.18 * Math.sin(t * 1.4 - 0.7));
    }
  }
}

export function makeRig(light = false) {
  const g = new THREE.Group(), wood = (x, y, z) => (Math.sin(z * 37 + x * 90) + Math.sin(z * 11 + y * 60) > 0.5 ? 0x5a3d25 : 0x6b4a2d);
  const bamboo = (x, y, z) => (((z * 2.6) % 1 + 1) % 1 < 0.08 ? 0x6d5a34 : 0xa88c52);
  const line = (a, b, r1, r2, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, r1 + (r2 - r1) * u]; });
  const M = (parts, m = mat) => { const o = new THREE.Mesh(bake(parts), m); o.castShadow = true; return o; };
  const yoke = M([
    [loft([[-1.4, 1.66, -0.95, 0.03], [-1.2, 1.575, -0.95, 0.045], [-0.95, 1.535, -0.95, 0.055], [-0.6, 1.59, -0.95, 0.055], [0, 1.62, -0.95, 0.06], [0.6, 1.59, -0.95, 0.055], [0.95, 1.535, -0.95, 0.055], [1.2, 1.575, -0.95, 0.045], [1.4, 1.66, -0.95, 0.03]], 9), light ? 0x1f5a50 : 0x7a2a1c],
    ...[-1.4, -0.45, 0.45, 1.4].map((x) => [ball(0.045, 8, 6), GOLD, { p: [x, Math.abs(x) > 1 ? 1.67 : 1.6, -0.95] }]),
    ...[-1.2, -0.7, 0.7, 1.2].map((x) => [loft([[x, 1.6, -0.95, 0.016], [x, 1.02, -0.9, 0.013]], 6), 0x5a3d25]),
  ]);
  const P = (s) => [loft(line([s * 0.2, 1.57, -0.95], [s * 0.3, 0.12, 2.0], 0.04, 0.052), 8), bamboo];
  const sled = M([
    P(1), P(-1),
    ...[-1, 1].map((s) => [loft([[s * 0.3, 0.2, 1.4, 0.035, 0.03], [s * 0.3, 0.06, 1.62, 0.04, 0.035], [s * 0.3, 0.035, 2.0, 0.04, 0.035], [s * 0.3, 0.035, 2.42, 0.035, 0.03]], 8), wood]),
    ...[1.72, 1.87, 2.02, 2.17, 2.32].map((z, i) => [box(0.72, 0.03, 0.12), i % 2 ? 0x73502f : 0x644427, { p: [0, 0.1, z], r: [0, 0.02 * (i % 3 - 1), 0] }]),
    ...[-1, 1].map((s) => [loft(line([s * 0.3, 0.45, 1.33], [s * 0.27, 0.99, 1.5], 0.024, 0.02, 4), 7), bamboo]), [loft(line([-0.36, 0.99, 1.5], [0.36, 0.99, 1.5], 0.022, 0.022, 4), 7), light ? 0x1f5a50 : 0x7a2a1c],
    ...[0, 0.6].map((z) => [loft(line([-0.27, 1.1 - z * 0.49, z], [0.27, 1.1 - z * 0.49, z], 0.024, 0.024, 3), 6), 0x8d7443]),
    ...[-0.2, 0.2].flatMap((x) => [0, 1, 2].map((i) => [new THREE.TorusGeometry(0.055, 0.01, 5, 10), 0xc9b58a, { p: [x * (1 + 0.02 * i), 1.52 - i * 0.012, -0.86 + i * 0.03] }])),
  ]);
  // 牛車：板の台と、回る2つの車輪
  const pole = (s) => [loft(line([s * 0.2, 1.57, -0.95], [s * 0.34, 0.66, 1.25], 0.04, 0.05), 8), bamboo], paint = light ? 0x1f5a50 : 0x8a2f1d;
  const cart = M([
    pole(1), pole(-1), ...[-1, 1].map((s) => [box(0.07, 0.09, 1.35), 0x5a3d25, { p: [s * 0.34, 0.63, 1.86] }]),
    ...Array.from({ length: 9 }, (_, i) => [box(0.86, 0.03, 0.135), i % 2 ? 0x73502f : 0x644427, { p: [0, 0.69, 1.26 + i * 0.15] }]),
    [loft(line([-0.62, 0.52, 1.98], [0.62, 0.52, 1.98], 0.035, 0.035, 2), 8), 0x4d3522], ...[-1, 1].map((s) => [box(0.09, 0.14, 0.14), 0x5a3d25, { p: [s * 0.34, 0.56, 1.98] }]),
    ...[-1, 1].flatMap((s) => [[loft(line([s * 0.4, 0.7, 1.28], [s * 0.4, 1.52, 1.36], 0.026, 0.022, 3), 7), paint], [loft(line([s * 0.42, 0.7, 2.44], [s * 0.45, 1.12, 2.5], 0.024, 0.02, 3), 7), paint], [loft(line([s * 0.4, 1.3, 1.34], [s * 0.45, 1.1, 2.5], 0.02, 0.02, 5), 7), bamboo], [loft(line([s * 0.42, 0.9, 1.31], [s * 0.44, 0.88, 2.47], 0.017, 0.017, 5), 6), bamboo]]),
    [loft(line([-0.46, 1.52, 1.36], [0.46, 1.52, 1.36], 0.024, 0.024, 4), 7), paint],
  ]);
  const W = []; for (const s of [-1, 1]) {
    const x = s * 0.6; W.push([new THREE.TorusGeometry(0.47, 0.045, 7, light ? 20 : 30), 0x5a3d25, { p: [x, 0, 0], r: [0, Math.PI / 2, 0], s: [1, 1, 1.25] }], [new THREE.TorusGeometry(0.505, 0.018, 5, light ? 20 : 30), 0x3a3633, { p: [x, 0, 0], r: [0, Math.PI / 2, 0], s: [1, 1, 2.4] }], [new THREE.CylinderGeometry(0.085, 0.085, 0.2, 10), paint, { p: [x, 0, 0], r: [0, 0, Math.PI / 2] }]);
    for (let i = 0; i < 5; i++) W.push([box(0.045, 0.92, 0.05), i % 2 ? paint : 0xc79a45, { p: [x, 0, 0], r: [i * Math.PI / 5, 0, 0] }]);
  }
  const wheels = M(W); wheels.position.set(0, 0.52, 1.98); const cartG = new THREE.Group(); cartG.add(cart, wheels); cartG.visible = false;
  g.add(yoke, sled, cartG);
  const s = skinned('rider', light ? data.riderL : data.rider, light ? data.clothL : data.cloth), rider = new THREE.Group(); rider.position.set(0, 0.115, 1.98); rider.add(s.mesh); g.add(rider);
  for (const n of ['L0', 'R0']) s.by[n].rotation.order = 'YXZ';
  return { root: g, yoke, sled, cart: cartG, wheels, rider, b: s.by };
}
