// 自動操作で走らせて、所要時間と「そろった時間」の目安を見る： node tools/bots.mjs
import { Race, STEP } from '../js/sim.js';
const N = 300;
// 反応の遅れを入れた人間らしい操作。gap が見えて（聞こえて）から lag 秒後に指が動く
const human = (lag, th) => () => {
  const hist = []; let n = 0, k = 0; // n: 見立て違い
  return (r) => {
    hist.push([r.paceGap, r.x]); const [g, x] = hist[Math.max(0, hist.length - 1 - Math.round(lag / STEP))];
    if (k++ % 40 === 0) n = (Math.random() - 0.5) * 0.36;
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
  '上手 (0.18秒遅れ)': human(0.18, 0.03),
};
for (const [name, mk] of Object.entries(bots)) {
  const t = [], s = []; let stops = 0;
  for (let i = 0; i < N; i++) {
    const r = new Race(i % 2 ? ['hasty', 'calm'] : ['calm', 'hasty']), bot = mk();
    while (!r.done && r.time < 90) { const h = bot(r); r.hold(0, h[0]); r.hold(1, h[1]); r.step(); }
    t.push(r.time); s.push(r.syncTotal); stops += r.stops;
  }
  const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(p * (N - 1))].toFixed(1);
  console.log(`${name}: タイム ${q(t, .5)}秒 (${q(t, .1)}〜${q(t, .9)})  そろい ${q(s, .5)}秒 (${q(s, .1)}〜${q(s, .9)})  端で停止 ${(stops / N).toFixed(2)}回`);
}
