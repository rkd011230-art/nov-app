"""Figma 렌더와 웹 스크린샷 대조.
usage: python cmp.py <figma.png> <web.png> <out_prefix> [y0 y1 ...pairs]
- 밴드별(8px) 평균 차이를 출력
- 지정 구간마다 [Figma | Web | Diff] 를 2배로 붙인 이미지 저장
"""
import sys
from PIL import Image, ImageChops

fig = Image.open(sys.argv[1]).convert('RGB')
web = Image.open(sys.argv[2]).convert('RGB')
out = sys.argv[3]
W, H = fig.size
web = web.crop((0, 0, W, H))
diff = ImageChops.difference(fig, web)

band = 8
rows = []
for y in range(0, H, band):
    box = diff.crop((0, y, W, min(H, y + band))).convert('L')
    hist = box.histogram()
    n = sum(hist)
    mean = sum(i * c for i, c in enumerate(hist)) / n
    big = sum(hist[40:]) / n
    rows.append((y, mean, big))
bad = [r for r in rows if r[2] > 0.02]
print('bands with >2% px diff>40:', len(bad), 'of', len(rows))
for y, m, b in bad:
    print(f'  y {y:4d}-{y+band:4d}  mean {m:5.1f}  big {b*100:5.1f}%')

pairs = sys.argv[4:]
for i in range(0, len(pairs), 2):
    y0, y1 = int(pairs[i]), int(pairs[i + 1])
    a = fig.crop((0, y0, W, y1)); b = web.crop((0, y0, W, y1))
    d = diff.crop((0, y0, W, y1)).point(lambda v: min(255, v * 3))
    canvas = Image.new('RGB', (W * 3 + 20, y1 - y0), 'white')
    canvas.paste(a, (0, 0)); canvas.paste(b, (W + 10, 0)); canvas.paste(d, (W * 2 + 20, 0))
    canvas = canvas.resize((canvas.width * 2, canvas.height * 2), Image.NEAREST)
    canvas.save(f'{out}_{y0}-{y1}.png')
    print('saved', f'{out}_{y0}-{y1}.png')
