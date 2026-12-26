// 砂ぼこりと土のかけら。動きは描画側で計算し、出した時だけ書き込む。
import * as THREE from '../lib/three.module.min.js';
import { hill, BEND } from './bend.js';

// もやもやした綿の絵
function puff() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, d = Math.random() * 17, x = 32 + Math.cos(a) * d, y = 32 + Math.sin(a) * d, r = 7 + Math.random() * 9, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  return new THREE.CanvasTexture(c);
}
// 泥しぶきの束：細かい粒がまとまって飛ぶ
function spray() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff';
  for (let i = 0; i < 190; i++) { const a = Math.random() * 6.3, d = Math.random() ** 0.8 * 58, r = (0.8 + Math.random() ** 3 * 5) * (1.15 - d / 75); g.globalAlpha = 0.5 + Math.random() * 0.5; g.beginPath(); g.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r * 1.7, r, a, 0, 6.3); g.fill(); }
  const q = g.createRadialGradient(64, 64, 0, 64, 64, 40); q.addColorStop(0, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
// 速さの筋：空中の細かな砂。世界に止まっていて、こちらが追い抜く
export function makeStreaks(n) {
  const p = new Float32Array(n * 6), at = new Float32Array(n * 3).map((_, i) => (i % 3 === 0 ? (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 3.4) : i % 3 === 1 ? 0.15 + Math.random() * 2.9 : -Math.random() * 26)), g = new THREE.BufferGeometry();
  const b = new THREE.BufferAttribute(p, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', b);
  const m = new THREE.LineBasicMaterial({ color: 0xfff3da, transparent: true, opacity: 0, depthWrite: false, fog: false }), o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 6;
  return { o, update(x, z, v, k) {
    m.opacity = k; o.visible = k > 0.01; if (!o.visible) return;
    for (let i = 0; i < n; i++) { const a = i * 3, d = i * 6; if (at[a + 2] > z || at[a + 2] < z - 40) at[a + 2] = z - 14 - Math.random() * 14; p[d] = p[d + 3] = x + at[a]; p[d + 1] = p[d + 4] = at[a + 1]; p[d + 2] = at[a + 2]; p[d + 5] = at[a + 2] + v * 0.05; }
    b.needsUpdate = true;
  } };
}
export function makeDust(max) {
  const pos = new Float32Array(max * 3), vel = new Float32Array(max * 3), info = new Float32Array(max * 4).fill(-99), g = new THREE.BufferGeometry();
  const A = (n, a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
  const ap = A('position', pos, 3), av = A('vel', vel, 3), ai = A('info', info, 4); // info: 生まれた時刻, 寿命, 大きさ, 種類(0ほこり 1土)
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 600 }, cap: { value: 160 }, puff: { value: puff() }, mud: { value: 0 }, uHill: hill, tint: { value: new THREE.Color(1, 1, 1) }, spray: { value: spray() } },
    vertexShader: `${BEND} attribute vec3 vel; attribute vec4 info; uniform float t,k,cap,mud; varying float a; varying float kind; varying vec2 rot; varying vec2 st;
      void main(){ float h=info.x*37.+position.x*11.; rot=vec2(cos(h),sin(h)); float T=t-info.x, u=T/info.y; kind=info.w;
        if(u<0.||u>1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; a=0.; return; }
        vec3 p = kind>.5 ? position+vel*T-vec3(0.,5.5*T*T,0.) : position+vel*(1.-exp(-3.2*T))/3.2+vec3(0.,.35*T,0.);
        float gone=1.; if(kind>.5&&p.y<0.){ p.y=.02; gone=1.-mud; }
        p.y+=hillY(p.z); vec4 e=modelViewMatrix*vec4(p,1.); vec2 sv=(modelViewMatrix*vec4(vel-vec3(0.,11.*T,0.),0.)).xy; float sl=length(sv); st=sl>.01?sv/sl:vec2(0.,1.); gl_Position=projectionMatrix*e;
        gl_PointSize=min(cap, info.z*(kind>.5?1.:.45+1.35*u)*k/-e.z);
        a = kind>.5 ? (1.-u*u*u)*gone : 1.35*(1.-u)*(1.-.4*u)*min(1.,u*9.); }`,
    fragmentShader: `varying float a; varying float kind; varying vec2 rot; varying vec2 st; uniform sampler2D puff,spray; uniform float mud; uniform vec3 tint;
      void main(){ vec2 q=gl_PointCoord-.5; if(kind>.5&&mud>.5){ // 飛ぶ向きに伸びた、いびつな泥の粒
          vec2 w=vec2(dot(q,vec2(st.x,-st.y)),dot(q,vec2(st.y,st.x))); w.y*=1.9+w.x*1.6+.22*sin(w.x*11.+rot.x*6.); float e=dot(w,w)*4.; if(e>1.) discard;
          gl_FragColor=vec4(mix(vec3(.085,.046,.024),vec3(.23,.145,.085),smoothstep(.12,-.22,q.y+q.x*.4)),a*smoothstep(1.,.7,e)); gl_FragColor.rgb*=tint;
          #include <colorspace_fragment>
          return; }
        float d=dot(q,q)*4.; if(d>1.) discard;
        vec2 pq=vec2(q.x*rot.x-q.y*rot.y,q.x*rot.y+q.y*rot.x)+.5; float c=mud>.5?texture2D(spray,pq).a:texture2D(puff,pq).a;
        gl_FragColor = kind>.5 ? vec4(.12,.05,.02,a)
          : vec4(mix(mix(vec3(.66,.47,.30),vec3(.40,.245,.135),gl_PointCoord.y),mix(vec3(.44,.32,.215),vec3(.19,.118,.066),gl_PointCoord.y),mud),a*c*(1.+.5*mud)); gl_FragColor.rgb*=tint;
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
    fan(x, z, side, power, n, drift = this.drift) {
      const r = Math.random;
      if (m.uniforms.mud.value) { // 泥しぶき：粒を多く、高く
        for (let k = 0; k < n * 3; k++) {
          const drop = k % 2 !== 0, s = 0.4 + r() * 0.9;
          this.add(x + side * r() * 0.25, 0.05, z + (r() - 0.5) * 0.8, side * power * s * (drop ? 1.25 : 1.7), power * (drop ? 0.8 + r() * 1.3 : 0.9 + r() * 1.3), drift + (r() - 0.55) * power, drop ? 0.95 : 0.4 + r() * 0.3, drop ? 0.03 + r() ** 3 * 0.13 : 0.3 + 0.26 * power * (0.5 + r()), drop ? 1 : 0);
        }
        return;
      }
      for (let k = 0; k < n; k++) {
        const clod = k % 3 === 0, s = 0.5 + r() * 0.8;
        this.add(x + side * r() * 0.2, 0.08, z + (r() - 0.5) * 0.7, side * power * s * (clod ? 1.1 : 1.5), power * (clod ? 0.9 + r() * 0.8 : 0.25 + r() * 0.5), drift + (r() - 0.6) * power, clod ? 0.75 : 0.7 + r() * 0.55, clod ? 0.03 + r() * 0.05 : 0.6 + 0.42 * power * (0.4 + r()), clod ? 1 : 0);
      }
    },
  };
}
