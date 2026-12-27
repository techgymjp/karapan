# docs/store/listings/<言語コード>.txt（1行目：アプリ名、2行目：簡単な説明、3行目から：詳しい説明）を listings.json にまとめ、文字数を確かめる
import glob, json, os, sys
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../docs/store/listings/'); out = {}; bad = 0
for f in sorted(glob.glob(D + '*.txt')):
    t, s, b = open(f, encoding='utf-8').read().strip().split('\n', 2); c = os.path.basename(f)[:-4]; out[c] = {'title': t, 'short': s, 'full': b}
    ok = len(t) <= 30 and len(s) <= 80 and 3000 <= len(b) <= 4000; bad += not ok; print(c, len(t), len(s), len(b), '' if ok else '★範囲外')
json.dump(out, open(D + 'listings.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); sys.exit(bad)
