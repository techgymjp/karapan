// 音はすべてここで合成する。prepare() で全部の波形を作り終えてから「はじめる」を押せるようにする。
const AC = window.AudioContext || window.webkitAudioContext;
let ctx = null, master = null, wind = null, windLP = null, crowd = null;
const buf = {};

const noise = () => Math.random() * 2 - 1;

// 22.05kHz で作り、弱い端末でも準備がすぐ終わるようにする
function make(sec, fn) {
  const sr = 22050, n = Math.floor(sec * sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
  fn(d, sr, n);
  const f = Math.min(n, Math.floor(sr * 0.008));
  for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f;
  return b;
}

// ひづめ：低い胴鳴りと、土をける短い音。スマホの小さなスピーカーでも聞こえるよう中音を入れる
const hoof = (freq, len, dirt) => make(len, (d, sr, n) => {
  let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += 2 * Math.PI * freq * (0.55 + 0.75 * Math.exp(-t * 38)) / sr;
    lp += (noise() - lp) * 0.4;
    const body = Math.sin(ph) + 0.45 * Math.sin(ph * 2.02) + 0.2 * Math.sin(ph * 3.1);
    d[i] = Math.tanh(1.5 * body * Math.exp(-t * 19 / (len * 4))) * 0.62 + lp * dirt * Math.exp(-t * 42);
  }
});

// 呼び声：言葉ではなく、上がる調子だけ
const call = (f0) => make(0.42, (d, sr, n) => {
  let ph = 0;
  const F = [[620, 130, 1], [1150, 160, 0.6], [2700, 260, 0.2]];
  for (let i = 0; i < n; i++) {
    const t = i / sr, u = t / 0.42;
    const f = f0 * (1 + 0.42 * Math.sin(Math.min(1, u * 1.35) * Math.PI / 2)) * (1 + 0.012 * Math.sin(t * 38));
    ph += 2 * Math.PI * f / sr;
    let s = 0;
    for (let h = 1; h <= 12; h++) {
      const hf = h * f; let g = 0;
      for (const [c, w, a] of F) g += a / (1 + ((hf - c) / w) ** 2);
      s += Math.sin(ph * h) * g / Math.sqrt(h);
    }
    d[i] = s * 0.3 * Math.min(1, t * 28) * Math.min(1, (1 - u) * 4);
  }
});

const metal = (f, len) => make(len, (d, sr, n) => {
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    d[i] = 0.4 * (Math.sin(6.2832 * f * t) * Math.exp(-t * 3.2) + 0.5 * Math.sin(6.2832 * f * 2.76 * t) * Math.exp(-t * 7)
      + 0.25 * Math.sin(6.2832 * f * 5.4 * t) * Math.exp(-t * 14) + 0.5 * Math.sin(6.2832 * f * 1.006 * t) * Math.exp(-t * 3));
  }
});

const snort = (len, tone) => make(len, (d, sr, n) => {
  let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, x = noise();
    a += (x - a) * Math.min(0.9, tone * 1.7); b += (a - b) * 0.1;
    d[i] = (a - b) * 1.5 * Math.sin(Math.PI * Math.min(1, u * 3) / 2) * (1 - u) ** 1.6 * (0.7 + 0.3 * Math.sin(i / sr * 6.28 * 34));
  }
});

const moo = () => make(0.95, (d, sr, n) => {
  let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, f = 118 + 34 * Math.sin(u * Math.PI);
    ph += f / sr; const saw = 2 * (ph % 1) - 1;
    lp += (saw - lp) * (0.1 + 0.16 * Math.sin(u * Math.PI));
    d[i] = lp * 1.1 * Math.sin(Math.PI * u) ** 0.7;
  }
});

const SCALE = [294, 330, 349, 440, 494, 587, 659, 698, 880];

