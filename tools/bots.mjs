// 自動操作で走らせて、所要時間と「そろった時間」の目安を見る： node tools/bots.mjs
import { Race, STEP } from '../js/sim.js';
const N = 200;
// 反応の遅れを入れた人間らしい操作。gap が見えて（聞こえて）から lag 秒後に指が動く
const human = (lag, th, miss = 0.44) => () => {
  const hist = []; let n = 0, k = 0; // n: 見立て違い
  return (r) => {
    hist.push([r.paceGap, r.x]); const [g, x] = hist[Math.max(0, hist.length - 1 - Math.round(lag / STEP))];
    if (k++ % 40 === 0) n = (Math.random() - 0.5) * miss;
    const w = g + n + (Math.abs(x) > 1.6 ? 0.1 * Math.sign(x) : 0);
    return [w < th, w > -th];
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
const one = (mk, i, round) => {
  const r = new Race(i % 2 ? ['hasty', 'calm'] : ['calm', 'hasty'], round), bot = mk();
  while (!r.done) { const h = bot(r); r.hold(0, h[0]); r.hold(1, h[1]); r.step(); }
  return r;
};
const med = (a) => (a.length ? a.sort((x, y) => x - y)[a.length >> 1].toFixed(1) : '-');
for (const [name, mk] of Object.entries(bots)) {
  console.log(name);
  for (const round of [0, 1, 2, 4, 6, 9]) {
    const R = Array.from({ length: N }, (_, i) => one(mk, i, round)), win = R.filter((r) => !r.lost), pc = (f) => Math.round(R.filter(f).length / N * 100) + '%';
    console.log(`  第${round + 1}走: 突破 ${pc((r) => !r.lost)}  コース外 ${pc((r) => r.lost === 'edge')}  時間切れ ${pc((r) => r.lost === 'time')}  タイム ${med(win.map((r) => r.time))}秒  そろい ${med(R.map((r) => r.syncTotal))}秒`);
  }
}
