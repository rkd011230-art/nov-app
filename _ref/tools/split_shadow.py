"""Figma SVG 의 그림자 필터를 '그림자 층 + 필터 없는 본체' 로 나눈다.
Safari(WebKit)는 <img> 속 SVG 의 filter 를 1배 해상도로 그려, 필터를 거친 본체까지 깨진다.
본체를 필터 밖으로 빼면 본체는 벡터 그대로(기기 해상도) 그려지고, 흐린 그림자만 낮은 해상도로 남는다(흐려서 티 안 남).
- 그림자 층: 원래 필터에서 SourceGraphic 합성(result="shape") 앞까지만 = 그림자만. 'out'(본체 밑 그림자 빼기)은
  본체가 불투명하면 지운다(1배로 뚫린 구멍이 본체 가장자리 밖으로 비쳐 흰 테가 생기므로). 반투명 본체면 'out' 을
  남긴다(그림자가 비쳐 보이면 안 되므로. 구멍 경계는 1배지만 흐린 그림자 쪽이라 티 안 남).
- 안쪽 그림자(inner shadow)가 있으면 본체 위에 그 층만 따로 그리고 본체 모양 clipPath 로 자른다.
usage: python split_shadow.py <svg> [...]   (제자리 수정)
"""
import re, sys

def find_close(t, start):
    """t[start] 가 '<g' 인 요소의 닫는 '</g>' 끝 위치."""
    depth = 0; i = start
    tag = re.compile(r'<(/?)g\b[^>]*?(/?)>')
    for m in tag.finditer(t, start):
        if m.group(1): depth -= 1
        elif not m.group(2): depth += 1
        if depth == 0: return m.start(), m.end()
    raise ValueError('unbalanced')

def strip_defs(s):
    s = re.sub(r'<(mask|clipPath|linearGradient|radialGradient|pattern)\b[^>]*>.*?</\1>', '', s, flags=re.S)
    s = re.sub(r'\s(?:id|data-figma-[\w-]+)="[^"]*"', '', s)
    return s

def translucent(inner, t):
    if re.search(r'(fill-opacity|opacity|stop-opacity)="0?\.\d+"', inner): return True
    for gid in re.findall(r'url\(#([^)]+)\)', inner):
        m = re.search(r'<(linearGradient|radialGradient) id="%s".*?</\1>' % re.escape(gid), t, re.S)
        if m and re.search(r'stop-opacity="0?\.\d+"', m.group(0)): return True
    return False

def shapes_only(inner):
    body = re.sub(r'<(mask|clipPath)\b.*?</\1>', '', strip_defs(inner), flags=re.S)
    tags = set(re.findall(r'<(\w+)', body))
    return tags <= {'path', 'rect', 'circle', 'ellipse', 'polygon'}, body

def convert(t):
    n = 0; extra_defs = []
    pos = 0
    while True:
        m = re.compile(r'<g\b([^>]*?)\sfilter="url\(#([^)]+)\)"([^>]*)>').search(t, pos)
        if not m: break
        fid = m.group(2)
        fm = re.search(r'(<filter id="%s"[^>]*>)(.*?)</filter>' % re.escape(fid), t, re.S)
        prims = fm.group(2)
        src = re.search(r'<feBlend mode="normal" in="SourceGraphic"[^>]*result="shape"/>', prims)
        if not src or 'hardAlpha' not in prims[:src.start()]:
            pos = m.end(); continue        # 레이어 흐림(본체가 흐려지는 효과)은 건드리지 않음
        close_s, close_e = find_close(t, m.start())
        inner = t[m.end():close_s]
        before, after = prims[:src.start()], prims[src.end():]
        trans = translucent(inner, t)
        sh_prims = before if trans else re.sub(r'\s*<feComposite in2="hardAlpha" operator="out"/>', '', before)
        head = fm.group(1)
        extra_defs.append(head.replace('id="%s"' % fid, 'id="%s_sh"' % fid) + sh_prims.rstrip() + '\n</filter>')
        copy = strip_defs(inner)
        layers = []
        layers.append('<g filter="url(#%s_sh)">%s</g>' % (fid, copy))
        layers.append(inner)
        if after.strip():   # 안쪽 그림자
            in_prims = re.sub(r'\s*<feBlend mode="normal" in2="shape"[^>]*/>\s*$', '', after.rstrip())
            extra_defs.append(head.replace('id="%s"' % fid, 'id="%s_in"' % fid) + in_prims + '\n</filter>')
            ok, body = shapes_only(inner)
            if ok:
                extra_defs.append('<clipPath id="%s_clip">%s</clipPath>' % (fid, body))
                layers.append('<g clip-path="url(#%s_clip)"><g filter="url(#%s_in)">%s</g></g>' % (fid, fid, copy))
            else:
                layers.append('<g filter="url(#%s_in)">%s</g>' % (fid, copy))
        attrs = (m.group(1) + m.group(3)).rstrip()
        new = '<g%s>\n%s\n</g>' % (attrs, '\n'.join(l.strip('\n') for l in layers))
        t = t[:m.start()] + new + t[close_e:]
        pos = m.start() + len(new); n += 1
    if extra_defs:
        t = t.replace('</defs>', '\n'.join(extra_defs) + '\n</defs>', 1)
    return t, n

if __name__ == '__main__':
    for p in sys.argv[1:]:
        t = open(p, encoding='utf-8').read()
        t2, n = convert(t)
        if n:
            open(p, 'w', encoding='utf-8', newline='\n').write(t2)
        print(p, n, 'split')
