// 砂ぼこりと土のかけら。動きは描画側で計算し、出した時だけ書き込む。
import * as THREE from '../lib/three.module.min.js';

export function makeDust(max) {
  const pos = new Float32Array(max * 3), vel = new Float32Array(max * 3), info = new Float32Array(max * 4).fill(-99), g = new THREE.BufferGeometry();
  const A = (n, a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
  const ap = A('position', pos, 3), av = A('vel', vel, 3), ai = A('info', info, 4); // info: 生まれた時刻, 寿命, 大きさ, 種類(0ほこり 1土)
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 600 }, cap: { value: 160 } },
    vertexShader: `attribute vec3 vel; attribute vec4 info; uniform float t,k,cap; varying float a; varying float kind;
      void main(){ float T=t-info.x, u=T/info.y; kind=info.w;
        if(u<0.||u>1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; a=0.; return; }
        vec3 p = kind>.5 ? position+vel*T-vec3(0.,5.5*T*T,0.) : position+vel*(1.-exp(-3.2*T))/3.2+vec3(0.,.35*T,0.);
        if(kind>.5&&p.y<0.) p.y=.02;
        vec4 e=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*e;
        gl_PointSize=min(cap, info.z*(kind>.5?1.:.45+1.35*u)*k/-e.z);
        a = kind>.5 ? 1.-u*u*u : .9*(1.-u)*(1.-.5*u)*min(1.,u*9.); }`,
    fragmentShader: `varying float a; varying float kind;
      void main(){ vec2 q=gl_PointCoord-.5; float d=dot(q,q)*4.; if(d>1.) discard;
        gl_FragColor = kind>.5 ? vec4(.17,.065,.022,a) : vec4(mix(vec3(.92,.70,.44),vec3(.74,.46,.24),d),a*(1.-d));
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5;
  let i = 0;
  return {
    pts, u: m.uniforms, drift: 0,
    add(x, y, z, vx, vy, vz, life, size, kind) {
      const a = i * 3, b = i * 4;
      pos[a] = x; pos[a + 1] = y; pos[a + 2] = z; vel[a] = vx; vel[a + 1] = vy; vel[a + 2] = vz;
      info[b] = m.uniforms.t.value; info[b + 1] = life; info[b + 2] = size; info[b + 3] = kind;
      i = (i + 1) % max; ap.needsUpdate = av.needsUpdate = ai.needsUpdate = true;
    },
    // side: -1 左へ / +1 右へ飛ぶ扇形
    fan(x, z, side, power, n) {
      const r = Math.random;
      for (let k = 0; k < n; k++) {
        const clod = k % 3 === 0, s = 0.5 + r() * 0.8;
        this.add(x + side * r() * 0.2, 0.08, z + (r() - 0.5) * 0.7, side * power * s * (clod ? 1.1 : 1.5), power * (clod ? 0.9 + r() * 0.8 : 0.25 + r() * 0.5), this.drift + (r() - 0.6) * power, clod ? 0.75 : 0.6 + r() * 0.45, clod ? 0.07 + r() * 0.07 : 0.5 + 0.34 * power * (0.4 + r()), clod ? 1 : 0);
      }
    },
  };
}
