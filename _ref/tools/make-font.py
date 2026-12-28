"""앱에 나오는 글자만 담은 글꼴을 만든다. 새 글자가 든 문구를 넣었을 때 한 번 돌린다(flow.mjs 의 '글꼴_글자' 가 알려 준다)
    pip install fonttools brotli
    python _ref/tools/make-font.py
만드는 것(직접 고치지 않는다): assets/font/nov-sans-*.woff2 · assets/font/OFL.txt · css/font.css · css/font-rare.css
글자가 그대로면 파일도 그대로다. Pretendard 원본은 임시 폴더에 받아 두고 다시 쓴다."""
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools import subset

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/font'
VERSION = '1.3.9'
CDN = f'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v{VERSION}/'
STATIC = 'packages/pretendard/dist/web/static/'
WEIGHTS = {400: 'Regular', 500: 'Medium', 600: 'SemiBold'}  # 화면에 쓰는 굵기. 늘리면 여기에 더한다
HOME = (500, 600)  # 그 가운데 홈에 쓰는 굵기
NAME = 'Nov Sans'  # Pretendard 는 라이선스(OFL)의 예약된 이름이라, 글자를 덜어 낸 파일에는 쓸 수 없다


def fetch(path):
    kept = Path(tempfile.gettempdir()) / f'nov-font-{VERSION}' / path.rsplit('/', 1)[-1]
    if not kept.exists():
        kept.parent.mkdir(exist_ok=True)
        with urllib.request.urlopen(CDN + path) as r:
            kept.write_bytes(r.read())
    return kept


def codes(ranges):
    for part in ranges.split(','):
        a, _, b = part.strip()[2:].partition('-')
        yield from range(int(a, 16), int(b or a, 16) + 1)


def ranges(found):
    runs = []
    for c in sorted(found):
        if runs and runs[-1][1] == c - 1:
            runs[-1][1] = c
        else:
            runs.append([c, c])
    return ','.join(f'U+{a:x}' + (f'-{b:x}' if b > a else '') for a, b in runs)


def face(family, weight, url, found=()):
    only = f' unicode-range: {ranges(found)};' if found else ''
    return f'@font-face {{ font-family: "{family}"; font-weight: {weight}; font-display: swap; src: url("{url}") format("woff2");{only} }}\n'


def make(weight, end, chars):
    o = subset.Options()
    o.layout_features = ['*']  # 자간과 대체 글리프를 그대로 둔다
    o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 7, 13, 14, 16, 17]
    o.name_languages = ['*']
    o.notdef_outline = True
    o.flavor = 'woff2'
    font = subset.load_font(str(fetch(f'{STATIC}woff2/Pretendard-{WEIGHTS[weight]}.woff2')), o)
    lost = [c for c in chars if ord(c) not in font.getBestCmap()]
    s = subset.Subsetter(o)
    s.populate(text=chars)
    s.subset(font)
    for n in font['name'].names:
        if n.nameID in (1, 3, 4, 6, 16):
            n.string = str(n).replace('Pretendard', NAME if n.nameID in (1, 4, 16) else NAME.replace(' ', ''))
        elif n.nameID == 0:
            n.string = f'{n}. Subset of Pretendard {VERSION}, renamed to {NAME}'
    file = OUT / f'nov-sans-{weight}{end}.woff2'
    subset.save_font(font, str(file), o)
    return f'{file.name}  {file.stat().st_size / 1024:.1f}KB  글자 {len(chars)}', lost


def main():
    parts = json.loads(subprocess.run(['node', str(ROOT / '_ref/tools/font-chars.mjs')], capture_output=True, check=True).stdout)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'OFL.txt').write_bytes(fetch('LICENSE').read_bytes())
    for style in WEIGHTS.values():
        fetch(f'{STATIC}woff2/Pretendard-{style}.woff2')
    home, rest = parts['home'], parts['rest']
    jobs = [(w, '', home + rest) for w in WEIGHTS] + [(w, '-home', home) for w in HOME]
    with ProcessPoolExecutor() as pool:
        made = list(pool.map(make, *zip(*jobs)))
    print(*[line for line, _ in made], sep='\n')

    css = f'''/* 글꼴. _ref/tools/make-font.py 가 만든다 → 직접 고치지 않는다
   앱에 나오는 글자만 담은 Pretendard {VERSION}. 그 밖의 글자는 font-rare.css
   홈은 {NAME} Home 을 쓴다: 홈의 글자만 담은 작은 파일이 먼저 오고, 홈에 없던 글자가 나오면 전체 파일로 그린다 */
'''
    for w in WEIGHTS:
        css += face(NAME, w, f'../assets/font/nov-sans-{w}.woff2')
    for w in WEIGHTS:
        if w in HOME:
            css += face(NAME + ' Home', w, f'../assets/font/nov-sans-{w}-home.woff2', map(ord, home))
        css += face(NAME + ' Home', w, f'../assets/font/nov-sans-{w}.woff2', map(ord, rest) if w in HOME else ())
    (ROOT / 'css/font.css').write_text(css, 'utf-8', newline='\n')

    css = '''/* 드문 글자의 글꼴. _ref/tools/make-font.py 가 만든다 → 직접 고치지 않는다
   사용자가 치는 드문 글자나 글꼴을 다시 만들기 전의 새 문구가 나올 때만 그 조각을 받는다. 공식 조각에서 font.css 에 담은 글자를 뺀 범위다
   길어서 문서 맨 뒤에 한 벌만 싣는다(app/read-page.ts) */
'''
    have = {ord(c) for c in home + rest}
    for official in re.findall(r'@font-face\{([^}]*)\}', fetch('dist/web/static/pretendard-dynamic-subset.min.css').read_text('utf-8')):
        w = int(re.search(r'font-weight:(\d+)', official)[1])
        left = set(codes(re.search(r'unicode-range:(.*)$', official)[1])) - have
        if w in WEIGHTS and left:
            css += face('Pretendard', w, CDN + STATIC + 'woff2-dynamic-subset/' + re.search(r'[\w-]+\.subset\.\d+\.woff2', official)[0], left)
    (ROOT / 'css/font-rare.css').write_text(css, 'utf-8', newline='\n')
    lost = {c for _, some in made for c in some}
    if lost:
        sys.exit(f'Pretendard 에 없는 글자: {" ".join(lost)} → index.html 에서 <span class="han"> 으로 감쌀 것')


if __name__ == '__main__':
    main()
