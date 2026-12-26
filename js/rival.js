// 相手の組。プレイヤーと同じ牛の計算（Race）で走り、足並みも本当にそろったり崩れたりする。
// 全体の速さだけを調整して、先行型・追い込み型の違いと、最後まで競り合う展開を作る。
import { TUNING as T } from './tuning.js';
import { Race, STEP } from './sim.js';

export class Rival {
  constructor(round, rnd = Math.random, stage = T.stage(round)) {
    this.race = new Race(rnd() < 0.5 ? ['hasty', 'calm'] : ['calm', 'hasty'], Math.min(3, round), rnd, stage); this.race.safe = true;
    this.goal = T.rival.goal(round) + (rnd() * 2 - 1) * T.rival.luck;
    this.style = (rnd() * 2 - 1) * T.rival.style;       // + 先行型 / - 追い込み型
    this.phi = rnd() * 6.283; this.miss = 0; this.count = 0; this.rnd = rnd; this.seen = [];
  }
  // 挑戦状：友だちの記録そのものとして走る。ちょうど time 秒でゴールし、こちらに寄せる手加減はしない
  chase(time) { this.goal = time; this.exact = true; return this; }
  // 予定の位置（m）
  plan(playerDist) {
    const V = T.rival, L = T.course.length, u = Math.min(1.2, this.race.time / this.goal), base = L * (u - 0.045 * (1 - Math.exp(-u * 14)) * (1 - Math.min(1, u)));
    const d = base + this.style * Math.sin(Math.PI * Math.min(1, u)) + V.wave * Math.sin(u * V.waves * 6.283 + this.phi) * Math.min(1, u * 5) * Math.max(0, 1 - u), near = this.exact ? 0 : Math.max(-V.nearMax, Math.min(V.nearMax, (playerDist - d) * V.near));
    return d + near * Math.max(0, 1 - u) ** 0.4;
  }
  step(playerDist) {
    const V = T.rival, r = this.race;
    if (!r.done) {
      this.seen.push(r.paceGap); if (this.seen.length > V.lag / STEP) this.seen.shift();
      if (this.count++ % 40 === 0) this.miss = (this.rnd() - 0.5) * 0.3;
      const g = this.seen[0] + this.miss + 0.12 * r.x; r.hold(0, g < V.band); r.hold(1, g > -V.band);
      const want = Math.max(this.exact ? 0.15 : V.min, Math.min(V.max, 1 + (this.plan(playerDist) - r.dist) * V.grip * 0.25));
      r.factor += (want - r.factor) * 2.5 * STEP;
      if (this.exact) { // 後半は残りの距離と時間から速さを決めて、記録どおりの時刻に着く
        const left = this.goal - r.time, k = Math.max(0, Math.min(1, (r.time / this.goal - 0.5) * 4)), pace = (T.course.length - r.dist) / Math.max(STEP, left) / Math.max(1, r.speed * Math.cos(r.heading));
        r.factor += (Math.max(0.1, Math.min(3, pace)) - r.factor) * k;
      }
    }
    r.step();
  }
}

// 2人で1組：息を合わせるのが難しい分だけ、少しゆるめる
export function easeForTwo(race, rival) { race.turnGain *= T.duo.turn; rival.goal += T.duo.slack; }
