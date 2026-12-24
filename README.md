# Nov — 강용선 앱 (Figma → 앱)

Figma `xnZg8ukl3gdChjaRIRy0Vg` (58 강용선) 페이지 `최종작업중`(`1251:5316`)의 360 섹션(`1883:6273`)과 393 섹션(`1963:6950`)을 **폰에 설치해 쓰는 웹 앱(PWA)** 으로 만든다. Starbucks UX 와 같은 구조: 화면 원본은 순수 HTML/CSS/JS, Next.js 가 감싸서 앱 설정(manifest·아이콘·안전 영역)을 붙인다. 360~440 폭에서 유동, **360 과 393 이 검수 기준점**.

## 화면

| 화면 | 주소 | CSS | Figma 360 | Figma 393 | 상태 |
|---|---|---|---|---|---|
| 홈 A | `#/` | `css/home.css` | `1945:6909` | `1964:7040` | 완료 2026-11-08 |
| 107 상품 목록 | `#/list` | `css/list.css` | `1893:3697` | `1979:7678` | 완료 2026-11-09 |
| 105 상품 상세 (+분배금 펼침) | `#/detail` | `css/detail.css` | `1937:6909` (펼침 `1955:6922`) | `2009:7678` (펼침 `2016:7678`) | 완료 2026-11-09 |
| 99 뉴스 | `#/news` | `css/news.css` | `1877:3713` | `1979:8031` | 완료 2026-11-09 |
| 106 관심 | `#/watch` | `css/watch.css` | `1883:7261` | `2023:7962` (다시 만듦) | 완료 2026-11-09 |
| 104 일일브리핑 | `#/briefing` | `css/briefing.css` | `1893:4050` | `1979:8295` | 완료 2026-11-09 |
| 100·101 AI | `#/ai` | `css/ai.css` | `1893:4277`·`1893:4115` | `1979:8519`·`1979:8357` | 완료 2026-11-09 |
| 103 AI 대화 | `#/ai-chat` | `css/ai-chat.css` | `1893:4439` | `1979:8681` | 완료 2026-11-09 |
| 102 내부자 거래 | `#/insider` | `css/insider.css` | `1893:4585` | `1979:8824` | 완료 2026-11-09 |
| 홈 B (투자 개요 접힘) | `#/` 손잡이 누름 | `css/home.css` | `1945:7126` | `1964:7346` | 완료 2026-11-09 |

홈 B(`1945:7126`)는 위 시트가 접힌 상태라 따로 다룬다.

### 새 화면 110~245 (2026-12-24)

위 화면들에서 이어지는 화면 102개. 모두 `css/sub.css` 하나를 함께 쓴다. 주소는 `#/이름`, 숫자는 Figma 화면 번호다. 번호가 여럿이면 같은 화면의 다른 상태(탭·창·다 찬 모습)다. **360·393 노드 번호는 `index.html` 의 화면마다 앞에 있는 `<!-- @screen … -->` 주석**에 적어 두었다.

