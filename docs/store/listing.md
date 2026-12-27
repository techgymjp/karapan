# Google Play ストア掲載情報

`techgymjp/play-publisher` から登録します（Play Console に手で貼る必要はありません）。既定の言語は英語（en-US）です。

- 掲載文（20言語）：`listings/<言語コード>.txt` を直し、`python3 scripts/listings.py` で `listings.json` を作る（アプリ名30字、簡単な説明80字、詳しい説明3,000〜4,000字）
- 画像：`play/<言語コード>/`。`python3 -m http.server 8123` を動かし、`node tools/shots.mjs 0`〜`7` で撮る。画像の中の言葉は `listings/captions.json`
- アイコン：`play/icon-512.png`（`node tools/icon.mjs`）
- リリースノート：`release-notes.json`
- 言葉はゲーム内の表示に合わせる。順位、価格、「無料」、絵文字、宣伝の言葉は入れない
- カテゴリ：ゲーム ＞ レース　プライバシーポリシー：https://techgym.jp/privacy-policy/
