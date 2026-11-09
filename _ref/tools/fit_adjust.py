# fit_adjust.py <raw.png> <figma_render_small.png> <out_prefix>
# Figma 이미지 보정(노출·하이라이트·섀도)을 원본→Figma 렌더 쌍에서 곡선으로 맞추고 오차를 잰다
import sys, numpy as np
from PIL import Image
raw = Image.open(sys.argv[1]).convert('RGBA'); cur = Image.open(sys.argv[2]).convert('RGBA'); out = sys.argv[3]
small = np.asarray(raw.resize(cur.size, Image.LANCZOS)).astype(float)
c = np.asarray(cur).astype(float)
m = (small[..., 3] > 250) & (c[..., 3] > 250)
print('pixels used', m.sum(), 'alpha diff mean', np.abs(small[..., 3] - c[..., 3]).mean())
res = {}
# A: per-channel LUT
luts = []
for ch in range(3):
    x = small[..., ch][m]; y = c[..., ch][m]
    lut = np.zeros(256); cnt = np.zeros(256)
    np.add.at(lut, np.clip(x.round().astype(int), 0, 255), y); np.add.at(cnt, np.clip(x.round().astype(int), 0, 255), 1)
    have = cnt > 0; lut[have] /= cnt[have]
    lut = np.interp(np.arange(256), np.arange(256)[have], lut[have])
    luts.append(lut)
def applyA(a):
    o = a.copy()
    for ch in range(3): o[..., ch] = np.interp(a[..., ch], np.arange(256), luts[ch])
    return o
# B: luminance curve, applied as ratio on RGB
Y = lambda a: 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
ys, yc = Y(small)[m], Y(c)[m]
lutY = np.zeros(256); cnt = np.zeros(256)
np.add.at(lutY, ys.round().astype(int).clip(0, 255), yc); np.add.at(cnt, ys.round().astype(int).clip(0, 255), 1)
have = cnt > 0; lutY[have] /= cnt[have]; lutY = np.interp(np.arange(256), np.arange(256)[have], lutY[have])
def applyB(a):
    y = Y(a); y2 = np.interp(y, np.arange(256), lutY); r = np.where(y > 0, y2 / np.maximum(y, 1e-6), 1)
    o = a.copy(); o[..., :3] = np.clip(a[..., :3] * r[..., None], 0, 255); return o
for name, f in (('A_perchannel', applyA), ('B_luma', applyB)):
    pred = f(small)
    err = np.abs(pred[..., :3] - c[..., :3])[m]
    res[name] = err.mean()
    print(name, 'mean', round(err.mean(), 2), 'p99', round(np.percentile(err, 99), 1), 'max', err.max())
best = min(res, key=res.get); f = applyA if best == 'A_perchannel' else applyB
full = np.asarray(raw).astype(float); adj = f(full)
img = Image.fromarray(np.clip(adj, 0, 255).round().astype(np.uint8), 'RGBA')
img.save(out + '-1024.png'); print('best', best, '→', out + '-1024.png')
np.save(out + '-luts.npy', np.array(luts))