| 묶음 | 화면 |
|---|---|
| 알림·메뉴·검색 | `notice` 168·237 · `menu` 124·178(로그아웃 창) · `search` 122 |
| 내 투자 | `invest` 110·111(테마 시트) · `propensity` 112·164~167·207~209 · `forecast` 170 · `calendar` 120 · `rebalance` 121 |
| 주문·분배금 | `order-buy` 114·115(확인 창) · `order-buy-done` 116 · `order-sell` 127·128(확인 창) · `order-sell-done` 129 · `orders` 210 · `order-buy-view` 239 · `order-sell-view` 229 · `dividends` 211 |
| 포인트·송금 | `points` 113 · `point-invest` 174·234 · `point-amount` 213 · `point-done` 175·242 · `point-log` 212 · `send` 176·235 · `send-amount` 214 · `send-done` 177·243 |
| 투자 성향 설문 | `survey-1`~`survey-20`(Figma 번호는 문항 순서와 다르다 → 주석을 볼 것) · `survey-review` 159·160(확인 창) · `survey-sheet` 161·162(다시 하기 시트)·163(횟수를 다 쓴 창) · `survey-done` 144 |
| 읽을거리 | `index` 118 · `article` 171 · `column` 117 · `basics` 119 · `basics-post` 172 · `ai-answer` 169 |
| 내 정보 | `me` 125·181(사진 고르기 시트) · `me-add` 182 · `my-file` 200 · `my-file-done` 226 · `my-file-get` 238 · `fix-info` 201·240 · `fix-name` 223 · `fix-phone` 224 · `fix-address` 225 · `find-address` 236 · `stop` 202 · `stop-done` 227 · `erase` 203 · `erase-done` 228 · `privacy-officer` 204 |
| 연결·인증 | `mydata` 130·188(모두 끊기 창) · `bank` 186·187(끊기 창) · `link-account` 183·222 · `link-consent` 184 · `verify` 215·244·245(잠김 창) · `link-done` 185 · `cert` 131·191(없애기 창)·221·241 · `cert-renew` 189 · `cert-done` 220 · `pin` 190·216·217 · `pin-forgot` 219 · `pin-done` 218 |
| 설정·도움 | `alarm` 132 · `quiet` 192 · `help` 133 · `help-answer` 145 · `help-chat` 193 · `help-mail` 179 · `help-list` 194 |
| 약관·안내 | `terms` 134 · `terms-service` 180 · `terms-privacy` 195 · `terms-efin` 196 · `terms-mydata` 197 · 바뀌기 전 약관은 뒤에 `-old`(230~233) · `risk` 198 · `fee` 199 · `privacy` 146 · `rights` 147 |
| 탈퇴 | `leave` 148·205(확인 창) · `leave-done` 206 |
| 원래 화면에 붙은 것 | `list`·`watch` 의 필터 시트 123(`2957:9365`·`2957:9714`) · `detail` 의 '상세정보' 탭 173(`3021:13849`·`3021:14194`) |

## 실행

```bash
npm install
npm run dev     # http://localhost:5180  (predev 가 assets·js·preview.html 을 public 으로 복사)
npm run build
npm run start   # 빌드본을 http://localhost:5180 에서
```

- 미리보기: `http://localhost:5180/preview.html` — 360·393·440 폰 세 개가 각각 앱으로 돈다. 위 버튼이나 '모든 화면에서 고르기' 목록으로 화면을 고른다(목록은 앱에서 읽어 와서 고칠 것이 없다).
- CSS 는 빌드에 묶이므로 고친 뒤 `npm run build` 다시. JS·이미지는 `node scripts/prepare-public.cjs` 로 복사만 다시 해도 된다(`next start` 는 시작 때의 public 목록을 쓰므로 새 파일은 서버 재시작).
- Next 없이 보기: Nov 폴더에서 `python -m http.server 8731` → `http://127.0.0.1:8731/` (manifest 는 없음).

## 구조

```
index.html          모든 화면 마크업 원본. <section class="screen" data-screen="이름">, 새 화면은 screen--sub 가 더 붙는다. 창은 <dialog id="dlg-…">
css/base.css        토큰·글자·칩·버튼·하트 + 앱 틀(.screen) + 상태바 자리(.top-veil) + 설치 모드 규칙
css/<화면>.css      화면 전용
css/sub.css         새 화면(110~245)이 함께 쓰는 모양 → 화면마다 하나씩 있는 모양 → 창(.dlg 가운데 · .sheet 아래) → 맨 끝은 간격 이름(mt-20 = 위 20px)
js/app.js           화면 전환(#/ 경로, 앞으로=오른쪽에서 밀려 들어옴, 뒤로=반대), 뒤로가기 기록, 링크에 붙이는 말(data-back·tab·replace·swap·unwind), 창 열고 닫기, window.Nov
css/tabbar.css      탭바(홈·뉴스·관심·AI + 검색) — 홈·뉴스·관심·AI 는 화면 아래 고정, 103 은 위 760
assets/tab/         탭 아이콘 (꺼짐 <이름>.svg / 켜짐 <이름>-on.svg, Figma 에서 받음)
js/common.js        하트 토글, 새로고침 회전, 정렬 칩 단일 선택, 더보기↔접기, 검색어 지우기 + 새 화면의 부품(탭·고르기·접는 줄·거르기·빼고 더하기·숫자판)
js/flows.js         값이 이어지는 일: 설문·주문·포인트 투자·송금·비밀번호·계좌 연결·알림·문의·검색·내 정보·파일. data-act·data-bind·data-need 쓰는 법은 파일 머리에
assets/art/         새 화면의 유리 결 그림(Figma 그림 틀 `2965:9415`, 쓰는 크기의 3배 webp). assets/bank/ 는 은행 표시
app/layout.tsx      Apple 웹앱·뷰포트 메타, CSS 묶기
app/page.tsx        index.html 의 body 를 그대로 그리고 JS 세 개를 붙임
app/manifest.ts     /manifest.webmanifest (fullscreen, 세로, 아이콘)
assets/img/app-icon.svg   앱 아이콘 원본 (파랑 #2B8EFF + 탭바 AI 자리 Nov 심볼 `1945:7348`)
public/icons/*.png  홈 화면 아이콘 4장 — `sh _ref/tools/make-pwa-icons.sh` 로 재생성
scripts/prepare-public.cjs  assets·js·preview.html → public 복사 (public/assets·js 는 생성물)
_ref/               검수용 (Figma 렌더, 웹 캡처, 도구) — 배포 대상 아님
```