const JOBS = [
  () => { buf.hoof0 = hoof(215, 0.17, 0.5); buf.hoof1 = hoof(158, 0.19, 0.4); },
  () => { buf.thick = hoof(118, 0.34, 0.95); },
  () => { buf.boom = hoof(82, 0.75, 1.3); buf.drum = hoof(140, 0.42, 0.2); },
  () => { buf.call0 = call(330); }, () => { buf.call1 = call(262); },
  () => { buf.snort = snort(0.34, 0.5); buf.sigh = snort(0.75, 0.22); buf.moo = moo(); },
  ...SCALE.map((f, i) => () => { buf['m' + i] = metal(f, 0.9); }),
  () => { buf.gong = metal(147, 1.6); },
  () => { // 人々のざわめき：声の高さの雑音を、ばらばらに揺らして重ねる
    buf.crowd = make(3, (d, sr, n) => {
      const V = Array.from({ length: 7 }, (_, k) => ({ f: 380 + k * 210, a: 0, b: 0, w: 1 + (k * 7) % 5, p: k * 1.7 }));
      for (let i = 0; i < n; i++) { const x = noise(); let s = 0; for (const v of V) { const w = 2 * Math.sin(Math.PI * v.f / sr); v.a += w * v.b; v.b += w * (x - v.a - 0.16 * v.b); s += v.b * (0.6 + 0.4 * Math.sin(6.2832 * v.w * i / n + v.p)); } d[i] = s * 0.16; }
    });
  },
  () => { // 泥水をはねる音：こもった水音と、小さな泡
    buf.splash = make(0.3, (d, sr, n) => {
      let a = 0, b = 0, ph = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, u = i / n, k = 0.5 - 0.36 * u; a += (noise() - a) * k; b += (a - b) * 0.08;
        ph += 6.2832 * (260 + 900 * u + 120 * Math.sin(t * 160)) / sr;
        d[i] = (a - b) * 1.5 * Math.min(1, t * 160) * (1 - u) ** 2.4 + 0.16 * Math.sin(ph) * Math.exp(-((t - 0.07) ** 2) * 900);
      }
    });
  },
  () => { // 鈴：高く細かい金属音。足音の邪魔をしないよう短く小さく
    buf.jingle = make(0.26, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr; let s = 0; for (const [f, o] of [[3150, 0], [3990, 0.018], [4730, 0.04], [5620, 0.007]]) if (t > o) s += Math.sin(6.2832 * f * t) * Math.exp(-(t - o) * 24); d[i] = s * 0.2; } });
    buf.clank = make(0.4, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = 0.35 * (Math.sin(6.2832 * 830 * t) * Math.exp(-t * 11) + 0.6 * Math.sin(6.2832 * 1290 * t) * Math.exp(-t * 15) + 0.4 * Math.sin(6.2832 * 2210 * t) * Math.exp(-t * 26)); } });
    buf.shutter = make(0.13, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = noise() * 0.5 * (Math.exp(-t * 160) + (t > 0.06 ? 0.8 * Math.exp(-(t - 0.06) * 130) : 0)); } });
  },
  () => { buf.tick = hoof(520, 0.09, 0.1); },
  () => {
    buf.wind = make(2, (d, sr, n) => {
      let a = 0; const tmp = new Float32Array(n + 2000);
      for (let i = 0; i < tmp.length; i++) { a += (noise() - a) * 0.22; tmp[i] = a; }
      for (let i = 0; i < n; i++) { const w = Math.min(1, i / 2000); d[i] = tmp[i] * w + (i < 2000 ? tmp[n + i] * (1 - w) : 0); }
    });
  },
];

export const audio = {
  // 1つずつ作り、合間に画面を描かせる。音が使えない端末でもゲームは始められる
  async prepare() {
    if (!AC) return;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.12;
      master = ctx.createGain(); master.gain.value = 0.9;
      master.connect(comp); comp.connect(ctx.destination);
      for (const job of JOBS) { job(); await new Promise((r) => setTimeout(r, 0)); }
    } catch (e) { console.warn('audio off', e); ctx = null; }
  },

  // 指で押した瞬間に呼ぶ
  async unlock() {
    if (!ctx) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* 対応していない端末 */ }
    await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
    if (!wind) {
      const s = ctx.createBufferSource(); s.buffer = buf.wind; s.loop = true;
      windLP = ctx.createBiquadFilter(); windLP.type = 'lowpass'; windLP.frequency.value = 500;
      wind = ctx.createGain(); wind.gain.value = 0;
      s.connect(windLP); windLP.connect(wind); wind.connect(master); s.start();
      const q = ctx.createBufferSource(); q.buffer = buf.crowd; q.loop = true; crowd = ctx.createGain(); crowd.gain.value = 0; q.connect(crowd); crowd.connect(master); q.start();
    }
  },
  suspend() { if (ctx) ctx.suspend().catch(() => {}); },
  resume() { if (ctx && wind) ctx.resume().catch(() => {}); },

  play(name, { gain = 1, pan = 0, rate = 1, delay = 0 } = {}) {
    if (!ctx || ctx.state !== 'running' || !buf[name]) return;
    const s = ctx.createBufferSource(); s.buffer = buf[name]; s.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = gain; s.connect(g);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(master);
    } else g.connect(master);
    s.start(ctx.currentTime + delay);
  },

  // 走りの足音。そろうと左右の音がまん中へ寄り、太い1つの音になる
  bump(side) { this.play('drum', { gain: 0.75, rate: 0.7, pan: side ? 0.6 : -0.6 }); this.play('tick', { gain: 0.6, rate: 0.5, pan: side ? 0.6 : -0.6 }); this.play('tick', { gain: 0.35, rate: 0.62, delay: 0.09 }); }, // 車輪が跳ねる
  wet: false, // 泥田
  hoof(side, beat, pace, synced, delay) {
    const v = [1, 0.72, 0.85][beat] * (0.4 + 0.5 * Math.min(1.3, pace));
    if (this.wet && beat !== 1 && (!synced || side === 0)) this.play('splash', { gain: v * (synced ? 1.1 : 0.55), pan: synced ? 0 : side ? 0.8 : -0.8, rate: (synced ? 0.72 : 1) + Math.random() * 0.2, delay });
    if (synced) {
      if (side === 0) this.play('thick', { gain: v * 1.25, rate: 1 + beat * 0.05, delay });
      this.play('hoof' + side, { gain: v * 0.6, pan: side ? 0.15 : -0.15, delay });
    } else this.play('hoof' + side, { gain: v * 1.9, pan: side ? 0.9 : -0.9, rate: 1 + beat * 0.06, delay });
  },
  wind(speed, synced) {
    if (!wind) return;
    const t = ctx.currentTime;
    wind.gain.setTargetAtTime(Math.min(0.5, speed * 0.03) * (synced ? 1.7 : 1), t, 0.12);
    windLP.frequency.setTargetAtTime(300 + speed * (synced ? 120 : 45), t, 0.12);
  },
  crowd(v) { if (crowd) crowd.gain.setTargetAtTime(v, ctx.currentTime, 0.25); },
  note(i, gain = 0.5, delay = 0) { this.play('m' + Math.max(0, Math.min(SCALE.length - 1, i)), { gain, delay }); },
};
