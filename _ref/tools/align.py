"""요소별로 웹이 Figma 보다 몇 px 어긋났는지 잰다.
usage: python align.py <figma.png> <web.png> <boxes.json> [dx_offset_for_right_anchored]
boxes.json: {"name": [x0,y0,x1,y1], ...}
출력: 이름, 최적 이동(dx,dy) — 웹을 이만큼 옮기면 Figma 와 맞음, 이동 전/후 오차
"""
import sys, json
from PIL import Image, ImageChops

fig = Image.open(sys.argv[1]).convert('L')
web = Image.open(sys.argv[2]).convert('L')
boxes = json.load(open(sys.argv[3], encoding='utf-8'))
R = 4

def err(a, b):
    d = ImageChops.difference(a, b)
    h = d.histogram()
    return sum(i * c for i, c in enumerate(h)) / max(1, sum(h))

for name, (x0, y0, x1, y1) in boxes.items():
    ref = fig.crop((x0, y0, x1, y1))
    base = err(ref, web.crop((x0, y0, x1, y1)))
    best = (base, 0, 0)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            e = err(ref, web.crop((x0 + dx, y0 + dy, x1 + dx, y1 + dy)))
            if e < best[0] - 0.05:
                best = (e, dx, dy)
    e, dx, dy = best
    flag = '' if (dx, dy) == (0, 0) else '  <-- web 이 (' + str(-dx) + ',' + str(-dy) + ') 만큼 어긋남'
    print(f'{name:22s} err {base:5.1f} -> {e:5.1f}  shift dx {dx:+d} dy {dy:+d}{flag}')
