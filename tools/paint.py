"""地面・草・空・板絵（観客、やし、草むら、遠い林）の画像を作る（python3 tools/paint.py）。すべて自作で、外部素材は使わない。"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, distance_transform_edt
from sculpt import cone, ell, smin, smax, ss, C, A
rng = np.random.default_rng(11)

def fbm(h, w, beta, lo=1.0, ax=(1, 1)):            # つなぎ目のない雑音
    fy = np.fft.fftfreq(h)[:, None] * h * ax[0]; fx = np.fft.fftfreq(w)[None] * w * ax[1]; f = np.hypot(fx, fy); f[0, 0] = 1
    a = np.where(f < lo, 0, f ** (-beta / 2)); a[0, 0] = 0
    n = np.fft.ifft2(np.fft.fft2(rng.normal(size=(h, w))) * a).real; return (n - n.mean()) / n.std()
def save(a, name, q): im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im.save('assets/' + name, quality=q, method=6); print(name, im.size)
def shade(h, k): gy = np.roll(h, -1, 0) - np.roll(h, 1, 0); gx = np.roll(h, -1, 1) - np.roll(h, 1, 1); return 1 + k * (gx * .8 + gy * .6)
lerp = lambda a, b, t: a + (b - a) * t[..., None]

def dirt(N=1024):
    h = fbm(N, N, 2.6, 3) * 1.1 + fbm(N, N, 1.4, 20) * .35
    yy, xx = np.mgrid[0:N, 0:N]
    def stamp(cx, cy, r, fn):
        R = int(r * 2.2); ys, xs = np.mgrid[-R:R + 1, -R:R + 1]; h[np.ix_((ys[:, 0] + cy) % N, (xs[0] + cx) % N)] += fn(xs / r, ys / r)
    for _ in range(230):                                # ひづめの跡（2つに割れた形）
        a = rng.normal() * .25; ca, sa = np.cos(a), np.sin(a); dep = rng.uniform(1.2, 2.6)
        def hoof(x, y, dep=dep):
            u, v = x * ca + y * sa, y * ca - x * sa; d = np.minimum(np.hypot((u - .42) * 2.1, v), np.hypot((u + .42) * 2.1, v))
            return -dep * ss(1.05, .7, d) + dep * .45 * np.exp(-((d - 1.25) / .2) ** 2)
        stamp(rng.integers(N), rng.integers(N), rng.uniform(6, 9), hoof)
    peb = np.zeros((N, N))
    for _ in range(1500):                               # 小石
        r = rng.exponential(1.1) + 1; s = rng.uniform(.7, 1.4); cx, cy = rng.integers(N, size=2); R = int(r * 2) + 1; ys, xs = np.mgrid[-R:R + 1, -R:R + 1]
        m = np.clip(1 - np.hypot(xs * s, ys) / r, 0, 1) ** .5; ix = np.ix_((ys[:, 0] + cy) % N, (xs[0] + cx) % N); h[ix] += m * r * .6; peb[ix] = np.maximum(peb[ix], m)
    t = np.clip(.5 + .2 * fbm(N, N, 2.2, 2), 0, 1); c = lerp(np.broadcast_to(C(0x8d6340), (N, N, 3)), C(0xc09a6c), t)
    c = lerp(c, np.broadcast_to(C(0xb9a58a), c.shape), np.clip(peb, 0, 1) * .55); c = lerp(c, np.broadcast_to(C(0x6d4a2e), c.shape), np.clip(-h * .12, 0, .5))
    c = c * np.clip(shade(h, .2), .5, 1.5)[..., None] * (1 + .045 * rng.normal(size=(N, N)))[..., None]; save(c, 'dirt.webp', 62)

def grass(N=512):
    S = 2; im = Image.new('RGB', (N * S, N * S), (128, 104, 60)); d = ImageDraw.Draw(im); M = N * S
    pal = [0x8c7440, 0xa88d4e, 0xc3aa66, 0x7d7a3f, 0x9a8a48, 0xd2bd80, 0x6d6034]
    for i in range(15000):
        x, y = rng.uniform(0, M, 2); a = rng.normal(-1.57, .75); l = rng.uniform(14, 44); k = .55 + .6 * i / 15000; col = tuple(int(min(255, v * k)) for v in C(int(rng.choice(pal))))
        for ox in (-M, 0, M):
            for oy in (-M, 0, M):
                if -50 < x + ox < M + 50 and -50 < y + oy < M + 50: d.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=col, width=2)
    a = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float); t = np.clip(.5 + .3 * fbm(N, N, 2.8, 1), 0, 1)
    save(a * lerp(np.broadcast_to(np.array([.86, .9, .82]), a.shape), np.array([1.1, 1.05, .95]), t), 'grass.webp', 62)

def sky(W=1024, H=256):
    y = np.linspace(1, 0, H)[:, None]; c = np.broadcast_to(C(0xe9dcc4), (H, W, 3)); k = np.broadcast_to(y, (H, W))
    c = lerp(c, np.broadcast_to(C(0xa9c6d8), c.shape), ss(0, .28, k)); c = lerp(c, np.broadcast_to(C(0x4f86b4), c.shape), ss(.2, 1, k))
    n = fbm(H * 2, W, 3.1, 2, (1.5, 1))[:H] + .25 * fbm(H * 2, W, 1.9, 12)[:H]; m = ss(.35, 1.5, n) * ss(.1, .3, k) * ss(1, .7, k)
    lit = np.clip(.8 + .3 * (lambda g: g - np.roll(g, -7, 0))(gaussian_filter(n, 4, mode='wrap')), .55, 1.1); c = lerp(c, np.stack([246 * lit, 241 * lit, 232 * lit + 6], -1), m * .85); save(c, 'sky.webp', 80)

# 立体の人を正面から描き、光を焼き込んだ絵にする
def person(q, pose, build, hat):
    x = np.abs(q[..., 0]); p = np.stack([x, q[..., 1], q[..., 2]], -1); y = q[..., 1]; parts = []
    parts.append((smin(cone(p, (.09, .85, 0), (.095, .45, .03), .085, .06), cone(p, (.095, .45, .03), (.1, .1, 0), .06, .045), .02), 1)); parts.append((ell(p, (0, .9, 0), (.155, .13, .115)), 1))
    parts.append((ell(p, (.105, .04, .05), (.045, .04, .11)), 0))
    t = smin(cone(p, (0, .9, 0), (0, 1.25, 0), .13 * build, .145 * build, .85), cone(p, (0, 1.38, 0), (.15, 1.35, 0), .06, .06), .06) + .004 * np.sin(y * 50 + q[..., 0] * 25); parts.append((t, 2))
    parts.append((smin(cone(p, (0, 1.38, 0), (0, 1.48, 0), .05, .05), smin(ell(p, (0, 1.6, .01), (.078, .11, .092)), cone(p, (0, 1.6, .1), (0, 1.57, .115), .012, .016), .02), .02), 0))
    parts.append((smax(ell(p, (0, 1.63, -.01), (.088, .1, .104)), 1.6 - y + .35 * q[..., 2], .01) if hat < 2 else np.minimum(ell(p, (0, 1.66, 0), (.2, .025, .2)), ell(p, (0, 1.69, 0), (.1, .06, .1))), 3))
    for s, (e, w) in zip((-1, 1), pose):
        a = (s * .19, 1.36, 0); el = (s * e[0], e[1], e[2]); wr = (s * w[0], w[1], w[2]); mid = tuple(a[i] + (el[i] - a[i]) * .75 for i in range(3))
        parts.append((cone(q, a, mid, .06, .055), 2)); parts.append((smin(cone(q, a, el, .042, .04), smin(cone(q, el, wr, .04, .028), ell(q, wr, (.035, .05, .035)), .02), .02), 0))
    D = np.stack([a for a, _ in parts], -1); i = D.argmin(-1); return D.min(-1), np.array([b for _, b in parts])[i]
POSES = {'up': ((.3, 1.62, .05), (.3, 1.93, .1)), 'wave': ((.38, 1.5, .05), (.36, 1.82, .08)), 'down': ((.24, 1.1, -.02), (.24, .86, .06)), 'clap': ((.24, 1.14, .1), (.04, 1.24, .32)), 'point': ((.34, 1.3, .15), (.5, 1.42, .32)), 'hip': ((.36, 1.12, -.05), (.17, .98, .08))}
def draw_person(w, h, shirt, pant, pose, build, hat, hatc, sar):
    S = 2; W, H = w * S, h * S; X = (np.arange(W) + .5 - W / 2) / H * 2.12; Y = 2.06 - (np.arange(H) + .5) / H * 2.12
    q = np.zeros((H, W, 3), np.float32); q[..., 0] = X; q[..., 1] = Y[:, None]; q[..., 2] = 1.0; al = np.ones((H, W), bool)
    f = lambda q: person(q, pose, build, hat)
    for _ in range(44): d, m = f(q); q[..., 2] -= np.where(q[..., 2] > -.8, d * .85, 0)
    d, m = f(q); hit = (d < .02) & (q[..., 2] > -.7); e = .004; n = np.stack([f(q + e * np.eye(3, dtype=np.float32)[i])[0] - f(q - e * np.eye(3, dtype=np.float32)[i])[0] for i in range(3)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6
    ao = np.exp(-3 * sum(np.maximum(0, s - f(q + n * s)[0]) * k for s, k in ((.05, 3), (.12, 1.2)))); L = A(-.45, .75, .5); sh = (.42 + .78 * np.clip(n @ (L / np.linalg.norm(L)), 0, 1)) * (.45 + .55 * ao)
    skin = C(int(rng.choice([0x9a6540, 0x84512f, 0xa8744c]))); sc = np.broadcast_to(C(shirt), (H, W, 3)).copy(); k = rng.integers(3)
    if k == 1: sc[np.floor(q[..., 1] * 22).astype(int) % 2 == 0] = C(0xe9e2d2)
    if k == 2: sc[(np.floor(q[..., 0] * 24) + np.floor(q[..., 1] * 24)).astype(int) % 3 == 0] *= .72
    pc = np.broadcast_to(C(pant), (H, W, 3)).copy()
    if sar: pc[(np.floor(q[..., 0] * 30).astype(int) % 4 == 0) | (np.floor(q[..., 1] * 26).astype(int) % 4 == 0)] *= 1.35
    c = np.where(m[..., None] == 0, skin, np.where(m[..., None] == 1, pc, np.where(m[..., None] == 2, sc, C(hatc))))
    ax = np.abs(q[..., 0]); fr = q[..., 2] > .05; c[(m == 0) & fr & (np.abs(q[..., 1] - 1.605) < .012) & (np.abs(ax - .032) < .015)] = C(0x1a100e); c[(m == 0) & fr & (np.abs(q[..., 1] - 1.545) < .008) & (ax < .025)] = C(0x552a22)
    out = np.dstack([np.clip(c * sh[..., None], 0, 255), hit * 255]).astype(np.uint8); return bleed(out).resize((w, h), Image.LANCZOS)
def bleed(a):                                           # 透明部分に近くの色を広げ、縁の黒ずみを防ぐ
    a = np.asarray(a); i = distance_transform_edt(a[..., 3] < 128, return_distances=False, return_indices=True); b = a.copy(); b[..., :3] = a[i[0], i[1], :3]; return Image.fromarray(b)

def atlas(N=1024):
    at = Image.new('RGBA', (N, N), (120, 100, 60, 0)); cols = [0xb23a30, 0xd9a441, 0x2e6f73, 0xe2dccd, 0x3b5b8c, 0xc9662f, 0x8a3b5c, 0x5e7d45, 0x2f2f38, 0xcfd6d8, 0x7a4a2e, 0x3f8a84]; P = list(POSES.values()); keys = list(POSES)
    for i in range(16):
        l, r = [('up', 'up'), ('clap', 'clap'), ('down', 'wave'), ('point', 'down'), ('up', 'down'), ('hip', 'point'), ('wave', 'wave'), ('down', 'down')][i % 8]
        at.paste(draw_person(128, 256, cols[(i * 5) % 12], [0x2a2c3a, 0x5a3f2c, 0x3b3340, 0x4c5a6a][i % 4], (POSES[l], POSES[r]), rng.uniform(.9, 1.15), i % 3, [0x1d1716, 0x8f1f22, 0xc9ab72][i % 3], i % 2 == 0), ((i % 8) * 128, (i // 8) * 256))
    S = 3; f = Image.new('RGBA', (512 * S, 128 * S), (70, 90, 40, 0)); d = ImageDraw.Draw(f)      # やしの葉（左が根元）
    for k in range(150):
        u = k / 150; x = (12 + u * 480) * S; l = 60 * S * np.sin(np.pi * min(.98, .16 + u * .84)) ** .6
        for s in (-1, 1):
            g = rng.uniform(.7, 1.25); col = tuple(int(v * g) for v in (86, 112, 48)) if rng.random() > .12 else (150, 128, 70)
            d.polygon([(x - 2 * S, 64 * S), (x + 2 * S, 64 * S), (x + l * .62 + rng.normal() * 6 * S, 64 * S + s * l * rng.uniform(.8, 1))], fill=col + (255,))
    d.line([(4 * S, 64 * S), (500 * S, 64 * S)], fill=(150, 140, 80, 255), width=3 * S); at.paste(bleed(f).resize((512, 128), Image.LANCZOS), (0, 512))
    for i in range(4):                                  # 草むら
        g = Image.new('RGBA', (384, 384), (140, 118, 66, 0)); d = ImageDraw.Draw(g)
        for _ in range(120):
            x = 192 + rng.normal() * 62; t = rng.normal() * .42 + (x - 192) / 260; l = rng.uniform(130, 350); k = rng.uniform(.6, 1.15); col = tuple(int(v * k) for v in C(int(rng.choice([0xb79c5a, 0xcdb574, 0x8f8a4a, 0xa58c4c]))))
            pts = [(x + np.sin(t * s) * l * s, 384 - np.cos(t * s) * l * s) for s in np.linspace(0, 1, 7)]
            for j in range(6): d.line([pts[j], pts[j + 1]], fill=col + (255,), width=max(2, 8 - j))
        at.paste(bleed(g).resize((128, 128), Image.LANCZOS), (512 + i * 128, 512))
    W, H = 1024, 192; tr = Image.new('RGBA', (W * 2, H * 2), (110, 120, 90, 0)); d = ImageDraw.Draw(tr)   # 遠い林（左右がつながる）
    for lay, (base, col, n) in enumerate(((150, (150, 160, 134), 46), (100, (118, 134, 98), 60), (58, (86, 104, 66), 76))):
        for _ in range(n):
            cx = rng.uniform(0, W * 2); R = rng.uniform(26, 62); cy = H * 2 - base - rng.uniform(0, 46)
            if rng.random() < .22:
                hh = cy - rng.uniform(40, 110)
                for o in (-W * 2, 0, W * 2):
                    d.line([(cx + o, H * 2), (cx + o + 8, hh)], fill=tuple(int(v * .8) for v in col) + (255,), width=6)
                    for a in np.linspace(.2, 6.1, 11): d.line([(cx + o + 8 + np.cos(a) * r, hh - np.sin(a) * r * .5 + r * r * .012) for r in range(0, 48, 8)], fill=col + (255,), width=7)
                continue
            for _ in range(70):
                a, r = rng.uniform(0, 6.28), R * rng.uniform(0, 1) ** .5; s = rng.uniform(5, 13); X, Y = cx + np.cos(a) * r * 1.3, cy + np.sin(a) * r * .8; k = .8 + .32 * (cy - Y + R) / (2 * R) + rng.normal() * .06; cc = tuple(int(v * k) for v in col) + (255,)
                for o in (-W * 2, 0, W * 2): d.ellipse([X + o - s, Y - s, X + o + s, Y + s], fill=cc)
        d.rectangle([0, H * 2 - base + 14, W * 2, H * 2], fill=tuple(int(v * .84) for v in col) + (255,))
    at.paste(bleed(tr).resize((W, H), Image.LANCZOS), (0, 640))
    wall = np.zeros((192, 256, 3)); yy, xx = np.mgrid[0:192, 0:256]; wv = ((xx // 8 + yy // 8) % 2); wall[:] = C(0xa98a5c); wall *= (.84 + .2 * wv + .05 * np.sin(xx * 1.6) + .04 * rng.normal(size=wv.shape))[..., None]; wall[yy < 26] *= .55
    for a, b in ((100, 156),): wall[(xx > a) & (xx < b) & (yy > 48)] = C(0x3a281c)
    for a in (28, 180): m = (xx > a) & (xx < a + 46) & (yy > 62) & (yy < 118); wall[m] = C(0x2c2019); wall[m & (xx % 9 < 2)] = C(0x7a5a38)
    for a in (0, 92, 158, 248): wall[(xx >= a) & (xx < a + 8)] = C(0x6a4a2e)
    at.paste(Image.fromarray(np.clip(wall, 0, 255).astype(np.uint8)).convert('RGBA'), (0, 832))
    r = (.7 + .3 * np.abs(np.sin(xx * np.pi / 10))) * (.72 + .3 * ((yy % 14) / 14)); roof = C(0xa5563a) * (r * (1 + .1 * rng.normal(size=(14, 26))[yy // 14, xx // 10]))[..., None]
    at.paste(Image.fromarray(np.clip(roof, 0, 255).astype(np.uint8)).convert('RGBA'), (256, 832)); at.save('assets/atlas.webp', quality=78, method=6, exact=True)

if __name__ == '__main__': dirt(); grass(); sky(); atlas()