## 앱으로 설치했을 때

- 그려 넣은 `9:41` 상태바는 쓰지 않는다. 실제 폰 상태바를 쓰고, 디자인의 상태바 자리(홈 49 / 목록 54)는 그라데이션 띠(`.top-veil`)만 남긴다.
- **안드로이드(fullscreen)**: 폰 상태바가 숨으므로 디자인의 상태바 자리를 그대로 둔다. 노치가 그 자리보다 크면 그만큼만 내린다.
- **iPhone(standalone, 상태바 글자 검정 `default`)**: 폰 상태바가 화면 밖 위에 놓이므로 디자인의 상태바 자리를 접는다. 화면이 밝아서 흰 글자(`black-translucent`, 스타벅스 설정)는 쓰지 않았다.
- 조정은 화면마다 `--top-shift` 하나로: 홈은 투자 개요 시트 높이와 안의 요소, 목록은 고정 헤더 높이와 안의 요소를 같이 옮긴다. 아래쪽은 `--safe-bottom` 만큼 여백을 더한다.
- 실제 기기(iPhone·안드로이드) 설치 확인은 아직 안 했다. 휴대폰에서는 HTTPS 배포 주소가 있어야 설치할 수 있다.

## 반응형 규칙 (360 → 393 에서 Figma 가 움직인 방식 그대로)

