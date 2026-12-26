"""牛と乗り手の形を作り、assets/team.bin に書き出す（python3 tools/sculpt.py）。
距離関数（SDF）で体をなめらかにつなぎ、面にして、骨の重み・陰・毛色を焼き込む。
必要: numpy scikit-image fast-simplification"""
import json, struct, sys
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

A = lambda *v: np.array(v, np.float32)
def cone(p, a, b, r1, r2, sx=1.0):
    a, b = A(*a), A(*b); s = A(sx, 1, 1)
    q = (p - a) * s; d = (b - a) * s; L = np.sqrt(d @ d) + 1e-9
    t = np.clip(q @ d / (L * L), 0, 1)
    return np.linalg.norm(q - t[..., None] * d, axis=-1) - (r1 + (r2 - r1) * t)
def ell(p, c, r, R=None):
    q = p - A(*c)
    if R is not None: q = q @ R
    r = A(*r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def rot(ax, ang):
    c, s = np.cos(ang), np.sin(ang); i, j = [(1, 2), (2, 0), (0, 1)][ax]; m = np.eye(3, dtype=np.float32); m[i, i] = m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------- 牛 ----------------
def bull(p):
    p = p.copy(); side = p[..., 0].copy(); p[..., 0] = np.abs(p[..., 0])
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    d = ell(p, (0, 1.0, -.44), (.285, .37, .42))
    d = smin(d, ell(p, (0, .985, .06), (.315, .345, .62)), .1)
    d = smin(d, ell(p, (0, 1.06, .6), (.25, .28, .37)), .1)
    d = smin(d, cone(p, (0, 1.27, -.2), (0, 1.285, .7), .07, .06), .1)          # 背すじ
    d = smin(d, ell(p, (0, 1.37, -.46), (.1, .16, .25)), .1)                     # 肩のこぶ
    d = smin(d, cone(p, (.15, 1.25, .42), (.1, 1.2, .88), .055, .05), .07)       # 腰骨
    d = smin(d, cone(p, (0, 1.17, -.6), (0, 1.42, -1.1), .27, .155, 1.35), .11)  # 首
    d = smin(d, cone(p, (0, 1.06, -.93), (0, .76, -.62), .05, .1, 1.7), .16)      # 胸垂
    d = d + .0035 * np.sin(z * 62 + y * 9) * ss(.16, .27, x) * ss(-.3, -.12, z) * (1 - ss(.32, .45, z)) * ss(.75, .85, y) * (1 - ss(1.1, 1.22, y))  # あばら
    # 前脚
    d = smin(d, ell(p, (.2, 1.03, -.5), (.105, .3, .17), rot(0, .18)), .045)
    d = smin(d, cone(p, (.19, .92, -.5), (.18, .7, -.45), .11, .078), .05)
    d = smin(d, cone(p, (.18, .7, -.45), (.17, .45, -.47), .076, .05), .03)
    # 後ろ脚
    d = smin(d, ell(p, (.185, .95, .63), (.115, .31, .235), rot(0, -.12)), .05)
    d = smin(d, cone(p, (.19, .8, .56), (.18, .66, .6), .125, .09), .06)
    d = smin(d, cone(p, (.18, .68, .6), (.17, .48, .77), .082, .046), .04)
    d = smin(d, cone(p, (.17, .5, .8), (.175, .66, .7), .03, .03), .03)          # アキレス腱
    for zz, kz in ((-.47, .44), (.77, .46)):
        f = -.46 if zz < 0 else .71
        d = smin(d, ell(p, (.17, kz, zz), (.052, .062, .056)), .025)
        d = smin(d, cone(p, (.17, kz, zz), (.17, .13, f), .037, .033), .025)
        d = smin(d, cone(p, (.17, kz - .03, zz + .025), (.17, .14, f + .025), .02, .018), .015)
        d = smin(d, ell(p, (.17, .125, f), (.043, .042, .047)), .02)
        h = cone(p, (.17, .1, f - .01), (.17, .035, f - .04), .038, .056)
        h = smax(h, .004 - y, .008); h = smax(h, .006 - np.abs(x - .17) + ss(.075, .06, y) * 0 + np.where(y > .07, -1, 0) * .1, .004) if True else h
        d = smin(d, h, .012)
    # 頭
    H = cone(p, (0, 1.475, -1.22), (0, 1.375, -1.42), .118, .1)
    H = smin(H, cone(p, (0, 1.38, -1.42), (0, 1.215, -1.7), .092, .068), .05)
    H = smin(H, ell(p, (0, 1.19, -1.72), (.083, .066, .062)), .04)
    H = smin(H, cone(p, (.035, 1.33, -1.24), (.02, 1.14, -1.64), .07, .036), .05)
    H = smin(H, ell(p, (.085, 1.445, -1.35), (.032, .028, .055)), .03)
    H = smin(H, cone(p, (0, 1.56, -1.2), (.07, 1.555, -1.21), .045, .045), .04)
    H = smax(H, -ell(p, (.1, 1.405, -1.365), (.02, .02, .028)), .012)            # 目のくぼみ
    H = smax(H, -ell(p, (.043, 1.205, -1.783), (.017, .013, .022)), .008)        # 鼻の穴
    H = smax(H, -(np.maximum(np.abs(y - 1.158 - (z + 1.7) * .15) - .004, np.maximum(z + 1.56, -1.8 - z))), .008)  # 口
    ear = ell(p, (.215, 1.475, -1.17), (.115, .05, .02), rot(2, -.05) @ rot(1, .35))
    ear = smax(ear, -ell(p, (.225, 1.478, -1.195), (.085, .032, .018), rot(2, -.05) @ rot(1, .35)), .008)
    H = smin(H, ear, .025)
    horn = np.minimum(cone(p, (.075, 1.57, -1.2), (.17, 1.63, -1.21), .036, .028), cone(p, (.17, 1.63, -1.21), (.225, 1.74, -1.25), .028, .016))
    horn = np.minimum(horn, cone(p, (.225, 1.74, -1.25), (.222, 1.83, -1.3), .016, .005))
    H = smin(H, horn, .008)
    d = smin(d, H, .07)
    # しっぽ
    t = np.minimum(cone(p, (0, 1.24, .93), (0, 1.1, 1.0), .036, .028), cone(p, (0, 1.1, 1.0), (0, .72, 1.03), .026, .016))
    t = smin(t, ell(p, (0, .58, 1.035), (.035, .15, .035)), .03)
    return smin(d, t, .02)

BB = [ # 名前, 親, 位置, 骨の線分(終点), 太さ
 ('pelvis',-1,(0,1.08,.45),(0,1.08,.8),.24), ('chest',0,(0,1.08,.1),(0,1.08,-.5),.27), ('neck',1,(0,1.2,-.68),(0,1.4,-1.08),.17), ('head',2,(0,1.45,-1.15),(0,1.2,-1.7),.1),
 *[(f'f{s}{i}',par,pos,end,r) for s,sg,b in (('L',-1,4),('R',1,7)) for i,par,pos,end,r in ((0,1,(sg*.19,.98,-.5),(sg*.18,.5,-.46),.085),(1,b,(sg*.17,.44,-.47),(sg*.17,.16,-.46),.04),(2,b+1,(sg*.17,.125,-.46),(sg*.17,.03,-.5),.045))],
 *[(f'h{s}{i}',par,pos,end,r) for s,sg,b in (('L',-1,10),('R',1,14)) for i,par,pos,end,r in ((0,0,(sg*.18,1.0,.6),(sg*.19,.76,.55),.12),(1,b,(sg*.19,.72,.54),(sg*.17,.5,.76),.06),(2,b+1,(sg*.17,.47,.78),(sg*.17,.16,.72),.04),(3,b+2,(sg*.17,.125,.71),(sg*.17,.03,.67),.045))],
 ('tail1',0,(0,1.22,.94),(0,.98,1.01),.03), ('tail2',18,(0,.9,1.015),(0,.45,1.035),.035)]

# ---------------- 乗り手 ----------------
def rider(p, cloth=True):
    p = p.copy(); x0 = p[..., 0].copy(); p[..., 0] = np.abs(x0); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    # 腰を落とし、ひざを曲げて立つ
    d = cone(p, (.13, .1, .03), (.14, .43, -.1), .043, .056)
    d = np.minimum(d, 9)
    leg = smin(cone(p, (.145, .46, -.12), (.095, .74, .1), .078, .1), cone(p, (.14, .22, -.02), (.145, .46, -.12), .066, .078), .03)
    leg = leg + .006 * np.sin(y * 55 + z * 30 + np.sin(x0 * 40)) * ss(.2, .35, y)
    d = smin(d, leg, .015)
    foot = ell(p, (.135, .04, -.05), (.046, .036, .115)); foot = smax(foot, .006 - y, .01)
    d = smin(d, foot, .03)
    d = smin(d, ell(p, (0, .78, .11), (.165, .12, .125)), .05)
    top = smin(cone(p, (0, .82, .1), (0, 1.02, .05), .125, .135, .82), cone(p, (0, 1.02, .05), (0, 1.17, .02), .14, .125, .74), .05)
    top = smin(top, cone(p, (0, 1.22, .02), (.16, 1.2, .02), .065, .062), .05)
    top = top + .005 * np.sin(y * 48 + x0 * 26) * ss(.8, .9, y) + .004 * np.sin(x0 * 60 - y * 34)
    d = smin(d, top, .02)
    d = smin(d, cone(p, (0, 1.2, .02), (0, 1.33, -.01), .056, .05), .03)
    # 頭
    H = ell(p, (0, 1.425, -.025), (.078, .108, .095)); H = smin(H, ell(p, (0, 1.365, -.045), (.055, .055, .062)), .03)
    H = smin(H, cone(p, (0, 1.425, -.12), (0, 1.395, -.138), .012, .017), .015); H = smin(H, ell(p, (.081, 1.41, -.01), (.012, .03, .02)), .008)
    band = smax(ell(p, (0, 1.455, -.02), (.09, .085, .108)), 1.45 - y - .12 * (z + .02), .01)
    H = np.minimum(H, band); H = np.minimum(H, smin(cone(p, (0, 1.47, .085), (.05, 1.53, .13), .02, .012), cone(p, (0, 1.47, .085), (.045, 1.4, .13), .02, .01), .01))
    d = smin(d, H, .015)
    # 腕（少し開いて下ろした形）
    ar = smin(cone(p, (.185, 1.19, .02), (.3, .97, .02), .06, .054), cone(p, (.3, .97, .02), (.325, .9, .015), .054, .056), .02)
    ar = ar + .004 * np.sin(y * 70 + x0 * 20)
    fa = cone(p, (.3, .97, .02), (.395, .75, -.01), .04, .027)
    ha = smin(ell(p, (.415, .7, -.015), (.026, .046, .036), rot(2, .4)), cone(p, (.40, .72, -.04), (.415, .68, -.062), .013, .01), .01)
    ha = smin(ha, ell(p, (.43, .652, -.025), (.02, .03, .032), rot(2, .3)), .015)
    d = smin(d, smin(ar, smin(fa, ha, .02), .008), .03)
    return d
RB = [('hips',-1,(0,.8,.1),(0,.7,.1),.14),('chest',0,(0,.92,.08),(0,1.18,.02),.13),('head',1,(0,1.27,0),(0,1.45,-.02),.075),
 *[(f'{s}{i}',par,pos,end,r) for s,sg,b in (('L',-1,3),('R',1,5)) for i,par,pos,end,r in ((0,1,(sg*.18,1.19,.02),(sg*.29,.99,.02),.055),(1,b,(sg*.3,.97,.02),(sg*.42,.67,-.02),.034))]]

def grad(f, v, e=.002):
    n = np.stack([f(v + e * np.eye(3, dtype=np.float32)[i]) - f(v - e * np.eye(3, dtype=np.float32)[i]) for i in range(3)], -1)
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
def mesh(f, lo, hi, h, tris):
    ax = [np.arange(a, b + h, h, np.float32) for a, b in zip(lo, hi)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    vol = np.concatenate([f(c) for c in np.array_split(g, 12)], 0)
    v, t, _, _ = marching_cubes(vol, 0, spacing=(h, h, h)); v = (v + A(*lo)).astype(np.float32)
    v, t = fast_simplification.simplify(v, t.astype(np.int32), target_count=tris, agg=4)
    n = grad(f, v)
    ao = np.zeros(len(v), np.float32)
    for s, w in ((.03, 7), (.07, 3.2), (.14, 1.5), (.26, .8)): ao += w * np.maximum(0, s - f(v + n * s))
    # 面の向きをそろえる
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; fl = np.einsum('ij,ij->i', np.cross(b - a, c - a), n[t[:, 0]]) < 0; t[fl] = t[fl][:, ::-1]
    return v, t, n, np.exp(-ao * 1.5)
def skin(v, bones, sig):
    D = np.stack([cone(v, b[2], b[3], b[4], b[4]) / sig for b in bones], -1)
    # 左右で反対側の脚に引っぱられないように
    for i, b in enumerate(bones):
        if abs(b[2][0]) > .05: D[:, i] += 60 * np.maximum(0, -v[:, 0] * np.sign(b[2][0]) + .02)
    if len(bones) < 10: D[:, 3:] += 90 * ((v[:, 1] < .93) & (np.abs(v[:, 0]) < .275))[:, None]   # ズボンが腕に引かれないように
    w = np.exp(-(D - D.min(-1, keepdims=True))); idx = np.argsort(-w, -1)[:, :4]; w = np.take_along_axis(w, idx, -1); w /= w.sum(-1, keepdims=True)
    return idx.astype(np.uint8), w
mixc = lambda a, b, t: a + (b - a) * t[:, None]
C = lambda h: np.array([h >> 16, h >> 8 & 255, h & 255], np.float32)

def paint_bull(v, n, ao, rng, main, pale, dark, muz):
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; k = np.ones(len(v))
    big = np.sin(z * 5 + 1) * np.sin(y * 7) * .5 + np.sin(z * 11 + y * 9) * .2
    c = np.tile(C(main), (len(v), 1)) * (1 + .07 * big)[:, None]
    c = mixc(c, C(dark), .45 * ss(1.2, 1.42, y) * (z > -.95) + .35 * ss(-.55, -1.0, z) * ss(1.5, 1.2, y) * 0)
    c = mixc(c, C(pale), .75 * ss(.86, .68, y) * (z < 1.0) * ss(-1.0, -.8, z)); c = mixc(c, C(pale), .9 * ss(.5, .36, y))
    c = mixc(c, C(pale), .7 * ss(.72, .86, z) * ss(.2, .05, x) * ss(1.2, 1.08, y) * (z < .95))
    head = z < -1.15
    c = mixc(c, C(muz), head * ss(-1.56, -1.66, z)); c = mixc(c, C(0x2b211f), head * ss(-1.73, -1.765, z) * ss(1.15, 1.18, y))
    c = mixc(c, C(dark) * .55, head * ss(.05, .03, np.linalg.norm(v * A(0, 1, 1) + A(0, -1.405, 1.365), axis=-1)) * (x > .06))
    c = mixc(c, C(0xb9a78c), ((y > 1.585) & (z < -1.12)) * 1.); c = mixc(c, C(0x3a302a), ss(1.7, 1.8, y))
    c = mixc(c, C(0x2c231f), ss(.088, .078, y)); c = mixc(c, C(0x1f1714), ((z > .97) * ss(.74, .66, y)))
    return np.clip(c * (.34 + .66 * ao)[:, None], 0, 255)
def paint_rider(v, n, ao, scarf):
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; c = np.tile(C(0x8a5533), (len(v), 1)); armline = 1.235 - x * .0
    arm = x > .205; shirt = (y > .84) & (y < 1.29) & (~arm | (y > .885 + (x - .3) * .4)); pants = (y > .2) & (y <= .84) & (x < .26)
    c[pants] = C(0x24212b); c[shirt] = 245
    neck = (y > 1.262) | (y > 1.235) & (x < .062); c[neck] = C(0x8a5533); shirt &= ~neck
    c[(y > 1.438 - .12 * (z + .02) * 0) & (y > 1.45 - .12 * (z + .02) - .004) | (z > .088) & (y > 1.36)] = C(scarf)
    c[(np.abs(y - 1.418) < .012) & (z < -.075) & (np.abs(x - .032) < .015)] = C(0x1c1210); c[(np.abs(y - 1.437) < .006) & (z < -.075) & (np.abs(x - .034) < .022)] = C(0x1c1210)
    c[(np.abs(y - 1.362) < .006) & (z < -.09) & (x < .024)] = C(0x5e2f24)
    along = np.where(arm, y + (x - .2) * .35, y)
    return np.clip(c * (.36 + .64 * ao)[:, None], 0, 255), np.stack([np.where(shirt, .75, .25), along * 12], -1)

if __name__ == '__main__':
    rng = np.random.default_rng(3); head, blob = {}, b''
    def put(k, a):
        global blob
        blob += b'\0' * (-len(blob) % 4); head[k] = [a.dtype.str[1:], len(blob), a.size]; blob += a.tobytes()
    def pack(k, v, t, n, idx, w, cols, uv, bones):
        put(k + '.pos', np.round(v * 10000).astype(np.int16)); put(k + '.nor', np.round(n * 127).astype(np.int8)); put(k + '.idx', t.astype(np.uint16).ravel())
        wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(-1); put(k + '.si', idx); put(k + '.sw', wi.astype(np.uint8)); put(k + '.uv', uv.astype(np.float32))
        for i, c in enumerate(cols): put(f'{k}.c{i}', np.round(c).astype(np.uint8))
        head[k + '.bones'] = [[b[0], b[1], list(b[2])] for b in bones]; print(k, len(v), '頂点', len(t), '面')
    for name, tris in (('bull', 9000), ('bullL', 4200)):   # L は相手の組に使う軽い形
        v, t, n, ao = mesh(bull, (-.45, -.02, -1.86), (.45, 1.88, 1.14), .0125, tris)
        idx, w = skin(v, BB, .03); uv = np.stack([v[:, 2] * 1.6, (v[:, 1] + np.abs(v[:, 0]) * .6) * 1.6], -1)
        cols = [(0x84462a, 0xdfc6a4, 0x4e2818, 0xe9dcc6), (0xd2ab78, 0xf3e6cf, 0x9c7346, 0xefe4d2)] if name == 'bull' else [(0x3f2c25, 0x8f7560, 0x1f1512, 0xb7a48f), (0xa8693c, 0xe6cfae, 0x6b3b20, 0xe9dcc6)]
        pack(name, v, t, n, idx, w, [paint_bull(v, n, ao, rng, *c) for c in cols], uv, BB)
    for name, tris in (('rider', 6500), ('riderL', 3400)):
        v, t, n, ao = mesh(rider, (-.52, -.02, -.2), (.52, 1.6, .28), .0085, tris)
        idx, w = skin(v, RB, .016); c, uv = paint_rider(v, n, ao, 0x1f6b62 if name == 'riderL' else 0x8f1f22); pack(name, v, t, n, idx, w, [c], uv, RB)
    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open('assets/team.bin', 'wb').write(struct.pack('<I', len(j)) + j + blob); print(len(blob) // 1024, 'KB')
