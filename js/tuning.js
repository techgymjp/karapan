// 手触りの数値はすべてここにまとめる。変えたら `node tools/bots.mjs` で所要時間を確かめる。
export const TUNING = {
  // halfWidth は1組分のレーンの半分。2組が laneX だけ左右に離れて並ぶ。view は見た目の距離の倍率（速さを強く感じさせる）
  course: { length: 130, halfWidth: 3.1, teamHalfWidth: 1.3, laneX: 2.95, trackHalf: 6.2, view: 1.65 },
  introSec: 3,

  // pace は牛ごとの勢い（1 = ふつうの全力）
  //  max   声をかけ続けたときに向かう勢い    rest  離したときに落ち着く勢い
  //  rise  速くなる早さ                      fall  落ち着く早さ
  //  delay 声が届いてから動くまでの秒数      whim  気まぐれの大きさ   vary 走るたびに変わる max の幅
  bulls: {
    hasty: { max: 1.42, rest: 0.58, rise: 1.25, fall: 0.80, delay: 0.04, whim: 0.2, vary: 0.13 },
    calm:  { max: 1.14, rest: 0.45, rise: 0.85, fall: 0.60, delay: 0.30, whim: 0.14, vary: 0.05 },
    show:  { max: 1.20, rest: 0.48, rise: 1.15, fall: 0.75, delay: 0.12, whim: 0.12, vary: 0.06, crowd: 0.55 }, // 見えっぱり：観客の多い所で勢いに足す分
    buddy: { max: 1.26, rest: 0.48, rise: 1.0, fall: 0.68, delay: 0.18, whim: 0.17, vary: 0.05, follow: 0.28 }, // 仲良し：相手の勢いに寄っていく強さ
  },
  startPace: 0.3,

  // 足音。歩幅の周期は勢いで変わり、勢いが近いと自然に引き込み合って1つに重なる
  step: { hz: 2.4, base: 0.5, perPace: 0.5, pull: 1.7 },

  // 足並みの判定（位相のずれ。単位はラジアン）。入る幅より出る幅を広くして、ばたつきを防ぐ
  sync: { enter: 0.40, exit: 0.62, minPace: 0.68, holdToCount: 0.12, help: 0.15 },

  speed: {
    base: 7.2,          // m/s
    loose: 0.86,        // そろっていないときの倍率
    boostNow: 0.18,     // そろった瞬間の伸び
    boostPerSec: 0.09,  // 1秒続くごとの伸び
    boostMax: 0.62,
    response: 2.4,
    surge: 1.8,         // そろった瞬間に足す速さ m/s
  },

  // 勢いの差が dead を超えると、遅い牛のほうへ曲がる
  turn: { dead: 0.16, gain: 0.48, straighten: 0.7, straightenSync: 1.8, max: 0.42 },

  // 舞台ごとの倍率。泥田は足が重く、一度曲がると戻しにくい
  stages: {
    grass: { base: 1, response: 1, gain: 1, straighten: 1, sink: 0 },
    mud: { base: 0.99, response: 0.72, gain: 0.82, straighten: 0.6, sink: 0.1 }, // sink: 足が沈む深さ（m、見た目だけ）
    hill: { base: 1, response: 1, gain: 0.88, straighten: 1, sink: 0 },
    fest: { base: 1, response: 1, gain: 0.95, straighten: 1, sink: 0 },
  },
  stage: (r) => ['grass', 'mud', 'hill', 'fest'][r % 4],
  // 観客の多い所（m）。見えっぱりが急に速くなる
  crowd: { zones: [[24, 40], [60, 78], [100, 122]], edge: 5 },
  // 丘の村の土のこぶ。のった側の牛が遅れ、牛車の車輪が跳ねる
  bumps: { first: 22, last: 118, gap: 15, jitter: 5, slow: 0.86 },
  hills: { height: 1.15, wave: 0.075 }, // 丘の起伏（見た目だけ）
  // 2頭の組み合わせに出てくる性格。祭りには必ず見えっぱりがいる
  kinds: (r) => (r === 0 ? ['hasty', 'calm'] : r === 1 ? ['hasty', 'calm', 'buddy'] : ['hasty', 'calm', 'buddy', 'show']),
  duo: { slack: 0.5, turn: 0.85 }, // 2人で1組：相手のゴールを遅らせる秒数と、曲がりやすさの倍率
  daily: { round: 2 },    // 今日の2頭の難しさ（何走目と同じか。0 から）

  // 勝ち抜き：r は 0 から。先にゴールしたほうが勝ち。進むほど牛は気まぐれに、曲がりやすくなる
  round: {
    whim: (r) => 1.0 + Math.min(8, r) * 0.14,
    turn: (r) => 0.85 + Math.min(8, r) * 0.1,
    edgeWarn: 0.5,      // 端までの割合がこれを超えたら知らせる
    lastDash: 100,      // ここから太鼓が急がせる（m）
  },

  // 失敗したレースのやり直し（アプリだけ。広告を最後まで見たとき）
  redo: { max: 5, wait: 3, show: 7 }, // 1回の挑戦で使える回数、案内を出すまでの秒数、自動で消えるまでの秒数

  // 相手の組。goal 秒ごろにゴールするように走る
  rival: {
    goal: (r) => (r === 0 ? 16.9 : Math.max(13.7, 16.3 - r * 0.4)),
    luck: 0.35,         // ゴール時刻のばらつき（±秒）
    style: 7,           // 先行型・追い込み型の差（最大 m）
    near: 0.62,         // こちらに寄せて走る強さ（接戦になりやすくする。ゴールが近づくと消える）
    nearMax: 12,        // その最大（m）
    wave: 3, waves: 2.3, // 走りの波。抜きつ抜かれつを生む（m、1走あたりの回数）
    grip: 0.55, min: 0.7, max: 1.45, // 予定の位置へ寄せる強さと、速さの倍率の幅
    lag: 0.2, band: 0.09,
  },
};