- 좌우 여백 16 고정. 폭 꽉 찬 요소(버튼·카드·구분선)는 늘어난다.
- 오른쪽에 붙는 요소(하트·가격·알림·메뉴·투자 성향 배지)는 `right` 로 잡는다.
- 홈 도넛 묶음은 오른쪽 기준으로 통째 이동: `left: calc(360에서의 x + (100% - 360px))`.
- 2열 카드는 `grid 1fr 1fr`, 간격 10(홈)·11(107). 가로 스크롤 카드(뉴스 188)·칩 줄은 폭 고정.
- 두 시안이 서로 다른 값을 쓴 곳(107 검색창)은 `--k`(360 대비 늘어난 폭)로 보간: `calc(360값 + var(--k) * (393값-360값)/33)`.
- 107 상품명은 자연 줄바꿈 + 오른쪽 41px 하트 자리. Figma 가 단어 안에서 끊은 곳만 `<wbr>`(미국|S&P500, 혼합|채권배당). 360·393 줄 수가 Figma 와 같다.
- 하트는 버튼 32 안에 켜짐·꺼짐 그림을 둘 다 넣고 `aria-pressed` 로 CSS 가 바꾼다. 꺼짐은 107 시안의 회색 하트(#9d9d9d).
- 글자: 14px 이상 자간 -2%, 13px 이하 -1%. 줄높이는 Figma 반올림 값을 px 로(`base.css` 의 `.t-*`).
- ETF 이름은 자르지 않고 단어 단위 줄바꿈(`word-break: keep-all`).

## 검수

```sh
# 1) 360·393 캡처 (헤드리스 Chrome 은 창 최소 폭이 500이라 _ref/frame.html iframe 으로 폭을 고정)
sh _ref/tools/shot.sh "index.html#/" home 2042
sh _ref/tools/shot.sh "index.html#/list" list 1341
sh _ref/tools/shot.sh "index.html#/detail" detail 3542
sh _ref/tools/shot.sh "index.html#/detail" detail-open 3928 "[data-toggle-rows]"
sh _ref/tools/shot.sh "index.html#/" homeb 1869 ".ov-handle"   # 홈 B
python _ref/tools/shift.py _ref/news-360.png _ref/web-news-360.png   # 구간별 몇 px 어긋났는지 자동 (박스 json 불필요)
sh _ref/tools/shot.sh "index.html#/news" tab-news 852   # 탭바(화면 아래 고정)는 높이 852 로 찍어 Figma 렌더 740~840 줄과 비교
# 탭 이동: chrome --headless=new --force-prefers-reduced-motion --allow-file-access-from-files --virtual-time-budget=20000 --dump-dom file:///.../_ref/test-tabs.html
#   (헤드리스는 애니메이션 시간이 흐르지 않아 밀기 전환이 안 끝난다 → 애니메이션 끄고 돌린다)
# 전체 화면 넘침·깨진 그림·높이: chrome --headless=new --allow-file-access-from-files --dump-dom file:///.../_ref/test-screens.html   # 분배금 펼침 (Figma 렌더 _ref/detail-open-360/393.png)
# 2) 구간별 차이 + [Figma | 웹 | 차이] 이미지
python _ref/tools/cmp.py _ref/home-360.png _ref/web-home-360.png _ref/c360 0 360 340 760
# 3) 요소별 몇 px 어긋났는지
python _ref/tools/align.py _ref/list-360.png _ref/web-list-360.png _ref/tools/boxes-list-360.json
# 4) 동작·넘침 점검 (결과가 <pre id="out"> 에 찍힘)
chrome --headless=new --allow-file-access-from-files --virtual-time-budget=15000 --dump-dom file:///.../_ref/test-list.html
```

흐름과 링크는 빌드본을 띄워 두고(`npm run start`) 진짜로 눌러 가며 본다. 넷으로 나눠 동시에 돌리면 1분 안팎이다.

```sh
node _ref/tools/flow.mjs                  # 장면 21개(주문·설문·송금·잠김…)를 처음부터 끝까지. --w=393, 장면 이름, --part=0/4
node _ref/tools/crawl.mjs                 # 화면 111개의 보이는 링크를 모두 눌러 봄: 맞는 화면·기록·뒤로 온 자리
```

화면의 글이나 이동을 바꾸면 `_ref/tools/flow-scenes.mjs` 의 기대값도 같이 고친다.

Figma 렌더는 `get_screenshot`(maxDimension = 화면 높이)으로 받아 `_ref/<화면>-360.png` / `-393.png` 로 둔다.

### Figma SVG 를 받은 뒤 꼭 돌릴 것 — iPhone Safari 픽셀 깨짐 (2026-11-09)

Safari(WebKit)는 `<img>` 로 띄운 SVG 를 화면 배율 1 로 따로 그린다. 그래서 **SVG `filter` 를 거친 내용은 통째로 1배 해상도**가 되어 3배 화면에서 깨진다(도넛·게이지·위험 카드 고리·로고). **`mask` 는 가림 경계만 1배**다(로고 원 가장자리, 아이콘). 이 문제는 WebKit 325456@main(2026-11-02)에서 고쳐졌지만 출시된 Safari 에는 아직 들어 있지 않다. Chrome 은 문제없으니 1배 Chrome 캡처로는 안 보인다.

```sh
python _ref/tools/split_shadow.py assets/<폴더>/*.svg   # 그림자 filter → '그림자 층(흐림만 1배) + 필터 없는 본체'
python _ref/tools/mask_to_clip.py assets/<폴더>/*.svg   # 단색 도형 하나짜리 mask → 같은 모양 clipPath(도형 1개)
```

- clipPath 는 **안에 도형이 하나일 때만** 벡터로 자른다. 둘 이상이면 Safari 가 다시 1배 마스크로 그린다. `mask_to_clip` 은 도형을 path 하나로 합친다.
- 레이어 흐림(`feBlend SourceGraphic` → `feGaussianBlur`)은 그대로 둔다. 다만 σ 가 1 아래인 흐림은 1배가 그대로 보이므로 필터를 뺀다(예: lamp 원판 σ0.35).
- Figma **점진 흐림**(레이어 흐림 `blurType: PROGRESSIVE`, 위치에 따라 흐림 반경이 바뀜)은 SVG export 에서 고른 흐림(`stdDeviation` 하나)으로 바뀌어 모양이 크게 달라진다. SVG 로는 못 그리므로 그 도형만 Figma 3배 렌더(`download_assets` png ×3)에서 배경색을 걷어 알파를 구해 투명 PNG 로 쓴다(예: 102 램프 빛 `lamp-glow.png`). 효과 종류는 `use_figma` 로 `node.effects` 의 `blurType` 을 읽어 확인한다.
- `shape-rendering="crispEdges"` 가 곡선에 붙어 오면 계단처럼 보이므로 지운다(stats-transfer 화살표).
- 확인은 Playwright WebKit 으로 `deviceScaleFactor: 3` 으로 찍어 Chrome 3배와 비교한다(프로젝트 밖 임시 폴더에 `npm i playwright` → `npx playwright install webkit`).

## 의도된 차이 (버그 아님)

- **상태바 글자 없음**: 위 "앱으로 설치했을 때". 대조에서 상태바 자리(0~54)는 늘 다르게 나온다.
- **글자 1px**: 16px 글자(뉴스 제목·투자하기)는 Chrome 이 기준선을 1px 위로 그린다. 오른쪽 정렬 숫자(7,560원)·가운데 정렬 버튼 글자는 글리프 폭 반올림으로 ±1px. 레이아웃 좌표는 0px 일치.
- **393 2열 카드**: 웹은 175.5 두 칸 + 간격 10, Figma 는 175 + 간격 11. 왼쪽 열 하트가 0.5px 다름.
- **분배금 글자 안쪽 15px**: Figma 그대로(판매수익은 16). 금액 위 간격도 주문가능현금 0 / 아래 두 칸 2 로 Figma 그대로.
- **홈 위쪽 새로고침 단추**: Figma 의 유리 효과(GLASS, 바탕 없음)는 왼쪽 위가 옅게 어두운 그라데이션으로 옮겼다(색 차이 평균 1/255). 2026-12-25 전에는 Figma 에 검정 바탕이 잘못 묶여 있어 까만 원이었다.
- **홈 A 스파크라인은 인기 2위 카드에만** 있다(Figma 그대로).
- **눌러도 그대로인 것**(이어질 화면이 Figma 에 없다): 고객센터·개인정보 담당자의 '전화 상담', '내 정보를 쓴 내역'(146), 기사의 '원문 보기', 뉴스의 주제 칩과 코스닥·S&P500 카드, AI 의 날짜 넘기기, 내부자 거래에서 삼성전자가 아닌 카드 펼치기, 상세 투자 비중의 '더보기'. 목록의 모든 카드는 같은 105 상세(CoRE 미국S&P500배당귀족커버드콜)로 간다.

### 99~102·104·106·홈 B 에서 정한 것 (2026-11-09)

- **화면 이동**: 목록·뉴스 기사 → 상세/일일브리핑, 홈 뉴스 카드 → 일일브리핑(2026-12-24 부터 둘째 카드는 칼럼), 홈 "관심목록" 제목 → 관심, AI 입력창 → AI 대화(입력창 포커스 = 폰 키보드), AI "내부자 거래 인사이트" → 102.
- **탭바 (2026-11-09 추가, 사용자 결정)**: Figma 에 103 에만 있던 탭바를 홈 A·B·99·106·100·101 (360·393 모두) 에 복제해 스크롤 고정으로 켬(위 760 = 화면 아래 32, 켜진 탭 아이콘·글자 #2B8EFF). 홈 B 에 꺼져 있던 옛 탭바(`1945:7332`·`1964:7552`)는 손대지 않고 그대로 둠. 99 뉴스는 마지막 기사가 탭바에 가려 Figma·웹 모두 60 늘림(2413 / 2305). 다른 화면은 아래 빈칸이 이미 탭바보다 큼.
  - 이동: 탭은 밀기 없이 바로 바꾸고 기록을 [홈, 탭] 으로 정리 → 안드로이드 뒤로 = 탭에서 홈, 홈에서 앱 나가기. 지금 탭을 다시 누르면 맨 위로. 상세 화면(107·105·104·102)엔 탭바 없음, 그 화면으로 밀면 탭바도 같이 밀려 나감.
  - 360 은 탭바를 가운데에 놓아 Figma(왼쪽 33.26)보다 1.4px 왼쪽. 글자는 393 처럼 아이콘 밑 가운데. 검색 원의 Figma GLASS(흐림 4)는 배경 흐림 2px 로만 옮김.
- **99 뉴스**: 393 시안은 종목 헤더가 한 줄(이름 · 점 · 설명, "분배금 관련 소식"), 360 은 두 줄("분배금·변동성 관련 소식") → 393px 부터 한 줄. 보유 종목 칩 간격은 Figma 값 그대로(8·3·7 / 6·5). 빛 줄(`glow-line.svg`) 흐림은 절반(8.15→4.075).
- **106 관심**: Figma 393 은 늘린 버전이 깨져 있어 다시 만듦(`2023:7962`: 360 복제 → 목록 가격·메뉴 오른쪽, 칩 줄·지수 카드 폭 고정, 추천 카드 2열 175.5). 필터 칩 줄은 스크롤하면 위에 붙음(Figma sticky). 정규화: 목록 1행 등락·가격이 다른 행보다 1·3px 위 → 다른 행과 같게, "배당 상위 20" 칩 간격 3 → 4, 추천 카드 세로 간격 9·7 → 10(홈과 같게).
- **104 일일브리핑**: Figma 는 카드·본문이 화면(852) 밖으로 잘림 → 웹은 본문이 다 들어가게 카드가 늘어남(최소 580). 진행 점 10개는 고르게(Figma 는 ±1.4px 들쭉날쭉). 사진은 Figma CROP 영역을 잘라 칸에 맞춰 늘림. 사진은 2026-11-09 사용자가 393 노드(`1979:8311`)에 새로 넣은 원본(624×536, 켜진 필 `d9de9386…`)으로 바꿨다(486×294). 3배 화면에서 선명하려면 원본이 1202×1032 이상이어야 한다(440 폭이면 1358×1032). 360 노드는 아직 옛 원본이다.
- **홈 뉴스카드 2**(`news-02.png`): Figma 이미지 필에 보정(노출 0.18·하이라이트 0.44·섀도 0.22)이 걸려 있어 원본(1024)보다 밝다. 원본에 같은 보정을 곡선으로 맞춰(`_ref/tools/fit_adjust.py`, 옛 2배 export 와 평균 오차 0.9/255) 420px(4배)로 둠.
- **100·101 AI**: 101 이 기본, 100(테두리 2px 진한 그라데이션)은 입력창 누름 상태. 360·393 이 몇 px 씩 다른 곳은 `--k1`(0~33, 393 넘으면 393 값) 보간. 날짜 줄은 가운데(수)를 기준으로 폭에 비례(간격 49.1→53.9). **"캘린더 더보기" 글자는 393 처럼 화살표와 같은 높이**(360 시안은 글자만 10px 아래). 말풍선의 Figma GLASS 효과는 반투명 흰 바탕 + 흐림으로 근사.
- **103 AI 대화**: Figma 의 iOS 키보드는 그리지 않음(진짜 키보드 사용). 탭바는 이 화면만 고정이 아니라 위 760 (Figma 그대로).
- **102 내부자 거래**: 삼성전자 카드만 펼침 내용이 있어 그 카드만 접기·펼치기. 호텔신라 "-1..3%"(빨강)는 Figma 글자 그대로. **위 램프** = 빛 `lamp-glow.png` + 줄 `lamp-cord.svg` + 원판 `lamp-disc.svg`, 모두 화면 가운데. 2026-11-10 사용자가 360 Figma 의 원판을 줄 아래로 옮겨(393 은 원래 그랬음) 웹도 393 그림으로 다시 만들었다. 원판 폭은 360 153.55 → 393 169 를 `--k` 로 보간, 빛·줄은 두 시안이 같다. 빛은 Figma 점진 흐림이라 Figma 렌더에서 뽑은 PNG(393 3배 대조 평균 오차 0.27/255). 360 Figma 램프는 3.7px 오른쪽에 있던 것을 사용자 요청으로 가운데(180)에 맞췄다(2026-11-10, 3배 대조 평균 오차 0.29/255).
- **홈 B**: 홈 A 시트 아래 손잡이를 누르면 접힌 머리(B)로, 접힌 머리를 누르면 다시 펼침. 아래 내용은 홈 A 그대로 → Figma B 는 "내 투자" 카드 아래쪽이 A 보다 6px 아래라 그만큼 다름.
- 흰 글자 + 어두운 바탕은 헤드리스 Chrome 캡처에서 Figma 보다 굵어 보인다(렌더링 차이, 좌표는 같음).

### 110~245 에서 정한 것 (2026-12-24)

- **원래 화면에서 가는 길**: 홈의 종 → 알림, 메뉴 → 전체 메뉴, 포인트 → 포인트 분석, '내 투자' → 내 투자 현황, 투자 성향 배지 → 내 투자 성향, 거래하기 → 주문, 송금 → 송금. 탭바와 뉴스의 검색 → 검색. 뉴스의 코스피 카드 → 코스피, '커버드콜 ETF…' 기사 → 기사. AI 의 예상 수익률 띠 → 내 투자 예상, '캘린더 더보기' → 증시 캘린더, '오늘의 리밸런싱' → 리밸런싱 내역, AI 대화의 칩·입력 → AI 답변. 107·106 의 필터 단추 → 필터 시트.
- **뒤로 가기**: 완료 화면에 닿으면 그 흐름의 첫 화면까지 기록을 되감는다 → 완료에서 뒤로 가면 주문서로 돌아가지 않는다. 화면을 새로고침해도 쌓인 기록은 이어진다.
- **시연용이다**: 서버가 없고 값은 `js/flows.js` 안에만 있다 → 새로고침하면 처음 값으로 돌아간다. 주문·송금·포인트·설문·연결·알림의 숫자와 글은 서로 이어져 바뀐다.
  - 간편 비밀번호와 인증번호는 아무 숫자나 통하고, **같은 숫자 여섯 개만 틀린 것**으로 친다. 다섯 번 틀리면 잠긴다(확인과 바꾸기 화면이 횟수를 함께 센다).
  - 설문 다시 하기는 하루 3번, 어떻게 답해도 결과는 적극투자형. 주소 찾기는 이름난 곳 열 군데만 나온다. 필터는 건수만 바뀌고 목록은 거르지 않는다. 차트의 기간 칸은 고른 표시만 바뀐다.
  - 회원 탈퇴는 '자산 정리하러 가기'로 한 번 다녀오면 정리한 것으로 친다. 내 정보 내려받기는 진짜 PDF·CSV 를 만든다.
  - 예시로 보이는 이름·생년월일·전화번호·주소는 `data-screen="me"` 화면에 적힌 글이 원본이다. 그 화면만 고치면 다른 화면과 파일에도 같이 바뀐다(인사말 속 '용선님'은 따로).
- **Figma 에 아직 없고 웹에서 먼저 만든 상태**: 지금 비밀번호가 틀렸을 때(190), 새 비밀번호 두 번이 다를 때(217), 인증번호가 틀렸거나 3분이 지났을 때(224), 주소를 못 찾았을 때(236), 내 정보에 이메일·직업을 더한 뒤의 줄(125), 새로 연결한 은행(186), 필터의 나머지 분류, 고객센터의 나머지 답, 약관의 접힌 본문.
- **숨은 새 화면은 그리지 않는다**(`display: none`, 100장이 넘어서). 스크롤 자리는 `js/app.js` 가 기억했다가 뒤로 올 때만 되돌린다. 그림은 `loading="lazy"` 이고, 첫 화면이 다 뜬 뒤 한가할 때 네 장씩 미리 받는다.
- **Figma 와 1px 넘게 다른 곳**: 보이는 상자 3,952개를 재서 360 은 25곳, 393 은 41곳. 393 의 117·118 상품 카드는 Figma 가 그 두 장만 다른 크기라 360 과 같은 모양으로 두었다. 나머지는 기울인 글(110), 달력 범례 점(120), 글자 폭 반올림이다.
- **Safari 엔진(Playwright WebKit 18.2)** 에서도 111개 화면과 창 14개의 배치가 Chrome 과 같고(2.5px 안쪽), 흐름 시험도 모두 통과했다. 실제 iPhone 은 아직 안 봤다.
- **증시 캘린더(120)에는 그림을 넣지 않는다**(2026-12-25 사용자 요청, Figma 도 뺐다). 다른 화면의 머리 그림과 줄 앞 그림은 그대로다.
- 접는 줄의 화살표는 Figma 그대로 두 가지다: 약관은 `›` → `⌄`, 답한 내용 확인서는 `⌄` → `⌃`.

### 105 상세

- 좌표 점검: `chrome --headless=new --allow-file-access-from-files --virtual-time-budget=15000 --dump-dom file:///.../_ref/test-detail.html` → Figma 360 좌표와 0.6px 넘게 다른 요소에 ✗ 표시, 분배금 펼침 줄 위치·토글·넘침·깨진 그림도 찍힘. 남는 ✗ 는 아래 항목과 가운데 정렬 블록(x 비교 무의미)뿐.
- **Figma 선은 y 바로 위 픽셀 줄에 그려진다**: 누적 수익률 격자선 top 은 Figma y - 1(그래서 ✗ y-1). 점선은 2 칠·2 빔, x=-1 에서 시작.
- **레이어 흐림은 Figma 화면 렌더가 SVG export 의 절반 세기**: 투자 비중 띠의 빛(`band-glow.svg`)은 export 의 `stdDeviation 50` 을 25 로 바꾸고, 흐림이 퍼지게 그림 둘레 100 을 포함(clipPath 제거). 그림자(drop/inner shadow)는 export 값 그대로 맞다.
- **위험 카드 글자**: Figma 첫 카드만 top 17(나머지 15) — 그대로 따름.
- **보유 종목 칩 간격 6 고정**(Figma 4~6 들쭉날쭉). 이름과 등락률 사이는 공백 하나(한 span 안).
- **소개 카드 머리 그림**: Figma 는 361 폭 사각형을 카드로 잘라 보여준다 → 왼쪽 기준 361, 카드가 더 넓으면 늘림.
- **더보기 버튼 폭** 75(Figma 80) — 배경이 없어 글자·화살표 위치는 같다. 펼침의 "접기"는 Figma 가 글자만 있는 버튼 + 따로 둔 위 화살표라, 펼침 상태에서만 간격 2.5·왼쪽 여백 26.5 로 같은 자리에 맞춤.
- **구분선 색은 Figma 렌더 색**: 분배금 연도 줄 아래·분배금 더보기 위는 `#dbe0e9` 30% → `#f5f6f9`, 투자 비중 띠 더보기 위는 `#2f3238`.

### 107 에서 Figma 와 일부러 다르게 한 것 (Figma 안에서 카드마다 달라 하나의 규칙으로 맞춤)

- **차트는 카드 안 바닥에 붙임.** 393 시안은 차트가 카드 아래로 20px 삐져나와 둥근 모서리 밖에 사각 띠가 보이고, 360 첫 카드만 차트가 20px 위에 있다.
- **카드 높이 = 내용 높이**(제목 한 줄 203, 줄마다 +20). Figma 는 2줄 225(393)·3줄 245(360)로 2px 더 큰 카드가 섞여 있어 오른쪽 열 아래 카드가 2~4px 위로 온다.
- **하트는 오른쪽 10 고정.** 360 시안의 회색 하트들은 x 120.25(3px 오른쪽), "EQUIS 기술주 레버리지" 하트는 126/139 였다. CoRE 인버스 하트 색 #b3b3b3 도 다른 카드와 같은 #9d9d9d 로.
- 360 시안 두 번째 카드 오른쪽 위에 튀어나온 흰 조각은 옮기지 않음.
- 정렬 칩은 글자 폭 반올림이 쌓여 네 번째 칩이 최대 2px 왼쪽.

### 에셋 뽑을 때

`download_assets` 의 통짜 export 는 섹션·화면·카드 배경을 합성해서 준다. 아이콘은 `get_design_context` 의 단독 에셋 URL 을 쓰고, 차트처럼 통짜가 필요하면 `python _ref/tools/strip_export_bg.py <svg>` 로 배경을 걷어낸다(clipPath 안 흰 사각형은 남김). 늘어나야 하는 SVG 는 `preserveAspectRatio="none"` + 선에 `vector-effect="non-scaling-stroke"`.

## 저장소 · 배포 (2026-11-09)

| | |
|---|---|
| 저장소 | [rkd011230-art/nov-app](https://github.com/rkd011230-art/nov-app) — **비공개** |
| 배포 | <https://nov-app.vercel.app> — 로그인 없이 열린다 (미리보기: `/preview.html`) |

- `main` 에 푸시하면 Vercel 이 자동으로 다시 배포한다(프로젝트 `nov-app`, GitHub 연결됨). `vercel ls nov-app` 으로 Ready 확인.
- 새 Vercel 프로젝트에 기본으로 켜지는 **Vercel Authentication(SSO 보호)은 껐다** — 켜져 있으면 링크를 받은 사람이 Vercel 로그인을 요구받는다. 확인: `vercel project protection nov-app`.
- 이 저장소의 git 작성자는 저장소 로컬 설정(`rkd01 <rkd011230@gmail.com>`, 스타벅스와 같음). 이 PC 에 전역 설정이 없다.
- 휴대폰 설치: 배포 주소를 열고 홈 화면에 추가 → **홈 화면 아이콘으로 실행**. 실제 기기 확인은 아직.
