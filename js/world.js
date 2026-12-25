// 乾いた草地のまっすぐなコース。動かない物は1つの形にまとめて、描画を軽くする。
import * as THREE from '../lib/three.module.min.js';
import { loft, bake, box, ball } from './geo.js';
import { mat } from './models.js';
import { TUNING } from './tuning.js';

let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(R() * a.length)];

function tex(size, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; }
  return t;
}
function specks(g, s, base, cols, n, len) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); g.globalAlpha = 0.25 + R() * 0.5; g.fillRect(R() * s, R() * s, 1 + R() * 2, 1 + R() * len); }
  g.globalAlpha = 1;
}

export function buildWorld(scene) {
  const L = TUNING.course.length, W = TUNING.course.halfWidth;
  scene.fog = new THREE.Fog(0xf6dcae, 60, 210);
  scene.add(new THREE.HemisphereLight(0xdcecff, 0xb98a4c, 1.75));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.3); sun.position.set(-5, 7, 4); scene.add(sun);

  // 空
  const dome = new THREE.SphereGeometry(300, 20, 12), n = dome.attributes.position, col = [];
  const top = new THREE.Color(0x2f8fd0), mid = new THREE.Color(0x9fd3e8), low = new THREE.Color(0xf8dfb2), c = new THREE.Color();
  for (let i = 0; i < n.count; i++) {
    const h = Math.max(0, n.getY(i) / 300);
    c.copy(low).lerp(mid, Math.min(1, h / 0.22)).lerp(top, Math.max(0, Math.min(1, (h - 0.15) / 0.55))); col.push(c.r, c.g, c.b);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);

  // 地面
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(320, 420), new THREE.MeshLambertMaterial({ map: tex(256, (g, s) => specks(g, s, '#c4ab55', ['#a8933f', '#dcc873', '#8f9a45', '#b89a4a', '#e6d58c'], 3600, 9), 60, 80) }));
  grass.rotation.x = -Math.PI / 2; grass.position.z = -90; grass.material.depthWrite = false; grass.renderOrder = -0.5; scene.add(grass);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 0.8, L + 70), new THREE.MeshLambertMaterial({ map: tex(256, (g, s) => {
    specks(g, s, '#bd8650', ['#a87141', '#cf9c64', '#94623a', '#dab077'], 2600, 14);
    for (const x of [0.36, 0.42, 0.58, 0.64]) { g.fillStyle = 'rgba(110,66,34,.22)'; g.fillRect(x * s, 0, 5, s); }
  }, 1, 18) }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.01, -L / 2); lane.material.depthWrite = false; lane.renderOrder = -0.4; scene.add(lane);

  const P = [];
  // 両端の竹の柵
  for (const s of [-1, 1]) {
    const x = s * (W + 0.55);
    for (let z = 16; z > -L - 24; z -= 4) P.push([new THREE.CylinderGeometry(0.05, 0.06, 0.8, 5), 0xd9b566, { p: [x, 0.4, z] }]);
    for (const y of [0.42, 0.72]) P.push([box(0.05, 0.05, L + 40), 0xe9cb80, { p: [x, y, -L / 2 - 4] }]);
    // 風にしなる背の高いのぼり
    let k = 0;
    for (let z = 8; z > -L - 20; z -= 11) {
      const X = s * (W + 1.5), a = [0xd8302f, 0xf4b52e, 0x1f8f7a, 0xf07b2b, 0x2a6fb0][(k++ + (s > 0 ? 2 : 0)) % 5];
      P.push([loft([[X, 0, z, 0.045], [X, 3.2, z, 0.035], [X - s * 0.35, 4.7, z, 0.02], [X - s * 0.95, 5.1, z, 0.01]], 5), 0xc9a65a]);
      const g = new THREE.PlaneGeometry(0.62, 3.6, 1, 8), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) { const v = (q.getY(i) + 1.8) / 3.6; q.setX(i, q.getX(i) * (0.35 + 0.65 * v) + 0.12 * Math.sin(v * 7)); q.setZ(i, 0.14 * Math.sin(v * 8)); }
      g.computeVertexNormals(); P.push([g, a, { p: [X - s * 0.38, 2.75, z] }], [new THREE.PlaneGeometry(0.66, 0.3), 0xfff1cf, { p: [X - s * 0.36, 4.1, z + 0.17] }]);
    }
  }
  // 草むら
  for (let i = 0; i < 420; i++) {
    const s = R() < 0.5 ? -1 : 1, x = s * (W + 0.9 + R() ** 1.7 * 22), z = 14 - R() * (L + 45), h = 0.25 + R() * 0.45, g = new THREE.BufferGeometry(), v = [];
    for (let k = 0; k < 4; k++) { const a = (R() - 0.5) * 2, dx = Math.cos(a) * 0.09, dz = Math.sin(a) * 0.09, l = (R() - 0.5) * 0.4; v.push(-dx, 0, -dz, dx, 0, dz, l, h, l * 0.6); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, j) => (j % 3 === 1 ? 1 : 0)), 3));
    const cc = pick([0xf0d878, 0xdcc262, 0xb9b955, 0xf7e69c]); P.push([g, (x, y) => (y < 0.05 ? 0xc0a650 : cc), { p: [x, 0, z] }]);
  }
  // やし
  const palm = (x, z, h) => {
    const b = (R() - 0.5) * 2.4;
    P.push([loft([[x, 0, z, 0.24], [x + b * 0.3, h * 0.5, z, 0.16], [x + b, h, z, 0.13]], 6), 0x8d6c48]);
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * 6.283 + R() * 0.4, l = 2.5 + R() * 0.8, cx = Math.cos(a), cz = Math.sin(a), g = new THREE.BufferGeometry(), v = [], ix = [];
      for (let j = 0; j <= 4; j++) { const u = j / 4, r = l * u, y = h + 0.75 * Math.sin(u * 2.4) - u * u * 1.9, w = 0.5 * Math.sin(Math.PI * Math.min(0.97, u * 0.85 + 0.12)); v.push(x + b + cx * r - cz * w, y - 0.22, z + cz * r + cx * w, x + b + cx * r, y, z + cz * r, x + b + cx * r + cz * w, y - 0.22, z + cz * r - cx * w); }
      for (let j = 0; j < 4; j++) for (const o of [0, 1]) { const q = j * 3 + o; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); P.push([g, pick([0x3f8f43, 0x5aa044, 0x2f7a3e])]);
    }
  };
  for (let i = 0; i < 34; i++) palm((i % 2 ? 1 : -1) * (13 + R() * 26), 6 - i * 5.6 - R() * 4, 6 + R() * 4);
  // 遠くの家（木と草ぶき）
  for (const [x, z] of [[-22, -40], [25, -72], [-28, -105], [21, -128]]) {
    P.push([box(6, 2.4, 4.4), 0xa8703f, { p: [x, 1.2, z] }], [new THREE.ConeGeometry(5, 2.8, 4), 0x9a7b46, { p: [x, 3.7, z], r: [0, 0.785, 0], s: [1.05, 1, 0.8] }], [box(1.1, 1.7, 0.1), 0x4a2d1b, { p: [x, 0.85, z + 2.22] }]);
  }
  // スタートとゴール
  P.push([box(W * 2, 0.012, 0.35), 0xfff4dc, { p: [0, 0.022, -1.1] }]);
  const gz = -L - 1.1;
  for (let i = 0; i < 18; i++) for (const r of [0, 1]) P.push([box(W / 9, 0.012, 0.5), (i + r) % 2 ? 0xfff7e6 : RED, { p: [-W + (i + 0.5) * W / 9, 0.024, gz + r * 0.5] }]);
  for (const s of [-1, 1]) P.push([new THREE.CylinderGeometry(0.13, 0.16, 5.4, 8), 0xe2bd6b, { p: [s * (W + 0.2), 2.7, gz] }], [ball(0.24, 8, 6), 0xf2b632, { p: [s * (W + 0.2), 5.5, gz] }]);
  P.push([box(W * 2 + 0.6, 0.8, 0.08), RED, { p: [0, 4.85, gz] }]);
  for (const y of [4.45, 5.25]) P.push([box(W * 2 + 0.6, 0.12, 0.12), 0xf2b632, { p: [0, y, gz] }]);
  for (let i = 0; i < 16; i++) P.push([new THREE.ConeGeometry(0.26, 0.6, 3), [0xf2b632, 0xfff1cf, 0x1f8f7a][i % 3], { p: [-W + 0.35 + i * (W * 2 - 0.7) / 15, 4.12, gz], r: [Math.PI, 0, 0], s: [1, 1, 0.15] }]);
  const stat = new THREE.Mesh(bake(P), mat); stat.matrixAutoUpdate = false; stat.frustumCulled = false; scene.add(stat);

  // 遠い丘と雲（かすみの中の影絵）
  const hills = [];
  for (let i = 0; i < 13; i++) hills.push([ball(1, 12, 6), i % 2 ? 0x8fb08a : 0xa3bd97, { p: [-210 + i * 35, -5, -215 - R() * 30], s: [34 + R() * 22, 16 + R() * 20, 14] }]);
  for (let i = 0; i < 9; i++) { const x = -190 + i * 48 + R() * 20, y = 62 + R() * 45; for (let k = 0; k < 4; k++) hills.push([ball(1, 9, 6), 0xfff8ea, { p: [x + k * 9 - 13, y + (k % 2) * 3, -262], s: [11 + R() * 5, 4 + R() * 3, 3] }]); }
  const far = new THREE.Mesh(bake(hills), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false })); far.renderOrder = -0.8; scene.add(far);

  // 板絵の見物人（ゴールの近くだけ）
  const crowd = tex(256, (g, s) => {
    for (let i = 0; i < 8; i++) {
      const x = (i % 4) * 64 + 32, y = Math.floor(i / 4) * 128;
      g.fillStyle = ['#2b2430', '#45321f', '#7a3b2a', '#29463f'][i % 4]; g.fillRect(x - 13, y + 80, 11, 46); g.fillRect(x + 2, y + 80, 11, 46);
      g.fillStyle = ['#d8302f', '#f4b52e', '#1f8f7a', '#fff1cf', '#2a6fb0', '#f07b2b', '#b8447a', '#6fae4a'][i]; g.beginPath(); g.roundRect ? g.roundRect(x - 17, y + 38, 34, 48, 9) : g.rect(x - 17, y + 38, 34, 48); g.fill();
      g.strokeStyle = '#9a6238'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
      if (i % 3) { g.moveTo(x - 15, y + 46); g.lineTo(x - 26, y + 14); g.moveTo(x + 15, y + 46); g.lineTo(x + 25, y + 16); } else { g.moveTo(x - 17, y + 48); g.lineTo(x - 21, y + 78); g.moveTo(x + 15, y + 46); g.lineTo(x + 25, y + 16); } g.stroke();
      g.fillStyle = '#9a6238'; g.beginPath(); g.arc(x, y + 24, 12, 0, 7); g.fill();
      g.fillStyle = i % 2 ? '#221a18' : '#e9d9a8'; g.beginPath(); g.arc(x, y + 21, 13, Math.PI, 0); g.fill();
    }
  });
  const cv = [], cu = [], ci = [];
  for (let i = 0; i < 56; i++) {
    const s = i % 2 ? 1 : -1, x = s * (W + 1.6 + R() * 2.6), z = -L + 26 - i * 0.72 - R(), k = Math.floor(R() * 8), h = 1.55 + R() * 0.3, w = h / 2, b = cv.length / 3;
    const u = (k % 4) / 4, v = k < 4 ? 0.5 : 0; cv.push(x - w / 2, 0, z, x + w / 2, 0, z, x + w / 2, h, z, x - w / 2, h, z); cu.push(u, v, u + 0.25, v, u + 0.25, v + 0.5, u, v + 0.5); ci.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cv, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); cg.setIndex(ci);
  const people = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: crowd, alphaTest: 0.5 })); scene.add(people);

  const shadowTex = tex(64, (g) => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(50,24,8,.62)'); r.addColorStop(1, 'rgba(50,24,8,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const shadow = (w, l) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), shadowMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.035; return m; };
  return { shadow, update(cam, t) { sky.position.set(cam.position.x, 0, cam.position.z); far.position.z = cam.position.z * 0.9; people.position.y = 0.09 * Math.abs(Math.sin(t * 6)); } };
}
const RED = 0xc9252d;
