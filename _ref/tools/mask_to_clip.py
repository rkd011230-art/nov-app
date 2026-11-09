"""Figma SVG 의 mask 를 같은 모양의 clipPath(도형 하나짜리)로 바꾼다.
Safari(WebKit)는 <img> 속 SVG 의 mask 를 1배 해상도로 그려 가려진 내용(선·아이콘·로고)이 흐려진다.
clipPath 도 도형이 하나일 때만 벡터로 자르므로(여러 개면 다시 그림 마스크로 그림) 도형 하나로 합쳐 둔다.
바꾸는 조건: alpha mask 의 불투명 단색 도형 / luminance mask 의 흰색 도형, transform·opacity 없음, 도형 1개,
도형이 mask 영역(x,y,width,height) 안. 조건 밖이면 그대로 두고 알린다.
usage: python mask_to_clip.py <svg> [...]   (제자리 수정)
"""
import re, sys

def num(a, k, d=0.0):
    m = re.search(r'\b%s="([-\d.e]+)"' % k, a); return float(m.group(1)) if m else d

def shape_to_d(tag, a):
    if tag == 'path': return re.search(r'\bd="([^"]*)"', a).group(1), None
    if tag == 'rect':
        x, y, w, h = num(a, 'x'), num(a, 'y'), num(a, 'width'), num(a, 'height')
        rx = num(a, 'rx', None) if 'rx=' in a else None; ry = num(a, 'ry', None) if 'ry=' in a else None
        rx = rx if rx is not None else (ry or 0); ry = ry if ry is not None else rx
        rx, ry = min(rx, w / 2), min(ry, h / 2)
        bb = (x, y, x + w, y + h)
        if not rx: return 'M%g %gH%gV%gH%gZ' % (x, y, x + w, y + h, x), bb
        return ('M%g %gH%gA%g %g 0 0 1 %g %gV%gA%g %g 0 0 1 %g %gH%gA%g %g 0 0 1 %g %gV%gA%g %g 0 0 1 %g %gZ' %
                (x + rx, y, x + w - rx, rx, ry, x + w, y + ry, y + h - ry, rx, ry, x + w - rx, y + h,
                 x + rx, rx, ry, x, y + h - ry, y + ry, rx, ry, x + rx, y)), bb
    if tag in ('ellipse', 'circle'):
        cx, cy = num(a, 'cx'), num(a, 'cy')
        rx = num(a, 'r') if tag == 'circle' else num(a, 'rx'); ry = num(a, 'r') if tag == 'circle' else num(a, 'ry')
        return ('M%g %gA%g %g 0 1 0 %g %gA%g %g 0 1 0 %g %gZ' % (cx - rx, cy, rx, ry, cx + rx, cy, rx, ry, cx - rx, cy),
                (cx - rx, cy - ry, cx + rx, cy + ry))
    return None, None

def path_bbox(d):
    v = [float(x) for x in re.findall(r'-?\d*\.?\d+(?:e-?\d+)?', d)]
    if re.search(r'[a-z]', d.replace('e-', '').replace('e', '')):   # 상대 명령은 범위 계산 생략
        return None
    # 절대 명령만: H/V 가 섞여 짝이 깨질 수 있으니 전체 숫자의 최소·최대로 느슨하게
    return (min(v), min(v), max(v), max(v))

def convert(t, path=''):
    n = 0; warn = []
    for m in list(re.finditer(r'<mask\b([^>]*)>(.*?)</mask>', t, re.S)):
        attrs, body = m.group(1), m.group(2)
        mid = re.search(r'\bid="([^"]+)"', attrs).group(1)
        if mid.endswith('_hole'): continue                        # split_shadow 가 만든 그림자 구멍 (흐린 그림자만 가림)
        alpha = 'mask-type:alpha' in attrs
        shapes = re.findall(r'<(path|rect|circle|ellipse|polygon)\b([^>]*?)/?>', body)
        why = None
        if len(shapes) != 1: why = 'shapes=%d' % len(shapes)
        elif re.search(r'transform|opacity', body): why = 'transform/opacity'
        else:
            tag, a = shapes[0]
            fill = re.search(r'\bfill="([^"]*)"', a); fill = fill.group(1) if fill else '#000'
            if alpha and (fill == 'none' or fill.startswith('url')): why = 'alpha fill ' + fill
            if not alpha and fill.lower() not in ('white', '#fff', '#ffffff'): why = 'lum fill ' + fill
        if why: warn.append('%s: %s 그대로 (%s)' % (path, mid, why)); continue
        d, bb = shape_to_d(tag, a)
        if d is None: warn.append('%s: %s 그대로 (tag %s)' % (path, mid, tag)); continue
        if re.search(r'stroke="(?!none)', a):
            # 테두리까지 가리는 mask: 축 정렬 사각형일 때만 테두리 절반만큼 넓힌 사각형(마스크 영역과 교집합)으로
            if tag == 'path' and re.fullmatch(r'\s*M[-\d. ]+([HVL][-\d. ]+)+Z\s*', d) and not re.search(r'[CSQTA]', d):
                v = [float(x) for x in re.findall(r'-?\d*\.?\d+', d)]
                xs = [v[0]] + [float(x) for x in re.findall(r'H(-?[\d.]+)', d)]; ys = [v[1]] + [float(x) for x in re.findall(r'V(-?[\d.]+)', d)]
                if 'L' in d: warn.append('%s: %s 그대로 (L 테두리)' % (path, mid)); continue
                bb = (min(xs), min(ys), max(xs), max(ys))
            elif tag != 'rect' or 'rx=' in a:
                warn.append('%s: %s 그대로 (테두리 있는 %s)' % (path, mid, tag)); continue
            sw = num(a, 'stroke-width', 1.0) / 2
            x0, y0, x1, y1 = bb[0] - sw, bb[1] - sw, bb[2] + sw, bb[3] + sw
            if 'x=' in attrs:
                x0, y0 = max(x0, num(attrs, 'x')), max(y0, num(attrs, 'y'))
                x1, y1 = min(x1, num(attrs, 'x') + num(attrs, 'width')), min(y1, num(attrs, 'y') + num(attrs, 'height'))
            d = 'M%g %gH%gV%gH%gZ' % (x0, y0, x1, y1, x0); bb = (x0, y0, x1, y1)
        if 'maskUnits="userSpaceOnUse"' in attrs and 'x=' in attrs:
            rx0, ry0 = num(attrs, 'x'), num(attrs, 'y'); rx1, ry1 = rx0 + num(attrs, 'width'), ry0 + num(attrs, 'height')
            if bb is None and tag == 'path': bb = path_bbox(d)
            if bb is not None and tag != 'path' and (bb[0] < rx0 - .01 or bb[1] < ry0 - .01 or bb[2] > rx1 + .01 or bb[3] > ry1 + .01):
                warn.append('%s: %s 그대로 (도형이 mask 영역 밖 %s vs %s)' % (path, mid, bb, (rx0, ry0, rx1, ry1))); continue
        new = '<clipPath id="%s"><path d="%s"/></clipPath>' % (mid, d)
        t = t.replace(m.group(0), new, 1)
        t = t.replace('mask="url(#%s)"' % mid, 'clip-path="url(#%s)"' % mid)
        n += 1
    return t, n, warn

if __name__ == '__main__':
    for p in sys.argv[1:]:
        t = open(p, encoding='utf-8').read()
        t2, n, warn = convert(t, p)
        if n: open(p, 'w', encoding='utf-8', newline='\n').write(t2)
        for w in warn: print('  !', w)
        if n: print(p, n, 'mask→clip')
