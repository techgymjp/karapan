// 手触りの数値はすべてここにまとめる。変えたら `node tools/bots.mjs` で所要時間を確かめる。
export const TUNING = {
  course: { length: 130, halfWidth: 5.4, teamHalfWidth: 1.5 },
  introSec: 3,

  // pace は牛ごとの勢い（1 = ふつうの全力）
  //  max   声をかけ続けたときに向かう勢い    rest  離したときに落ち着く勢い
  //  rise  速くなる早さ                      fall  落ち着く早さ
  //  delay 声が届いてから動くまでの秒数      whim  気まぐれの大きさ   vary 走るたびに変わる max の幅
  bulls: {
    hasty: { max: 1.42, rest: 0.58, rise: 1.25, fall: 0.80, delay: 0.04, whim: 0.2, vary: 0.13 },
    calm:  { max: 1.14, rest: 0.45, rise: 0.85, fall: 0.60, delay: 0.30, whim: 0.14, vary: 0.05 },
  },
  startPace: 0.3,

  // 足音。歩幅の周期は勢いで変わり、勢いが近いと自然に引き込み合って1つに重なる
  step: { hz: 2.0, base: 0.5, perPace: 0.5, pull: 1.7 },

  // 足並みの判定（位相のずれ。単位はラジアン）。入る幅より出る幅を広くして、ばたつきを防ぐ
  sync: { enter: 0.40, exit: 0.62, minPace: 0.68, holdToCount: 0.12, help: 0.15 },

  speed: {
    base: 7.6,          // m/s
    loose: 0.92,        // そろっていないときの倍率
    boostNow: 0.12,     // そろった瞬間の伸び
    boostPerSec: 0.08,  // 1秒続くごとの伸び
    boostMax: 0.44,
    response: 2.4,
    surge: 1.1,         // そろった瞬間に足す速さ m/s
  },

  // 勢いの差が dead を超えると、遅い牛のほうへ曲がる
  turn: { dead: 0.20, gain: 0.48, straighten: 0.7, straightenSync: 1.8, max: 0.42 },

  edge: { recoverSec: 2, backTo: 0.3 },
};
