// 自動操作で走らせて、勝率と競り合いの目安を見る： node tools/bots.mjs
import { Race, STEP, pickKinds } from '../js/sim.js';
import { Rival, easeForTwo } from '../js/rival.js';
import { TUNING } from '../js/tuning.js';
const N = 200;
// 反応の遅れを入れた人間らしい操作。gap が見えて（聞こえて）から lag 秒後に指が動く
const human = (lag, th, miss = 0.44) => () => {
  const hist = []; let n = 0, k = 0; // n: 見立て違い
  return (r) => {
    hist.push([r.paceGap, r.x]); const [g, x] = hist[Math.max(0, hist.length - 1 - Math.round(lag / STEP))];
    if (k++ % 40 === 0) n = (Math.random() - 0.5) * miss;
    const w = g + n + (Math.abs(x) > 0.8 ? 0.1 * Math.sign(x) : 0);
    return [w < th, w > -th];
  };
};
// 2人が1頭ずつ受け持つ。反応の遅れも見立て違いも別々
const pair = (lag, th, miss = 0.44) => () => {
  const hist = [], n = [0, 0], lags = [lag * (0.8 + Math.random() * 0.4), lag * (0.8 + Math.random() * 0.4)]; let k = 0;
  return (r) => {
    hist.push([r.paceGap, r.x]); if (k++ % 40 === 0) for (const i of [0, 1]) n[i] = (Math.random() - 0.5) * miss;
    return [0, 1].map((i) => { const [g, x] = hist[Math.max(0, hist.length - 1 - Math.round(lags[i] / STEP))], w = g + n[i] + (Math.abs(x) > 0.8 ? 0.1 * Math.sign(x) : 0); return (i ? -w : w) < th; });
  };
};
const bots = {
  '何もしない': () => () => [false, false],
  '両方押しっぱなし': () => () => [true, true],
  '交互に連打': () => (r) => [r.time % 0.5 < 0.25, r.time % 0.5 >= 0.25],
  'せっかちだけ一定に刻む': () => (r) => r.bulls.map((b) => b.kind === 'calm' || r.time % 0.6 < 0.36),
  '初心者 (0.45秒遅れ)': human(0.45, 0.16),
  'ふつう (0.28秒遅れ)': human(0.28, 0.08),
  '攻める名人 (0.12秒遅れ)': human(0.12, 0.11, 0.1),
  '上手 (0.18秒遅れ)': human(0.18, 0.03),
};
for (const [k, v] of Object.entries({ '初めての2人': pair(0.45, 0.16), 'ふつうの2人': pair(0.28, 0.08), '息の合った2人': pair(0.18, 0.1, 0.2) })) { bots[k] = v; v.duo = true; }
const one = (mk, i, round) => {
  const r = new Race(pickKinds(round, TUNING.stage(round)), round), bot = mk(), v = new Rival(round); if (mk.duo) easeForTwo(r, v); let ahead = 0; r.passes = 0; r.close = 0;
  while (!r.done) {
    const h = bot(r); r.hold(0, h[0]); r.hold(1, h[1]); r.step(); v.step(r.dist);
    if (!r.done && v.race.done) r.lose('late');
    const d = r.dist - v.race.dist; if (Math.abs(d) > 0.7 && Math.sign(d) !== ahead) { if (ahead) r.passes++; ahead = Math.sign(d); } if (Math.abs(d) < 5) r.close += STEP;
  }
  r.margin = Math.abs(r.dist - v.race.dist); return r;
};
const med = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1].toFixed(1) : '-');
for (const [name, mk] of Object.entries(bots)) {
  console.log(name);
  for (const round of [0, 1, 2, 3, 4, 5, 6, 7]) {
    const R = Array.from({ length: N }, (_, i) => one(mk, i, round)), win = R.filter((r) => !r.lost), pc = (f) => Math.round(R.filter(f).length / N * 100) + '%', fin = R.filter((r) => r.lost !== 'edge');
    console.log(`  第${round + 1}走: 勝ち ${pc((r) => !r.lost)}  コース外 ${pc((r) => r.lost === 'edge')}  先着された ${pc((r) => r.lost === 'late')}  タイム ${med(win.map((r) => r.time))}秒  抜き合い ${(R.reduce((a, r) => a + r.passes, 0) / N).toFixed(1)}回  5m以内 ${med(R.map((r) => r.close))}秒  ゴールでの差 ${med(fin.map((r) => r.margin))}m`);
  }
}
