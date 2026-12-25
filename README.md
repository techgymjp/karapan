# 牛レース（仮）

左右の親指で2頭の牛を別々に走らせ、足並みをそろえて駆け抜ける、横画面の3Dレースです。

- 遊ぶ：https://techgymjp.github.io/karapan/ （GitHub Pages、`main` ブランチのルートを公開）
- 今あるのは段階1（試作）：乾いた草地、せっかちな牛とのんびりした牛、130m

## 手元で動かす

ビルドは不要です。

```bash
python3 -m http.server 8000
```

## 中身

| ファイル | 役割 |
|---|---|
| `js/tuning.js` | **手触りの数値はすべてここ**（速くなり方、落ち着き方、曲がり方、加速） |
| `js/sim.js` | 走りの計算。画面や音に触れない |
| `js/audio.js` | 音の合成。「はじめる」を押せるようになる前に全部作り終える |
| `js/models.js` `js/world.js` `js/dust.js` | 牛・そり・乗り手、草地、砂ぼこり |
| `js/i18n.js` | 20言語の文言 |
| `js/main.js` | 進行、カメラ、画面 |
| `lib/` | three.js r170（MIT） |

数値を変えたら、自動操作で所要時間の目安を確かめます。

```bash
node tools/bots.mjs
```

`?lang=hi` のように付けると言語を指定して開けます。
