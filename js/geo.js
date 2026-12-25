// 形づくりの道具。部品を1つの形に焼き込み、描画の回数を減らす。
import * as THREE from '../lib/three.module.min.js';
const V = THREE.Vector3;

// 点 [x,y,z, 横の太さ, 縦の太さ] をつないだ、なめらかな筒。arc を渡すと上側だけの布になる
export function loft(pts, seg = 10, arc = null) {
  const pos = [], idx = [], P = pts.map((p) => new V(p[0], p[1], p[2]));
  const full = !arc, cols = full ? seg : seg + 1;
  P.forEach((p, i) => {
    const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
    const ref = Math.abs(t.y) > 0.8 ? new V(0, 0, 1) : new V(0, 1, 0);
    const s = t.clone().cross(ref).normalize(), u = s.clone().cross(t).normalize();
    for (let j = 0; j < cols; j++) {
      const a = full ? j / seg * Math.PI * 2 : arc[0] + (arc[1] - arc[0]) * j / seg;
      const q = p.clone().addScaledVector(s, Math.cos(a) * pts[i][3]).addScaledVector(u, Math.sin(a) * (pts[i][4] ?? pts[i][3]));
      pos.push(q.x, q.y, q.z);
    }
  });
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < (full ? cols : cols - 1); j++) {
    const a = i * cols + j, b = i * cols + (j + 1) % cols, c = a + cols, d = b + cols;
    idx.push(a, b, c, b, d, c);
  }
  if (full) for (const [r, flip] of [[0, 1], [P.length - 1, 0]]) {
    const c = pos.length / 3; pos.push(P[r].x, P[r].y, P[r].z);
    for (let j = 0; j < cols; j++) { const a = r * cols + j, b = r * cols + (j + 1) % cols; flip ? idx.push(c, b, a) : idx.push(c, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const tmp = new THREE.Color();
// parts: [形, 色（数値 または (x,y,z)=>数値）, {p,r,s}]
export function bake(parts) {
  const pos = [], nor = [], col = [], idx = [];
  for (const [g, c, o = {}] of parts) {
    const m = new THREE.Matrix4().compose(new V(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), new V(...(o.s || [1, 1, 1])));
    const h = g.clone().applyMatrix4(m), base = pos.length / 3, a = h.attributes.position, n = h.attributes.normal;
    for (let i = 0; i < a.count; i++) {
      pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i));
      tmp.set(typeof c === 'function' ? c(a.getX(i), a.getY(i), a.getZ(i)) : c); col.push(tmp.r, tmp.g, tmp.b);
    }
    if (h.index) for (const i of h.index.array) idx.push(base + i); else for (let i = 0; i < a.count; i++) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx); out.computeBoundingSphere();
  return out;
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const ball = (r, a = 10, b = 8) => new THREE.SphereGeometry(r, a, b);
