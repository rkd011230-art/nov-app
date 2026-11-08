"""구간별로 웹이 Figma 보다 몇 px 어긋났는지 자동으로 찾는다 (박스 json 없이).
usage: python shift.py <figma.png> <web.png> [band=32] [x0 x1]
높이 band 씩 잘라, 웹을 (dx,dy) ±6 범위로 옮겨 가며 차이가 가장 작아지는 이동을 찾는다.
0 이 아닌 이동이 나오고 오차가 확실히 줄면 출력 → 그 구간의 요소가 그만큼 어긋난 것.
"""
import sys
from PIL import Image, ImageChops

fig = Image.open(sys.argv[1]).convert('L')
web = Image.open(sys.argv[2]).convert('L')
band = int(sys.argv[3]) if len(sys.argv) > 3 else 32
W = fig.width
x0, x1 = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, W)
H = min(fig.height, web.height)
R = 6

def err(a, b):
    h = ImageChops.difference(a, b).histogram()
    return sum(i * c for i, c in enumerate(h)) / max(1, sum(h))

def flat(im):
    lo, hi = im.getextrema()
    return hi - lo < 25

found = 0
for y in range(R, H - band - R, band):
    ref = fig.crop((x0 + R, y, x1 - R, y + band))
    if flat(ref):
        continue
    base = err(ref, web.crop((x0 + R, y, x1 - R, y + band)))
    best = (base, 0, 0)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            e = err(ref, web.crop((x0 + R + dx, y + dy, x1 - R + dx, y + band + dy)))
            if e < best[0] - 0.01:
                best = (e, dx, dy)
    e, dx, dy = best
    if (dx, dy) != (0, 0) and e < base * 0.7 and base > 1.5:
        found += 1
        print(f'y {y:5d}-{y+band:5d}  web 을 dx {dx:+d} dy {dy:+d} 옮기면 맞음  (오차 {base:5.1f} -> {e:5.1f})')
print('어긋난 구간', found)
