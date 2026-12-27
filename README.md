# 牛レース

左右の親指で2頭の牛を別々に走らせ、足並みをそろえて駆け抜ける、横画面の3Dレースです。

- 遊ぶ：https://techgymjp.github.io/karapan/ （GitHub Pages、`main` ブランチのルートを公開）
- 今あるのは段階4まで：4つの舞台（草地、泥田、丘の村、夕暮れの祭り）、4つの性格の牛、相手の1組、今日の2頭、挑戦状、2人で1組、130m
- 勝ち抜き制：隣のレーンの相手より先にゴールすると次のレースへ。先に着かれるか、コースの外に出ると終わり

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
| `js/rival.js` | 相手の組の走り方 |
| `js/deco.js` | 飾り（布・角・鈴）と、手に入る順番 |
| `js/photo.js` | 結果の写真 |
| `js/daily.js` | 今日の2頭（日付から同じ組を作る） |
| `js/bend.js` | 丘の起伏 |
| `js/audio.js` | 音の合成。「はじめる」を押せるようになる前に全部作り終える |
| `js/models.js` `js/team.js` `js/world.js` `js/dust.js` | 牛・そり・乗り手、草地、砂ぼこり |
| `assets/` | 牛・乗り手の形と、地面・空・観客などの画像。すべて `tools/` で作った自作（外部素材なし） |
| `js/i18n.js` | 20言語の文言 |
| `js/main.js` | 進行、カメラ、画面 |
| `lib/` | three.js r170（MIT） |

数値を変えたら、自動操作でレースごとの突破率と所要時間を確かめます。

```bash
node tools/bots.mjs
```

`?lang=hi` のように付けると言語を指定して開けます。`?round=2` で泥田、`3` で丘の村、`4` で祭りから始められます。`?deco=all` で飾りを全部試せます。

牛や乗り手の形、画像を作り直すとき（`pip install numpy scipy pillow scikit-image fast-simplification` が必要）：

```bash
python3 tools/sculpt.py
```

```bash
python3 tools/paint.py
```

## Android アプリ

[Capacitor](https://capacitorjs.com/) でゲームのファイルを同梱した、オフラインで遊べるアプリです。構成は techgymjp/jet-fighter の `docs/ANDROID_PORTING.md` と同じです。

- パッケージ名：`jp.techgym.karapan`
- 動作確認用（テスト広告）：https://github.com/techgymjp/karapan/releases/tag/android-latest
- APK を直接：https://github.com/techgymjp/karapan/releases/latest/download/karapan.apk

![リリース画面の QR コード](docs/apk-qr.png)

`main` に push すると GitHub Actions（`.github/workflows/android.yml`）が APK を作り、上のリリースに載せます。アップロード鍵の Secrets を4つ登録すると、Google Play 用の署名付き `.aab`（Artifact の `karapan-release-aab`）もできます。

- バナー：タイトル、遊び方、一時停止、結果の画面だけ。走っている間は出さない
- 全画面広告：走り始め、タイトルへ戻るとき、一時停止からの再開、次のレースのたび
- リワード広告：負けたレースを同じ組、同じ相手でやり直す（1回の挑戦で5回まで。「今日の2頭」と挑戦状では使えない）。使った回数は結果とシェア文に出る
- 本番の広告 ID は `js/ads.js` の `production` と `android/app/src/main/res/values/strings.xml` の `admob_app_id` に入れてある（空の種類は出ない）
- アイコンと起動画面は `node tools/icon.mjs`、ストア用の画像と掲載文は [docs/store/listing.md](docs/store/listing.md) を見る

## ライセンス

著作権はテックジム株式会社に帰属します（All rights reserved）。許可なく複製、改変、再配布、公開、販売すること、名前や画像を使うことを禁止します。受講生が学習目的で複製、改変することは許可しますが、アプリストアでの公開、広告の掲載、販売は禁止です。同梱の three.js は MIT License です。詳しくは [LICENSE](LICENSE) を見てください。
