// 乾いた草地のまっすぐなコース。動かない物は2つの形（立体と板絵）にまとめ、描画の回数を抑える。
import * as THREE from '../lib/three.module.min.js';
import { loft, bake, box, ball } from './geo.js';
import { mat } from './models.js';
import { TUNING } from './tuning.js';

let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(R() * a.length)];
export const HAZE = 0xddd3bf;

export function buildWorld(scene, tex, lite) {
  const L = TUNING.course.length * TUNING.course.view, W = TUNING.course.trackHalf, LX = TUNING.course.laneX;
  scene.fog = new THREE.Fog(HAZE, 45, 330);
  scene.add(new THREE.HemisphereLight(0xc4d8ec, 0x8a6a42, 1.5));
  const sun = new THREE.DirectionalLight(0xffe6bf, 2.9); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 512 : 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -4; sc.right = sc.top = 4; sc.near = 1; sc.far = 24; sun.shadow.bias = -0.002; sun.shadow.radius = 2;
  scene.add(sun, sun.target);

  // 空
  const dome = new THREE.SphereGeometry(400, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.53), dp = dome.attributes.position, du = dome.attributes.uv;
  for (let i = 0; i < dp.count; i++) { du.setX(i, du.getX(i) * 2); du.setY(i, Math.max(0.004, Math.min(0.996, Math.asin(dp.getY(i) / 400) / 1.15))); }
  tex.sky.wrapS = THREE.RepeatWrapping;
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ map: tex.sky, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);

  const uni = { time: { value: 0 }, cheer: { value: 0.3 }, mud: { value: 0 }, teams: { value: new THREE.Vector4() } };
  // 地面：土の道と枯れ草を1枚の中で混ぜる
  for (const t of [tex.dirt, tex.grass]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = lite ? 4 : 8; }
  const gm = new THREE.MeshLambertMaterial({ map: tex.dirt, depthWrite: false });
  gm.onBeforeCompile = (s) => {
    s.uniforms.grassMap = { value: tex.grass }; s.uniforms.skyMap = { value: tex.sky }; s.uniforms.mud = uni.mud; s.uniforms.time = uni.time; s.uniforms.teams = uni.teams;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform sampler2D grassMap,skyMap; uniform float mud,time; uniform vec4 teams;').replace('#include <map_fragment>', `
      vec3 dirt=texture2D(map,vW*.135).rgb; vec3 big=texture2D(map,vW.yx*.017).rgb; vec3 gr=texture2D(grassMap,vW*.33).rgb;
      float edge=abs(vW.x)-${(W + 0.15).toFixed(2)}+(big.g-.3)*4.+(dirt.g-.3)*1.6;
      float ax=abs(abs(vW.x)-${LX.toFixed(2)}); float rut=smoothstep(.34,.0,abs(ax-.95))*.16+smoothstep(.16,.0,abs(ax-.3))*.14;
      dirt*=(.62+big.g*1.25)*(1.-rut); gr*=.72+big.g*1.1;
      float side=smoothstep(-.35,.55,edge), pool=0., foam=0., wake=0., wakeX=0., wakeD=0.; gr*=mix(vec3(1.),vec3(.62,1.12,.42),mud);
      if(mud>.5){ // 水を張った田：盛り上がった泥と、水のたまった所
        vec3 soft=texture2D(map,vW*.075+.21,2.5).rgb; pool=smoothstep(.60,.44,soft.r*.62+dirt.r*.22+big.g*.35-smoothstep(.5,.0,abs(ax-.95))*.07); side=smoothstep(-.1,.12,abs(vW.x)-${(W + 0.12).toFixed(2)});
        dirt=mix(vec3(.20,.118,.064)*(.4+dirt.r*2.3),vec3(.15,.092,.05)*(.75+soft.r*.9),pool);
        for(int i=0;i<2;i++){ // 走った跡：泡立った泥水と、広がる波
          vec2 c=i==0?teams.xy:teams.zw; float back=vW.y-c.y, dx=abs(vW.x-c.x), life=smoothstep(-1.4,.2,back)*smoothstep(17.,1.,back);
          float wide=1.15+back*.13; float f=life*smoothstep(wide+.35,wide-.45,dx)*smoothstep(.62,.25,soft.r*.5+dirt.r+back*.022+(1.-life)*.3);
          foam=max(foam,f); float w=life*smoothstep(1.4,.0,abs(dx-wide-.4)); if(w>wake){ wake=w; wakeX=c.x; wakeD=dx-back*.13; }
        }
        dirt=mix(dirt,vec3(.44,.31,.20)*(.55+dirt.r*2.2),foam*.75);
      }
      diffuseColor.rgb*=mix(dirt*1.05,gr*1.15,side);`).replace('#include <opaque_fragment>', `
      if(mud>.5){
        vec3 v=vec3(vW.x,0.,vW.y)-cameraPosition; float dist=length(v); v/=dist; float calm=1./(1.+dist*.05);
        vec2 q=vW*1.7+vec2(sin(vW.y*.9+time*.7),sin(vW.x*1.1-time*.6))*1.3; // 重なり合う波
        vec2 r=(vec2(cos(q.x*1.3+q.y*.6+time*2.1),cos(q.y*1.7-q.x*.5-time*1.8))+.6*vec2(cos(q.x*3.1-q.y*2.2-time*3.3),cos(q.y*3.7+q.x*1.9+time*2.9)))*.045*calm;
        r+=(texture2D(map,vW*.21+vec2(time*.02,-time*.016),1.).rg-texture2D(map,vW*.19-vec2(time*.018,time*.022)+.37,1.).rg)*.5*calm;
        r+=vec2(sign(vW.x-wakeX)*1.,.5)*wake*.10*sin(wakeD*9.-time*16.);
        vec3 n=normalize(vec3(r.x,1.,r.y)), R=reflect(v,n); R.y=abs(R.y)+.001;
        vec3 sk=textureLod(skyMap,vec2(atan(R.z,-R.x)*.31831,clamp(asin(clamp(R.y,0.,1.))/1.15,.004,.996)),1.).rgb;
        float hit=(${(W + 1.3).toFixed(2)}-sign(R.x)*vW.x)/max(.001,abs(R.x)), hy=hit*R.y, hz=vW.y+hit*R.z; // 岸の人垣と林の映り込み
        float who=floor(hz*1.6), rn=fract(sin(who*12.99+sign(R.x)*4.)*43758.5); vec3 folk=mix(vec3(.05,.045,.05),mix(vec3(.42,.07,.05),mix(vec3(.05,.22,.24),vec3(.5,.42,.32),step(.6,rn)),step(.3,rn)),smoothstep(.75,.95,hy));
        folk=mix(vec3(.06,.12,.025),folk,step(.22,rn)*smoothstep(.0,.3,hy));
        sk=mix(folk,sk,max(smoothstep(1.55,1.95,hy),smoothstep(60.,110.,hit))); sk=mix(vec3(.09,.12,.06),sk,smoothstep(.015,.075,R.y));
        float fr=.10+.86*pow(1.-max(0.,dot(-v,n)),2.1);
        outgoingLight=mix(outgoingLight,sk*vec3(.95,.84,.70)*(.4+.6*min(1.,outgoingLight.r*12.)),fr*(1.-side)*mix(.10,.95,pool)*(1.-foam*.85));
      }
      #include <opaque_fragment>`);
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), gm); ground.rotation.x = -Math.PI / 2; ground.renderOrder = -0.5; ground.receiveShadow = true; ground.frustumCulled = false; scene.add(ground);

  // ---- 板絵（1枚の画像から切り出す）。bob は人の跳ねる動き ----
  const cp = [], cu = [], cc = [], cb = [], cn = [], ci = []; const col = new THREE.Color();
  const quad = (pts, uv, tint = 1, bob = [0, 0], ctr = null) => { // pts: 左下,右下,右上,左上
    const b = cp.length / 3; pts.forEach((p, i) => { cp.push(...p); cu.push(...uv[i]); col.setScalar(tint); cc.push(col.r, col.g, col.b); cb.push(bob[0], bob[1]); ctr ? cn.push(ctr[0], ctr[1], p[0] - ctr[0]) : cn.push(0, 0, 0); }); ci.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const cell = (x, y, w, h, m = 1) => { const a = (x + m) / 1024, b = 1 - (y + h - m) / 1024, c = (x + w - m) / 1024, d = 1 - (y + m) / 1024; return [[a, b], [c, b], [c, d], [a, d]]; };
  const flat = (x, z, w, h, uv, tint, bob) => quad([[x - w / 2, 0, z], [x + w / 2, 0, z], [x + w / 2, h, z], [x - w / 2, h, z]], uv, tint, bob, [x, z]);
  const flip = (u) => [u[1], u[0], u[3], u[2]];
  // 人垣：柵のすぐ外に並ぶ。近くを流れる物が多いほど速く感じる
  for (let z = 12; z > -L - 26; z -= 0.62) for (const s of [-1, 1]) {
    const near = z < -L + 30, k = 0.62 + 0.38 * Math.sin(z * 0.11 + s) ** 2; if (R() > (near ? 1 : k)) continue;
    for (let row = 0; row < (near ? 3 : R() < 0.5 ? 2 : 1); row++) {
      const i = Math.floor(R() * 16), h = 2.12 * (0.9 + R() * 0.13), u = cell((i % 8) * 128, (i >> 3) * 256, 128, 256);
      flat(s * (W + 1.15 + row * 0.85 + R() * 0.5), z + R() * 0.4, h / 2, h, R() < 0.5 ? u : flip(u), 0.95 - row * 0.12 + R() * 0.12, [0.5 + R() * 0.5, R() * 6.3]);
    }
  }
  // 草むら
  for (let i = 0; i < (lite ? 700 : 1100); i++) {
    const s = R() < 0.5 ? -1 : 1, d = R() ** 2.2, x = s * (W + 0.35 + d * 34), z = 18 - R() * (L + 70), h = 0.35 + R() * 0.55 + d * 0.5;
    flat(x, z, h * (1.1 + R() * 0.5), h, cell(512 + Math.floor(R() * 4) * 128, 512, 128, 128, 2), 0.72 + R() * 0.35);
  }
  const P = [];
  // やし
  const fr = [0, 512, 512, 128];
  const palm = (x, z, h) => {
    const b = (R() - 0.5) * 2.6, trunk = []; for (let i = 0; i <= 9; i++) { const u = i / 9; trunk.push([x + b * u * u, h * u, z, 0.2 - 0.08 * u + (i ? 0 : 0.08)]); }
    P.push([loft(trunk, 7), (px, y) => (Math.floor(y * 5) % 2 ? 0x75624c : 0x857259)]);
    for (let k = 0; k < 15; k++) {
      const a = k * 2.4 + R() * 0.3, l = 2.9 + R() * 0.9, cx = Math.cos(a), cz = Math.sin(a), lift = 1.25 - 1.5 * (k / 15), w = 0.62, tint = 0.72 + 0.4 * (1 - k / 15) + R() * 0.1, X = x + b;
      const at = (u) => { const r = l * u * (1 - 0.12 * u); return [r, h + lift * l * 0.42 * u - (1.0 + 0.5 * (k / 15)) * u * u * l * 0.52]; };
      for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { // 中央の軸で山折りにする
        const [r0, y0] = at(j / 4), [r1, y1] = at((j + 1) / 4), u0 = (fr[0] + 4 + j * 126) / 1024, u1 = u0 + 126 / 1024, vm = 1 - (fr[1] + 64) / 1024, ve = 1 - (fr[1] + (s > 0 ? 126 : 2)) / 1024;
        quad([[X + cx * r0, y0, z + cz * r0], [X + cx * r1, y1, z + cz * r1], [X + cx * r1 - cz * w * s, y1 - 0.24, z + cz * r1 + cx * w * s], [X + cx * r0 - cz * w * s, y0 - 0.24, z + cz * r0 + cx * w * s]], [[u0, vm], [u1, vm], [u1, ve], [u0, ve]], tint * (s > 0 ? 1 : 0.86));
      }
    }
  };
  for (let i = 0; i < 40; i++) palm((i % 2 ? 1 : -1) * (12 + R() * 30), 8 - i * (L + 30) / 40 - R() * 4, 6.5 + R() * 4.5);
  // かわら屋根の家
  for (const [x, z] of [[-19, -46], [23, -88], [-25, -140], [20, -186], [-17, -226], [19, -14]]) {
    const w = 4, d = 3, h = 2.5, e = 0.9, top = 4.6, wall = cell(0, 832, 256, 192), side = cell(0, 832, 90, 192), roof = cell(256, 832, 256, 192);
    quad([[x - w, 0, z + d], [x + w, 0, z + d], [x + w, h, z + d], [x - w, h, z + d]], wall, 0.95);
    for (const s of [-1, 1]) quad([[x + s * w, 0, z + d], [x + s * w, 0, z - d], [x + s * w, h, z - d], [x + s * w, h, z + d]], side, s < 0 ? 0.9 : 0.6);
    quad([[x - w - e, h - 0.25, z + d + e], [x + w + e, h - 0.25, z + d + e], [x + w * 0.5, top, z], [x - w * 0.5, top, z]], roof, 1);
    for (const s of [-1, 1]) quad([[x + s * (w + e), h - 0.25, z + d + e], [x + s * (w + e), h - 0.25, z - d - e], [x + s * w * 0.5, top, z], [x + s * w * 0.5, top, z]], roof, s < 0 ? 0.9 : 0.62);
  }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); cg.setAttribute('bob', new THREE.Float32BufferAttribute(cb, 2)); cg.setAttribute('ctr', new THREE.Float32BufferAttribute(cn, 3)); cg.setIndex(ci); // ctr: 中心と横のずれ。人と草は常にカメラのほうを向く
  tex.atlas.wrapS = THREE.RepeatWrapping; tex.atlas.anisotropy = 2;
  const cut = (o) => new THREE.MeshBasicMaterial({ map: tex.atlas, alphaTest: 0.42, side: THREE.DoubleSide, ...o });
  const cm = cut({ vertexColors: true });
  cm.onBeforeCompile = (s) => { s.uniforms.time = uni.time; s.uniforms.cheer = uni.cheer; s.uniforms.mud = uni.mud; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 bob; attribute vec3 ctr; uniform float time,cheer,mud;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif(ctr.z!=0.){ if(bob.x==0.) vColor.rgb*=mix(vec3(1.),vec3(.66,1.18,.42),mud); vec2 f=normalize(cameraPosition.xz-ctr.xy); transformed.xz=ctr.xy+vec2(f.y,-f.x)*ctr.z; } transformed.y+=bob.x*cheer*.34*abs(sin(time*(5.+bob.x*3.)+bob.y));'); };
  const cards = new THREE.Mesh(cg, cm); cards.frustumCulled = false; cards.matrixAutoUpdate = false; scene.add(cards);

  // 遠い林
  const ring = new THREE.CylinderGeometry(250, 250, 30, 40, 1, true), ru = ring.attributes.uv; for (let i = 0; i < ru.count; i++) ru.setXY(i, ru.getX(i) * 10, ru.getY(i) > 0.5 ? 1 - 642 / 1024 : 1 - 830 / 1024);
  const wood = new THREE.Mesh(ring, cut({ side: THREE.BackSide })); wood.position.y = 11; wood.frustumCulled = false; scene.add(wood);

  // ---- 立体 ----
  const bam = (x, y, z) => (((z * 1.3 + y * 2.1) % 1 + 1) % 1 < 0.1 ? 0x7d6a40 : 0xb59c63);
  for (const s of [-1, 1]) {
    const x = s * (W + 0.6);
    for (let z = 16; z > -L - 28; z -= 2.6) P.push([new THREE.CylinderGeometry(0.035, 0.045, 1.0, 6), bam, { p: [x, 0.5, z], r: [(R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.12] }]);
    for (const y of [0.5, 0.86]) for (let z = 16; z > -L - 28; z -= 5.2) P.push([loft([[x + (R() - 0.5) * 0.05, y + (R() - 0.5) * 0.06, z, 0.026], [x, y, z - 2.6, 0.026], [x + (R() - 0.5) * 0.05, y + (R() - 0.5) * 0.06, z - 5.3, 0.024]], 5), bam]);
    let k = 0;
    for (let z = 6; z > -L - 20; z -= 14.5) { // 風にしなるのぼり
      const X = s * (W + 0.95), a = [0x9f2a2a, 0xc8902c, 0x2c6d63, 0xb85a26, 0x33587f][(k++ + (s > 0 ? 2 : 0)) % 5];
      P.push([loft([[X, 0, z, 0.045], [X, 3.4, z, 0.032], [X - s * 0.3, 4.9, z, 0.02], [X - s * 0.85, 5.4, z, 0.008]], 6), bam]);
      const g = new THREE.PlaneGeometry(0.6, 3.9, 3, 14), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const v = (q.getY(i) + 1.95) / 3.9, u = q.getX(i); q.setX(i, u * (0.4 + 0.6 * v) + 0.1 * Math.sin(v * 7)); q.setZ(i, 0.12 * Math.sin(v * 9 + u * 5)); }
      g.computeVertexNormals(); P.push([g, a, { p: [X - s * 0.36, 3.0, z] }]);
    }
  }
  const chalk = [[box(W * 2, 0.008, 0.22), 0xe4dccb, { p: [0, 0.012, -1.95] }]], paddy = []; // 草地だけの物と、泥田だけの物
  // 2つのレーンの境：草地は石灰の線、泥田は竹
  chalk.push([box(0.12, 0.008, L + 14), 0xe4dccb, { p: [0, 0.012, -L / 2 - 1] }]);
  const gz = -L - 1.95;
  chalk.push([box(W * 2, 0.008, 0.45), 0xe9e2d2, { p: [0, 0.012, gz] }]);
  for (const s of [-1, 1]) P.push([new THREE.CylinderGeometry(0.1, 0.13, 5.2, 10), bam, { p: [s * (W + 0.25), 2.6, gz] }]);
  P.push([box(W * 2 + 0.9, 0.95, 0.05), 0x9f2a2a, { p: [0, 4.6, gz] }]); for (const y of [4.12, 5.08]) P.push([loft([[-W - 0.7, y, gz, 0.05], [0, y - 0.03, gz, 0.05], [W + 0.7, y, gz, 0.05]], 7), bam]);
  for (let i = 0; i < 22; i++) { const g = new THREE.BufferGeometry(), x = -W + 0.2 + i * (W * 2 - 0.4) / 21; g.setAttribute('position', new THREE.Float32BufferAttribute([x - 0.17, 4.05, gz, x + 0.17, 4.05, gz, x, 3.6, gz + 0.06], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); P.push([g, [0xc8902c, 0xe9e2d2, 0x2c6d63][i % 3]]); }
  for (const s of [-1, 1]) { // 田のあぜ
    const pts = []; for (let z = 18; z > -L - 30; z -= 0.9) pts.push([s * (W + 0.3 + (R() - 0.5) * 0.12), 0.0, z, 0.26 + R() * 0.09, 0.07 + R() * 0.07]);
    paddy.push([loft(pts, 8), (x, y, z) => (Math.sin(z * 3.1) + Math.sin(z * 7.7 + x * 9) > 0.7 ? 0x4e4a26 : 0x4a3322)]);
  }
  for (let z = -1; z > -L - 1; z -= 5.4) paddy.push([loft([[0, 0.16, z, 0.03], [0.02, 0.18, z - 2.6, 0.03], [0, 0.16, z - 5.3, 0.027]], 6), bam], [new THREE.CylinderGeometry(0.03, 0.035, 0.45, 6), bam, { p: [0.05, 0.12, z] }]);
  paddy.push([loft([[-W, 0.05, -1.95, 0.035], [0, 0.05, -1.95, 0.04], [W, 0.05, -1.95, 0.035]], 6), bam]);
  const [, chalkM, paddyM] = [P, chalk, paddy].map((p) => { const m = new THREE.Mesh(bake(p), mat); m.matrixAutoUpdate = false; m.frustumCulled = false; scene.add(m); return m; });
  const setStage = (s) => { const mud = s === 'mud'; uni.mud.value = mud ? 1 : 0; gm.depthWrite = mud; chalkM.visible = !mud; paddyM.visible = mud; }; // 泥田では地面に奥行きを持たせ、足を沈める
  setStage('grass');

  const sg = document.createElement('canvas'); sg.width = sg.height = 64; { const g = sg.getContext('2d'), q = g.createRadialGradient(32, 32, 3, 32, 32, 31); q.addColorStop(0, 'rgba(30,18,10,.62)'); q.addColorStop(1, 'rgba(30,18,10,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const blobMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sg), transparent: true, depthWrite: false }), blob = (w, l) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), blobMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; return m; };
  return {
    sun, uni, blob, setStage,
    update(cam, t, x, z, cheer) {
      sky.position.set(cam.position.x, -2, cam.position.z); wood.position.x = cam.position.x; wood.position.z = cam.position.z; ground.position.z = z - 150;
      sun.position.set(x - 5.5, 8.5, z + 3.6); sun.target.position.set(x, 0, z + 0.3); uni.time.value = t; uni.cheer.value += (cheer - uni.cheer.value) * 0.05;
    },
  };
}
