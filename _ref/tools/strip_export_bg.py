"""download_assets 통짜 SVG 에서 섹션·화면·카드 배경을 걷어낸다.
Figma 노드 export 는 조상 배경(섹션 #444444, 화면 #F3F4F6, 카드 흰 r16)을 합성해서 내보낸다.
usage: python strip_export_bg.py <file.svg> [...]   (제자리 수정, 지운 개수 출력)
"""
import re, sys

PATTERNS = [
    # export 바탕
    r'<rect width="[\d.]+" height="[\d.]+" fill="#414141"/>\s*',
    # 섹션 바탕·테두리 (좌표가 수천 단위)
    r'<path d="M-?\d{3,}[^"]*" fill="#444444"/>\s*',
    r'<path d="M-?\d{3,}[^"]*" fill="white" fill-opacity="0\.1"/>\s*',
    # 화면·헤더 프레임 바탕
    r'<rect (?:x="[-\d.]+" )?(?:y="[-\d.]+" )?width="(?:360|393)" height="[\d.]+"(?: transform="[^"]*")? fill="#F3F4F6"/>\s*',
    # 카드 흰 바탕 (r16). clipPath 안의 흰 사각형(rx 없음)은 건드리지 않는다
    r'<rect (?:x="[-\d.]+" )?(?:y="[-\d.]+" )?width="[\d.]+" height="[\d.]+"(?: transform="[^"]*")? rx="16" fill="white"/>\s*',
]

for path in sys.argv[1:]:
    s = open(path, encoding='utf-8').read()
    total = 0
    # clipPath·mask 안의 도형은 잘라내기용이라 지우면 그림 전체가 사라진다 → 잠시 빼 두었다가 되돌림
    keep = []
    def stash(m):
        keep.append(m.group(0))
        return f'@@KEEP{len(keep) - 1}@@'
    s = re.sub(r'<(clipPath|mask)\b.*?</\1>', stash, s, flags=re.S)
    for p in PATTERNS:
        s, n = re.subn(p, '', s)
        total += n
    s = re.sub(r'@@KEEP(\d+)@@', lambda m: keep[int(m.group(1))], s)
    open(path, 'w', encoding='utf-8').write(s)
    left = re.findall(r'fill="(#414141|#444444|#F3F4F6)"', s)
    print(f'{path}: removed {total}, leftover bg fills {left}')
