// 흐름 시험의 장면 (flow.mjs 가 돌린다). 한 줄이 한 걸음이고, 글로 찾아 누르고(T.tap) 화면(T.at)·글(T.has)·기록(T.stack)을 확인한다
// 화면의 글이나 이동을 바꾸면 여기 적힌 기대값도 같이 고친다
import { fontChars } from './font-chars.mjs';

// 홈은 접힌 채로 열린다. 위 시트의 것을 누르려면 먼저 접힌 머리를 눌러 펼친다
const FOLDED = `document.querySelector('.home').classList.contains('is-folded')`;
const openHome = async (T) => { await T.open(); await T.eq(FOLDED, true, '처음은 접힘'); await T.tap('투자 개요 펼치기'); await T.eq(FOLDED, false, '펼침'); };

// 접힌 홈의 인사말: [글과 종 그림 사이가 넉넉한가(360 에서 55·91. 종과 메뉴 그림 사이 24 의 두 배는 넘어야 한다), 한 줄인가]
const MINI_GAP = `(() => { const g = [...document.querySelectorAll('.ovm-greet')].find((e) => !e.hidden).getBoundingClientRect(), b = document.querySelector('.ovm-bell img').getBoundingClientRect(); return [b.left - g.right >= 48, g.height < 30]; })()`;

// 숨어도 배치를 남기는 원래 화면 여덟
const MAIN = ['list', 'detail', 'news', 'watch', 'briefing', 'ai', 'ai-chat', 'insider'];
// 안 보이는 글상자(.ink)로 잰 글자와 화면에 배치한 글자를 굵기·크기마다 적는다. __late: 배치한 화면마다 그때 안 잰 글자 수 · __unmeasured(화면): 아직 안 잰 글자 수 · __again(): 처음부터 다시 적기
const watchInk = (first) => `(() => {
  const had = new Set(), rect = Element.prototype.getBoundingClientRect; window.__late = {}; window.__soon = null; window.__tall = 0; window.__moving = [];
  const key = (s) => s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily + ' ';
  Element.prototype.getBoundingClientRect = function () { if (this.className === 'ink') { const k = key(getComputedStyle(this)); for (const ch of this.textContent) had.add(k + ch); } else if (this.closest('.screen.is-hidden:not(.screen--sub, .is-ready, .is-seen)')) __tall += 1; return rect.call(this); };
  const letters = (el, all) => { const out = new Set(); for (let w = document.createTreeWalker(el, 4), t; (t = w.nextNode());) { if (!t.data.trim() || t.parentElement.closest(all ? '[hidden]' : '[hidden], .is-later')) continue; const k = key(getComputedStyle(t.parentElement)); for (const ch of t.data.trim()) out.add(k + ch); } return out; };
  const laid = (el, part) => { const n = el.dataset.screen; if (n in __late && !part) return; const all = letters(part || el); __late[n] = (__late[n] || 0) + [...all].filter((x) => !had.has(x)).length; all.forEach((x) => had.add(x)); };
  window.__unmeasured = (n) => [...letters(document.querySelector('[data-screen="' + n + '"]'), true)].filter((x) => !had.has(x)).length;
  window.__again = () => { had.clear(); window.__late = {}; };
  const tall = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight'); Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() { if (this.closest('.screen.is-hidden:not(.is-ready, .is-seen)')) __tall += 1; return tall.get.call(this); } });
  new MutationObserver((list, o) => { if (!window.Nov || !window.NovData) return; if (!__soon) { __soon = [...document.querySelectorAll('.screen.is-hidden:not(.screen--sub, .is-ready)')].filter((s) => getComputedStyle(s).contentVisibility !== 'hidden').map((s) => s.dataset.screen); ${first ? `setTimeout(() => '${first}'.split(',').forEach((n) => Nov.go(n)), 0);` : ''} }
    document.querySelectorAll('.screen.is-ready, .screen:not(.is-hidden)').forEach((s) => laid(s)); new Set(list.filter((m) => /is-later/.test(m.oldValue) && !m.target.matches('.is-later')).map((m) => m.target)).forEach((b) => laid(b.closest('.screen'), b)); // 닫아 둔 덩어리를 열었다
    list.forEach((m) => { if (m.attributeName === 'loading' && document.querySelectorAll('.screen:not(.is-hidden)').length > 1) __moving.push(m.target.getAttribute('src')); });
  }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'loading'], attributeOldValue: true }); })()`;

// 아이폰에 설치한 앱 흉내. 상태바 방식이 아이콘마다 다르다(README '앱으로 설치했을 때'): bar 0 = 옛 아이콘(화면이 상태바 아래에서 시작), 47·62 = 새 아이콘(화면이 상태바 뒤까지)
const iphone = async (T, bar) => { await T.c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: bar, bottom: 34 } }); await T.c.ev(`document.documentElement.classList.add('is-ios-app')`); };
// 화면 위 height 줄의 점들이 color 에서 얼마나 먼가. 가까운 것부터
const fromTop = async (T, height, color) => {
  const { data } = await T.c.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: await T.c.ev('innerWidth'), height, scale: 1 } });
  return T.c.ev(`(async () => {
    const shot = await createImageBitmap(await (await fetch('data:image/png;base64,${data}')).blob()), want = '${color}'.match(/\\d+/g);
    const g = new OffscreenCanvas(shot.width, shot.height).getContext('2d'); g.drawImage(shot, 0, 0); const d = g.getImageData(0, 0, shot.width, shot.height).data, off = [];
    for (let i = 0; i < d.length; i += 4) off.push(want ? Math.max(...[0, 1, 2].map((k) => Math.abs(d[i + k] - want[k]))) : 255);
    return off.sort((a, b) => a - b);
  })()`);
};
// iOS 26 이 옛 아이콘의 상태바 색을 고르는 법(WebKit LocalFrameView::fixedContainerEdges): 위 가운데 4 아래의 것부터 부모로 올라가 처음 만나는 fixed·sticky 까지의 background-color. 높이가 10 이하면 안 본다
const PICKED = `(() => {
  const all = document.head.appendChild(document.createElement('style')); all.textContent = '* { pointer-events: auto !important; }';
  let e = document.elementFromPoint(innerWidth / 2, 4), color = ''; all.remove();
  for (; e; e = e.parentElement) {
    const c = getComputedStyle(e), b = e.getBoundingClientRect(), seen = b.height > 10 && b.width > innerWidth * 0.9 && !/, 0\\)$/.test(c.backgroundColor);
    if (seen && color && color !== c.backgroundColor) return '두 색'; if (seen) color = c.backgroundColor;
    if (/fixed|sticky/.test(c.position) && b.height) return color;
  }
})()`;
const TOP = `getComputedStyle(document.querySelector('.screen:not(.is-hidden) .top-veil')).backgroundColor`; // 그 화면 맨 위의 색(css/base.css 의 --top)
const show = (name) => `document.querySelectorAll('.screen').forEach((s) => { s.inert = s.dataset.screen !== '${name}'; s.classList.toggle('is-hidden', s.inert); })`;
// 모든 화면을 셋으로 나눠 본다: 한 장면에 몰면 PC 가 바쁠 때 제한 시간을 넘긴다
const statusBar = (part, bar) => async (T) => {
  await T.open(); const [w, h] = await T.c.ev('[innerWidth, innerHeight]');
  if (!part && !bar) await T.eq(`(() => { const c = getComputedStyle(document.querySelector('[data-screen="ai"] .top-veil')); return [c.height, c.backgroundColor, /204, 217, 230/.test(c.backgroundImage)]; })()`, ['54px', 'rgba(0, 0, 0, 0)', true], '안드로이드·PC 의 띠는 그대로');
  const names = (await T.c.ev(`[...document.querySelectorAll('.screen')].map((s) => s.dataset.screen)`)).filter((_, i) => i % 3 === part), wrong = [], moved = [];
  if (bar) { // 글·그림·누르는 것이 모두 옛 아이콘에서 보이던 자리(상태바 아래 같은 거리)에 있다
    for (let i = 0; i < 60 && await T.c.ev(`!!document.querySelector('.is-later')`); i++) await T.wait(100);
    const places = `(() => { const out = {}; for (const n of ${JSON.stringify(names)}) { ${show("' + n + '")}; out[n] = [...document.querySelectorAll('[data-screen="' + n + '"] :is(img, a, button, input, p, b, span, h1, h2, h3, li)')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().top); } return out; })()`;
    // 낮은 화면 규칙(높이 720 이하면 숫자판 줄을 줄인다, css/sub.css)에 한쪽만 걸리지 않게 옛 아이콘을 지금 높이로, 새 아이콘을 상태바만큼 높여서 견준다
    await T.c.size(w, h); await iphone(T, 0); await T.wait(60); const old = await T.c.ev(places);
    await T.c.size(w, h + bar); await iphone(T, bar); await T.wait(60); const now = await T.c.ev(places);
    await T.c.size(w, h); await T.wait(60);
    for (const n of names) { const off = now[n].findIndex((y, i) => Math.abs(y - old[n][i] - bar) > 0.6); if (off >= 0 || !now[n].length || now[n].length !== old[n].length) moved.push(`${n} ${off}: ${old[n][off]} → ${now[n][off]}`); }
    await T.eq(JSON.stringify(moved.slice(0, 5)), [], `옛 아이콘과 자리가 다른 화면 ${moved.length}/${names.length}`);
  } else await iphone(T, 0);
  for (const name of names) { // 맨 위(새 아이콘은 상태바 뒤까지)가 상태바 색과 같다. 등 그림의 줄 같은 가는 것은 빼고 95%
    const color = await T.c.ev(`${show(name)}; ${bar ? TOP : PICKED}`), off = await fromTop(T, bar + 6, color), far = off[Math.floor(off.length * 0.95)];
    if (far > 1) wrong.push(`${name} ${color || '없음'} ${far}`);
  }
  await T.eq(JSON.stringify(wrong.slice(0, 5)), [], `상태바와 화면 맨 위의 색이 다른 화면 ${wrong.length}/${names.length}`);
};
// 새 아이콘: 밀어 올린 내용이 상태바 자리 전체로 흐리게 비친다. 내용 자리에 새까만 판·새하얀 판·줄무늬를 놓고 상태바 자리의 줄마다 잰다. iOS 26 에서만 켜지는 규칙(@supports not (overflow-anchor: none))은 직접 켠다
const seeThrough = (part, bar) => async (T) => {
  await T.open(); await iphone(T, bar); for (let i = 0; i < 60 && await T.c.ev(`!!document.querySelector('.is-later')`); i++) await T.wait(100);
  await T.eq(`(() => { let on = 0; for (const s of document.styleSheets) for (const r of [...s.cssRules]) if (/^not.*overflow-anchor/.test(r.conditionText)) for (const x of r.cssRules) { s.insertRule(x.cssText, s.cssRules.length); on++; } return on; })()`, 1, 'iOS 26 에서 흐리는 규칙');
  await T.c.ev(`(() => { window.__panel = document.createElement('div'); __panel.style.cssText = 'position: absolute; left: 0; right: 0; height: 900px; margin: 0; z-index: 1'; })()`);
  const names = (await T.c.ev(`[...document.querySelectorAll('.screen')].map((s) => s.dataset.screen)`)).filter((_, i) => i % 3 === part), wrong = [], width = await T.c.ev('innerWidth');
  const rows = async (background) => { // 줄마다 [가운데 값, 가장 밝은 곳 - 가장 어두운 곳]
    await T.c.ev(`__panel.style.background = '${background}'; 1`); await T.wait(30); const { data } = await T.c.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height: bar + 12, scale: 1 } });
    return T.c.ev(`(async () => { const shot = await createImageBitmap(await (await fetch('data:image/png;base64,${data}')).blob()), g = new OffscreenCanvas(shot.width, shot.height).getContext('2d'); g.drawImage(shot, 0, 0);
      return Array.from({ length: shot.height }, (_, y) => { const d = g.getImageData(40, y, shot.width - 80, 1).data, v = []; for (let i = 1; i < d.length; i += 4) v.push(d[i]); v.sort((a, b) => a - b); return [v[v.length >> 1], v[Math.floor(v.length * 0.95)] - v[Math.floor(v.length * 0.05)]]; }); })()`);
  };
  for (const name of names) {
    const head = await T.c.ev(`(() => { ${show(name)}; const s = document.querySelector('.screen:not(.is-hidden)'), app = s.querySelector('.app') || s.firstElementChild; let head = false; app.style.minHeight = '3000px';
      for (const e of s.querySelectorAll('*')) { const c = getComputedStyle(e); if (c.position === 'sticky' && c.top !== 'auto' && !e.matches('.top-veil')) { e.parentElement.style.minHeight = '3000px'; head ||= !!e.querySelector('a, button'); } }
      app.append(__panel); s.scrollTop = 700; __panel.style.top = -300 - app.getBoundingClientRect().top + 'px'; return head; })()`);
    const black = await rows('#000'), white = await rows('#fff'), stripes = await rows('repeating-linear-gradient(90deg, #000 0 6px, #fff 6px 12px)'), clock = black.slice(0, bar - 8);
    const seen = Math.min(...clock.map(([k], y) => white[y][0] - k)) / 255, sharp = Math.max(...stripes.slice(0, bar - 8).map((r) => r[1])) / 255, dark = Math.min(...clock.map(([k]) => k)), under = (white[bar + 10][0] - black[bar + 10][0]) / 255;
    if (seen < 0.3 || sharp > 0.1 || dark < 116 || (head ? under > 0.1 : under < 0.9)) wrong.push(`${name} 비침 ${seen.toFixed(2)} 줄무늬 ${sharp.toFixed(2)} 새까만 것 위 ${dark} 상태바 아래 ${under.toFixed(2)}`);
  }
  await T.eq(JSON.stringify(wrong.slice(0, 5)), [], `상태바 자리가 흐리게 비치지 않는 화면 ${wrong.length}/${names.length}`);
};

// 돈이 나가는 일과 설문 확인은 노브 인증서 확인 화면을 거친다(2026-12-30). 무엇을 확인하는지 카드에 적혀 있다
const face = async (T, ...texts) => { await T.at('verify'); if (texts.length) await T.has(...texts); await T.tap('Face ID로 확인하기'); await T.wait(700); };

export const SCENES = {
  async 주문_구매(T) {
    // 거래하기는 상품 목록으로 간다(2026-12-30). 전에는 고르지도 않은 한 상품의 주문서로 바로 갔다
    await T.open(); await T.tap('거래하기'); await T.at('list'); await T.stack('home', 'list'); await T.back(); await T.at('home');
    await T.c.ev(`Nov.go('order-buy')`); await T.settle(); await T.at('order-buy'); await T.stack('home', 'order-buy');
    await T.eq(`document.querySelector('[data-bind="b-total"]').textContent`, '7,560원', '처음은 1주');
    await T.tap('[data-price="7600"]'); await T.has('7,600원', '현재가 +40원', '115,750원');
    await T.tap('한 주 더하기'); await T.tap('한 주 더하기'); await T.has('3주', '22,800원', '100,550원');
    await T.tap('가격 10원 올리기'); await T.has('7,610원', '현재가 +50원'); await T.eq(`document.querySelector('[data-stepper="b-price"] [data-step="1"]').disabled`, true, '가격 끝');
    await T.tap('시장가'); await T.has('7,560원', '22,680원'); await T.eq(`document.querySelector('[data-stepper="b-price"] [data-step="-1"]').disabled`, true, '시장가면 가격 못 바꿈');
    await T.tap('[data-open="dlg-order-buy"]'); await T.at('order-buy + dlg-order-buy'); await T.has('3주', '시장가(지금 7,560원)', '22,680원 주문하기');
    await T.tap('닫기'); await T.at('order-buy'); await T.tap('[data-open="dlg-order-buy"]'); await T.tap('22,680원 주문하기');
    await T.stack('home', 'order-buy', 'verify'); await face(T, '구매 주문을 확인해요', '3주 · 총 22,680원'); // 돈이 나가는 일은 인증을 거친다
    await T.at('order-buy-done'); await T.stack('home', 'order-buy-done'); await T.has('22,680원', '100,670원', '3주');
    await T.back(); await T.at('home'); await T.c.ev(`Nov.go('order-buy')`); await T.settle(); await T.has('1주', '7,560원'); // 새로 들어오면 처음 값
    await T.tap('[data-open="dlg-order-buy"]'); await T.at('order-buy + dlg-order-buy'); await T.back(); await T.at('home');
  },
  async 상세_구매(T) {
    const low = `(()=>{const b=document.querySelector('.dt-buy .btn').getBoundingClientRect();return Math.round(innerHeight-b.bottom)})()`; // 버튼 밑에 남은 자리
    const to = (y) => T.c.ev(`document.querySelector('[data-screen="detail"]').scrollTop=${y}`);
    await T.open(); await T.c.ev(`Nov.go('detail')`); await T.settle(); await T.eq(low, 32, '맨 위에서도 아래 32'); await to(1500); await T.eq(low, 32, '가운데에서도 아래 32'); await to(99999); await T.eq(low, 32, '끝에서도 아래 32');
    await T.eq(`(()=>{const a=document.querySelector('.dt-dots').getBoundingClientRect(),b=document.querySelector('.dt-own').getBoundingClientRect();return Math.round(b.top-a.bottom)})()`, 40, '요약 탭 끝까지 내리면 마지막 요소가 보유 줄 위 40');
    await T.tap('수익·분배'); await to(99999); await T.eq(low, 32, '수익·분배 탭 끝에서도 아래 32');
    await T.eq(`(()=>{const a=document.querySelector('.dt-disclaimer').getBoundingClientRect(),b=document.querySelector('.dt-own').getBoundingClientRect();return Math.round(b.top-a.bottom)})()`, 40, '수익·분배 탭 끝까지 내리면 마지막 글이 보유 줄 위 40');
    // 가진 상품이면 버튼 위에 보유 한 줄과 판매하기가 있다(2026-12-30). 가지지 않은 상품은 구매하기만
    await T.has('1주 보유 중', '살 때보다 +280원'); const wide = (await T.c.ev('innerWidth')) - 32; await T.eq(`[...document.querySelectorAll('.dt-buy > *')].map((e) => Math.round(e.getBoundingClientRect().width))`, [wide, 100, wide - 108], '보유 줄 · 판매하기 100 · 구매하기');
    await T.tap('판매하기'); await T.at('order-sell'); await T.stack('home', 'detail', 'order-sell'); await T.back(); await T.at('detail');
    await T.tap('상세정보'); await T.eq(low, 32, '상세정보 탭에서도 아래 32');
    await T.tap('구매하기'); await T.at('order-buy'); await T.stack('home', 'detail', 'order-buy'); await T.has('CoRE 미국S&P500배당귀족커버드콜', '7,560원', '1주');
    const seen = await T.c.ev(`document.querySelector('[data-screen="detail"]').scrollTop`); await T.back(); await T.at('detail'); await T.eq(`[document.querySelector('[data-screen="detail"]').scrollTop === ${seen}, ${seen} > 0, document.getElementById('dt-tab3').getAttribute('aria-selected')].join()`, 'true,true,true', '돌아오면 보던 자리·보던 탭'); await T.tap('구매하기');
    await T.tap('[data-open="dlg-order-buy"]'); await T.tap('7,560원 주문하기'); await face(T, '1주 · 총 7,560원'); await T.at('order-buy-done'); await T.stack('home', 'detail', 'order-buy-done'); await T.back(); await T.at('detail'); await T.back(); await T.at('home');
    await T.open('detail?p=core-sp500'); await T.not('보유 중'); await T.eq(`[...document.querySelectorAll('.dt-buy > *')].filter((e) => e.getClientRects().length).map((e) => [e.textContent, Math.round(e.getBoundingClientRect().width)])`, [['구매하기', wide]], '가지지 않은 상품은 구매하기만'); await T.eq(`Math.round(innerHeight - document.querySelector('.dt-go').getBoundingClientRect().bottom)`, 32, '가지지 않은 상품도 아래 32');
  },
  async 주문_판매(T) {
    await T.open('order-buy'); await T.tap('.order-side .seg a[href="#/order-sell"]'); await T.at('order-sell'); await T.stack('order-sell'); await T.has('1주', '가진 1주를 모두 팔아요', '7,560원', '130,910원');
    await T.eq(`document.querySelector('[data-stepper="s-qty"] [data-step="1"]').disabled`, true, '판매 수량 끝'); await T.tap('한 주 빼기'); await T.has('1주');
    await T.tap('[data-price="7500"]'); await T.has('현재가 -60원', '130,850원'); await T.tap('.order-side .seg a[href="#/order-buy"]'); await T.at('order-buy'); await T.tap('.order-side .seg a[href="#/order-sell"]'); await T.has('7,500원', '130,850원');
    await T.tap('[data-open="dlg-order-sell"]'); await T.at('order-sell + dlg-order-sell'); await T.tap('7,500원 판매하기'); await face(T, '판매 주문을 확인해요', '1주 · 총 7,500원'); await T.at('order-sell-done'); await T.stack('order-sell-done'); await T.has('7,500원', '130,850원');
  },
  async 송금(T) {
    // 금액은 0원에서 시작하고 정하기 전에는 보낼 수 없다(2026-12-30). 전에는 50,000원이 미리 들어 있고 버튼도 켜져 있었다
    await T.open(); await T.tap('송금'); await T.at('send'); await T.has('0원', '보낼 금액을 정해 주세요', '잔돈은 포인트로 모여요', '금액을 정하면 얼마가 모이는지 알려드려요', '123,350원'); await T.eq(`document.querySelector('[data-act="send"]').disabled`, true, '0원이면 못 보냄'); await T.tap('보낼 금액을 정해 주세요'); await T.at('send');
    await T.tap('5만원'); await T.has('50,000원 보내기', '350원', '73,000원'); await T.tap('신한은행'); await T.tap('10만원'); await T.has('100,000원 보내기', '23,000원', '350원');
    await T.tap('보낼 금액 바꾸기'); await T.at('send-amount'); await T.has('신한은행 1102-****-8821'); for (const d of '35500') await T.tap(`[data-key="${d}"]`); await T.has('35,500', '850원', '87,000원');
    await T.tap('[data-key="del"]'); await T.has('3,550원으로 바꾸기'); await T.tap('[data-key="00"]'); await T.has('123,350원으로 바꾸기'); await T.tap('.gnb a'); await T.at('send'); await T.has('100,000원 보내기'); // 그냥 뒤로 가면 원래 금액
    await T.tap('보낼 금액 바꾸기'); for (const d of '35500') await T.key(d); await T.has('35,500'); await T.tap('35,500원으로 바꾸기'); await T.at('send'); await T.stack('home', 'send'); await T.has('35,500원 보내기', '850원'); await T.tap('35,500원 보내기'); await T.stack('home', 'send', 'verify'); await face(T, '송금을 확인해요', '신한은행 계좌로 35,500원'); await T.at('send-done'); await T.has('신한은행', '쏠편한 입출금통장', '+850원', '잔돈 850원은 투자 포인트로 모였어요.'); await T.stack('home', 'send-done');
    // 보낸 만큼 주문가능현금이 줄어 홈·주문서·송금이 같은 값을 보인다
    await T.tap('처음으로 돌아가기'); await T.at('home'); await T.eq(`[...new Set([...document.querySelectorAll('[data-bind="cash"]')].map((e) => e.textContent))]`, ['87,000원'], '주문가능현금이 모두 같음');
    await T.open('send-amount'); await T.tap('전부'); await T.has('123,350원으로 바꾸기', '남는 돈이 없어요'); for (let i = 0; i < 6; i++) await T.tap('[data-key="del"]'); await T.eq(`document.querySelector('[data-amount-ok="s"]').getAttribute('aria-disabled')`, 'true', '0원이면 못 누름');
  },
  async 채우기(T) {
    // 홈의 주문가능현금 칸 → 채우기 → 금액 → 인증 → 완료. 채운 만큼 주문가능현금이 는다 (2026-12-30)
    const cash = `[...new Set([...document.querySelectorAll('[data-bind="cash"]')].map((e) => e.textContent))]`;
    await T.open(); await T.tap('.sum-box--cash .sum-go'); await T.at('charge'); await T.stack('home', 'charge'); await T.has('연결된 내 계좌에서 돈을 가져와요.', '0원', '123,350원', '채울 금액을 정해 주세요'); await T.eq(`document.querySelector('[data-act="charge"]').disabled`, true, '0원이면 못 채움');
    await T.tap('5만원'); await T.has('50,000원 채우기', '173,350원'); await T.tap('신한은행'); await T.tap('채울 금액 바꾸기'); await T.at('charge-amount'); await T.has('신한은행 1102-****-8821 계좌에서 가져와요.', '50,000');
    for (const d of '2000000') await T.tap(`[data-key="${d}"]`); await T.has('1,000,000원으로 바꾸기'); for (let i = 0; i < 7; i++) await T.tap('[data-key="del"]'); await T.eq(`document.querySelector('[data-amount-ok="c"]').getAttribute('aria-disabled')`, 'true', '0원이면 못 누름'); // 한 번에 100만원까지
    for (const d of '20000') await T.key(d); await T.tap('20,000원으로 바꾸기'); await T.at('charge'); await T.stack('home', 'charge'); await T.has('20,000원 채우기', '143,350원');
    await T.tap('20,000원 채우기'); await face(T, '채우기를 확인해요', '신한은행에서 20,000원'); await T.at('charge-done'); await T.stack('home', 'charge-done'); await T.has('채우기 완료!', '신한은행', '쏠편한 입출금통장', '1102-****-8821', '20,000원', '143,350원', '처음으로 돌아가기', '상품 보기'); await T.not('주문 이어서 하기');
    await T.tap('처음으로 돌아가기'); await T.at('home'); await T.eq(cash, ['143,350원'], '주문가능현금이 모두 같음');
    // 나머지 두 칸과 금액도 눌린다
    await T.tap('.sum-split .sum-box:nth-child(1) .sum-go'); await T.at('orders'); await T.back(); await T.tap('.sum-split .sum-box:nth-child(2) .sum-go'); await T.at('dividends'); await T.back(); await T.at('home');
    await T.eq(`(() => { const b = document.querySelector('.sum-amount').getBoundingClientRect(); return document.elementFromPoint(b.left + 20, b.top + 16).className; })()`, 'sum-head t-14s', '금액을 눌러도 내 투자로');
  },
  async 인증_큰주문(T) {
    // 10만원이 넘는 주문은 Face ID 없이 비밀번호로 확인한다(인증서 화면의 '큰 주문은 한 번 더 확인'이 켜져 있을 때)
    const big = async () => { await T.c.ev(`Nov.go('order-buy')`); await T.settle(); for (let i = 0; i < 13; i++) await T.tap('한 주 더하기'); await T.has('14주', '105,840원'); await T.tap('[data-open="dlg-order-buy"]'); await T.tap('105,840원 주문하기'); await T.at('verify'); };
    await T.open(); await big(); await T.has('10만원이 넘는 주문은 비밀번호로 확인해요.', '14주 · 총 105,840원'); await T.eq(`document.querySelector('[data-screen="verify"] [data-act="face"]').hidden`, true, '큰 주문은 Face ID 버튼이 없음');
    await T.pin('111111'); await T.at('verify'); await T.pin('482913'); await T.at('order-buy-done'); await T.stack('home', 'order-buy-done');
    // 스위치를 끄면 큰 주문도 Face ID 로, Face ID 를 끄면 어느 주문이든 비밀번호로
    await T.c.ev(`Nov.go('cert')`); await T.settle(); await T.tap('[data-cert-opt="big"]'); await T.back(); await big(); await T.has('간편 비밀번호 6자리를 눌러 주세요.'); await T.eq(`document.querySelector('[data-screen="verify"] [data-act="face"]').hidden`, false, '스위치를 끄면 Face ID 로'); await T.back(); await T.back();
    await T.c.ev(`Nov.go('cert')`); await T.settle(); await T.tap('[data-cert-opt="face"]'); await T.back(); await T.c.ev(`Nov.go('send')`); await T.settle(); await T.tap('1만원'); await T.tap('10,000원 보내기'); await T.at('verify'); await T.eq(`document.querySelector('[data-screen="verify"] [data-act="face"]').hidden`, true, 'Face ID 를 끄면 버튼이 없음'); await T.pin('482913'); await T.at('send-done');
    // 계좌 연결의 확인 화면에는 카드가 없다
    await T.open('link-consent'); await T.tap('.foot .btn--primary'); await T.at('verify'); await T.eq(`[...document.querySelectorAll('[data-screen="verify"] [data-ask]')].filter((e) => e.getClientRects().length).map((e) => e.dataset.ask)`, ['link'], '계좌 연결은 원래 카드');
  },
  async 토스트(T) {
    const toast = `(() => { const t = document.querySelector('.toast'), r = t.getBoundingClientRect(); return [t.classList.contains('is-on'), t.innerText.replace(/\\s+/g, ' ').trim(), Math.round(innerHeight - r.bottom), Math.round(r.width), Math.round(r.height), t.firstElementChild.scrollWidth <= t.firstElementChild.clientWidth]; })()`;
    // 내 투자 현황의 두 버튼(이 테마 더 선호해요 / 정리할래요)은 고른 것을 토스트로 알려 준다
    await T.open(); const wide = (await T.c.ev('innerWidth')) - 32; // 토스트 폭: 360 에서 328, 393 에서 361
    await T.c.ev(`Nov.go('invest')`); await T.settle(); await T.tap('[data-inv-tab="1"]'); await T.tap('이 테마 더 선호해요'); await T.wait(250); await T.at('invest'); await T.eq(toast, [true, '다음 조정부터 반도체·AI ETF 비중을 늘릴게요', 32, wide, 48, true], '테마 토스트: 아래 32');
    await T.tap('[data-inv-tab="2"]'); await T.tap('정리할래요'); await T.wait(250); await T.eq(toast, [true, '다음 조정부터 소비·채권 ETF 비중을 줄일게요', 32, wide, 48, true], '정리 토스트'); await T.back(); await T.eq(`document.querySelector('.toast').classList.contains('is-on')`, false, '화면이 바뀌면 사라짐');
    // 하트를 꺼서 관심에서 빼면 되돌릴 수 있다. 탭바가 있는 화면에서는 탭바 위 12
    const favs = `Nov.favs().join('|')`; const before = await T.c.ev(favs);
    await T.at('home'); await T.tap('#fav-home [data-fav], .watch-card [data-fav]'); await T.wait(250); await T.eq(toast, [true, '관심에서 뺐어요 되돌리기', 104, wide, 48, true], '하트 토스트: 탭바 위 12'); await T.eq(`Nov.favs().length`, before.split('|').length - 1, '하나 빠짐');
    await T.eq(`(() => { const b = document.querySelector('.toast button').getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); top.click(); return top.textContent; })()`, '되돌리기', '되돌리기가 눌림'); await T.wait(250); await T.eq(favs, before, '되돌리면 순서까지 그대로'); await T.eq(`document.querySelector('.toast').classList.contains('is-on')`, false, '되돌리면 사라짐');
    // 상세에서는 아래 버튼 줄(보유 줄) 위 12. 하트를 켤 때는 토스트가 없다
    await T.c.ev(`Nov.go('detail')`); await T.settle(); await T.tap('[data-screen="detail"] [data-fav]'); await T.wait(250); await T.eq(`(() => { const t = document.querySelector('.toast').getBoundingClientRect(), o = document.querySelector('.dt-own').getBoundingClientRect(); return [document.querySelector('.toast').classList.contains('is-on'), Math.round(o.top - t.bottom)]; })()`, [true, 12], '상세 토스트: 보유 줄 위 12');
    await T.tap('[data-screen="detail"] [data-fav]'); await T.wait(250); await T.eq(`document.querySelector('.toast').classList.contains('is-on')`, false, '다시 켜면 토스트가 사라짐'); await T.eq(favs, before, '켜면 다시 관심에');
  },
  async 아래_버튼(T) {
    // 주 버튼과 숫자판은 낮은 화면에서도 늘 보인다(2026-12-30). 전에는 내용 끝에 있어서 780 보다 낮으면 화면 밖으로 밀렸다
    const seen = (sel) => `(() => { const s = document.querySelector('.screen:not(.is-hidden)'); const e = [...s.querySelectorAll(${JSON.stringify(sel)})].filter((x) => x.getClientRects().length); if (!e.length) return 'none'; return e.every((x) => { const b = x.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 0.5; }); })()`;
    const [w] = await T.c.ev('[innerWidth, innerHeight]');
    for (const h of [640, 667, 740]) {
      await T.c.size(w, h);
      for (const [name, sel] of [['order-buy', '.foot .btn'], ['order-sell', '.foot .btn'], ['send', '.foot .btn'], ['charge', '.foot .btn'], ['point-invest', '.foot .btn'], ['survey-11', '.foot .btn'], ['link-consent', '.foot .btn'], ['send-amount', '.dock .btn, .dock [data-key]'], ['charge-amount', '.dock .btn, .dock [data-key]'], ['point-amount', '.dock .btn, .dock [data-key]'], ['verify', '.dock [data-key], [data-act="face"], a.tap'], ['pin', '.dock [data-key]']]) {
        await T.open(name); await T.eq(seen(sel), true, `${h} 높이 ${name}: 버튼·숫자판이 보임`);
      }
    }
    // 끝까지 읽고 누르는 긴 화면은 버튼이 내용 끝에 있다
    await T.c.size(w, 780); await T.open('leave'); await T.eq(`getComputedStyle(document.querySelector('[data-screen="leave"] .foot')).position`, 'static', '탈퇴 화면의 버튼은 내용 끝');
  },
  async 포인트_투자(T) {
    await T.open('point-log'); await T.tap('포인트 투자하기'); await T.at('point-invest'); await T.has('모인 포인트 전부', '11,100원', '금액 바꾸기'); await T.tap('금액 바꾸기'); await T.at('point-amount'); await T.tap('1만원'); await T.has('10,000', '남는 포인트 11,340원', '5,200원', '3,600원', '1,200원'); await T.tap('10,000원으로 바꾸기'); await T.at('point-invest'); await T.has('10,000원 투자하기', '31,340원');
    await T.tap('10,000원 투자하기'); await face(T, '포인트 투자를 확인해요', '세 곳에 10,000원'); await T.at('point-done'); await T.has('10,000원', '11,340원'); await T.stack('point-log', 'point-done');
  },
  async 포인트_가는_길(T) {
    // 홈에서 한 번, 포인트 분석에서 한 번, 알림에서 한 번
    await openHome(T); await T.tap('투자하기'); await T.at('point-invest'); await T.stack('home', 'point-invest'); await T.has('21,340원 투자하기'); await T.back(); await T.at('home');
    await T.tap('투자하기'); await T.tap('21,340원 투자하기'); await face(T); await T.at('point-done'); await T.stack('home', 'point-done'); await T.back(); await T.at('home');
    await openHome(T); await T.tap('지금 투자가능한 포인트'); await T.at('points'); await T.tap('포인트 투자하기'); await T.at('point-invest'); await T.stack('home', 'points', 'point-invest'); await T.back(); await T.at('points'); await T.tap('포인트 투자하기'); await T.tap('21,340원 투자하기'); await face(T); await T.at('point-done'); await T.stack('home', 'points', 'point-done');
    await openHome(T); await T.tap('.ov-bell'); await T.at('notice'); await T.tap('포인트가 모였어요'); await T.at('point-invest'); await T.stack('home', 'notice', 'point-invest'); await T.back(); await T.at('notice');
    // 홈의 제목 둘은 목록과 관심으로 간다
    await T.open(); await T.tap('용선님과 비슷한 투자자가 선택한 상품'); await T.at('list'); await T.stack('home', 'list'); await T.back(); await T.at('home'); await T.tap('관심목록'); await T.at('watch');
  },
  async 설문(T) {
    await T.open('propensity'); await T.has('설문 20개 중 10개에 답했어요'); await T.tap('선호상품'); await T.has('답하기 전'); await T.tap('이어서 답하기'); await T.at('survey-11'); await T.tap('다음'); await T.at('survey-12'); await T.tap('이전'); await T.at('survey-11'); await T.stack('propensity', 'survey-11'); await T.tap('이전'); await T.at('survey-10'); await T.stack('propensity', 'survey-10');
    await T.tap('다음'); await T.tap('다음'); await T.tap('다음'); await T.at('survey-13'); await T.tap('다음'); await T.at('survey-14'); await T.range('[data-q14]', 3); await T.has('±10,000원'); await T.tap('다음'); await T.at('survey-15'); await T.tap('[role="radio"][aria-checked="false"]'); await T.tap('다음'); await T.at('survey-16');
    const on = await T.c.ev(`document.querySelectorAll('[data-screen="survey-16"] [aria-checked="true"]').length`); for (let i = 0; i < on; i++) await T.tap('[role="checkbox"][aria-checked="true"]'); await T.has('하나 이상 골라 주세요'); await T.eq(`document.querySelector('[data-screen="survey-16"] [data-act="q-next"]').disabled`, true, '아무것도 안 고르면 못 넘어감'); await T.tap('반도체'); await T.has('1개 골랐어요'); await T.tap('다음');
    for (const n of [17, 18, 19, 20]) { await T.at('survey-' + n); await T.tap('다음'); } await T.at('survey-review'); await T.has('±10,000원', '반도체', '답한 내용을 확인해 주세요');
    await T.tap('[data-act="q-fix"][data-v="1-6"]'); await T.at('survey-1'); await T.tap('[data-act="q1-add"][data-v="100"]'); await T.has('230만원'); await T.tap('[data-act="q1-add"][data-v="100"]'); await T.has('300만원 넘게'); await T.tap('다음'); await T.tap('다음'); await T.at('survey-3'); await T.has('한 달 300만원 가운데'); await T.range('[data-split] input', 100); await T.has('200만원', '생활 100만원', '투자 200만원'); await T.tap('다음'); await T.tap('다음'); await T.tap('다음'); await T.at('survey-6'); await T.tap('다음'); await T.at('survey-review'); await T.has('300만원 넘게', '한 달 200만원'); 
    await T.tap('확인하기'); await T.at('survey-review + dlg-confirm'); await T.tap('인증서로 확인하기'); await face(T, '설문 답을 확인해요', '문항 20개'); await T.at('survey-done'); await T.stack('propensity', 'survey-done'); await T.has('반도체 분야', '다시 담는 상품을 먼저', '출렁여도 괜찮게');
    await T.tap('내 투자 성향 보기'); await T.at('propensity'); await T.stack('propensity'); await T.has('설문 20개에 모두 답했어요', '오늘 2번 더 할 수 있어요'); await T.tap('자산'); await T.has('월 300만원+', '월 200만원'); await T.shot('stat1'); await T.tap('선호상품'); await T.not('답하기 전'); await T.has('±10,000원', '나중에 크게', '10명 중 4명이 같은 답', '반도체');
    await T.tap('답한 내용 확인서 보기'); await T.at('survey-sheet'); await T.has('300만원 넘게'); await T.tap('다시 하기'); await T.at('survey-sheet + dlg-redo'); await T.tap('잘못 답한 곳이 있어요'); await T.tap('다시 하기'); await T.at('survey-1'); await T.stack('propensity', 'survey-sheet', 'survey-1'); await T.tap('나중에 하기'); await T.at('propensity'); await T.stack('propensity');
  },
  async 설문_횟수(T) {
    await T.open('propensity'); for (const left of [2, 1, 0]) { await T.c.ev(`Nov.go('survey-review')`); await T.settle(); await T.tap('확인하기'); await T.tap('인증서로 확인하기'); await face(T); await T.at('survey-done'); await T.tap('내 투자 성향 보기'); await T.at('propensity'); if (left) await T.has(`오늘 ${left}번 더 할 수 있어요`); }
    await T.has('오늘은 3번을 모두 했어요', '내일 다시 할 수 있어요.'); await T.tap('다시 하기'); await T.at('propensity + dlg-redo-end'); await T.tap('확인'); await T.at('propensity');
  },
  async 인증서(T) {
    await T.open('menu'); await T.c.ev(`Nov.go('cert')`); await T.settle(); await T.tap('인증서 없애기'); await T.at('cert + dlg-cert'); await T.tap('없애기'); await T.at('cert'); await T.has('인증서 받기'); await T.not('2029. 3. 1');
    await T.c.ev(`Nov.go('order-buy')`); await T.settle(); await T.tap('[data-open="dlg-order-buy"]'); await T.tap('7,560원 주문하기'); await T.at('cert'); await T.stack('menu', 'cert', 'order-buy', 'cert'); await T.tap('인증서 받기'); await T.at('cert-renew'); await T.has('본인 확인을 하고 새로 받아요.', '없어요'); await T.tap('본인 확인하고 다시 받기'); await T.at('pin'); await T.has('3단계 중 2단계', '새로 쓸 비밀번호 6자리를 눌러 주세요.');
    await T.pin('111111'); await T.has('3단계 중 2단계'); await T.eq(`document.querySelector('[data-pin-step="2"] p').classList.contains('is-up')`, true, '쉬운 번호는 빨강'); await T.pin('482913'); await T.has('3단계 중 3단계'); await T.pin('482914'); await T.has('두 번이 달라요'); await T.pin('482913'); await T.at('cert-done'); await T.stack('menu', 'cert', 'order-buy', 'cert', 'cert-done'); await T.tap('확인'); await T.at('cert'); await T.has('2026. 4. 20', '2029. 4. 19'); await T.back(); await T.at('order-buy'); await T.tap('[data-open="dlg-order-buy"]'); await T.tap('7,560원 주문하기'); await face(T); await T.at('order-buy-done');
  },
  async 비밀번호(T) {
    await T.open('cert'); await T.tap('간편 비밀번호'); await T.at('pin'); await T.has('3단계 중 1단계', '지금 쓰는 비밀번호를 먼저 눌러 주세요.'); await T.eq(`document.querySelectorAll('[data-pins="n"] .is-on').length`, 0, '들어오면 비어 있음'); await T.pin('111111'); await T.has('비밀번호가 맞지 않아요', '3단계 중 1단계', '4번 더 틀리면 잠겨요', '지금 쓰는 비밀번호를 먼저 눌러 주세요.'); await T.pin('123456'); await T.not('비밀번호가 맞지 않아요'); await T.has('3단계 중 2단계', '생일이나 같은 숫자'); for (const d of '4829') await T.key(d); await T.key('Backspace'); await T.eq(`document.querySelectorAll('[data-pins="n"] .is-on').length`, 3, '키보드로 셋'); for (const d of '913') await T.key(d); await T.wait(330); await T.has('3단계 중 3단계'); await T.pin('482913'); await T.at('pin-done'); await T.tap('확인'); await T.at('cert'); await T.stack('cert');
    await T.tap('간편 비밀번호'); await T.tap('비밀번호를 잊었어요'); await T.at('pin-forgot'); await T.tap('본인 확인하고 새로 정하기'); await T.at('pin'); await T.has('3단계 중 2단계');
    const birth = (await T.c.ev(`document.querySelector('[data-bind="me-birth"]').textContent`)).replace(/\D/g, '').slice(2); await T.pin(birth); await T.has('3단계 중 2단계'); // 생일은 쉬운 번호라 넘어가지 않는다
    await T.pin('482913'); await T.pin('482913'); await T.at('pin-done'); await T.stack('cert', 'pin-done');
  },
  async 계좌_연결(T) {
    await T.open('mydata'); await T.tap('연결하기'); await T.at('link-account'); await T.has('카카오뱅크 · 토스뱅크', '2곳 연결하기'); await T.tap('우리은행'); await T.has('카카오뱅크 외 2곳', '3곳 연결하기'); await T.tap('증권사'); await T.eq(`__find('카카오뱅크')`, null, '증권사 탭에 은행 없음'); await T.tap('삼성증권'); await T.has('4곳 연결하기'); await T.tap('은행'); await T.tap('카카오뱅크'); await T.tap('토스뱅크'); await T.has('우리은행 · 삼성증권', '2곳 연결하기');
    await T.tap('2곳 연결하기'); await T.at('link-consent'); await T.tap('.foot .btn--primary'); await T.at('verify'); await T.eq(`document.querySelectorAll('[data-pins="v"] .is-on').length`, 0, '들어오면 비어 있음'); await T.pin('000000'); await T.has('비밀번호가 맞지 않아요', '4번 더 틀리면 잠겨요'); await T.pin('123456'); await T.at('link-done'); await T.has('2곳을 연결했어요!', '우리은행', '삼성증권', '6곳'); await T.stack('mydata', 'link-done'); await T.tap('마이데이터로 돌아가기'); await T.at('mydata'); await T.stack('mydata'); await T.has('6곳', '우리은행', '삼성증권'); await T.shot('mydata6');
    await T.tap('우리은행'); await T.at('bank'); await T.has('우리은행', '입출금통장', '2026. 4. 20', '2027. 4. 20', '0원'); await T.shot('bank-new'); await T.tap('이 연결 끊기'); await T.at('bank + dlg-unlink'); await T.has('우리은행 계좌'); await T.tap('연결 끊기'); await T.at('mydata'); await T.has('5곳'); await T.not('우리은행');
    await T.tap('연결하기'); await T.has('우리은행'); await T.not('삼성증권'); await T.back(); await T.tap('국민은행'); await T.has('6,200원', '오늘 +200', '3842-****-3343'); await T.tap('지금 다시 불러오기'); await T.has('불러오는 중'); await T.wait(1100); await T.has('방금'); await T.back();
    await T.tap('모든 연결 끊기'); await T.at('mydata + dlg-unlink-all'); await T.has('연결한 5곳을'); await T.tap('모두 끊기'); await T.at('mydata'); await T.has('0곳', '연결된 곳이 없어요'); await T.shot('mydata0'); await T.c.ev(`Nov.go('send')`); await T.settle(); await T.has('연결된 계좌가 없어요'); await T.eq(`document.querySelector('[data-screen="send"] [data-act="send"]').disabled`, true, '계좌 없으면 못 보냄'); await T.shot('send0'); await T.c.ev(`Nov.go('invest')`);
  },
  async 비밀번호_잠김(T) {
    await T.open('link-consent'); await T.tap('.foot .btn--primary'); for (let i = 0; i < 4; i++) await T.pin('111111'); await T.has('1번 더 틀리면'); await T.pin('111111'); await T.at('verify + dlg-locked'); await T.tap('닫기'); await T.at('verify'); await T.tap('[data-key="1"]'); await T.at('verify + dlg-locked'); await T.tap('새로 정하기'); await T.at('pin-forgot'); await T.tap('본인 확인하고 새로 정하기'); await T.pin('482913'); await T.pin('482913'); await T.at('pin-done'); await T.stack('link-consent', 'verify', 'pin-done');
    await T.back(); await T.at('verify'); await T.not('더 틀리면'); await T.tap('Face ID로 확인하기'); await T.wait(700); await T.at('link-done');
  },
  async 비밀번호_잠김2(T) {
    await T.open('cert'); await T.tap('간편 비밀번호'); for (let i = 0; i < 4; i++) await T.pin('222222'); await T.has('1번 더 틀리면'); await T.shot('pin-bad'); await T.pin('222222'); await T.at('pin + dlg-locked'); await T.tap('닫기'); await T.at('pin'); await T.tap('[data-key="1"]'); await T.at('pin + dlg-locked'); await T.tap('새로 정하기'); await T.at('pin-forgot'); await T.tap('본인 확인하고 새로 정하기'); await T.at('pin'); await T.has('3단계 중 2단계'); await T.pin('482913'); await T.pin('482913'); await T.at('pin-done'); await T.stack('cert', 'pin-done'); await T.back(); await T.tap('간편 비밀번호'); await T.has('3단계 중 1단계'); await T.not('더 틀리면'); await T.pin('123456'); await T.has('3단계 중 2단계');
  },
  async 알림(T) {
    await T.open('menu'); await T.has('켜짐'); await T.tap('알림 설정'); await T.at('alarm'); await T.tap('[data-alarm="all"]'); await T.eq(`[...document.querySelectorAll('[data-alarm="one"]')].filter(e=>e.getAttribute('aria-checked')==='true').length`, 0, '모두 꺼짐'); await T.back(); await T.has('꺼짐'); await T.tap('알림 설정'); await T.tap('[data-alarm="one"]'); await T.eq(`document.querySelector('[data-alarm="all"]').getAttribute('aria-checked')`, 'true', '하나 켜면 전체도'); await T.tap('방해 금지 시간'); await T.at('quiet'); await T.has('밤 10시 ~ 아침 8시'); await T.tap('시작 시간 30분 늦추기'); await T.has('밤 10:30 ~ 아침 8시'); for (let i = 0; i < 3; i++) await T.tap('시작 시간 30분 늦추기'); await T.has('밤 12시 ~ 아침 8시'); await T.shot('quiet'); await T.tap('.tg'); await T.has('꺼짐'); await T.back(); await T.at('alarm'); await T.has('꺼짐');
    await T.open('notice'); await T.has('새 알림'); const n = await T.c.ev(`document.querySelectorAll('[data-new]').length`); await T.tap('[data-screen="notice"] li a'); await T.settle(); await T.back(); await T.at('notice'); await T.eq(`document.querySelectorAll('[data-new]').length`, n - 1, '읽으면 점이 사라짐');
  },
  async 고객센터(T) {
    await T.open('help'); await T.tap('계정'); await T.has('탈퇴하고 싶어요'); await T.tap('분배금'); await T.tap('분배금은 언제 들어오나요?'); await T.at('help-answer'); await T.eq(`[...document.querySelectorAll('[data-topic]')].filter(e=>!e.hidden).map(e=>e.dataset.topic).join()`, 'pay', '고른 답만'); await T.tap('네'); await T.has('도움이 됐다니 다행이에요'); await T.tap('[data-act="help"]'); await T.at('help-answer'); await T.eq(`document.querySelector('[data-screen="help-answer"]').scrollTop`, 0, '맨 위로'); await T.back(); await T.at('help');
    await T.tap('채팅 상담'); await T.at('help-chat'); await T.type('[data-chat-form] input', '포인트가 언제 모여요?'); await T.enter(); await T.has('포인트가 언제 모여요?'); await T.wait(1200); await T.has('하루 한 번 모여요', '방금'); await T.shot('chat'); await T.back();
    await T.tap('이메일'); await T.at('help-mail'); await T.clear('[data-mail-form] input[name="title"], [data-mail-form] input'); await T.c.ev(`(()=>{const f=document.querySelector('[data-mail-form]');f.title.value='';f.body.value='';f.body.dispatchEvent(new Event('input',{bubbles:true}))})()`); await T.has('0 / 1,000'); await T.tap('[data-mail-form] .btn--primary'); await T.at('help-mail'); await T.eq(`document.activeElement===document.querySelector('[data-mail-form]').title`, true, '빈 제목으로 포커스'); await T.c.send('Input.insertText', { text: '분배금이 안 보여요' }); await T.type('[data-mail-form] textarea', '14일에 들어온다고 했는데 아직이에요.\n확인해 주세요.'); await T.has('30 / 1,000'); await T.shot('mail'); await T.tap('[data-mail-form] .btn--primary'); await T.at('help-list'); await T.stack('help', 'help-list'); await T.has('답변 기다리는 중', '분배금이 안 보여요'); await T.shot('maillist'); await T.back(); await T.at('help'); await T.has('답변 기다리는 중 1건');
  },
  async 내_정보(T) {
    await T.open('me'); await T.tap('프로필 사진 바꾸기'); await T.at('me + dlg-photo'); await T.tap('나침반 그림'); await T.at('me'); await T.eq(`[...document.querySelectorAll('[data-avatar]')].every(i=>/compass/.test(i.src))`, true, '사진이 모두 바뀜'); await T.shot('me-art'); await T.tap('프로필 사진 바꾸기'); await T.shot('photo'); await T.tap('기본 사진으로 되돌리기'); await T.eq(`[...document.querySelectorAll('[data-avatar]')].every(i=>/profile/.test(i.src))`, true, '처음 사진');
    await T.tap('내 정보 추가하기'); await T.at('me-add'); await T.clear('[data-in="nick"]'); await T.c.send('Input.insertText', { text: '노을' }); await T.shot('me-add'); await T.type('[data-in="mail"]', 'nov'); await T.tap('직장인'); await T.tap('저장하기'); await T.at('me-add'); await T.type('[data-in="mail"]', '@example.com'); await T.tap('저장하기'); await T.at('me'); await T.stack('me'); await T.has('노을', 'nov@example.com', '직장인'); await T.shot('me-more'); await T.eq(`document.querySelector('.nov').textContent.includes(' 용선님')||/(^|[^강])용선님/.test(document.querySelector('.nov').textContent)`, false, '부르는 이름이 모두 바뀜');
    await T.c.ev(`Nov.go('fix-info')`); await T.settle(); await T.tap('전화번호'); await T.at('fix-phone'); await T.tap('전화번호 바꾸기'); await T.has('인증번호 6자리를 넣어 주세요.'); await T.type('[data-in="code"]', '111111'); await T.tap('전화번호 바꾸기'); await T.has('인증번호가 맞지 않아요.'); await T.tap('다시 받기'); await T.has('새 인증번호를 보냈어요.', '3:00'); await T.type('[data-in="code"]', '48a2913'); await T.eq(`document.querySelector('[data-in="code"]').value`, '482913', '숫자만'); await T.tap('전화번호 바꾸기'); await T.at('fix-info'); await T.has('전화번호 · 방금 바뀜', '010-1***-****'); await T.shot('fixinfo');
    await T.tap('주소'); await T.at('fix-address'); await T.c.ev(`Nov.go('find-address')`); await T.settle(); await T.clear('[data-in="road"]'); await T.c.send('Input.insertText', { text: '예술의전당' }); await T.enter(); await T.has('서울특별시 서초구 남부순환로 2406'); await T.eq(`document.querySelectorAll('[data-roads] li').length`, 1, '한 곳'); await T.shot('road1'); await T.clear('[data-in="road"]'); await T.c.send('Input.insertText', { text: '없는길' }); await T.enter(); await T.has('찾은 주소가 없어요'); await T.shot('road0'); await T.eq(`document.querySelector('[data-act="addr-pick"]').disabled`, true, '없으면 못 고름'); await T.clear('[data-in="road"]'); await T.c.send('Input.insertText', { text: '세종대로' }); await T.enter(); await T.tap('[data-roads] [role="radio"]', 1); await T.tap('이 주소로 하기'); await T.at('fix-address'); await T.has('서울특별시 종로구 세종대로 175'); await T.tap('주소 바꾸기'); await T.at('fix-info'); await T.has('주소 · 방금 바뀜', '서울특별시 종로구'); await T.stack('me', 'fix-info');
  },
  async 정보_고치기(T) {
    const code = `document.querySelector('[data-in="code"]').value`;
    // 홈 프로필 사진 → 내 정보 → 바로 고치기 → 내 정보로 돌아온다
    await openHome(T); await T.tap('내 정보'); await T.at('me'); await T.stack('home', 'me'); await T.tap('전화번호'); await T.at('fix-phone'); await T.stack('home', 'me', 'fix-phone'); await T.back(); await T.at('me');
    await T.tap('전화번호'); await T.type('[data-in="code"]', '482913'); await T.eq(code, '482913'); await T.tap('전화번호 바꾸기'); await T.at('me'); await T.stack('home', 'me'); await T.has('전화번호 · 방금 바뀜', '010-1***-****'); await T.shot('me-phone');
    await T.tap('주소'); await T.at('fix-address'); await T.tap('다시 찾기'); await T.at('find-address'); await T.back(); await T.at('fix-address'); await T.tap('다시 찾기'); await T.tap('이 주소로 하기'); await T.at('fix-address'); await T.stack('home', 'me', 'fix-address'); await T.tap('주소 바꾸기'); await T.at('me'); await T.stack('home', 'me'); await T.has('주소 · 방금 바뀜');
    await T.tap('성명'); await T.at('fix-name'); await T.tap('본인 확인하고 성명 바꾸기'); await T.at('me'); await T.stack('home', 'me'); await T.has('성명 · 방금'); await T.shot('me-fixed'); await T.back(); await T.at('home');
    // 이용자 권리 안내로 오던 길은 그대로이고, 고치면 틀린 정보 고치기로 돌아온다
    await T.open('me'); await T.tap('이용자 권리 안내'); await T.at('rights'); await T.tap('틀린 정보 고치기'); await T.at('fix-info'); await T.tap('성명'); await T.at('fix-name'); await T.back(); await T.at('fix-info'); await T.tap('주소'); await T.tap('다시 찾기'); await T.tap('이 주소로 하기'); await T.tap('주소 바꾸기'); await T.at('fix-info'); await T.stack('me', 'rights', 'fix-info'); await T.has('주소 · 방금 바뀜'); await T.back(); await T.back(); await T.at('me'); await T.has('주소 · 방금 바뀜');
  },
  async 파일(T) {
    await T.open('rights'); await T.c.ev(`Nov.go('my-file')`); await T.settle(); await T.tap('[data-picks="file"] [role="checkbox"]', 4); await T.tap('[data-picks="file"] [role="checkbox"]', 1); await T.tap('파일 만들기'); await T.at('my-file-done'); await T.stack('rights', 'my-file-done'); await T.has('4', '가입 정보, 투자와 주문, 포인트와 잔돈, 연결한 곳 정보', 'PDF예요'); await T.wait(4300); await T.c.ev(`Nov.go('notice')`); await T.settle(); await T.has('새 알림 3개'); await T.shot('notice3'); await T.tap('[data-file-ready] a'); await T.at('my-file-get'); await T.eq(`document.querySelectorAll('[data-file-list] li').length`, 4, '받을 것 넷'); await T.shot('fileget'); await T.tap('파일 받기'); await T.wait(900);
    await T.c.ev(`Nov.go('my-file')`); await T.settle(); await T.tap('엑셀'); await T.tap('파일 만들기'); await T.has('엑셀이에요'); await T.c.ev(`Nov.go('my-file-get')`); await T.settle(); await T.tap('파일 받기'); await T.wait(500); await T.c.ev(`Nov.go('terms-service')`); await T.settle(); await T.tap('[data-act="doc"]'); await T.wait(900);
    await T.c.ev(`Nov.go('stop')`); await T.settle(); await T.tap('[data-picks="stop"] [role="checkbox"]', 0); await T.tap('[data-picks="stop"] [role="checkbox"]', 1); await T.eq(`document.querySelector('[data-act="ask-stop"]').disabled`, true, '고른 것 없으면 못 누름'); await T.tap('[data-picks="stop"] [role="checkbox"]', 0); await T.tap('멈춰 달라고 요청하기'); await T.at('stop-done'); await T.shot('stopdone');
  },
  async 탈퇴(T) {
    await T.open('home'); await T.c.ev(`Nov.go('menu')`); await T.settle(); await T.c.ev(`Nov.go('me')`); await T.settle(); await T.tap('회원 탈퇴'); await T.at('leave'); await T.has('아직 자산이 남아 있어요', '21,340원'); await T.tap('위 내용을 모두 확인했어요'); await T.eq(`document.querySelector('[data-open="dlg-leave"]').disabled`, true, '자산이 있으면 탈퇴 못 함'); await T.tap('자산 정리하러 가기'); await T.at('invest'); await T.back(); await T.at('leave'); await T.has('자산을 모두 정리했어요', '이제 탈퇴할 수 있어요.', '0원'); await T.shot('leave-ok'); await T.tap('[data-open="dlg-leave"]'); await T.at('leave + dlg-leave'); await T.tap('탈퇴하기'); await T.at('leave-done'); await T.stack('home', 'leave-done'); await T.tap('확인'); await T.at('home'); await T.stack('home');
  },
  async 관심_하트(T) {
    const CORE = 'CoRE 미국S&P500 배당귀족커버드콜(합성)', EQ = 'EQUIS 미국S&P500 배당귀족커버드콜(합성)', PLAIN = 'EQUIS 미국S&P500 배당귀족커버드콜', KOSPI = 'NOVA 코스피고배당', NASDAQ = 'NOVA 미국나스닥100타겟데일리커버드콜', KOREA = 'EQUIS 코리아고배당', BANK = 'CoRE 금융지주플러스고배당';
    const heart = (name) => `[data-fav="${name}"]`;
    const rows = (...want) => T.eq(`[...document.querySelectorAll('.wt-list > li')].map(e=>e.dataset.item)`, want, '관심 화면의 줄');
    const cards = (...want) => T.eq(`[...document.querySelectorAll('.watch-list [data-fav]')].map(e=>e.dataset.fav)`, want, '홈 관심목록');
    const same = (name, on) => T.eq(`[...new Set([...document.querySelectorAll('[data-fav]')].filter(e=>e.dataset.fav===${JSON.stringify(name)}).map(e=>e.getAttribute('aria-pressed')))]`, [String(on)], `${name} 하트가 모두 ${on ? '켜짐' : '꺼짐'}`);
    // 켜진 하트 = 관심 목록에 있는 상품
    const match = () => T.eq(`(()=>{const f=new Set([...document.querySelectorAll('.wt-list > li')].map(e=>e.dataset.item));return [...document.querySelectorAll('[data-fav]')].filter(e=>(e.getAttribute('aria-pressed')==='true')!==f.has(e.dataset.fav)).length})()`, 0, '목록과 어긋난 하트');
    await T.open(); await rows(CORE, KOSPI, NASDAQ, KOREA, BANK); await cards(CORE, KOSPI, NASDAQ); await match(); await same(CORE, true); await same(EQ, false); await same(PLAIN, false); // 처음 값
    // 빈 하트와 채운 하트는 바깥선·크기·자리가 같다. 카드(버튼에 icon-btn--32)는 24, 목록과 상세는 32
    await T.eq(`[...new Set([...document.querySelectorAll('.fav')].map((b) => (b.classList.contains('icon-btn--32') ? '카드 ' : '목록 ') + [...b.querySelectorAll('.fav-on, .fav-off')].map((e) => { const c = getComputedStyle(e); return e.className + ' ' + c.width + ' ' + c.height; }).join(', ')))].sort()`, ['목록 fav-on 32px 32px, fav-off 32px 32px', '카드 fav-on 24px 24px, fav-off 24px 24px'], '하트 크기');
    await T.eq(`Promise.all(['fav-on', 'fav-off'].map(async (n) => { const src = [...new Set([...document.querySelectorAll('.' + n)].map((e) => e.getAttribute('src')))]; const d = (await (await fetch(src[0])).text()).match(/ d="(M15[^Z]*Z)/)[1]; return src.length + d; })).then((v) => v[0] === v[1] && v[0].length > 200)`, true, '하트 바깥선');
    const seen = (screen, name) => `[...document.querySelectorAll('[data-screen="${screen}"] ${heart(name)} img')].filter((e) => e.offsetWidth).map((e) => { const b = e.getBoundingClientRect(), f = e.parentNode.getBoundingClientRect(); return [b.x - f.x, b.y - f.y, b.width, b.height].map((v) => v.toFixed(1)).join(' '); })`; // 버튼 안에서의 자리
    const still = async (screen, name) => { const at = await T.c.ev(seen(screen, name)); await T.tap(heart(name)); await T.eq(seen(screen, name), at, `${screen} 하트를 눌러도 크기와 자리가 그대로`); };
    // 상품 목록에서 켜면 맨 위에 생기고, 같은 상품의 하트가 모두 켜진다
    await T.tap('용선님과 비슷한 투자자가 선택한 상품'); await T.at('list'); await still('list', EQ); await T.at('list'); await same(EQ, true); await same(PLAIN, false); await rows(EQ, CORE, KOSPI, NASDAQ, KOREA, BANK); await cards(EQ, CORE, KOSPI); await match();
    await T.back(); await T.at('home'); await T.has('7,560원'); await T.shot('fav-home'); await T.tap('관심목록'); await T.at('watch'); await T.has('7,560원', '미국S&P500 배당귀족커버드콜(합성)'); await T.shot('fav-watch');
    // 관심 화면의 추천 카드에서 끄면 줄이 빠지고, 다시 켜면 돌아온다
    await T.tap(heart(EQ)); await same(EQ, false); await rows(CORE, KOSPI, NASDAQ, KOREA, BANK); await T.tap(heart(EQ)); await rows(EQ, CORE, KOSPI, NASDAQ, KOREA, BANK); await T.has('7,560원'); await T.tap(heart(EQ)); await match();
    // 목록의 EQUIS 는 이름에 (합성)이 없는 다른 상품이라 (합성) 하트는 그대로다
    await T.c.ev(`Nov.tab('home')`); await T.settle(); await T.tap('용선님과 비슷한 투자자가 선택한 상품'); await T.at('list'); await T.tap(heart(PLAIN)); await T.at('list'); await same(PLAIN, true); await same(EQ, false); await rows(PLAIN, CORE, KOSPI, NASDAQ, KOREA, BANK); await cards(PLAIN, CORE, KOSPI); await match();
    await T.back(); await T.at('home'); await T.has('30,500원'); await T.shot('fav-plain-home'); await T.tap('관심목록'); await T.at('watch'); await T.has('30,500원', '미국S&P500 배당귀족커버드콜'); await T.shot('fav-plain-watch');
    // 둘을 함께 켜 두고 관심 화면의 추천 카드에서 켜고 끄면 같은 상품의 하트가 모두 따라 움직인다. (합성)은 이름을 살려 적어 목록의 EQUIS 와 구별된다
    const named = (...want) => T.eq(`[...document.querySelectorAll('.wt-list > li')].slice(0, ${want.length}).map((e) => e.querySelector('.wt-name').textContent)`, want, '줄에 적힌 이름');
    await T.tap(heart(EQ)); await same(EQ, true); await same(PLAIN, true); await rows(EQ, PLAIN, CORE, KOSPI, NASDAQ, KOREA, BANK); await cards(EQ, PLAIN, CORE); await named('미국S&P500 배당귀족커버드콜(합성)', '미국S&P500 배당귀족커버드콜', '미국S&P500 배당귀족커버드콜'); await T.has('7,560원'); await match(); await T.shot('fav-both-watch');
    await T.eq(`[...document.querySelectorAll('.wt-row')].filter((e) => e.querySelector('.wt-name').getBoundingClientRect().right + 4 > e.querySelector('.wt-chg').getBoundingClientRect().left).length`, 0, '이름과 등락이 겹치지 않음'); await T.eq(`[...document.querySelectorAll('.watch-list .watch-top p')].map((e) => e.textContent)[0]`, '미국S&P500 배당귀족커버드콜(합성)', '홈 카드의 이름');
    await T.tap(heart(EQ)); await same(EQ, false); await same(PLAIN, true); await rows(PLAIN, CORE, KOSPI, NASDAQ, KOREA, BANK); await match();
    await T.c.ev(`Nov.go('list')`); await T.settle(); await T.tap(heart(PLAIN)); await same(PLAIN, false); await rows(CORE, KOSPI, NASDAQ, KOREA, BANK); await match(); await T.back(); await T.at('watch');
    // 상세의 하트 = 관심 목록 첫 줄
    await T.tap('.wt-row a'); await T.at('detail'); await still('detail', CORE); await same(CORE, false); await rows(KOSPI, NASDAQ, KOREA, BANK); await cards(KOSPI, NASDAQ, KOREA); await still('detail', CORE); await same(CORE, true); await rows(CORE, KOSPI, NASDAQ, KOREA, BANK);
    // 내 투자 현황에서 종목 상세로 들어가 켠 하트도 같은 하트다
    await T.c.ev(`Nov.tab('home')`); await T.settle(); await T.c.ev(`Nov.go('invest')`); await T.settle(); await T.tap('NOVA 미국S&P500배당귀족'); await T.at('detail'); const front = 'NOVA 미국S&P500배당귀족'; await T.tap(`[data-screen="detail"] ${heart(front)}`); await same(front, true); await rows(front, CORE, KOSPI, NASDAQ, KOREA, BANK); await T.tap(`[data-screen="detail"] ${heart(front)}`); await same(front, false); await T.back(); await T.at('invest'); await T.back(); await T.at('home');
    // 홈에서 하나씩 끄면 다음 상품이 올라오고, 다 빼면 안내가 나온다
    for (const left of [[KOSPI, NASDAQ, KOREA], [NASDAQ, KOREA, BANK], [KOREA, BANK], [BANK], []]) { await T.tap('.watch-list [data-fav]'); await cards(...left); await T.at('home'); }
    await T.has('하트를 누른 상품이 여기에 모여요.'); await match(); await T.shot('fav-none-home'); await T.tap('관심목록'); await T.has('하트를 누른 상품이 여기에 모여요.'); await T.shot('fav-none-watch'); await T.tap(heart('CoRE 200 레버리지')); await rows('CoRE 200 레버리지'); await T.not('하트를 누른 상품이 여기에 모여요.');
    await T.open('watch'); await rows(CORE, KOSPI, NASDAQ, KOREA, BANK); // 새로고침하면 처음 값
  },
  async 뉴스_보유종목(T) {
    const shown = `[...document.querySelectorAll('#news-list > .nw-group:not([hidden])')].map((g) => g.dataset.kind).join('|')`, on = `[...document.querySelectorAll('.nw-hold[aria-pressed="true"]')].map((b) => b.textContent.trim()).join('|')`;
    await T.open('news'); await T.eq(`document.querySelectorAll('#news-list > .nw-group:not([hidden])').length`, 6, '처음엔 여섯 묶음');
    for (let i = 1; i <= 6; i++) {
      const name = await T.c.ev(`document.querySelectorAll('.nw-hold')[${i}].textContent.trim()`);
      await T.tap('.nw-hold', i); await T.eq(on, name, '그 칩만 켜짐'); await T.eq(shown, name, '그 종목 뉴스만');
    }
    await T.tap('.nw-hold', 0); await T.eq(on, '전체'); await T.eq(`document.querySelectorAll('#news-list > .nw-group:not([hidden])').length`, 6, '전체로 되돌림');
  },
  async 뉴스_주제(T) {
    const shown = `[...document.querySelectorAll('#news-list > .nw-group:not([hidden])')].map((g) => g.dataset.kind).join('|')`, rows = `[...document.querySelectorAll('#news-list li')].filter((e) => e.getClientRects().length).length`, on = `[...document.querySelectorAll('.nw-topic[aria-pressed="true"]')].map((b) => b.textContent).join('|')`, subs = `[...document.querySelectorAll('.nw-gsub')].map((e) => e.textContent).join('|')`;
    await T.open('news'); await T.eq(rows, 15, '처음 기사 수'); const before = await T.c.ev(subs);
    await T.tap('금리'); await T.eq(on, '금리'); await T.eq(shown, '미국S&P500배당귀족|종합채권(A-이상)액티브'); await T.eq(rows, 3, '금리 기사'); await T.has('금리 소식 1개', '금리 소식 2개');
    await T.tap('.nw-hold', 2); await T.eq(shown, ''); await T.has('METU에는 금리 소식이 아직 없어요.'); await T.tap('금리 소식 모두 보기'); await T.eq(rows, 3, '모두 보기'); await T.eq(`document.querySelector('.nw-hold--all').getAttribute('aria-pressed')`, 'true', '전체로');
    await T.tap('호르무즈 해협'); await T.eq(shown, '반도체TOP10레버리지|미국소비트렌드액티브|종합채권(A-이상)액티브', '반도체가 맨 위'); await T.has('호르무즈 해협 23일 만에 열려'); await T.tap('관세'); await T.eq(rows, 3, '관세 기사'); await T.tap('관세'); await T.eq(on, ''); await T.eq(rows, 15, '다시 누르면 풀림'); await T.eq(subs, before, '묶음 설명도 처음으로'); await T.not('관세 걱정에');
    await T.tap('.nw-hold', 3); await T.tap('주제 더 보기'); await T.at('news + dlg-topic'); await T.eq(`document.querySelector('[data-act="topic-go"]').disabled`, true, '안 고르면 못 누름'); await T.tap('호르무즈 해협'); await T.has('호르무즈 소식 3개 보기'); await T.tap('반도체'); await T.has('반도체 소식 3개 보기'); await T.tap('반도체 소식 3개 보기'); await T.at('news'); await T.eq(on, '반도체', '없던 칩이 생김'); await T.eq(rows, 3, '버튼에 적힌 개수대로'); await T.tap('.nw-topic[aria-pressed="true"]'); await T.eq(`document.querySelectorAll('.nw-topics [data-more]:not([hidden])').length`, 0, '풀면 사라짐');
    await T.tap('배당귀족 편입'); await T.at('briefing'); await T.has('7위', '올해도 배당 인상 행진'); await T.back(); await T.tap('금리'); await T.tap('주제 더 보기'); await T.eq(`document.querySelector('#dlg-topic [aria-pressed="true"]').textContent`, '금리', '고른 것을 이어받음'); await T.tap('전체 보기'); await T.at('news'); await T.eq(rows, 15, '전체 보기');
    await T.tap('금리'); await T.c.ev(`Nov.go('help')`); await T.settle(); await T.tap('분배금은 언제 들어오나요?'); await T.at('help-answer'); await T.back(); await T.back(); await T.at('news'); await T.eq(rows, 3, '다른 화면에 다녀와도 그대로');
  },
  async 뉴스_브리핑_버튼(T) {
    // 탭바 위 24 에 떠 있는 '일일브리핑 확인하기'. 시안과 같은 852 높이에서 위 691
    await T.open(); const [w, h] = await T.c.ev(`[innerWidth, innerHeight]`), news = `document.querySelector('[data-screen="news"]')`, y = `Math.round(${news}.scrollTop)`, rank = `document.querySelector('.br-card:not([hidden]) .br-rank').textContent`;
    const place = `(() => { const b = document.querySelector('.nw-brief').getBoundingClientRect(), t = ${news}.querySelector('.tabs').getBoundingClientRect(); return [b.top, b.height, t.top - b.bottom, Math.abs(b.left + b.width / 2 - innerWidth / 2) < 0.6]; })()`;
    // T.tap 은 누를 것을 화면 가운데로 부르느라 뉴스를 민다 → 떠 있는 버튼은 보이는 자리를 그대로 누른다
    const spot = `(() => { const b = document.querySelector('.nw-brief').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`;
    const press = async () => { await T.settle(); await T.c.press(...await T.c.ev(spot)); await T.wait(30); await T.settle(); };
    await T.c.size(w, 852); await T.open(); await T.eq(`[...document.querySelectorAll('.nw-brief')].map((e) => e.closest('.screen').dataset.screen)`, ['news'], '뉴스에만 있음');
    await T.tap('[data-tab][href="#/news"]'); await T.at('news'); await T.eq(place, [691, 45, 24, true], '위 · 높이 · 탭바와 사이 · 가운데'); await T.shot('news-brief');
    for (let i = 0; i < 60 && (await T.c.ev(`!!${news}.querySelector('.is-later')`)); i++) await T.wait(50); // 처음 연 뉴스의 아래쪽이 다 열릴 때까지
    await T.c.ev(`${news}.scrollTop = 700`); await T.wait(60); await T.eq(place, [691, 45, 24, true], '밀어도 그 자리'); await T.eq(y, 700, '아래로 밀림');
    await press(); await T.at('briefing'); await T.eq(rank, '1위'); await T.stack('home', 'news', 'briefing'); await T.back(); await T.at('news'); await T.eq(y, 700, '보던 자리');
    await T.tap('메타, 월스트리트'); await T.eq(rank, '4위'); await T.back(); await press(); await T.eq(rank, '1위', '4위를 보고 와도 1위부터'); await T.back(); await T.at('news');
    // 화면이 밀려 나갈 때 탭바와 함께 움직인다(누른 뒤 0.3초 동안 프레임마다)
    const apart = await T.c.ev(`new Promise((done) => { const a = document.querySelector('.nw-brief'), t = ${news}.querySelector('.tabs'), off = () => { const x = a.getBoundingClientRect(), z = t.getBoundingClientRect(); return [x.left - z.left, x.top - z.top]; }, was = off(), left = a.getBoundingClientRect().left; let far = 0, moved = 0; a.click(); (function look() { const now = off(); far = Math.max(far, Math.abs(now[0] - was[0]), Math.abs(now[1] - was[1])); moved = Math.max(moved, left - a.getBoundingClientRect().left); if (Nov.moving()) requestAnimationFrame(look); else done([Math.round(far), moved > 20]); })(); })`);
    await T.eq(JSON.stringify(apart), [0, true], '탭바와 벌어진 거리 · 움직였는지'); await T.at('briefing'); await T.back(); await T.at('news');
    // 맨 끝까지 밀면 마지막 소식이 버튼 위로 다 올라온다
    for (const height of [852, 568]) {
      await T.c.size(w, height); await T.wait(80); await T.c.ev(`${news}.scrollTop = 99999`); await T.wait(80);
      await T.eq(`(() => { const e = [...document.querySelectorAll('.nw-item')].filter((e) => e.getClientRects().length).pop(), b = e.querySelector('img').getBoundingClientRect(); return [document.querySelector('.nw-brief').getBoundingClientRect().top - b.bottom, e.contains(document.elementFromPoint(b.left + b.width / 2, b.bottom - 2))]; })()`, [32, true], `${height} 마지막 소식과 버튼 사이`); await T.shot(`news-end-${height}`);
    }
    // 소식이 없을 때: 낮은 휴대폰에서도 '모두 보기' 를 누를 수 있다
    for (const height of [852, 780, 667, 568]) {
      await T.c.size(w, height); await T.open('news'); await T.tap('금리'); await T.tap('.nw-hold', 2); await T.has('METU에는 금리 소식이 아직 없어요.'); await T.shot(`news-none-${height}`);
      await T.tap('금리 소식 모두 보기'); await T.eq(`[...document.querySelectorAll('#news-list li')].filter((e) => e.getClientRects().length).length`, 3, `${height} 모두 보기`); await T.at('news');
    }
    // 주제 시트와 어둠이 버튼을 덮는다
    await T.c.size(w, 852); await T.open('news'); const [bx, by] = await T.c.ev(spot);
    await T.tap('주제 더 보기'); await T.at('news + dlg-topic'); await T.eq(`document.elementFromPoint(${bx}, ${by}).closest('dialog')?.id`, 'dlg-topic', '버튼 자리 위에 시트'); await T.shot('news-brief-sheet'); await T.c.press(bx, by); await T.settle(); await T.eq('Nov.current()', 'news', '시트가 열리면 안 눌림');
    await T.c.size(w, h);
  },
  async 지수_상세(T) {
    await T.open('news'); await T.tap('a[href="#/index-kosdaq"]'); await T.at('index-kosdaq'); await T.has('어제보다 -19.16 (-1.6%)', '알테오젠', '바이오 28%'); await T.tap('CoRE 코스닥150'); await T.at('detail'); await T.back(); await T.at('index-kosdaq'); await T.tap('1년'); await T.eq(`[...document.querySelectorAll('[data-screen="index-kosdaq"] .idx-period [aria-pressed="true"]')].map((b) => b.textContent.trim()).join()`, '1년'); await T.back(); await T.at('news');
    await T.tap('a[href="#/index-sp500"]'); await T.at('index-sp500'); await T.has('7,126.06', '어제보다 -43.01 (-0.6%)', '어제 7,169.07', '밤 10시 30분에 열려요', '캐터필러'); await T.back(); await T.at('news'); await T.stack('news');
  },
  async 캘린더_넘기기(T) {
    const days = `[...document.querySelectorAll('.ai-days-track > span')].slice(1, 8).map((e) => e.lastChild.textContent).join()`, events = `[...document.querySelectorAll('.ai-events')].filter((e) => !e.hidden).map((e) => e.innerText).join('')`, whole = `document.querySelector('.ai-days-track').innerHTML`;
    // 양 끝에 비치는 날까지 열 칸 모두 진짜 달력과 같은지: 그 주 일요일이 4월 19일에서 몇 주 뒤인지 넣는다
    const real = (n) => T.eq(`[...document.querySelectorAll('.ai-days-track > span')].filter((e, i) => { const d = new Date(2026, 3, 18 + ${n} * 7 + i); return e.textContent !== '일월화수목금토'[d.getDay()] + d.getDate(); }).length`, 0, `${n + 1}번째 주의 요일`);
    await T.open('ai'); const first = await T.c.ev(whole), list = await T.c.ev(events); await T.tap('다음 날짜'); await T.eq(days, '3,4,5,6,7,8,9'); await T.has('미국 4월 CPI 발표'); await T.tap('이전 날짜'); await T.eq(whole, first, '처음 주로 돌아오면 그대로'); await T.eq(events, list, '일정도 그대로'); await T.tap('이전 날짜'); await T.eq(days, '19,20,21,22,23,24,25'); await T.has('SK하이닉스 실적발표'); await T.eq(`document.querySelector('.ai-days-prev').disabled`, true, '앞은 여기까지'); await real(0);
    for (let i = 0; i < 4; i++) { await T.tap('다음 날짜'); await real(i + 1); await T.eq(`[...document.querySelectorAll('.ai-events')].filter((e) => !e.hidden).length`, 1, '일정 목록 하나'); } await T.eq(days, '17,18,19,20,21,22,23'); await T.has('엔비디아 실적발표', '한국은행 금리 결정'); await T.eq(`document.querySelector('.ai-days-next').disabled`, true, '뒤는 여기까지');
  },
  async 펼치기(T) {
    await T.open('insider'); for (let i = 0; i < 6; i++) await T.tap('펼치기'); await T.eq(`[...document.querySelectorAll('.ins-timeline')].filter((e) => e.getClientRects().length).length`, 7, '일곱 장 모두'); await T.has('3만 5천원에 8,400만원만큼 판매예정이에요.', '44,100원에 700만원만큼 구매했어요.'); await T.tap('접기', 6); await T.not('44,100원에 700만원만큼 구매했어요.');
    const more = `[data-toggle-rows="dt-shares"]`, top = `Math.round(document.querySelector('${more}').getBoundingClientRect().top)`;
    await T.open('detail'); await T.tap(more); await T.has('그 밖 62곳', '8,800원'); await T.eq(`[...document.querySelectorAll('.dt-shares li > p:last-child')].reduce((n, p) => n + Number(p.textContent.replace(/[\\d.]+%/, '').replace(/\\D/g, '')), 0)`, 10000, '나눠 담은 돈의 합'); await T.eq(`document.querySelector('${more}').innerText.trim()`, '접기'); await T.c.ev(`document.querySelector('${more}').scrollIntoView({ block: 'center' })`); await T.wait(60); const was = await T.c.ev(top); await T.tap(more); await T.wait(120); await T.eq(`Math.abs(${top} - ${was}) <= 1`, true, '접어도 버튼이 제자리'); await T.not('그 밖 62곳'); await T.eq(`document.querySelector('${more}').innerText.trim()`, '더보기');
  },
  async 기사_원문(T) {
    await T.open('article'); await T.tap('원문 보기'); await T.at('article + dlg-source'); await T.has('한국경제에서 볼까요?'); await T.eq(`(() => { const a = document.querySelector('#dlg-source a'); return [a.target, a.rel, new URL(a.href).hostname].join(); })()`, '_blank,noopener noreferrer,www.hankyung.com', '새 창으로 신문사'); await T.tap('닫기'); await T.at('article');
  },
  async 전화_상담(T) {
    await T.open('help'); await T.tap('전화 상담'); await T.at('call'); await T.has('지금 바로 · 10분 안'); await T.tap('내일 오전 10시'); await T.not('10분 안'); await T.tap('바꾸기'); await T.at('fix-info'); await T.back(); await T.at('call'); await T.eq(`document.querySelector('[data-call] [aria-checked="true"]').innerText.trim()`, '내일 오전 10시', '다녀와도 고른 때 그대로'); await T.tap('전화 요청하기'); await T.at('call-done'); await T.stack('help', 'call-done'); await T.has('내일 오전 10시에 상담원이 전화드려요.', '고객센터'); await T.tap('확인'); await T.at('help');
    await T.open('privacy-officer'); await T.tap('전화 상담'); await T.at('call'); await T.tap('전화 요청하기'); await T.at('call-done'); await T.has('10분 안에 상담원이 전화드려요.', '개인정보 담당자'); await T.back(); await T.at('privacy-officer');
  },
  async 정보_내역(T) {
    const rows = `[...document.querySelectorAll('#use-list li')].filter((e) => !e.hidden).length`;
    await T.open('privacy'); await T.tap('내 정보를 쓴 내역'); await T.at('privacy-log'); await T.eq(rows, 10); await T.tap('증권사에 전함'); await T.eq(rows, 4); await T.eq(`document.querySelector('#use-list [data-count]').textContent`, '4번', '건수'); await T.tap('노브가 씀'); await T.eq(rows, 6); await T.tap('정보 이용 멈추기'); await T.at('stop'); await T.back(); await T.at('privacy-log'); await T.eq(rows, 6, '거른 채로');
  },
  async 검색_필터(T) {
    await T.open('news'); await T.tap('.nw-search'); await T.at('search'); await T.type('[data-search] input', '전고체'); await T.enter(); await T.at('list'); await T.eq(`document.getElementById('q').value`, '전고체', '검색어가 목록으로'); await T.back(); await T.at('search'); await T.has('전고체'); await T.eq(`document.querySelector('[data-recent] li a').textContent`, '전고체', '최근 검색 맨 앞'); await T.shot('search'); await T.tap('전고체 지우기'); await T.not('전고체'); await T.tap('전체 삭제'); await T.eq(`document.querySelector('[data-recent]').hidden`, true, '최근 검색 비움'); await T.shot('search0');
    await T.tap('가스터빈'); await T.at('list'); await T.has('‘가스터빈’ 관련 상품 4개'); await T.eq(`document.getElementById('q').value`, '가스터빈'); await T.tap('필터'); await T.at('list + dlg-filter'); await T.has('4개 상품 보기'); await T.tap('방향성'); await T.tap('2배로'); await T.has('2개 상품 보기'); await T.tap('자산'); await T.tap('주식'); await T.has('2개 상품 보기'); await T.shot('filter'); await T.tap('2배로 지우기'); await T.has('4개 상품 보기'); await T.tap('방향성'); await T.eq(`[...document.querySelectorAll('#flt-3 [aria-checked="true"]')].length`, 0, '칩을 지우면 고른 것도 풀림'); await T.tap('초기화'); await T.has('4개 상품 보기'); await T.eq(`[...document.querySelectorAll('.flt-cats i')].filter(i=>!i.hidden).length`, 0, '점도 모두 사라짐'); await T.shot('filter0'); await T.tap('상품 보기'); await T.at('list');
  },
  async 에이아이(T) {
    const lines = `document.querySelectorAll('[data-talk] li').length`, chips = `[...document.querySelectorAll('[data-talk-more] button')].map(b=>b.dataset.v).join('|')`;
    // 물어도 화면이 넘어가지 않고 같은 화면에서 대화가 늘어난다. 입력칸은 묻기 전에도 물은 뒤에도 탭바 위 같은 자리다
    const askBox = `(() => { const a = document.querySelector('.aic-ask').getBoundingClientRect(), t = document.querySelector('.aic-tabs').getBoundingClientRect(); return [Math.round(a.top), Math.round(a.bottom), Math.round(t.top - a.bottom), Math.round(innerHeight - t.bottom)]; })()`;
    await T.open('home'); const [w, h] = await T.c.ev('[innerWidth, innerHeight]'); await T.c.ev(`Nov.go('ai-chat')`); await T.settle(); await T.eq(`document.querySelectorAll('[data-talk-more] button').length`, 3, '처음 질문 셋');
    await T.eq(askBox, [h - 152, h - 104, 12, 32], '묻기 전 입력칸 자리');
    const beforeAsk = await T.c.ev(askBox);
    await T.c.size(w, 852); await T.wait(60); await T.eq(askBox, [700, 748, 12, 32], '852 묻기 전 입력칸 y 700~748'); await T.c.size(w, h); await T.wait(60);
    await T.c.ev(`(window.__hi=document.querySelector('[data-talk] li'),window.__top=0,document.querySelector('[data-screen="ai-chat"]').addEventListener('scroll',e=>{__top=Math.max(__top,e.target.scrollTop)}),1)`);
    await T.tap('가스터빈이 뭔지 궁금해'); await T.eq('Nov.moving()', false, '화면 전환 없음'); await T.at('ai-chat'); await T.stack('home', 'ai-chat'); await T.eq('location.hash', '#/ai-chat'); await T.eq(lines, 3, '인사 · 물음 · 답 쓰는 중'); await T.eq(`document.querySelector('[data-talk] li')===window.__hi&&document.querySelector('.talk-me').innerText.trim()==='가스터빈이 뭔지 궁금해'`, true, '인사말 아래에 붙음'); await T.eq(`document.activeElement.matches('.talk-me')`, true, '입력창에서 포커스가 빠져 키보드가 내려감'); await T.shot('ai-wait');
    await T.wait(1300); await T.has('날개를 돌리고', '리밸런싱 내역 보기'); await T.eq(chips, '금리인상이 나하고 무슨 상관이 있을까?|리밸런싱이 뭐예요?', '이어서 물을 것'); await T.eq('__top', 0, '첫 물음에 화면이 튀지 않음'); await T.eq(askBox, beforeAsk, '답변 후에도 입력칸 세로 위치가 같음'); await T.shot('ai1');
    // 852 높이(Figma 기준)에서도 묻기 전·답변 후 입력칸이 y 700~748 로 같다
    await T.c.size(w, 852); await T.wait(60); await T.eq(askBox, [700, 748, 12, 32], '852 답변 후 입력칸 y 700~748'); await T.c.size(w, h); await T.wait(60);
    await T.tap('리밸런싱이 뭐예요?'); await T.at('ai-chat'); await T.wait(1700); await T.has('리밸런싱이 뭐예요?', '왜 나눠 담아요?'); await T.eq(lines, 5, '앞 대화 아래로 이어짐'); await T.eq(`[...document.querySelectorAll('.talk-ai')].filter(e=>!e.innerText.trim()).length`, 0, '빈 말풍선 없음'); await T.eq(`(()=>{const a=document.querySelector('[data-talk-more]').getBoundingClientRect(),b=document.querySelector('.aic-ask').getBoundingClientRect();return b.top-a.bottom>=15})()`, true, '칩과 입력창 사이'); await T.eq(`(()=>{const b=document.querySelector('.aic-tabs').getBoundingClientRect();return Math.round(innerHeight-b.bottom)})()`, 32, '입력창과 탭바는 아래에 붙어 있음'); await T.shot('ai2');
    await T.type('[data-ai-form] input', '비트코인 사도 돼?'); await T.enter(); await T.wait(1700); await T.has('비트코인 사도 돼?'); await T.eq(`[...document.querySelectorAll('.talk-ai')].pop().innerText.trim().length>10`, true, '모르는 물음에도 답'); await T.shot('ai3'); await T.type('[data-ai-form] input', '배당금이 뭐야'); await T.enter(); await T.wait(1700); await T.has('배당금이 뭐야', '분배금은 왜 달마다 다를까요?'); await T.eq(lines, 9, '말풍선 수');
    // 답에서 다른 화면을 보고 와도, 거기서 다시 물으러 와도 하던 대화 그대로. 나갔다가 새로 들어오면 처음부터
    await T.c.ev(`Nov.go('rebalance')`); await T.settle(); await T.back(); await T.at('ai-chat'); await T.eq(lines, 9, '돌아와도 그대로'); await T.eq(`document.activeElement.matches('input')`, false, '돌아올 때 키보드가 안 올라옴'); await T.c.ev(`Nov.go('rebalance')`); await T.settle(); await T.tap('왜 그랬는지 저에게 물어보세요!'); await T.at('ai-chat'); await T.eq(lines, 9, '이어서 물음'); await T.back(); await T.back(); await T.back(); await T.at('home'); await T.c.ev(`Nov.go('ai-chat')`); await T.settle(); await T.eq(lines, 1, '새 대화'); await T.eq(`document.querySelectorAll('[data-talk-more] button').length`, 3, '처음 질문 셋'); await T.eq(`document.activeElement.matches('[data-ai-form] input')`, true, '처음엔 입력창에 포커스');
    // 답을 쓰는 중에 나갔다 들어와도 새 대화에 옛 답이 끼지 않는다
    await T.tap('금리인상이 나하고 무슨 상관이 있을까?'); await T.back(); await T.at('home'); await T.c.ev(`Nov.go('ai-chat')`); await T.wait(1300); await T.eq(lines, 1, '옛 답이 안 낌'); await T.eq(`document.querySelectorAll('[data-talk-more] button').length`, 3);
  },
  async 캘린더_테마(T) {
    await T.open('calendar'); await T.tap('다음 달'); await T.has('2026년 5월'); await T.shot('cal5'); await T.eq(`document.querySelector('[data-cal-move="1"]').disabled`, true, '6월은 없음'); await T.tap('[data-cal-move="0"]'); await T.has('2026년 4월'); await T.tap('분배금'); await T.eq(`[...document.querySelectorAll('#cal-list [data-kind]')].filter(e=>!e.hidden).length`, 1, '분배금 하나'); await T.shot('cal-pay');
    await T.open('invest'); await T.tap('[data-inv-tab="1"]'); await T.has('반도체·AI ETF에 담긴 상품 2개', 'CoRE 반도체 TOP10레버리지', 'METU'); await T.shot('theme1');
    const b = await T.c.ev(`(()=>{const d=document.querySelector('[data-inv-deck]').getBoundingClientRect();return [d.left+d.width/2,d.top+90]})()`);
    await T.drag(b[0], b[1], b[0] - 120, b[1]); await T.wait(350); await T.eq(`document.querySelector('[data-inv-tab][aria-selected="true"]').dataset.invTab`, '2', '밀면 소비·채권 카드'); await T.shot('theme2');
    await T.drag(b[0], b[1], b[0] + 120, b[1]); await T.wait(350); await T.eq(`document.querySelector('[data-inv-tab][aria-selected="true"]').dataset.invTab`, '1', '되밀면 반도체·AI 카드');
    await T.tap('CoRE 반도체 TOP10레버리지'); await T.at('detail'); await T.eq('Nov.item()', 'core-chip-2x', '상품 상세 이동');
  },
  async 내_투자(T) {
    // 내 투자 현황(AC-1): 다크 요약 비중 막대·범례 탭 ↔ 3D 글래스 스와이프 덱 ↔ 하단 보유 6종목 양방향 연동 · 1화면 수납
    const state = `(() => {
      const root = document.querySelector('[data-screen="invest"]');
      const tab = root.querySelector('[data-inv-tab][aria-selected="true"]')?.dataset.invTab;
      const seg = root.querySelector('[data-inv-seg].is-on')?.dataset.invSeg;
      const card = root.querySelector('[data-inv-card].is-on')?.dataset.invCard;
      const dot = root.querySelector('[data-inv-dot].is-on')?.dataset.invDot;
      const panel = root.querySelector('[data-inv-panel]:not([hidden])')?.dataset.invPanel;
      const title = root.querySelector('[data-inv-sec-title]')?.textContent;
      return [tab, seg, card, dot, panel, title];
    })()`;
    const legFit = `(() => {
      const hero = document.querySelector('.inv-hero').getBoundingClientRect();
      const btns = [...document.querySelectorAll('.inv-leg-btn')].map((b) => b.getBoundingClientRect());
      return [btns.length, btns.every((r) => Math.abs(r.top - btns[0].top) <= 0.5 && r.height <= 26 && r.left >= hero.left && r.right <= hero.right), btns[0].right <= btns[1].left + 0.5 && btns[1].right <= btns[2].left + 0.5];
    })()`;
    await T.open('invest');
    const [origW, origH] = await T.c.ev('[innerWidth, innerHeight]');
    await T.has('내 투자 현황', '21,340원', '+204 (1.0%)', '적극투자형 · 6종목', '고배당 ETF에 담긴 상품 2개', '전체 6종목 중 2개');
    await T.eq(state, ['0', '0', '0', '0', '0', '고배당 ETF에 담긴 상품 2개'], '처음은 1번 탭(고배당)');
    await T.eq(legFit, [3, true, true], '범례 3개 한 줄 수납');
    await T.eq(`document.querySelector('[data-screen="invest"]').scrollWidth <= innerWidth`, true, '가로 넘침 0');

    // 393×852 기준 1화면 완결(scrollHeight <= 852, AI 질문 바 하단 <= 852) 확인
    await T.c.size(393, 852); await T.wait(80);
    await T.eq(`(() => { const s = document.querySelector('[data-screen="invest"]'), ask = s.querySelector('.own-ask').getBoundingClientRect(); return [s.scrollHeight <= 852, Math.round(ask.bottom) <= 852, s.scrollWidth <= innerWidth]; })()`, [true, true, true], '393×852 1화면 완결 및 가로 넘침 0');
    await T.eq(legFit, [3, true, true], '393 범례 한 줄');
    await T.c.size(origW, origH); await T.wait(60);

    // 1) 범례 탭 · 비중 막대 · 페이지 점 · 카드 스와이프 · 옆 카드 클릭 양방향 연동
    await T.tap('[data-inv-tab="1"]'); await T.eq(state, ['1', '1', '1', '1', '1', '반도체·AI ETF에 담긴 상품 2개'], '범례 탭 2');
    await T.tap('[data-inv-seg="2"]'); await T.eq(state, ['2', '2', '2', '2', '2', '소비·채권 ETF에 담긴 상품 2개'], '비중 막대 3');
    for (let i = 0; i < 25 && !(await T.c.ev(`Math.abs(document.querySelector('[data-inv-card="2"]').getBoundingClientRect().left - document.querySelector('[data-screen="invest"] .app').getBoundingClientRect().left - 16) <= 2`)); i++) await T.wait(40);
    await T.eq(`Math.abs(document.querySelector('[data-inv-card="2"]').getBoundingClientRect().left - document.querySelector('[data-screen="invest"] .app').getBoundingClientRect().left - 16) <= 2`, true, '3번 카드 왼쪽 16px 스냅');
    await T.tap('[data-inv-dot="0"]'); await T.eq(state, ['0', '0', '0', '0', '0', '고배당 ETF에 담긴 상품 2개'], '페이지 점 1');
    for (let i = 0; i < 25 && !(await T.c.ev(`Math.abs(document.querySelector('[data-inv-card="0"]').getBoundingClientRect().left - 16) <= 2`)); i++) await T.wait(40);
    // 옆 카드(엿보이는 2번 카드) 클릭으로 전환
    await T.c.ev(`document.querySelector('[data-inv-card="1"]').click()`);
    for (let i = 0; i < 25 && !(await T.c.ev(`Math.abs(document.querySelector('[data-inv-card="1"]').getBoundingClientRect().left - 16) <= 2`)); i++) await T.wait(40);
    await T.eq(state, ['1', '1', '1', '1', '1', '반도체·AI ETF에 담긴 상품 2개'], '옆 카드 클릭으로 2번 전환');
    // 드래그 스와이프
    const deckMid = await T.c.ev(`(() => { const r = document.querySelector('[data-inv-deck]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await T.drag(deckMid[0], deckMid[1], deckMid[0] - 120, deckMid[1]); await T.wait(450);
    await T.eq(state, ['2', '2', '2', '2', '2', '소비·채권 ETF에 담긴 상품 2개'], '왼쪽 스와이프로 3번 전환');
    await T.drag(deckMid[0], deckMid[1], deckMid[0] + 120, deckMid[1]); await T.wait(450);
    await T.eq(state, ['1', '1', '1', '1', '1', '반도체·AI ETF에 담긴 상품 2개'], '오른쪽 스와이프로 2번 복귀');

    // 2) 보유 6종목 모두 상세 이동 + 뒤로(pop) 복귀 시 보던 테마 탭 유지
    const owned = [
      ['0', 'nova-noble', '3,540원'],
      ['0', 'equis-noble-ccs', '7,560원'],
      ['1', 'core-chip-2x', '5,120원'],
      ['1', 'metu', '2,560원'],
      ['2', 'core-consumer', '1,000원'],
      ['2', 'nova-agg-bond', '1,560원'],
    ];
    for (const [tab, id, price] of owned) {
      await T.tap(`[data-inv-tab="${tab}"]`); await T.wait(120);
      await T.tap(`[data-inv-panel="${tab}"] a[href="#/detail?p=${id}"]`);
      await T.at('detail'); await T.eq('Nov.item()', id, `상세 ${id}`); await T.has(price);
      await T.back(); await T.at('invest');
      await T.eq(`document.querySelector('[data-inv-tab][aria-selected="true"]').dataset.invTab`, tab, `${id} 뒤로 복귀 시 ${tab}번 탭 유지`);
    }

    // 3) AI 질문 바 이동 및 뒤로 복귀
    await T.tap('[data-inv-tab="2"]');
    await T.tap('.own-ask'); await T.at('ai-chat');
    await T.back(); await T.at('invest');
    await T.eq(`document.querySelector('[data-inv-tab][aria-selected="true"]').dataset.invTab`, '2', 'AI 대화에서 뒤로 복귀 시 탭 유지');

    // 4) 선호 · 정리 버튼 토글 및 토스트 피드백 + 홈에서 새로 재진입 시 1번 탭 초기화
    await T.tap('[data-inv-tab="0"]'); await T.tap('이 테마 더 선호해요'); await T.wait(180);
    await T.eq(`document.querySelector('[data-act="theme-like"][data-v="more"]').getAttribute('aria-pressed')`, 'true', '고배당 선호 켜짐');
    await T.eq(`document.querySelector('.toast > span').textContent`, '다음 조정부터 고배당 ETF 비중을 늘릴게요', '선호 토스트');
    await T.tap('이 테마 더 선호해요'); await T.wait(180);
    await T.eq(`document.querySelector('[data-act="theme-like"][data-v="more"]').getAttribute('aria-pressed')`, 'false', '다시 누르면 취소');
    await T.eq(`document.querySelector('.toast > span').textContent`, '고배당 ETF 비중 요청을 취소했어요', '취소 토스트');
    await T.open(); await T.tap('.sum-head'); await T.at('invest');
    await T.eq(`document.querySelector('[data-inv-tab][aria-selected="true"]').dataset.invTab`, '0', '홈에서 새로 진입 시 1번 탭 초기화');
  },
  async 시트_끌기(T) {
    await T.open('survey-sheet'); await T.tap('[data-act="redo-ask"]'); await T.at('survey-sheet + dlg-redo'); await T.wait(400); const g = await T.c.ev(`(()=>{const b=document.querySelector('#dlg-redo .grip').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()`); await T.drag(g[0], g[1], g[0], g[1] + 30, 10); await T.wait(250); await T.at('survey-sheet + dlg-redo'); await T.drag(g[0], g[1], g[0], g[1] + 160); await T.wait(300); await T.at('survey-sheet'); await T.tap('[data-act="redo-ask"]'); await T.drag(180, 60, 180, 61, 1); await T.wait(300); await T.at('survey-sheet'); await T.tap('[data-act="redo-ask"]'); for (const type of ['keyDown', 'keyUp']) await T.c.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await T.wait(300); await T.at('survey-sheet');
  },
  async 브리핑_넘기기(T) {
    // [보이는 카드, 켜진 점, 뒤의 회색 카드 수, 카드 왼쪽 자리]
    const now = `(() => { const s = document.querySelector('.br-stack'), on = [...s.querySelectorAll('.br-card')].map((e, i) => e.hidden ? 0 : i + 1).filter(Boolean); return [on.join(), [...document.querySelectorAll('.br-dot')].findIndex((d) => d.matches('.is-now')) + 1, [...s.querySelectorAll('.br-under')].filter((e) => getComputedStyle(e).opacity > 0.5).length, Math.round(s.querySelector('.br-card:not([hidden])').getBoundingClientRect().left - s.getBoundingClientRect().left)]; })()`;
    const push = async (x0, x1, y = 600) => { await T.drag(x0, y, x1, y); await T.wait(620); };
    // 들어가고 1초 뒤의 '살짝 움직임'이 끝난 뒤에 잰다(바쁜 컴퓨터에서는 재는 때가 늦어 그 순간이 찍힌다)
    const still = () => T.c.ev(`new Promise((r) => { const go = () => document.querySelector('.br-card.is-side') ? setTimeout(go, 50) : r(); go(); })`);
    await T.open('briefing'); await still(); await T.eq(now, ['1', 1, 3, 0], '처음'); await T.wait(2100); await still(); await T.eq(now, ['1', 1, 3, 0], '살짝 움직인 뒤에도 1위');
    await push(290, 120); await T.eq(now, ['2', 2, 3, 0], '왼쪽으로 밀면 2위'); await T.has('HBM4 생산 앞당겨져'); await T.not('호르무즈 해협은 중동 기름이');
    await push(120, 290); await T.eq(now, ['1', 1, 3, 0], '오른쪽으로 밀면 1위'); await push(120, 290); await T.eq(now, ['1', 1, 3, 0], '1위에서 더 밀면 제자리');
    await T.c.ev(`document.querySelector('.screen:not(.is-hidden)').scrollTop = 9999`); await push(290, 120, 400); await T.wait(300); await T.eq(`document.querySelector('.br-stack').getBoundingClientRect().top >= document.querySelector('.br-gnb').offsetHeight`, true, '새 카드의 처음부터'); await T.eq(now, ['2', 2, 3, 0], '아래에서 넘겨도 2위');
    await T.c.ev(`document.querySelector('.br-stack').focus()`); for (let i = 0; i < 6; i++) await T.key('ArrowRight'); await T.wait(620); await T.eq(now, ['8', 8, 2, 0], '화살표 여섯 번'); await T.key('ArrowRight'); await T.wait(620); await T.eq(now, ['9', 9, 1, 0], '9위'); await T.key('ArrowRight'); await T.key('ArrowRight'); await T.wait(620); await T.eq(now, ['10', 10, 0, 0], '10위가 끝');
    await T.stack('briefing'); // 넘긴 것은 기록에 남지 않는다
    await T.open('news'); for (const [what, n] of [['메타, 월스트리트', 4], ['HBM4 양산', 2], ['메모리 가격 4분기', 3], ['한은 기준금리', 5], ['금리 인하 기대에', 8], ['회사채 수요예측', 9], ['레버리지 ETF 변동성', 10], ['코카콜라', 1]]) { await T.tap(what); await T.at('briefing'); await T.eq(`document.querySelector('.br-card:not([hidden]) .br-rank').textContent`, n + '위', what); await T.back(); await T.at('news'); }
  },
  async 내용(T) {
    // AI 날짜 줄: 4월 25일부터 하루씩, 요일은 진짜 달력과 같다
    await T.open('ai'); await T.eq(`[...document.querySelectorAll('.ai-days-track span')].map((e,i)=>{const d=new Date(2026,3,25+i);return e.textContent==='일월화수목금토'[d.getDay()]+d.getDate()}).filter(Boolean).length`, 10, '날짜와 요일'); await T.has('풀어낸 서비스예요.');
    await T.open('briefing'); await T.has('좋은 소식 가득이었어요.', '가장 큰 변화는 뱃길이에요.', '소식에 따라 가격이 다시 출렁일 수 있어요.'); await T.not('영끌', 'LTV');
    // 오늘은 2026년 4월 20일 → '구매했어요' 는 모두 지난 날이다
    await T.open('insider'); await T.eq(`[...document.querySelectorAll('.ins-timeline .ins-date')].map(e=>{const d=e.textContent.match(/\\d+/g);return (new Date(d[0],d[1]-1,d[2])>new Date(2026,3,20))===/예정/.test(e.textContent)}).filter((x)=>!x).length`, 0, '예정만 앞날');
    // 관심 화면의 인기 4위는 홈의 인기 4위와 같은 상품이다
    const four = '[data-fav="NOVA 200인버스2X"]', on = `[...new Set([...document.querySelectorAll('${four}')].map(e=>e.getAttribute('aria-pressed')))]`;
    await T.open('watch'); await T.tap('.wt-picks [data-fav="CoRE 미국S&P500"]'); await T.eq(`document.querySelectorAll('.wt-picks ${four}').length`, 1, '관심의 인기 4위'); await T.c.ev(`document.querySelector('.wt-picks ${four}').click()`); await T.eq(on, ['true'], '홈의 하트도 켜짐'); await T.eq(`document.querySelector('.wt-row').innerText.replace(/\\s+/g,' ').includes('NOVA 200인버스2X')`, true, '맨 위 줄'); await T.c.ev(`Nov.tab('home')`); await T.settle(); await T.tap('.picks [data-fav="NOVA 200인버스2X"]'); await T.eq(on, ['false'], '홈에서 끄면 관심도 꺼짐');
  },
  async 포인트_남은값(T) {
    // 투자하면 모인 포인트가 줄고, 그 값을 보는 화면이 모두 같은 금액을 보인다. '내 투자' 는 체결 전이라 그대로
    const saved = async (total) => { await T.eq(`[...new Set([...document.querySelectorAll('[data-bind="pt"]')].map(e=>e.textContent))]`, [total], '모인 포인트가 모두 같음'); await T.eq(`(()=>{const n=(k)=>+document.querySelector('[data-bind="'+k+'"]').textContent.replace(/\\D/g,'');return n('pt-a')+n('pt-b')+n('pt-c')===n('pt')})()`, true, '세 갈래의 합'); };
    const home = async (total) => { await T.at('home'); await T.eq(`[document.querySelector('.ov-amount').textContent,document.querySelector('.sum-amount').textContent]`, [total, '21,340원'], '홈의 포인트와 내 투자'); await saved(total); };
    // 포인트 내역 맨 아래 버튼: 남은 돈이 있으면 투자 화면으로, 0원이면 꺼져서 눌러도 그 자리
    const log = async (on) => { await T.c.ev(`Nov.go('point-log')`); await T.at('point-log'); await T.eq(`(()=>{const b=document.querySelector('[data-screen="point-log"] .foot .btn');return [b.getAttribute('aria-disabled')!=='true',getComputedStyle(b).opacity]})()`, [on, on ? '1' : '0.4'], '포인트 내역 버튼 켜짐'); await T.tap('포인트 투자하기'); await T.at(on ? 'point-invest' : 'point-log'); if (on) await T.back(); await T.back(); };
    const amount = async (n) => { await T.tap('금액 바꾸기'); await T.at('point-amount'); for (const d of n) await T.tap(`[data-key="${d}"]`); };
    await openHome(T); await home('21,340원'); await T.has('투자 가능한 포인트가 모였어요.'); await log(true); await T.at('home');
    await T.tap('투자하기'); await amount('15'); await T.has('10원', '5원', '0원'); await T.tap('1만원'); await T.tap('10,000원으로 바꾸기'); await T.tap('10,000원 투자하기'); await face(T); await T.at('point-done'); await T.has('남은 포인트', '11,340원'); await T.tap('처음으로 돌아가기'); await home('11,340원'); await T.has('투자 가능한 포인트가 모였어요.'); await T.eq(`document.querySelector('.ovm-greet[data-points="some"]').textContent`, '11,340원이 모였어요!', '접힌 홈 인사말도 남은 포인트'); await T.shot('points-part-home'); await log(true); await T.at('home');
    await T.tap('지금 투자가능한 포인트'); await T.at('points'); await T.has('11,340원', '5,900원', '4,080원', '1,360P'); await T.shot('points-part'); await T.tap('포인트 투자하기'); await T.has('모인 포인트 전부', '11,340원 투자하기', '32,680원');
    // 넣을 수 있는 금액도 남은 포인트까지
    await amount(''); await T.has('모인 포인트 11,340원까지 넣을 수 있어요.'); await T.tap('2만원'); await T.has('11,340원으로 바꾸기'); for (const d of '99999') await T.tap(`[data-key="${d}"]`); await T.has('11,340원으로 바꾸기', '모인 포인트 전부'); await T.tap('11,340원으로 바꾸기'); await T.tap('11,340원 투자하기'); await face(T); await T.at('point-done'); await T.stack('home', 'points', 'point-done');
    // 다 투자하면 더 누를 수 없다
    await T.back(); await T.at('points'); await T.has('0원', '0P'); await saved('0원'); await T.shot('points-none'); await log(false); await T.at('points'); await T.c.ev(`Nov.go('point-invest')`); await T.at('point-invest'); await T.has('모인 포인트를 모두 투자했어요.', '포인트가 쌓이면 다시 투자할 수 있어요.', '0원 투자하기'); await T.not('노브 AI가 성향에', '모인 포인트 전부', '남는 포인트'); await T.shot('invest-none');
    await T.eq(`document.querySelector('[data-act="pay-points"]').disabled`, true, '0원이면 못 누름'); await T.tap('0원 투자하기'); await T.at('point-invest'); await T.tap('금액 바꾸기'); await T.at('point-invest');
    await T.back(); await T.back(); await home('0원'); await T.has('모인 포인트를 모두 투자했어요.'); await T.not('포인트가 모였어요.'); await T.shot('points-none-home');
    await T.tap('투자 개요 접기'); await T.wait(500); await T.eq(`[...document.querySelectorAll('.ovm-greet')].filter(e=>!e.hidden).map(e=>e.textContent)`, ['모두 투자했어요!'], '접은 홈의 글'); await T.eq(MINI_GAP, [true, true], '접은 홈의 글과 종 사이'); await T.shot('home-folded-none');
    await openHome(T); await home('21,340원'); await T.tap('투자하기'); await T.has('노브 AI가 성향에 맞게 나눠 담아요.', '21,340원 투자하기'); await T.eq(`document.querySelector('[data-act="pay-points"]').disabled`, false, '새로고침하면 처음 값');
  },
  async 포인트_버튼(T) {
    // 모인 포인트가 0원이면 홈과 포인트 분석의 버튼도 꺼지고, 조금이라도 남으면 켜져 있다
    const button = { home: '.ov-invest', points: '[data-screen="points"] .foot .btn' };
    const on = async (name, want) => { await T.at(name); await T.eq(`(()=>{const b=document.querySelector('${button[name]}');return [b.getAttribute('aria-disabled')!=='true',getComputedStyle(b).opacity]})()`, [want, want ? '1' : '0.4'], `${name} 버튼 켜짐`); };
    const both = async (want) => { await on('home', want); await T.tap('지금 투자가능한 포인트'); await on('points', want); await T[want ? 'has' : 'not']('잔돈과 포인트가 이렇게 모였어요.'); await T[want ? 'not' : 'has']('모인 포인트를 모두 투자했어요.'); };
    const invest = async (n) => { await T.at('point-invest'); if (n) { await T.tap('금액 바꾸기'); await T.tap('1만원'); await T.tap('10,000원으로 바꾸기'); } await T.tap('[data-act="pay-points"]'); await face(T); await T.at('point-done'); await T.tap('처음으로 돌아가기'); };
    await openHome(T); await both(true); await T.back(); await T.tap('투자하기'); await invest(10000);
    await both(true); await T.tap('포인트 투자하기'); await invest();
    // 꺼진 버튼은 눌러도 그 자리
    await both(false); await T.tap('포인트 투자하기'); await T.at('points'); await T.stack('home', 'points'); await T.shot('points-off');
    await T.back(); await T.tap('투자하기'); await T.at('home'); await T.stack('home'); await T.shot('home-off');
    await openHome(T); await both(true);
  },
  async 홈_뉴스_카드(T) {
    await T.open(); await T.has('미국의 셧다운 여파,', '나스닥 -3% 기록'); await T.eq(`(()=>{const c=document.querySelector('.news-card--1').getBoundingClientRect(),i=document.querySelector('.news-card--1 img'),b=i.getBoundingClientRect();return [i.naturalWidth,b.left-c.left,b.top-c.top,b.width,b.height].map(Math.round)})()`, [540, 67, 70, 116, 116], '1번 카드 그림');
    const seen = `Math.round(document.querySelector('[data-screen="home"]').scrollTop)`, side = `Math.round(document.querySelector('.news').scrollLeft)`;
    // 카드마다 자기 글이 열리고, 뒤로 가면 보던 자리다
    for (const [n, title, screen, text] of [[1, '미국의 셧다운 여파', 'column-shutdown', '셧다운이란'], [2, '첫 부동산 정책', 'column', '둘째, 다주택·투자'], [3, '저축식 투자의 시작!', 'basics', '투자상식']]) {
      await T.c.ev(`document.querySelector('.news-card--${n}').scrollIntoView({block:'center',inline:'center',behavior:'instant'})`); await T.wait(100); await T.tap(title); await T.at(screen); await T.has(text); await T.stack('home', screen); const y = await T.c.ev(seen), x = await T.c.ev(side);
      await T.back(); await T.at('home'); await T.eq(`[${seen},${side},${y} > 0,${x} > 0]`, [y, x, true, n > 1], `${n}번 카드에서 보던 자리로 돌아옴`);
    }
  },
  async 칼럼_셧다운(T) {
    const at = (name) => `document.querySelector('[data-screen="${name}"]')`, saved = (name) => `(() => { const b = ${at(name)}.querySelector('[data-act="save"]'); return [b.textContent, b.getAttribute('aria-pressed')]; })()`, OFF = ['저장하기', 'false'], ON = ['저장했어요', 'true'];
    await T.open(); await T.tap('미국의 셧다운 여파'); await T.at('column-shutdown'); const y = await T.c.ev(`${at('home')}.scrollTop`);
    await T.has('정부는 멈췄지만 기업은 그대로 일하고 있어요', '하루에 3% 내렸어요.', '앞일을 알기 어려워진 불안이 먼저', '첫째, 왜 내렸나', '둘째, 왜 나스닥인가', '마지막, 내 투자', '지난 한 주 동안 1.2% 올랐어요', '이런 날, 용선님은 어떻게 하실 건가요?'); await T.not('김두선', '다주택');
    await T.eq(`${at('column-shutdown')}.querySelector('.pair').innerHTML.replace(/ loading="lazy"/g, '') === ${at('index-sp500')}.querySelector('.pair').innerHTML.replace(/ loading="lazy"/g, '')`, true, '관련 상품이 S&P500 화면의 두 카드와 같음'); await T.shot('column-shutdown');
    // 관련 상품은 자기 상세로 가고, 뒤로 오면 글의 보던 자리다
    for (const [i, id, price] of [[0, 'core-sp500', '28,005원'], [1, 'nova-noble', '3,540원']]) {
      const down = await T.c.ev(`(() => { ${at('column-shutdown')}.querySelectorAll('.product-link')[${i}].scrollIntoView({ block: 'center', behavior: 'instant' }); return ${at('column-shutdown')}.scrollTop; })()`);
      await T.tap('.product-link', i); await T.at('detail'); await T.stack('home', 'column-shutdown', 'detail'); await T.eq('Nov.item()', id, '열린 상품'); await T.has(price);
      await T.back(); await T.at('column-shutdown'); await T.eq(`[Math.abs(${at('column-shutdown')}.scrollTop - ${down}) < 1, ${down} > 0]`, [true, true], '글의 보던 자리');
    }
    // 저장은 칼럼마다 따로다
    await T.tap('저장하기'); await T.eq(saved('column-shutdown'), ON, '셧다운 저장'); await T.eq(saved('column'), OFF, '부동산은 그대로');
    await T.back(); await T.at('home'); await T.eq(`Math.abs(${at('home')}.scrollTop - ${y}) < 1`, true, '홈의 보던 자리');
    await T.tap('첫 부동산 정책'); await T.at('column'); await T.eq(saved('column'), OFF, '부동산은 아직'); await T.tap('저장하기'); await T.eq(saved('column'), ON, '부동산 저장'); await T.back();
    await T.tap('미국의 셧다운 여파'); await T.at('column-shutdown'); await T.eq(saved('column-shutdown'), ON, '다시 와도 저장됨'); await T.tap('저장했어요'); await T.eq(saved('column-shutdown'), OFF, '셧다운만 풀림'); await T.eq(saved('column'), ON, '부동산은 저장된 채');
    await T.tap('뒤로'); await T.at('home'); await T.stack('home');
  },
  async 같은_가격(T) {
    // 같은 상품(data-fav 가 같은 것)은 어느 화면에서나 가격도 등락도 같다. 홈 카드는 % 만 적는다
    const CORE = 'CoRE 미국S&P500 배당귀족커버드콜(합성)', EQ = 'EQUIS 미국S&P500 배당귀족커버드콜(합성)';
    const box = '.product, .pick-card, .watch-card, .wt-row', price = '.product-price, .pick-price, .wt-price, .watch-price .t-20s';
    const all = (name) => `[...new Set([...document.querySelectorAll('[data-fav], [data-item]')].filter((e) => (e.dataset.fav || e.dataset.item) === ${JSON.stringify(name)}).map((e) => e.closest('${box}')).filter(Boolean).map((b) => b.querySelector('${price}').textContent + ' ' + b.innerHTML.match(/([\\d.]+%)/)[1]))]`;
    await T.open(); await T.eq(all(CORE), ['7,560원 3.42%'], 'CoRE (합성) 홈·관심·목록'); await T.eq(all(EQ), ['7,560원 1.1%'], 'EQUIS (합성) 홈·관심·목록');
    await T.eq(`document.querySelectorAll('[data-fav="${EQ}"]').length`, 3, 'EQUIS (합성) 이 있는 곳: 홈·관심·목록');
    // 다른 상품도 두 화면에 있으면 값이 하나다
    await T.eq(`[...new Set([...document.querySelectorAll('[data-fav]')].map((e) => e.dataset.fav))].filter((n) => new Set([...document.querySelectorAll('[data-fav]')].filter((e) => e.dataset.fav === n).map((e) => e.closest('${box}')).filter(Boolean).map((b) => b.querySelector('${price}').textContent)).size > 1)`, [], '가격이 둘인 상품');
    await T.has('+3.42%', '+82 (1.1%)'); await T.tap('관심목록'); await T.at('watch'); await T.has('+250 (3.42%)', '+82 (1.1%)'); await T.not('5,430원');
    await T.tap('.wt-row a'); await T.at('detail'); await T.has('7,560원', '250원 (+3.42%)'); await T.tap('구매하기'); await T.at('order-buy'); await T.has('7,560원 (+3.42%)', '1주에 7,560원', '어제보다 250원 올랐어요');
    await T.open('order-sell'); await T.has('7,560원 (+3.42%)');
    await T.open('invest'); await T.eq(`[...document.querySelectorAll('.inv-row')].filter((e) => e.textContent.includes('커버드콜(합성)')).map((e) => e.querySelector('.inv-pnum b').textContent)`, ['7,560원'], '내 투자의 EQUIS (합성)');
  },
  async 상품_자료와_화면(T) {
    // 화면에 적힌 가격·오른 돈·%·오르내림 색 = 누르면 열리는 상품의 js/products.js 값. 홈 관심목록 카드는 % 만 적는다. 다른 것이 있으면 그 자리를 돌려준다
    await T.open(); await T.c.ev(`window.__differ = (root, sel) => [...root.querySelectorAll(sel)].filter((b) => !b.hidden).map((b) => {
      const D = NovData, bare = (s) => s.replace(/\\s/g, ''), link = b.querySelector('.product-link'), id = link.getAttribute('href').split('?p=')[1], p = id ? D.byId[id] : D.list[0];
      const price = b.querySelector('.product-price, .pick-price, .wt-price, .watch-price .t-20s').textContent, move = b.querySelector('.product-change, .pick-info > .t-12m, .wt-chg, .watch-price .t-13m');
      const up = p.p[1] >= 0, probe = document.body.appendChild(document.createElement('i')); probe.className = up ? 'is-up' : 'is-down'; const color = getComputedStyle(probe).color; probe.remove();
      const bad = [];
      if (D.byName(b.dataset.item || b.querySelector('[data-fav]').dataset.fav) !== p || !bare(p.n).includes(bare(link.textContent))) bad.push('다른 상품이 열림');
      if (price !== D.won(p.p[0])) bad.push(price + ' ≠ ' + D.won(p.p[0]));
      if (move.textContent.trim() !== (b.matches('.watch-card') ? D.today(p) : D.change(p))) bad.push(move.textContent + ' ≠ ' + D.change(p));
      if (move.classList.contains('is-up') !== up || move.classList.contains('is-down') === up || (root === document && getComputedStyle(move).color !== color)) bad.push('색');
      return bad.length ? p.id + ': ' + bad.join(' · ') : '';
    }).filter(Boolean); 1`);
    const PLACES = [['home', '.watch-card', 3, '홈 관심목록'], ['home', '.pick-card', 4, '홈 추천'], ['watch', '.wt-row', 5, '관심 화면의 줄'], ['watch', '.pick-card', 4, '관심 추천'], ['list', '.product', 10, '목록']];
    // index.html 에 적힌 그대로(js 가 다시 그리기 전)와 지금 화면
    await T.c.ev(`fetch('/').then((r) => r.text()).then((t) => { window.__written = new DOMParser().parseFromString(t, 'text/html'); return 1; })`);
    for (const [screen, box, n, label] of PLACES) {
      const sel = `[data-screen="${screen}"] ${box}`;
      await T.eq(`__written.querySelectorAll('${sel}').length`, n, `${label}: 적힌 수`); await T.eq(`__differ(__written, '${sel}')`, [], `${label}: 적힌 값`); await T.eq(`__differ(document, '${sel}')`, [], `${label}: 화면 값`);
    }
    await T.eq(`__differ(document, '[data-screen="list"] .product')`, [], '목록 31개');
    // 오른 퍼센트 = 오른 돈 ÷ 어제 가격(지금 가격 - 오른 돈). 적힌 자릿수로 반올림해서 31개 모두 같다
    await T.eq(`NovData.list.length`, 31, '상품 수'); await T.eq(`NovData.list.filter((p) => { const real = Math.abs(p.p[1] / (p.p[0] - p.p[1]) * 100), digits = Math.max(1, (String(p.p[2]).split('.')[1] || '').length); return Math.abs(real - Math.abs(p.p[2])) > 0.5 / 10 ** digits + 1e-9; }).map((p) => p.id + ' ' + p.p.join(' '))`, [], '퍼센트가 계산과 다른 상품');
    // 상품 상세 기간(1주·3달·1년·5년 및 자주 보는 기간 1달·6달·올해·3년·상장 이후) 퍼센트 = 변동 금액 ÷ (현재가 - 변동 금액) 반올림 소수 첫째 자리
    await T.eq(`(() => { const bad = []; for (const p of NovData.list) { const maxM = NovData.months(p), keys = ['1주', '3달', '1년', '5년', { t: '1달', m: 1 }, { t: '6달', m: 6 }, { t: '올해', m: 3.6 }, ...(maxM >= 36 ? [{ t: '3년', m: 36 }] : []), { t: '상장 이후', m: maxM }]; for (const k of keys) { const c = NovData.span(p, k, 358), chg = p.p[0] - c.was, want = (chg < 0 ? '-' : '+') + Math.abs(chg / c.was * 100).toFixed(1) + '%', got = c.text.match(/\\(([+-]?[\\d.]+%)\\)/)[1]; if (got !== want) bad.push(p.id + ' ' + (k.t || k) + ' ' + got + '≠' + want); } } return bad; })()`, [], '상세 기간 퍼센트가 금액 계산과 다른 상품');
    // 진짜로 눌러 열린 상세의 이름·가격
    for (const [screen, box, , label] of PLACES) {
      await T.c.ev(`Nov.go('${screen}')`); await T.settle(); const last = `[...document.querySelectorAll('[data-screen="${screen}"] ${box}')].filter((e) => !e.hidden)[1]`, want = await T.c.ev(`((b) => [NovData.byName(b.dataset.item || b.querySelector('[data-fav]').dataset.fav).n, b.querySelector('.product-price, .pick-price, .wt-price, .watch-price .t-20s').textContent])(${last})`);
      await T.tap(`[data-screen="${screen}"] ${box} .product-link`, 1); await T.at('detail'); await T.eq(`[document.querySelector('.dt-name').textContent, document.querySelector('.dt-price').textContent]`, want, `${label}: 눌러 열린 상세`); await T.back();
    }
    // 홈의 내 투자 카드와 내 투자 현황의 합계도 같은 규칙이다(어제 21,136원)
    await T.eq(`[['.sum-amount', '.sum-change'], ['.inv-amt b', '.inv-amt span']].map((pair) => { const [total, move] = pair.map((s) => document.querySelector(s).textContent), m = move.match(/^\\+([\\d,]+) \\(([\\d.]+)%\\)$/), up = Number(m[1].replace(/,/g, '')), was = Number(total.replace(/\\D/g, '')) - up; return [total, move, (up / was * 100).toFixed(1) === m[2]]; })`, [['21,340원', '+204 (1.0%)', true], ['21,340원', '+204 (1.0%)', true]], '내 투자 합계의 퍼센트');
    await T.eq(`[...document.querySelectorAll('[data-screen="invest"] .inv-row')].map((r) => { const id = r.getAttribute('href').split('?p=')[1], p = NovData.byId[id], pr = r.querySelector('.inv-pnum b').textContent, ch = r.querySelector('.inv-pnum span').textContent; return pr === NovData.won(p.p[0]) && ch === NovData.change(p) ? '' : id + ' ' + pr + ' ' + ch; }).filter(Boolean)`, [], '내 투자 6종목의 가격·등락이 상품 자료와 일치');
    // 호가: 줄마다 어제 가격에서 몇 % 인지 소수 둘째 자리까지. 어제와 같은 가격은 색이 없다. 적힌 기준 상품(사기·팔기)과 31개 모두
    await T.c.ev(`window.__book = (root, p) => { const was = p.p[0] - p.p[1]; return [...root.querySelectorAll('[data-book]')].flatMap((book) => { const rows = [...book.querySelectorAll('[data-price]')], bad = rows.filter((b) => { const e = b.querySelector('.t-11m'), up = b.dataset.price - was, m = e.textContent.match(/^\\(([+-]?)(\\d+\\.\\d\\d)%\\)$/); return !m || m[1] !== (up > 0 ? '+' : up < 0 ? '-' : '') || Math.abs(m[2] - Math.abs(up / was * 100)) > 0.005 + 1e-9 || e.classList.contains('is-up') !== up > 0 || e.classList.contains('is-down') !== up < 0; }).map((b) => p.id + ' ' + b.innerText); return rows.length === 12 ? bad : bad.concat(p.id + ' ' + rows.length + '줄'); }); }; 1`);
    await T.eq(`[__written.querySelectorAll('[data-book]').length, __book(__written, NovData.list[0])]`, [2, []], '적힌 호가');
    await T.c.ev(`Nov.go('order-buy')`); await T.settle(); await T.has('(+4.10%)', '(+3.42%)', '(+2.60%)');
    await T.eq(`(async () => { const bad = []; for (const p of NovData.list) { Nov.go(p === NovData.list[0] ? 'order-buy' : 'order-buy?p=' + p.id); while (Nov.moving()) await new Promise((r) => setTimeout(r, 20)); const top = document.querySelector('[data-screen="order-buy"] [data-now]').textContent; if (top !== NovData.won(p.p[0]) + ' (' + NovData.today(p) + ')') bad.push(p.id + ' 위쪽 ' + top); bad.push(...__book(document, p)); } return bad; })()`, [], '31개의 호가와 위쪽 퍼센트');
    await T.c.ev(`Nov.go('list')`); await T.settle();
    // 하트를 껐다 켜거나 새로 켜도 값이 같고, 이름과 등락이 겹치지 않는다(4 넘게 떨어짐)
    const CORE = 'CoRE 미국S&P500 배당귀족커버드콜(합성)', WEEK = 'CoRE 미국S&P500위클리커버드콜', heart = (name) => `[data-fav="${name}"]`;
    const seen = `[...document.querySelectorAll('.wt-row')].filter((e) => e.getClientRects().length)`, left = (e) => `${e}.getBoundingClientRect().left`;
    const sound = async (n, label) => {
      await T.at('watch'); await T.eq(`${seen}.length`, n, `${label}: 보이는 줄`);
      await T.eq(`${seen}.filter((e) => e.querySelector('.wt-name').getBoundingClientRect().right + 4 > ${left(`e.querySelector('.wt-chg')`)}).map((e) => e.dataset.item)`, [], `${label}: 이름과 등락이 겹친 줄`);
      await T.eq(`__differ(document, '.wt-row').concat(__differ(document, '.watch-card'))`, [], `${label}: 줄과 홈 카드의 값`);
    };
    // 목록에서 이름이 비슷한 두 상품을 함께 켠다: 서로 다른 이름으로 보인다
    await T.at('list'); await T.tap(heart(CORE)); await T.eq(`document.querySelector('.wt-row').dataset.item`, 'NOVA 코스피고배당', 'CoRE (합성)을 끔'); await T.tap(heart(CORE)); await T.tap(heart(WEEK)); await T.shot('fav-week-list');
    await T.eq(`[...document.querySelectorAll('.wt-row')].slice(0, 2).map((e) => [e.dataset.item, e.querySelector('.wt-name').textContent])`, [[WEEK, '미국S&P500위클리커버드콜'], [CORE, '미국S&P500 배당귀족커버드콜']], '함께 켠 두 줄');
    await T.c.ev(`Nov.go('watch')`); await T.settle(); await sound(6, '둘을 함께 켬'); await T.shot('fav-week-watch');
    await T.c.ev(`Nov.tab('home')`); await T.settle(); await T.eq(`[...document.querySelectorAll('.watch-card .product-link')].slice(0, 2).map((e) => e.textContent)`, ['미국S&P500위클리커버드콜', '미국S&P500 배당귀족커버드콜'], '홈 카드의 이름'); await T.shot('fav-week-home');
    // 31개를 모두 껐다가 켠다. 하나 켤 때마다 맨 앞에 오는 홈 카드의 이름과 가격도 본다
    await T.eq(`(() => { const all = [...document.querySelectorAll('[data-screen="list"] [data-fav]')], near = []; all.filter((b) => b.getAttribute('aria-pressed') === 'true').forEach((b) => b.click()); all.forEach((b) => { b.click(); const e = document.querySelector('.watch-card'), r = document.createRange(); r.selectNodeContents(e.querySelector('.product-link')); if (r.getBoundingClientRect().right + 4 > ${left(`e.querySelector('.watch-price')`)}) near.push(b.dataset.fav); }); return near; })()`, [], '홈 카드의 이름과 가격이 겹친 상품');
    await T.c.ev(`Nov.tab('watch')`); await T.settle(); await sound(31, '모두 켬'); await T.shot('fav-all-watch');
  },
  async 로고(T) {
    // 다른 회사의 로고는 쓰지 않는다: 있는 자리마다 새 그림이 깨지지 않고 제 크기로 보인다
    const pics = (sel) => `[...document.querySelectorAll('${sel}')].map((i) => [i.getAttribute('src').replace('assets/', ''), i.complete && i.naturalWidth > 0, i.offsetWidth, i.offsetHeight].join(' '))`;
    const loaded = async (sel) => { await T.c.ev(`document.querySelector('${sel}').scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })`); for (let i = 0; i < 40 && !(await T.c.ev(`[...document.querySelectorAll('${sel}')].every((e) => e.complete)`)); i++) await T.wait(50); };
    // METU: 뉴스의 칩과 묶음 제목, 관심에 넣었을 때의 줄과 홈 카드
    await T.open('news'); await loaded('.nw-hold[data-v="METU"] img'); await T.eq(pics('.nw-hold[data-v="METU"] img'), ['news/logo-m.svg true 28 28'], 'METU 칩'); await T.eq(pics('.nw-group[data-kind="METU"] .nw-ghead img'), ['news/logo-m-20.svg true 20 20'], 'METU 묶음 제목'); await T.shot('logo-news');
    await T.open(); await T.c.ev(`Nov.go('invest')`); await T.settle(); await T.tap('[data-inv-tab="1"]'); await T.tap('[data-inv-panel="1"] a[href="#/detail?p=metu"]'); await T.at('detail'); await T.tap('[data-screen="detail"] [data-fav="METU"]');
    await T.back(); await T.at('invest'); await T.back(); await T.at('home'); await T.c.ev(`Nov.tab('watch')`); await T.settle(); await loaded('.wt-row[data-item="METU"] img'); await T.eq(pics('.wt-row[data-item="METU"] img'), ['news/logo-m.svg true 40 40'], 'METU 관심 줄'); await T.shot('logo-watch');
    await T.c.ev(`Nov.tab('home')`); await T.settle(); await loaded('.watch-list .logo-box--metu img'); await T.eq(pics('.watch-list .logo-box--metu img'), ['news/logo-m.svg true 16 16'], 'METU 홈 카드'); await T.shot('logo-home');
    await T.open('detail?p=metu'); await loaded('.dt-info-logo'); await T.eq(pics('.dt-info-logo'), ['news/logo-m.svg true 28 28'], 'METU 상세'); await T.shot('logo-detail');
    // AI: 은행 칩, 캘린더의 모든 주. 일정마다 그 상품의 로고다
    await T.open('ai'); await T.tap('이전 날짜'); const week = [];
    for (let i = 0; i < 5; i++) { await loaded('.ai-events:not([hidden]) img'); week.push(...await T.c.ev(`[...document.querySelectorAll('.ai-events:not([hidden]) li')].filter((e) => e.innerText.includes('분배금')).map((e) => { const i = e.querySelector('img'); return [e.innerText.includes('위클리') ? '위클리' : 'S&P500', i.getAttribute('src').replace('assets/', ''), i.complete && i.naturalWidth > 0, i.offsetWidth].join(' '); })`)); if (i === 1) await T.shot('logo-ai'); if (i < 4) await T.tap('다음 날짜'); }
    await T.eq(JSON.stringify(week), ['S&P500 watch/logo-1.svg true 40', ...Array(3).fill(['S&P500 watch/logo-1.svg true 40', '위클리 watch/logo-6.svg true 40']).flat()], 'AI 캘린더 다섯 주');
    await loaded('.ai-chip img'); await T.eq(pics('.ai-chip img'), ['ai/chip-power.png true 28 28', 'news/logo-c.svg true 28 28'], '리밸런싱 칩');
  },
  async 홈_그래프(T) {
    // 추천 카드 넷 모두 바닥에 그래프가 있다: 카드 폭 전체·높이 63·바닥에 붙음·모서리 밖은 잘림. 관심 화면과 같은 그림
    const graphs = `[...document.querySelectorAll('[data-screen="home"] .pick-card')].map((c) => { const i = c.querySelector('.pick-spark'), a = c.getBoundingClientRect(), b = i.getBoundingClientRect(); return [c.querySelector('.chip--rank').textContent, i.src.split('/').pop(), i.complete && i.naturalWidth > 0, Math.abs(b.left - a.left) < 0.1, Math.abs(b.width - a.width) < 0.1, b.height, Math.abs(b.bottom - a.bottom) < 0.1, getComputedStyle(c).overflow]; })`;
    const card = (n) => [`인기 ${n}위`, `card-${n}.svg`, true, true, true, 63, true, 'hidden'];
    const look = async (label) => {
      await T.c.ev(`document.querySelector('[data-screen="home"] .picks').scrollIntoView({ block: 'end', behavior: 'instant' })`);
      for (let i = 0; i < 40 && !(await T.c.ev(`[...document.querySelectorAll('.pick-spark')].every((e) => e.complete)`)); i++) await T.wait(50);
      await T.eq(graphs, [card(1), card(3), card(2), card(4)], label);
      // 칩 글자가 그래프 선에 가리지 않게 칩은 그래프보다 위에서 끝난다
      await T.eq(`[...document.querySelectorAll('[data-screen="home"] .pick-card')].filter((c) => c.querySelector('.chip-row').getBoundingClientRect().bottom > c.querySelector('.pick-spark').getBoundingClientRect().top + 8).length`, 0, `${label}: 칩과 겹침`);
    };
    await openHome(T); await look('펼침'); await T.eq(`[...new Set([...document.querySelectorAll('[data-screen="home"] .picks .fav-off')].map((e) => e.offsetWidth + 'x' + e.offsetHeight))]`, ['24x24'], '회색 하트 크기'); await T.shot('home-graph');
    await T.tap('.ov-handle'); await T.eq(`document.querySelector('.home').classList.contains('is-folded')`, true, '접힘'); await look('접힘'); await T.shot('homeb-graph');
    // 관심 화면의 카드도 순위마다 같은 그림을 쓴다
    await T.eq(`[...document.querySelectorAll('.wt-picks .pick-card')].map((c) => c.querySelector('.chip--rank').textContent + ' ' + c.querySelector('.wt-spark').getAttribute('src').split('/').pop())`, ['인기 1위 card-1.svg', '인기 3위 card-3.svg', '인기 2위 card-2.svg', '인기 4위 card-4.svg'], '관심 화면의 그림');
  },
  async 관심_카드_폭(T) {
    const width = await T.c.ev('innerWidth'), height = await T.c.ev('innerHeight');
    for (const w of [320, 360, 375, 384, 393, 440]) {
      await T.c.size(w, height); await T.open('watch'); // 360 아래에서는 화면이 360 폭으로 놓인다
      await T.eq(`(()=>{const s=document.querySelector('[data-screen="watch"]').getBoundingClientRect(),c=[...document.querySelectorAll('.wt-picks .pick-card')].map(e=>e.getBoundingClientRect()),h=[...document.querySelectorAll('.wt-picks .fav')].map(e=>e.getBoundingClientRect());return [c.length,Math.abs(c[0].width-c[1].width)<1,Math.max(...c.map(b=>b.right))<=Math.max(s.width,360)-15.5,h.every((b,i)=>b.left>=c[i].left&&b.right<=c[i].right)]})()`, [4, true, true, true], `${w}: 카드 넷·같은 폭·화면 안·하트가 카드 안`);
    }
    await T.c.size(width, height);
  },
  async 내부자_자리(T) {
    // 일곱 장 모두, 접어도 펼쳐도 같은 자리
    const at = `(()=>[...new Set([...document.querySelectorAll('.ins-card')].map(k=>{const b=k.getBoundingClientRect(),r=(s)=>k.querySelector(s).getBoundingClientRect(),l=r('.ins-logo'),n=r('.ins-name'),p=r('.ins-role'),v=r('.ins-val'),t=r('.ins-toggle');return [l.left-b.left,l.top-b.top,l.width,l.height,n.left-b.left,n.top-b.top,p.left-b.left,p.top-b.top,b.right-v.right,v.top-b.top,b.right-t.right,t.top-b.top,t.width,t.height].map(x=>Math.round(x*10)/10).join(' ')}))])()`;
    const want = ['16 16 44 44 72 17 72 39 50 29 12 23 32 32'], clear = `[...document.querySelectorAll('.ins-card')].filter(k=>k.querySelector('.ins-val').getBoundingClientRect().left-k.querySelector('.ins-name').getBoundingClientRect().right<4).length`;
    await T.open('insider'); await T.eq(at, want, '로고·이름·직책·등락률·화살표'); await T.eq(clear, 0, '이름과 등락률이 겹치는 카드');
    for (let i = 0; i < 6; i++) await T.tap('펼치기'); await T.eq(`document.querySelectorAll('.ins-card.is-open').length`, 7, '모두 펼침'); await T.eq(at, want, '펼쳐도 같은 자리'); await T.eq(clear, 0, '펼쳐도 안 겹침');
    await T.eq(`[...new Set([...document.querySelectorAll('.ins-card')].map(k=>{const m=(s)=>{const b=k.querySelector(s).getBoundingClientRect();return b.left+b.width/2-k.getBoundingClientRect().left};return ['.ins-logo','.ins-line','.ins-line--done','.ins-dot'].map(m).join(' ')}))]`, ['38 38 38 38'], '로고·줄·점이 한 세로선');
    await T.eq(`[...document.querySelectorAll('.ins-card')].filter(k=>{k.scrollIntoView({block:'center',behavior:'instant'});const b=k.getBoundingClientRect();const e=document.elementsFromPoint(b.left+38,b.top+56).filter(x=>x.matches('.ins-logo'));return getComputedStyle(k.querySelector('.ins-logo')).zIndex!=='1'||!e.length}).length`, 0, '줄이 로고 뒤로 들어감');
  },
  async 분배금과_금액(T) {
    // 위쪽 분배율은 표의 최근 12번(예정 포함)을 더한 값
    await T.open('detail'); await T.eq(`(()=>{const m=[...document.querySelectorAll('#pay-rows > li:not(.dt-year)')].slice(0,12).map(e=>Math.round(parseFloat(e.lastElementChild.textContent)*10));return [m.length,(m.reduce((s,x)=>s+x,0)/10).toFixed(1)+'%',document.querySelector('.dt-stats dd').textContent]})()`, [12, '15.4%', '15.4%'], '위쪽 분배율 = 최근 12번의 합');
    await T.open('detail'); await T.tap('수익·분배'); await T.has('5월 8일까지 구매하면', '1주당 약 110원을 받아요.'); await T.tap('.dt-pay-more button');
    await T.eq(`(()=>{const r=[...document.querySelectorAll('#pay-rows > li')].filter(e=>e.getClientRects().length).map(e=>[e.classList.contains('dt-year'),Math.round(parseFloat(e.lastElementChild.textContent)*10)]),y=r.findIndex((x,i)=>i&&x[0]);return [r.length,r[0][1],r.slice(1,y).reduce((s,x)=>s+x[1],0)]})()`, [14, 74, 74], '줄 수·2026년·달의 합');
    // 110원 ÷ 7,560원 = 1.5%, 3월 150원 = 2.0%: 분배금 내역 화면과 맞다
    await T.open('dividends'); await T.has('110원', '150원');
    await T.open('ai'); await T.has('총 4,600만원 구매'); await T.eq(`(()=>{const r=(s)=>document.querySelector(s).getBoundingClientRect();return [r('.ai-ins-buy').left-r('.ai-ins-role').right>=7,r('.ai-ins-help').left-r('.ai-ins-buy').right>=8]})()`, [true, true], '직책·금액·물음표 사이');
  },
  async 누르는_자리(T) {
    // 글자 가운데에서 위·아래로 벗어난 곳을 눌러도 눌린다 (보이는 크기는 그대로)
    const near = async (what, dx, dy, nth = 0) => {
      await T.settle();
      const p = await T.c.ev(`(()=>{const e=__find(${JSON.stringify(what)},${nth});e.scrollIntoView({block:'center',behavior:'instant'});const b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]})()`);
      await T.c.press(p[0] + dx, p[1] + dy); await T.wait(30); await T.settle();
    };
    await T.open(); await near('관심목록', 0, 18); await T.at('watch'); await openHome(T); await near('지금 투자가능한 포인트', 0, -18); await T.at('points'); await openHome(T); await near('내 정보', 0, 21); await T.at('me');
    await T.open('notice'); await near('알림 설정', 0, 19); await T.at('alarm');
    await T.open('ai'); await near('캘린더 더보기', 0, 18); await T.at('calendar'); await T.open('ai'); await near('내부자 거래 인사이트', 0, 18); await T.at('insider'); await T.open('ai'); await near('오늘의 리밸런싱', 0, 18); await T.at('rebalance');
    await T.open('detail'); await near('.dt-period button', 0, 19, 1); await T.eq(`[...document.querySelectorAll('[data-screen="detail"] .dt-period button')].findIndex(b=>b.getAttribute('aria-pressed')==='true')`, 1, '두 번째 기간'); await near('상세정보', 0, 18); await T.has('운용사');
    await T.open('order-buy'); await near('시장가', 0, -18); await T.eq(`document.querySelector('[data-pay="b"] [aria-pressed="true"]').textContent`, '시장가'); await near('선택한 가격', 0, 17); await T.eq(`document.querySelector('[data-pay="b"] [aria-pressed="true"]').textContent`, '선택한 가격');
    await T.open('survey-3'); await near('나중에 하기', 0, 19); await T.at('propensity');
  },
  async 첫_그림(T) {
    // 첫 그림에는 문서 하나만 있으면 된다: CSS 는 글꼴 것까지 모두 문서 안에 있고, 아무 파일도 첫 그림을 막지 않는다. 문서와 받은 목록만 보므로 시간과 상관없다
    await T.open();
    await T.eq(`[...document.querySelectorAll('link[rel~="stylesheet"]')].map((l) => l.href)`, [], '따로 받는 CSS');
    await T.eq(`performance.getEntriesByType('resource').filter((r) => r.renderBlockingStatus === 'blocking' || /\\.css(\\?|$)/.test(r.name)).map((r) => r.name)`, [], '첫 그림을 막은 파일');
    const page = `fetch(location.pathname).then((r) => r.text())`;
    await T.eq(`${page}.then((t) => ['@font-face{', '.screen{', '.ov-bell{', '.inv-hero{'].filter((s) => !t.slice(0, t.indexOf('</head>')).includes(s)))`, [], '문서 머리에 없는 규칙(font · base · home · sub.css)');
    // 문서가 커지면 그 뒤에 오는 그림과 js 가 그만큼 늦는다
    await T.eq(`${page}.then((t) => t.match(/data-screen=\\\\*"insider/g).length)`, 1, '문서에 화면이 몇 벌'); await T.eq(`${page}.then((t) => t.split('.ov-bell{').length - 1 <= 2)`, true, '문서에 CSS 가 두 벌까지'); await T.eq(`${page}.then((t) => [t.split('-Medium.subset.38.woff2').length - 1, t.indexOf('.subset.') > t.lastIndexOf('</dialog>')])`, [1, true], '드문 글자의 글꼴 규칙은 화면들 뒤에 한 벌');
    // 확장 프로그램 따위가 문서를 바꿔 놓아 React 가 처음부터 다시 그려도 화면이 비지 않는다(app/markup.tsx)
    const { identifier } = await T.c.send('Page.addScriptToEvaluateOnNewDocument', { source: `new MutationObserver((l, o) => { if (!document.querySelector('[data-screen="insider"]')) return; o.disconnect(); window.__first = document.getElementById('nov-page'); document.body.prepend('ext'); }).observe(document, { childList: true, subtree: true });` });
    await T.open(); await T.eq(`!!window.__first && window.__first !== document.getElementById('nov-page')`, true, 'React 가 처음부터 다시 그림'); T.c.logs.length = 0; // React 가 다시 그렸다고 알리는 오류(418)
    await T.eq(`document.querySelectorAll('#nov-page [data-screen]').length > 100`, true, '다시 그린 뒤에도 화면이 있음'); await T.has('관심목록'); await T.c.ev(`Nov.go('detail?p=core-bio')`); await T.at('detail'); await T.has('CoRE 바이오'); await T.back(); await T.at('home');
    await T.c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  },
  async 그림_나중에(T) {
    // 첫 화면을 그릴 때는 홈의 그림만 부른다. 우리 스크립트를 막아 두면 미리 받기가 안 돌아서, 처음에 부르는 것만 남는다(시간과 상관없음)
    const asked = `[...new Set(performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname).filter((p) => p.startsWith('/assets/')))]`;
    await T.c.send('Network.enable'); await T.c.send('Network.setCacheDisabled', { cacheDisabled: true }); await T.c.send('Network.setBlockedURLs', { urls: ['*/js/*.js'] });
    await T.c.go('about:blank'); await T.c.go(T.url); await T.wait(500);
    await T.eq(`(() => { const home = new Set([...document.querySelectorAll('.home img')].map((i) => new URL(i.src).pathname)); return ${asked}.filter((p) => !home.has(p)); })()`, [], '첫 화면과 함께 부른 다른 화면의 그림');
    await T.eq(`${asked}.length > 5`, true, '홈의 그림은 부름');
    await T.eq(`[...document.querySelectorAll('.home img')].filter((i) => { const b = i.getBoundingClientRect(); return b.width && b.top < innerHeight && b.left < innerWidth && !(i.complete && i.naturalWidth); }).map((i) => i.getAttribute('src'))`, [], '처음 보이는 그림이 빠짐');
    // 글꼴도 홈에 쓰는 굵기 둘의 홈 글자만 부른다. 나머지까지 함께 부르면 첫 화면의 글자와 그림이 그만큼 늦는다
    await T.eq(`performance.getEntriesByType('resource').map((r) => r.name.match(/([^/]+?)(\\.[\\w-]+)?\\.woff2/)).filter(Boolean).map((m) => m[1]).sort()`, ['nov-sans-500-home', 'nov-sans-600-home'], '첫 화면과 함께 부른 글꼴');
    // 준비가 끝나 배치해 둔 화면(is-ready)도 멀리 있어서 그림을 부르지 않는다
    await T.c.ev(`document.querySelectorAll('.screen').forEach((s) => s.classList.add('is-ready')); 1`); await T.wait(500); await T.eq(`document.querySelector('[data-screen="news"]').scrollHeight > 1000`, true, '배치는 됨');
    await T.eq(`(() => { const home = new Set([...document.querySelectorAll('.home img')].map((i) => new URL(i.src).pathname)); return ${asked}.filter((p) => !home.has(p)); })()`, [], '배치해 두기만 했는데 부른 그림');
    await T.c.send('Network.setBlockedURLs', { urls: [] }); await T.c.send('Network.setCacheDisabled', { cacheDisabled: false });
    // 첫 화면이 뜬 뒤에는 나머지를 모두 받아 둔다 → 옮긴 화면의 그림이 처음부터 차 있다
    await T.open(); const left = `[...document.images].filter((i) => i.loading === 'lazy' || !i.complete || !i.naturalWidth).map((i) => i.getAttribute('src').slice(0, 60))`;
    for (let i = 0; i < 100 && (await T.c.ev(`${left}.length`)); i++) await T.wait(100);
    await T.eq(left, [], '미리 받지 못한 그림'); await T.c.ev(`Nov.go('detail?p=core-bio')`); await T.eq(`document.querySelectorAll('img[loading="lazy"]').length`, 0, '상세를 다시 그린 뒤 미뤄 둔 그림');
  },
  async 화면_준비(T) {
    // 화면을 처음 옮길 때 멈칫하지 않는다. 시간을 재지 않고, 멈칫하게 만들던 일이 없는지만 본다: 처음 보는 글자(굵기·크기마다)를 안 잰 채 배치하거나, 배치하지 않은 목록의 높이를 재거나, 움직이는 동안 그림을 부르는 것
    await T.c.send('Network.enable');
    for (const first of ['', 'news', 'list', 'menu']) { // 가만히 두었을 때 · js 가 뜨자마자 눌렀을 때
      const slow = first === 'menu'; await T.c.send('Network.setCacheDisabled', { cacheDisabled: slow }); await T.c.send('Network.emulateNetworkConditions', { offline: false, latency: slow ? 60 : 0, downloadThroughput: -1, uploadThroughput: -1 }); // 그림이 천천히 와야 움직이는 동안에도 받을 것이 남아 있다
      const { identifier } = await T.c.send('Page.addScriptToEvaluateOnNewDocument', { source: watchInk(first) }); await T.open(); await T.settle();
      const left = `${JSON.stringify(MAIN)}.filter((n) => !(n in __late))`;
      if (first) await T.at(first); else { for (let i = 0; i < 100 && (await T.c.ev(`${left}.length`)); i++) await T.wait(100); await T.eq(left, [], '한가할 때 준비하지 않은 화면'); }
      await T.eq(`Object.entries(__late).filter(([n, k]) => k && n !== 'home')`, [], `글자를 안 잰 채 배치한 화면과 글자 수(먼저 누른 화면 ${first || '없음'})`); await T.eq('__soon', [], '준비 전에 배치한 화면'); await T.eq('__tall', 0, '배치하지 않은 화면의 높이나 자리를 잰 횟수'); await T.eq('__moving', [], '움직이는 동안 부른 그림');
      if (first === 'list') await T.eq(`(([a, b]) => a.children.length + b.children.length === 31 && Math.abs(a.lastElementChild.getBoundingClientRect().bottom - b.lastElementChild.getBoundingClientRect().bottom) < 300)(document.querySelectorAll('[data-screen="list"] .products-col'))`, true, '목록의 두 열이 고름');
      await T.c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    }
    await T.c.send('Network.setCacheDisabled', { cacheDisabled: false }); await T.c.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    // 준비를 기다리는 중에 연달아 누르면 앞의 것은 지나가고 마지막 화면에 선다. 느린 CPU 라야 기다린다
    const { identifier } = await T.c.send('Page.addScriptToEvaluateOnNewDocument', { source: watchInk('news,list,detail') }); await T.c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); await T.open(); await T.at('detail'); await T.stack('home', 'news', 'list', 'detail'); await T.wait(300); await T.back(); await T.at('list'); await T.c.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await T.c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  },
  async 글꼴_나중에(T) {
    // 글꼴이 아직 안 와도 준비가 시작되고, 오면 그 글꼴로 다시 준비한다. 글꼴 파일을 붙잡아 두었다가 놓아주므로 시간과 상관없다
    const held = []; let open = false;
    const off = T.c.on(({ method, params: { requestId } = {} }) => {
      if (method !== 'Fetch.requestPaused') return;
      if (open) T.c.send('Fetch.continueRequest', { requestId }); else held.push(requestId);
    });
    await T.c.send('Network.enable'); await T.c.send('Network.setCacheDisabled', { cacheDisabled: true }); await T.c.send('Fetch.enable', { patterns: [{ urlPattern: '*.woff2*', requestStage: 'Request' }] });
    const { identifier } = await T.c.send('Page.addScriptToEvaluateOnNewDocument', { source: watchInk('') });
    const until = async (left, label) => { for (let i = 0; i < 150 && (await T.c.ev(`${left}.length`)); i++) await T.wait(100); await T.eq(left, [], label); };
    const spot = `Math.round(document.querySelector('[data-screen="news"]').scrollTop)`;
    await T.c.go('about:blank'); await T.c.send('Page.navigate', { url: T.url }); for (let i = 0; i < 100 && !(await T.c.ev('!!(window.Nov && window.__late)')); i++) await T.wait(100); // load 는 글꼴을 기다리므로 T.open() 을 쓰지 않는다
    await until(`${JSON.stringify(MAIN)}.filter((n) => __unmeasured(n))`, '글꼴이 오기 전에 글자를 재 두지 않은 화면');
    await T.eq('document.fonts.status', 'loading', '글꼴은 아직'); await T.eq(`[...document.fonts].filter((f) => f.status === 'loaded').length`, 0, '그때까지 온 글꼴'); await T.eq(String(held.length), 5, '붙잡아 둔 글꼴 파일(굵기 셋 + 홈의 굵기 둘)'); await T.eq(`Object.keys(__late).filter((n) => n !== 'home')`, [], '글꼴이 오는 중에 배치한 화면(오면 모두 다시 배치하느라 멈춘다)');
    // 그동안 보고 나온 화면은 접어 두되, 돌아오면 보던 자리다
    await T.c.ev(`Nov.go('news')`); await T.at('news'); await T.c.ev(`document.querySelector('[data-screen="news"]').scrollTop = 900`); await T.wait(60); await T.eq(spot, 900, '아래쪽까지 열림'); await T.c.ev(`Nov.go('watch')`); await T.at('watch'); await T.eq(`getComputedStyle(document.querySelector('[data-screen="news"]')).contentVisibility`, 'hidden', '보고 나온 화면은 접음'); await T.back(); await T.at('news'); await T.eq(spot, 900, '접었다 펴도 보던 자리'); await T.c.ev(`Nov.go('list')`); await T.at('list');
    // 글꼴이 오면 처음부터 다시 잰다
    await T.c.ev('__again(); 1'); open = true; held.splice(0).forEach((requestId) => T.c.send('Fetch.continueRequest', { requestId }));
    await until(`${JSON.stringify(MAIN)}.filter((n) => !document.querySelector('[data-screen="' + n + '"]').matches('.is-ready, .is-seen'))`, '글꼴이 온 뒤 준비하지 않은 화면'); await T.eq('document.fonts.status', 'loaded', '글꼴이 다 옴');
    await T.eq(`Object.entries(__late).filter(([n, k]) => k && n !== 'home' && n !== 'list')`, [], '새 글꼴로 안 잰 채 배치한 화면과 글자 수'); await T.back(); await T.at('news'); await T.eq(spot, 900, '글꼴이 온 뒤에도 보던 자리');
    await T.c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await T.c.send('Fetch.disable'); await T.c.send('Network.setCacheDisabled', { cacheDisabled: false }); off();
  },
  async 글꼴_차례(T) {
    // 홈의 작은 글꼴 둘만 먼저 받고, 나머지 화면의 글꼴은 보이는 그림이 다 온 뒤에 부른다. 그 전에 화면을 옮기거나 창을 열면 바로 부른다. 그림을 붙잡아 두었다가 놓아주므로 시간과 상관없다
    let held = [], asked = [], open = false; const HOME = ['nov-sans-500-home', 'nov-sans-600-home'], REST = ['nov-sans-400', 'nov-sans-500', 'nov-sans-600'];
    const off = T.c.on(({ method, params }) => {
      const font = method === 'Network.requestWillBeSent' && params.request.url.match(/(nov-sans-[^./]+)[^/]*\.woff2/); if (font) asked.push(font[1]);
      if (method === 'Fetch.requestPaused') { if (open || /\.woff2/.test(params.request.url)) T.c.send('Fetch.continueRequest', { requestId: params.requestId }).catch(() => {}); else held.push(params.requestId); }
    });
    const same = async (label, want) => { for (let i = 0; i < 100 && asked.length < want.length; i++) await T.wait(100); await T.wait(400); await T.eq(JSON.stringify(asked.splice(0).sort()), want, label); };
    await T.c.send('Network.enable'); await T.c.send('Network.setCacheDisabled', { cacheDisabled: true }); await T.c.send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/*', requestStage: 'Request' }] });
    for (const [first, act] of [['가만히', ''], ['뉴스를 누름', `Nov.go('news')`], ['창을 엶', `Nov.open(document.querySelector('dialog').id)`]]) {
      open = false; await T.c.go('about:blank'); await T.wait(100); held = []; asked = []; await T.c.send('Page.navigate', { url: T.url }); for (let i = 0; i < 100 && !(await T.c.ev('!!(window.Nov && window.NovData)')); i++) await T.wait(100); // load 는 그림을 기다리므로 T.open() 을 쓰지 않는다
      await same(`그림이 오기 전에 받은 글꼴(${first})`, HOME); if (act) { await T.c.ev(`${act}; 1`); await same(`${first} → 바로 부른 글꼴`, REST); }
      open = true; held.forEach((requestId) => T.c.send('Fetch.continueRequest', { requestId }).catch(() => {})); await same(`그림이 온 뒤 부른 글꼴(${first})`, act ? [] : REST);
    }
    await T.c.send('Fetch.disable'); await T.c.send('Network.setCacheDisabled', { cacheDisabled: false }); off();
  },
  async 글꼴_글자(T) {
    // 글꼴 파일에는 앱에 나오는 글자만 들었다. 문구를 고치고 다시 만들지 않으면(python _ref/tools/make-font.py) 여기서 틀린다
    const { home, rest } = fontChars(), all = home + rest, asked = [];
    const off = T.c.on(({ method, params }) => { const m = method === 'Network.requestWillBeSent' && params.request.url.match(/([^/]+?)\.woff2/); if (m) asked.push(m[1].replace(/(nov-sans-[^.]+)\..*/, '$1')); });
    const taken = async () => { await T.wait(300); for (let i = 0; i < 50 && (await T.c.ev(`document.fonts.status !== 'loaded'`)); i++) await T.wait(100); return asked.splice(0).sort(); };
    const same = async (label, want) => { const got = await taken(); await T.eq(JSON.stringify(got), want, label); };
    await T.c.send('Network.enable'); await T.c.send('Network.setCacheDisabled', { cacheDisabled: true }); await T.open(); for (let i = 0; i < 100 && asked.length < 5; i++) await T.wait(100);
    await same('앱이 뜬 뒤 받은 글꼴', ['nov-sans-400', 'nov-sans-500', 'nov-sans-500-home', 'nov-sans-600', 'nov-sans-600-home']);
    // 글자마다 진짜로 무엇으로 그렸는지 Chrome 에 묻는다
    await T.c.send('DOM.enable'); await T.c.send('CSS.enable');
    for (const w of [400, 500, 600]) {
      const ours = async (text) => { await T.c.ev(`(() => { document.getElementById('t-font')?.remove(); const d = document.createElement('div'); d.id = 't-font'; d.className = 'has-font'; d.style.cssText = 'position:fixed;top:0;left:0;width:300px;font-weight:${w}'; d.textContent = ${JSON.stringify(text)}; document.body.append(d); d.offsetHeight; })()`); await T.c.ev(`document.fonts.ready.then(() => 1)`); const { root } = await T.c.send('DOM.getDocument'); const { nodeId } = await T.c.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#t-font' }); return (await T.c.send('CSS.getPlatformFontsForNode', { nodeId })).fonts.every((f) => f.isCustomFont && f.familyName.startsWith('Nov Sans')); };
      const missing = async (text) => (await ours(text)) ? '' : text.length < 2 ? text : (await missing(text.slice(0, text.length >> 1))) + (await missing(text.slice(text.length >> 1)));
      await T.eq(JSON.stringify(await missing(all)), '', `굵기 ${w} 글꼴 파일에 없는 글자(→ python _ref/tools/make-font.py)`);
    }
    await T.c.ev(`document.getElementById('t-font').remove()`); await T.c.send('CSS.disable'); await T.c.send('DOM.disable'); await same('담은 글자를 모두 그리는 동안 더 받은 글꼴', []);
    // 화면과 창을 모두 열어도 더 받지 않는다(js 가 만들어 내는 글까지)
    await T.c.ev(`(async () => { const rest = () => new Promise((r) => setTimeout(r, 50)); for (const s of document.querySelectorAll('[data-screen]')) { Nov.go(s.dataset.screen); await rest(); } for (const p of NovData.list) { Nov.go('detail?p=' + p.id); await rest(); } for (const d of document.querySelectorAll('dialog')) { Nov.open(d.id); await rest(); Nov.closeAll(); await rest(); } })()`); // 옮기는 도중에 다음으로 가면 앞의 화면은 제자리에 놓인다
    await T.eq(`document.querySelectorAll('.screen:not(.is-seen)').length`, 0, '안 열어 본 화면');
    await same('화면과 창을 모두 열었을 때 더 받은 글꼴', []);
    const texts = `[...document.querySelectorAll('body *')].filter((e) => e.matches('input:not([type="range"], [type="file"]), textarea') || [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).filter((e) => !e.closest('script, style, noscript, .han, next-route-announcer'))`;
    await T.eq(`[...new Set(${texts}.map((e) => getComputedStyle(e).fontWeight))].sort()`, ['400', '500', '600'], '쓰는 굵기(글꼴 파일을 만든 굵기와 같아야 한다)');
    await T.eq(`${texts}.filter((e) => !/^"Nov Sans( Home)?", Pretendard,/.test(getComputedStyle(e).fontFamily)).map((e) => (e.closest('[data-screen], dialog') || e).outerHTML.slice(0, 80))`, [], '우리 글꼴이 안 켜진 글(js/app.js 의 fullFont)');
    // 목록에 없는 글자를 칠 때만 그 글자가 든 조각 하나를 받는다
    await T.open('help-chat'); await taken(); const say = async (text) => { await T.c.ev(`(() => { const e = document.querySelector('.screen:not(.is-hidden) input[type="text"]'); e.focus(); e.value = ''; })()`); await T.c.send('Input.insertText', { text }); };
    await say('안녕하세요 Hello 123'); await same('흔한 글자를 쳤을 때', []); await say('뷁'); await same('드문 글자를 쳤을 때', ['Pretendard-Medium.subset.38']);
    await T.c.send('Network.setCacheDisabled', { cacheDisabled: false }); off();
  },
  async 뒤로_새로고침(T) {
    await openHome(T); await T.tap('.ov-bell, .ovm-menu, .ov-menu'); await T.at('notice'); await T.c.ev(`Nov.tab('home')`); await T.settle(); await T.c.ev(`Nov.go('menu')`); await T.settle(); await T.c.ev(`document.querySelector('[data-screen="menu"]').scrollTop=400`); await T.tap('고객센터'); await T.at('help'); await T.back(); await T.at('menu'); await T.eq(`document.querySelector('[data-screen="menu"]').scrollTop>300`, true, '돌아오면 보던 자리'); await T.tap('고객센터'); await T.c.send('Page.reload'); await T.wait(900); await T.c.ev(`window.__find||1`); await T.stack('home', 'menu', 'help'); await T.back(); await T.at('menu'); await T.back(); await T.at('home'); await T.c.ev('history.forward()'); await T.wait(500); await T.at('menu');
    await T.open('order-buy-done'); await T.c.ev(`document.querySelector('[data-screen="order-buy-done"] a').click()`); await T.settle(); await T.eq('Nov.current()', 'home', '바로 들어와도 홈으로');
  },
  // 상품마다 다른 상세: 목록에서 누른 상품이 열리고, 뒤로 가면 목록은 보던 자리 그대로, 새로고침해도 같은 상품
  async 상품_상세(T) {
    const top = (name) => `Math.round(document.querySelector('[data-screen="${name}"]').scrollTop)`;
    const NOW = `document.querySelector('.dt-name').textContent`;
    await T.open(); await T.tap('용선님과 비슷한 투자자가 선택한 상품'); await T.at('list'); await T.eq(`document.querySelectorAll('.products .product').length`, 31, '모든 상품');
    await T.tap('CoRE 바이오'); await T.at('detail'); await T.stack('home', 'list', 'detail'); await T.eq('location.hash', '#/detail?p=core-bio'); await T.has('15,800원', '200원 (+1.3%)', '2등급으로 높은 위험 수준으로 평가했어요.'); await T.eq(top('detail'), 0, '맨 위부터');
    await T.tap('수익·분배'); await T.has('분배금을 나눠 주지 않고');
    await T.tap('1년'); await T.c.ev(`document.querySelector('[data-screen="detail"]').scrollTop=900`); await T.wait(60); await T.back(); await T.at('list');
    await T.tap('NOVA 배당주'); await T.at('detail'); await T.eq(NOW, 'NOVA 배당주'); await T.eq(top('detail'), 0, '다른 상품도 맨 위부터'); await T.eq(`document.getElementById('dt-tab1').getAttribute('aria-selected')`, 'true', '다른 상품은 요약 탭부터'); await T.has('300원 (+1.3%)', '투자 비중 정보'); await T.tap('수익·분배'); await T.has('5월 8일까지 구매하면'); await T.tap('상세정보'); await T.has('노바자산운용'); await T.shot('detail-info');
    await T.tap('구매하기'); await T.at('order-buy'); await T.has('NOVA 배당주', '23,500원'); await T.eq('location.hash', '#/order-buy?p=nova-div'); await T.back(); await T.at('detail'); await T.eq(NOW, 'NOVA 배당주'); await T.back(); await T.at('list');
    const y = await T.c.ev(`(()=>{const s=document.querySelector('[data-screen="list"]');s.scrollTop=1500;return Math.round(s.scrollTop)})()`); await T.wait(60); await T.c.ev(`[...document.querySelectorAll('.products .product-link')].find(a=>{const b=a.getBoundingClientRect();return b.top>200&&b.top<500}).click()`); await T.settle(); await T.at('detail'); await T.back(); await T.at('list'); await T.eq(top('list'), y, '목록은 보던 자리');
    // 없는 상품 이름이면 기준 상품, 새로 열어도 그 상품
    await T.open('detail?p=nova-gold'); await T.eq(NOW, 'NOVA 금'); await T.has('57,800원'); await T.open('detail?p=nope'); await T.eq(NOW, 'CoRE 미국S&P500배당귀족커버드콜(합성)'); await T.open('detail'); await T.has('7,560원', '250원 (+3.42%)');
    // 더보기 둘: 담은 비중(요약 탭) · 분배금(수익·분배 탭)
    await T.open('detail?p=nova-reits'); await T.eq(`getComputedStyle(document.querySelector('.detail')).visibility`, 'visible'); await T.tap('더보기'); await T.has('맥쿼리인프라', '한 달'); await T.tap('수익·분배'); await T.tap('.dt-pay-more button'); await T.eq(`document.querySelectorAll('#pay-rows li').length-[...document.querySelectorAll('#pay-rows li')].filter(e=>e.getClientRects().length).length`, 0, '분배금 다 보임');
    // 31개 모두: 빈 곳이나 이상한 글이 없다
    await T.eq(`(async()=>{const bad=[];for(const p of NovData.list){Nov.go('detail?p='+p.id);while(Nov.moving())await new Promise(r=>setTimeout(r,20));const d=document.querySelector('.detail'),t=d.innerText;if(/undefined|NaN|null|\\[object/.test(t)||d.querySelector('.dt-name').textContent!==p.n||[...d.querySelectorAll('img')].some(i=>!i.getAttribute('src'))||d.closest(".screen").scrollWidth>innerWidth)bad.push(p.id)}return bad})()`, [], '이상한 상세');
  },
  // 상품 상세 3탭(요약 · 수익·분배 · 상세정보): 탭바 한 줄 배치, 전환·구역 노출, 재진입 초기화, 무분배 상품
  async 상세_3탭(T) {
    const state = `(() => {
      const tabs = [...document.querySelectorAll('[data-screen="detail"] .dt-tab')];
      const panels = [1, 2, 3].map((i) => !document.getElementById('dt-panel' + i).hidden);
      return {
        names: tabs.map((t) => t.textContent.trim()),
        selected: tabs.map((t) => t.getAttribute('aria-selected') === 'true'),
        panels,
      };
    })()`;
    const barOk = `(() => {
      const bar = document.querySelector('[data-screen="detail"] .dt-tabs');
      const rs = [...bar.querySelectorAll('.dt-tab')].map((t) => t.getBoundingClientRect());
      const oneLine = rs.every((r) => Math.abs(r.top - rs[0].top) <= 0.5 && Math.round(r.height) === 24);
      const spaced = rs[0].right < rs[1].left && rs[1].right < rs[2].left;
      const fits = bar.scrollWidth <= bar.clientWidth && rs[2].right <= innerWidth - 16;
      return [rs.length, oneLine, spaced, fits];
    })()`;
    await T.open('detail');
    await T.eq(barOk, [3, true, true, true], '3탭이 한 줄에 넘침 없이 배치됨');
    await T.eq(state, { names: ['요약', '수익·분배', '상세정보'], selected: [true, false, false], panels: [true, false, false] }, '처음은 요약 탭');
    await T.has('투자 비중 정보', '분석한 위험수준');
    await T.not('누적 수익률', '분배금 내역', '기본 정보');

    await T.tap('수익·분배');
    await T.eq(state, { names: ['요약', '수익·분배', '상세정보'], selected: [false, true, false], panels: [false, true, false] }, '수익·분배 탭 전환');
    await T.has('누적 수익률', '분배금 내역', '이 상품을 산 투자자의 수익률');
    await T.not('투자 비중 정보', '분석한 위험수준', '기본 정보');

    await T.tap('상세정보');
    await T.eq(state, { names: ['요약', '수익·분배', '상세정보'], selected: [false, false, true], panels: [false, false, true] }, '상세정보 탭 전환');
    await T.has('기본 정보', '거래 정보', '상품 문서');
    await T.not('투자 비중 정보', '누적 수익률', '분배금 내역');

    await T.tap('요약');
    await T.eq(state, { names: ['요약', '수익·분배', '상세정보'], selected: [true, false, false], panels: [true, false, false] }, '요약 탭 복귀');
    await T.has('투자 비중 정보', '분석한 위험수준');
    await T.not('누적 수익률', '기본 정보');

    // 상품 A에서 탭 2를 본 뒤 뒤로 가서 상품 B를 열 때와 같은 상품에 재진입할 때 모두 첫 탭(요약)으로 초기화된다
    await T.open('list');
    await T.tap('CoRE 바이오'); await T.at('detail');
    await T.tap('수익·분배');
    await T.eq(state, { names: ['요약', '수익·분배', '상세정보'], selected: [false, true, false], panels: [false, true, false] }, '상품 A에서 수익·분배 탭');
    await T.back(); await T.at('list');
    await T.tap('NOVA 배당주'); await T.at('detail');
    await T.eq(state, { names: ['요약', '수익·분배', '상세정보'], selected: [true, false, false], panels: [true, false, false] }, '상품 B 진입 시 요약 탭으로 초기화');
    await T.tap('상세정보');
    await T.back(); await T.at('list');
    await T.tap('NOVA 배당주'); await T.at('detail');
    await T.eq(state, { names: ['요약', '수익·분배', '상세정보'], selected: [true, false, false], panels: [true, false, false] }, '같은 상품 재진입 시에도 요약 탭으로 초기화');

    // 무분배 상품(core-200-2x): 수익·분배 탭에서 분배금 표가 숨겨지고 누적 수익률 + 투자자 수익률이 자연스럽게 보인다
    await T.open('detail?p=core-200-2x');
    await T.eq(barOk, [3, true, true, true], '무분배 상품 탭바 한 줄 배치');
    await T.tap('수익·분배');
    await T.has('누적 수익률', '분배금 내역', '0원', '분배금을 나눠 주지 않고', '이 상품을 산 투자자의 수익률');
    await T.eq(`[document.getElementById('pay-rows').hidden, document.querySelector('.dt-pay-more').hidden, document.querySelector('.dt-pay-title .dt-note').hidden]`, [true, true, true], '무분배 상품은 분배금 표·더보기·기준주석 숨김');
    await T.eq(`document.querySelector('[data-screen="detail"]').scrollWidth <= innerWidth`, true, '무분배 상품 수익·분배 탭 가로 넘침 없음');
  },
  // 누적 수익률 칸과 차트 기간
  async 상세_기간(T) {
    const on = (want) => T.eq(`[...document.querySelectorAll('[data-screen="detail"] .dt-period [aria-pressed="true"]')].map(e=>e.textContent.trim())`, want, '켜진 기간');
    await T.open('list'); await T.tap('CoRE 바이오'); await T.at('detail'); await on(['1일']);
    await T.tap('.dt-period button', 1); await on(['1주']); await T.has('1주 전보다 320원 (+2.1%)'); await T.tap('.dt-period button', 2); await T.has('3달 전보다 -590원 (-3.6%)'); await T.eq(`document.querySelector('.dt-change').classList.contains('is-down')`, true, '내리면 파랑'); await T.shot('span-3m');
    await T.tap('수익·분배');
    await T.tap('.dt-seg button', 2); await T.has('-3.6%', '가격이 내린 만큼만 계산했어요.'); await T.tap('상장이후'); await T.has('58.0%', '가격이 오른 만큼만 계산했어요.');
    // 볼 기간 시트: 칩과 언제부터가 맞물린다
    await T.tap('볼 기간 정하기'); await T.at('detail + dlg-span'); await T.has('2025년 10월', '오늘까지 6달을 보여드려요.', '6달 보기'); await T.tap('3년'); await T.has('2023년 4월', '3년 보기'); await T.tap('한 달 뒤부터'); await T.has('2023년 5월'); await T.eq(`document.querySelectorAll('[data-act="span-pick"][aria-pressed="true"]').length`, 0, '칩에 없는 기간'); await T.tap('한 달 앞부터'); await T.eq(`document.querySelector('[data-act="span-pick"][aria-pressed="true"]').textContent`, '3년'); await T.shot('span-sheet');
    await T.tap('3년 보기'); await T.at('detail'); await T.has('3년 전보다 1,900원 (+13.7%)'); await on([]); await T.eq(`document.querySelector('[data-screen="detail"] .dt-filter').getAttribute('aria-label')`, '볼 기간 정하기, 지금 3년'); await T.shot('span-3y');
    await T.tap('[data-screen="detail"] .dt-filter'); await T.has('2023년 4월'); await T.tap('상장 이후'); await T.has('상장한 날부터 오늘까지'); await T.eq(`document.querySelector('[data-stepper="span"] [data-step="-1"]').disabled`, true, '상장 전은 없음'); await T.tap('상장 이후 보기'); await T.has('상장한 날보다 5,800원 (+58.0%)');
    // 주문하고 돌아와도 보던 기간, 새로 들어오면 1일
    await T.tap('구매하기'); await T.at('order-buy'); await T.back(); await T.at('detail'); await T.has('상장한 날보다 5,800원'); await T.tap('[data-screen="detail"] .dt-filter'); await T.tap('닫기'); await T.has('상장한 날보다 5,800원'); await T.tap('[data-screen="detail"] .dt-filter'); await T.tap('오늘만 보기'); await T.at('detail'); await T.has('200원 (+1.3%)'); await on(['1일']);
    await T.tap('.dt-period button', 4); await T.back(); await T.at('list'); await T.tap('CoRE 바이오'); await on(['1일']); await T.has('200원 (+1.3%)');
    // 새 상품에는 3년 전이 없다
    await T.open('detail?p=nova-nasdaq-cc'); await T.tap('볼 기간 정하기'); await T.not('3년'); await T.has('상장 이후'); await T.tap('닫기'); await T.tap('.dt-period button', 4); await T.has('상장한 날보다');
  },
  async 지수_기간(T) {
    for (const [name, first, week] of [['index', '코스피', '1주 전보다 +215.16 (+3.6%)'], ['index-kosdaq', '코스닥', '1주 전보다 -25.27 (-2.1%)'], ['index-sp500', 'S&P500', '1주 전보다 +84.50 (+1.2%)']]) {
      const say = `document.querySelector('[data-screen="${name}"] .t-24s + .t-14m').textContent`;
      await T.open(name); await T.has(first); const day = await T.c.ev(say), art = await T.c.ev(`document.querySelector('[data-screen="${name}"] .idx-chart').innerHTML.replace(' loading="lazy"', '')`);
      await T.tap('.dt-period button', 1); await T.has(week, '1주 전'); await T.tap('.dt-period button', 4); await T.has('5년 전'); await T.shot(`${name}-5y`); await T.tap('볼 기간 정하기'); await T.not('상장 이후'); await T.tap('올해'); await T.tap('올해 보기'); await T.at(name); await T.has('올해 들어'); await T.shot(`${name}-year`);
      await T.tap('.dt-period button', 0); await T.eq(say, day, '1일은 처음 글'); await T.eq(`document.querySelector('[data-screen="${name}"] .idx-chart').innerHTML.replace(' loading="lazy"', '')`, art, '1일은 처음 그림');
    }
  },
  async 목록_거르기(T) {
    const names = `[...document.querySelectorAll('.products .product')].length`, first = `document.querySelector('.products .product .product-link').textContent.replace(/\\s/g,'')`;
    const sorted = `[...document.querySelectorAll('[data-screen="list"] .sort-chip[aria-pressed="true"]')].map((b) => b.textContent)`;
    await T.open('list'); await T.eq(names, 31); await T.eq(first, 'CoRE200레버리지'); await T.not('명이 샀어요'); await T.eq(sorted, [], '처음에는 정렬 칩이 모두 꺼져 있다(107 시안의 순서)');
    await T.tap('지금 트렌드'); await T.eq(first, 'CoRE미국S&P500'); await T.has('오늘 4,380명이 샀어요'); await T.tap('변동성'); await T.eq(first, 'METU'); await T.has('하루 ±5.2%쯤 움직여요'); await T.tap('누가 샀을까?'); await T.has('또래 10명 중 6명이 샀어요'); await T.shot('list-peer'); await T.tap('금액별'); await T.eq(sorted, ['금액별']); await T.eq(first, 'NOVA200인버스2X', '금액별은 싼 것부터'); await T.has('87원'); await T.not('명이 샀어요'); await T.shot('list-price');
    await T.tap('NOVA 200인버스2X'); await T.at('detail'); await T.back(); await T.at('list'); await T.eq(sorted, ['금액별'], '뒤로 와도 정렬 그대로'); await T.eq(first, 'NOVA200인버스2X');
    await T.tap('금액별'); await T.eq(sorted, [], '켜진 칩을 다시 누르면 꺼진다'); await T.eq(first, 'CoRE200레버리지'); await T.not('명이 샀어요');
    // 시트에서 고르기만 하고 닫으면 그대로, 버튼을 눌러야 걸러진다
    await T.tap('필터'); await T.tap('채권'); await T.has('2개 상품 보기'); await T.tap('닫기'); await T.eq(names, 31); await T.tap('필터'); await T.has('31개 상품 보기');
    await T.tap('주식'); await T.tap('운용방식'); await T.tap('커버드콜'); await T.tap('브랜드'); await T.tap('CoRE'); await T.has('3개 상품 보기'); await T.tap('3개 상품 보기'); await T.at('list'); await T.eq(names, 3); await T.has('주식', '커버드콜'); await T.eq(`document.querySelector('[data-screen="list"] .filter-btn').getAttribute('aria-label')`, '필터, 조건 3개'); await T.shot('list-3');
    await T.tap('CoRE 200위클리커버드콜'); await T.at('detail'); await T.has('10,650원'); await T.back(); await T.at('list'); await T.eq(names, 3, '뒤로 와도 조건 그대로'); await T.tap('커버드콜 지우기'); await T.eq(names, 15); await T.tap('필터, 조건 2개'); await T.has('15개 상품 보기'); await T.tap('초기화'); await T.tap('자산'); await T.tap('통화'); await T.tap('0개 상품 보기'); await T.has('고른 조건에 맞는 상품이 없어요.'); await T.shot('list-0'); await T.tap('조건 모두 지우기'); await T.eq(names, 31); await T.not('상품이 없어요');
    // 찾기: 이름, 담은 종목, 없는 말
    await T.type('#q', '삼성전자'); await T.enter(); await T.at('list'); await T.has('삼성전자가 담긴 상품 6개'); await T.eq(names, 6); await T.tap('[data-clear="q"]'); await T.eq(names, 31); await T.type('#q', '비트코인'); await T.enter(); await T.has('‘비트코인’ 상품을 찾지 못했어요.'); await T.tap('모든 상품 보기'); await T.eq(names, 31); await T.eq(`document.getElementById('q').value`, '', '찾는 말도 비움');
    await T.type('#q', '월배당'); await T.enter(); await T.has('‘월배당’ 상품 9개'); await T.open('search'); await T.tap('월배당'); await T.at('list'); await T.eq(names, 9); await T.back(); await T.at('search'); await T.c.ev(`Nov.go('list')`); await T.settle(); await T.eq(names, 31, '새로 들어오면 모두');
  },
  async 관심_묶음(T) {
    const rows = (want, label) => T.eq(`[...document.querySelectorAll('.wt-list > li')].filter(e=>!e.hidden).length`, want, label);
    await T.open('watch'); await rows(5, '#배당'); await T.tap('금융'); await rows(1, '금융'); await T.tap('코스피 대기업'); await rows(2, '코스피 대기업'); await T.tap('옵션'); await rows(2, '옵션'); await T.tap('배당성향'); await rows(3, '배당성향'); await T.shot('watch-topic'); await T.tap('배당성향'); await rows(5, '다시 누르면 모두');
    await T.tap('.wt-topic', 1); await rows(0, '#레버리지'); await T.has('하트를 누른 레버리지 상품이 없어요.'); await T.shot('watch-0'); await T.tap('레버리지 상품 보기'); await T.at('list'); await T.eq(`[...document.querySelectorAll('.products .product')].length`, 6, '2배로 움직이는 상품'); await T.has('2배로'); await T.back(); await T.at('watch');
    // 안 보이는 상품에 하트를 누르면 조건이 풀려 보인다
    await T.tap('금융'); await T.tap('[data-fav="NOVA 200인버스2X"]'); await rows(6, '하트 뒤 모두'); await T.tap('[data-fav="NOVA 200인버스2X"]'); await rows(5);
    await T.tap('.wt-filter'); await T.at('watch + dlg-filter'); await T.has('5개 상품 보기'); await T.tap('브랜드'); await T.tap('NOVA'); await T.tap('2개 상품 보기'); await T.at('watch'); await rows(2, 'NOVA'); await T.shot('watch-nova'); await T.tap('NOVA 지우기'); await rows(5); await T.tap('.wt-filter'); await T.tap('자산'); await T.tap('채권'); await T.tap('0개 상품 보기'); await T.has('고른 조건에 맞는 상품이 없어요.'); await T.tap('조건 모두 지우기'); await rows(5);
    await T.tap('.wt-row a', 1); await T.at('detail'); await T.eq(`document.querySelector('.dt-name').textContent`, 'NOVA 코스피고배당'); await T.back(); await T.at('watch');
  },
  async 상품별_주문(T) {
    await T.open('detail?p=nova-kospi-div'); await T.tap('구매하기'); await T.at('order-buy'); await T.has('NOVA 코스피고배당', '197,100원', '모자란 돈', '73,750원', '모자란 73,750원 채우기'); await T.shot('order-short');
    // 돈이 모자라면 버튼이 채우기로 데려가고, 채우고 나면 주문서로 돌아온다(2026-12-30). 전에는 '○원이 모자라요' 로 꺼지기만 했다
    await T.tap('모자란 73,750원 채우기'); await T.at('charge'); await T.stack('detail', 'order-buy', 'charge'); await T.has('73,750원 채우기', '197,100원'); await T.tap('73,750원 채우기'); await face(T, '채우기를 확인해요', '국민은행에서 73,750원');
    await T.at('charge-done'); await T.stack('detail', 'order-buy', 'charge-done'); await T.has('채우기 완료!', '73,750원', '197,100원', '주문 이어서 하기'); await T.not('처음으로 돌아가기'); await T.tap('주문 이어서 하기'); await T.at('order-buy'); await T.stack('detail', 'order-buy'); await T.has('구매 후 남는 현금', '구매하기'); await T.not('모자란');
    await T.tap('.order-side .seg a[href^="#/order-sell"]'); await T.at('order-sell'); await T.has('NOVA 코스피고배당', '판매할 상품이 없어요', '아직 가진 게 없어요'); await T.shot('order-none');
    await T.open('detail?p=core-bio'); await T.tap('구매하기'); await T.has('CoRE 바이오', '15,800원'); await T.tap('[data-open="dlg-order-buy"]'); await T.at('order-buy + dlg-order-buy'); await T.has('CoRE 바이오'); await T.tap('주문하기'); await face(T, '1주 · 총 15,800원'); await T.at('order-buy-done'); await T.has('CoRE 바이오'); await T.shot('order-bio-done');
    await T.open('order-buy'); await T.has('7,560원', '1주');
  },
  async 홈_접힘(T) {
    // 처음 그림부터 접혀 있고(index.html 에 적혀 있다), 앱을 쓰는 동안은 마지막에 둔 대로, 새로 들어오면 다시 접힘
    const top = `['.overview', '.overview-mini', '.ov-invest'].map((s) => document.querySelector(s).getClientRects().length > 0)`;
    const is = async (folded, label) => { await T.at('home'); await T.eq(`[${FOLDED}, ...${top}]`, folded ? [true, false, true, false] : [false, true, false, true], label); };
    const round = async (folded, label) => { // 다른 탭과 다른 화면에 갔다 온다
      for (const tab of ['news', 'watch', 'ai']) { await T.tap(`[data-tab][href="#/${tab}"]`); await T.at(tab); await T.tap('[data-tab][href="#/"]'); await is(folded, `${label}: ${tab} 탭에 갔다 옴`); }
      await T.tap('.sum-head'); await T.at('invest'); await T.back(); await is(folded, `${label}: 뒤로 옴`);
      await T.tap('송금'); await T.at('send'); await T.c.ev(`Nov.tab('home')`); await is(folded, `${label}: 다른 화면에서 홈으로`);
    };
    await T.open(); await is(true, '처음'); await T.has('강용선님의 포인트', '21,340원이 모였어요!', '내 투자'); await T.not('포인트가 모였어요!'); await T.not('투자가능한 포인트'); await T.eq(MINI_GAP, [true, true], '접힌 홈의 글과 종 사이'); await T.shot('home-first');
    await T.eq(`fetch('/').then((r) => r.text()).then((t) => new DOMParser().parseFromString(t, 'text/html').querySelector('.home').classList.contains('is-folded'))`, true, '받은 글에 이미 접혀 있음');
    await round(true, '접힌 채'); await T.eq(`document.activeElement.getAttribute('data-screen')`, 'home', '돌아온 접힌 홈의 포커스');
    await T.tap('.ovm-open'); await is(false, '접힌 머리를 누름'); await T.has('지금 투자가능한 포인트', '투자하기'); await round(false, '펼친 채'); await T.shot('home-unfolded');
    await T.tap('.ov-handle'); await is(true, '손잡이를 누름'); await round(true, '다시 접은 채');
    // 접힌 머리의 종: 시트를 펼치지 않고 알림을 열고, 뒤로 오면 접힌 그대로다
    await T.tap('.ovm-bell'); await T.at('notice'); await T.stack('home', 'notice'); await T.eq(FOLDED, true, '종을 눌러도 안 펼쳐짐'); await T.back(); await is(true, '종에서 뒤로 옴');
    // 종·메뉴·머리의 누르는 자리: 서로 겹치지 않고, 저마다 네 귀퉁이 안쪽까지 제 것이 눌린다
    await T.eq(`(() => { const b = ['.ovm-open', '.ovm-bell', '.ovm-menu'].map((s) => document.querySelector(s).getBoundingClientRect()); return [b[1].left >= b[0].right, b[2].left >= b[1].right, b[2].left - b[1].left, b[1].width, b[1].height]; })()`, [true, true, 48, 44, 44], '종·메뉴·머리의 자리');
    await T.eq(`['.ovm-open', '.ovm-bell', '.ovm-menu'].map((s) => { const e = document.querySelector(s), b = e.getBoundingClientRect(); return [[b.left + 3, b.top + 3], [b.right - 3, b.top + 3], [b.left + 3, b.bottom - 3], [b.right - 3, b.bottom - 3]].every(([x, y]) => e.contains(document.elementFromPoint(x, y))); })`, [true, true, true], '누르면 저마다 제 것이 눌림');
    await T.tap('.ovm-open'); await is(false, '새로고침 앞'); await T.c.send('Page.reload'); await T.wait(900); for (let i = 0; i < 40 && !(await T.c.ev('!!window.Nov')); i++) await T.wait(100); await is(true, '새로고침');
    await T.open('news'); await T.tap('[data-tab][href="#/"]'); await is(true, '다른 화면으로 들어와도');
    // 아이폰에 설치한 앱: 디자인의 상태바 자리(49)를 접고 틈 8 만 둔다. 접힌 머리도 같은 만큼 올라간다
    const place = (s) => `(() => { const b = document.querySelector('${s}').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; })()`;
    await T.eq(`[${place('.overview-mini')}, ${place('.ovm-profile')}, ${place('.ovm-bell')}, ${place('.ovm-menu')}]`, [[0, 118], [54, 94], [53, 97], [53, 97]], '브라우저의 접힌 머리');
    await T.c.ev(`document.documentElement.classList.add('is-ios-app')`); await T.eq(`[${place('.overview-mini')}, ${place('.ovm-profile')}, ${place('.ovm-bell')}, ${place('.ovm-menu')}, ${place('.summary')}[0]]`, [[0, 77], [13, 53], [12, 56], [12, 56], 85], '아이폰 앱의 접힌 머리'); await T.shot('home-ios');
  },
  async 지수_SP500(T) {
    // 코스닥과 다른 제 숫자: 뉴스 카드, 1일, 네 기간
    const card = (name) => `[...document.querySelectorAll('a[href="#/${name}"] .nw-mkt-val, a[href="#/${name}"] .nw-mkt-chg')].map((e) => e.textContent)`;
    const read = (name) => `['.t-24s', '.t-24s + .t-14m', '.idx-base'].map((s) => document.querySelector('[data-screen="${name}"] ' + s).textContent)`;
    await T.open('news'); await T.eq(card('index'), ['6,191.92', '+2.4%'], '코스피 카드'); await T.eq(card('index-kosdaq'), ['1,178.29', '-1.6%'], '코스닥 카드'); await T.eq(card('index-sp500'), ['7,126.06', '-0.6%'], 'S&P500 카드');
    await T.eq(`[...document.querySelectorAll('.nw-mkt')].filter((c) => c.querySelector('.nw-mkt-chg').getBoundingClientRect().left - c.querySelector('.nw-mkt-val').getBoundingClientRect().right < 2).length`, 0, '지수와 등락률이 붙은 카드');
    await T.eq(read('index-kosdaq'), ['1,178.29', '어제보다 -19.16 (-1.6%)', '어제 1,197.45'], '코스닥 1일');
    await T.c.ev(`document.querySelector('.nw-markets').scrollLeft = 999`); await T.shot('news-sp500'); await T.tap('a[href="#/index-sp500"]'); await T.at('index-sp500');
    const want = [['어제보다 -43.01 (-0.6%)', '어제 7,169.07', 'is-down'], ['1주 전보다 +84.50 (+1.2%)', '1주 전 7,041.56', 'is-up'], ['3달 전보다 +409.70 (+6.1%)', '3달 전 6,716.36', 'is-up'], ['1년 전보다 +1,207.41 (+20.4%)', '1년 전 5,918.65', 'is-up'], ['5년 전보다 +3,408.76 (+91.7%)', '5년 전 3,717.30', 'is-up']];
    for (const i of [1, 2, 3, 4, 0]) {
      await T.tap('.dt-period button', i); await T.eq(read('index-sp500'), ['7,126.06', want[i][0], want[i][1]], `S&P500 ${i}번째 기간`);
      await T.eq(`document.querySelector('[data-screen="index-sp500"] .t-24s + .t-14m').classList.contains('${want[i][2]}')`, true, `S&P500 ${i}번째 기간의 색`); await T.shot(`sp500-${i}`);
    }
  },
  async 레버리지_등락(T) {
    // 코스피200 이 +2.4% 인 날: 2배 상품은 +4.8%, 반대로 가는 상품은 -2.4%
    await T.open('list'); await T.eq(`[NovData.byId['core-200'].p[2], ...['core-200-2x', 'core-2x', 'core-inverse', 'core-noble-ccw'].map((id) => NovData.change(NovData.byId[id]))]`, [2.4, '+920 (4.8%)', '+1,130 (4.8%)', '-145 (-2.4%)', '+230 (1.2%)'], '자료');
    for (const [name, price, card, detail, tone] of [['CoRE 200 레버리지', '20,100원', '+920 (4.8%)', '920원 (+4.8%)', 'is-up'], ['CoRE 레버리지', '24,695원', '+1,130 (4.8%)', '1,130원 (+4.8%)', 'is-up'], ['CoRE 인버스', '5,900원', '-145 (-2.4%)', '-145원 (-2.4%)', 'is-down']]) {
      await T.eq(`(() => { const c = [...document.querySelectorAll('.products .product')].filter((e) => e.querySelector('[data-fav]').dataset.fav === '${name}'), m = c[0].querySelector('.product-change'); return [c.length, c[0].querySelector('.product-price').textContent, m.textContent, m.classList.contains('${tone}')]; })()`, [1, price, card, true], `${name} 목록`);
      await T.tap(name); await T.at('detail'); await T.eq(`document.querySelector('.dt-name').textContent`, name); await T.has(price, detail); await T.shot(`today-${card.replace(/\D/g, '')}`); await T.back(); await T.at('list');
    }
    // 모든 화면의 상품 카드·줄: 내린 값은 퍼센트에도 빼기가 붙고, 경고 아이콘은 '매우 높은 위험'(1등급) 상품 카드에만 하나씩 있다
    await T.eq(`(() => { const say = [...document.querySelectorAll('.product-change, .wt-chg, .is-down, .is-up')].map((e) => e.textContent.trim()).filter((s) => /^[-+][\\d,.]+ \\([-+]?[\\d.]+%\\)$/.test(s)); return [say.length > 50, say.filter((s) => (s[0] === '-') !== s.includes('(-'))]; })()`, [true, []], '빼기 부호');
    await T.eq(`(() => { const cards = [...document.querySelectorAll('.product, .pick-card')].filter((c) => c.querySelector('.chip-row')).map((c) => [NovData.byName(c.querySelector('.product-link').textContent) || NovData.byName(c.querySelector('[data-fav]').dataset.fav), c]); return [cards.length > 40, cards.filter(([p]) => p && p.risk === 6).length > 10, cards.filter(([p, c]) => !p || c.querySelectorAll('.product-warn').length !== (p.risk === 6 ? 1 : 0)).map(([p, c]) => c.innerText)]; })()`, [true, true, []], '경고 아이콘');
    for (const name of ['home', 'watch', 'list']) { await T.open(name); await T.eq(`(() => { const w = [...document.querySelectorAll('.screen:not(.is-hidden) .pick-card, .screen:not(.is-hidden) .product')].map((e) => Math.round(e.getBoundingClientRect().width)); return [w.length > 3, new Set(w).size]; })()`, [true, 1], `${name} 카드 폭이 모두 같은지`); }
    await T.eq(`[...document.querySelectorAll('[data-fav="CoRE 200 레버리지"]')].map((e) => e.closest('.product, .pick-card')).filter(Boolean).map((e) => e.closest('.screen').dataset.screen + ' ' + e.querySelector('.is-up').textContent)`, ['home +920 (4.8%)', 'list +920 (4.8%)', 'watch +920 (4.8%)'], 'CoRE 200 레버리지 카드 셋');
    // 태그는 짧게 '인버스 2배', 찾을 때는 '레버리지' 로도 나온다
    await T.eq(`[...new Set([...document.querySelectorAll('.product, .pick-card')].filter((c) => /200\\s*인버스2X/.test(c.textContent) && c.querySelector('.chip-row')).map((c) => [...c.querySelectorAll('.chip-row > .chip')].map((e) => e.textContent).join()))]`, ['코스피,인버스 2배'], '인버스 2배 태그');
    await T.eq(`['레버리지', '인버스 레버리지', '인버스 2배'].map((q) => NovData.search(NovData.list, q).list.some((p) => p.id === NovData.byName('NOVA 200인버스2X').id))`, [true, true, true], '인버스 2배 검색');
    // 관심 위의 #레버리지 카드도 같은 쪽: 글은 +4.8%, 선은 #배당 과 같은 빨강이고 오른쪽 끝이 더 높다
    await T.open('watch'); await T.eq(`[...document.querySelectorAll('.wt-tag')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim())`, ['#배당 +2.4%', '#레버리지 +4.8%'], '위 카드 둘');
    await T.eq(`Promise.all([...document.querySelectorAll('.wt-tag img')].map(async (i) => {
      const box = document.body.appendChild(document.createElement('div')); box.innerHTML = await (await fetch(i.src)).text();
      const line = box.querySelector('[stroke]'), m = line.getCTM(), n = line.getTotalLength(), ends = [line.getPointAtLength(0), line.getPointAtLength(n)].map((p) => p.matrixTransform(m)).sort((a, b) => a.x - b.x);
      const area = box.querySelector('[fill-opacity]'), stops = [...box.querySelector(area.getAttribute('fill').slice(4, -1)).children].map((s) => s.getAttribute('stop-color') + ' ' + (s.getAttribute('stop-opacity') || 1));
      box.remove(); return [line.getAttribute('stroke'), area.getAttribute('fill-opacity'), stops.join(), ends[0].x <= 0 && ends[1].x >= 152, ends[0].y - ends[1].y > 30, i.naturalWidth, i.naturalHeight];
    }))`, [['#F04452', '0.12', '#EE0101 0.7,#FF0000 0', true, true, 152, 63], ['#F04452', '0.12', '#EE0101 0.7,#FF0000 0', true, true, 152, 63]], '위 카드의 그래프'); await T.shot('watch-tags');
  },
  async 탭바_아이콘(T) {
    // 아이콘은 문서 안에 있어 따로 받지 않는다. 찍은 그림에서 아이콘 자리마다 제 색이 칠해졌는지도 센다(회색 #83878b · 켜진 탭 파랑 #006be5)
    for (const [name, on] of [['home', 0], ['news', 1], ['watch', 2], ['ai', 3], ['ai-chat', 3]]) {
      await T.open(name === 'home' ? '' : name); await T.settle();
      await T.eq(`[document.querySelectorAll('.tabs img').length, performance.getEntriesByType('resource').filter((e) => e.name.includes('/assets/tab/')).length]`, [0, 0], `${name} 아이콘 파일`);
      await T.c.ev(`document.querySelector('.screen:not(.is-hidden) .tabs').scrollIntoView({ block: 'nearest', behavior: 'instant' })`); await T.wait(100); // AI 대화는 위 760 이라 화면 아래로 걸친다
      const { data } = await T.c.send('Page.captureScreenshot', { format: 'png' });
      await T.eq(`(async () => {
        const shot = await createImageBitmap(await (await fetch('data:image/png;base64,${data}')).blob());
        const g = new OffscreenCanvas(shot.width, shot.height).getContext('2d'); g.drawImage(shot, 0, 0);
        const near = (d, i, c) => c.every((v, k) => Math.abs(d[i + k] - v) < 6);
        return [...document.querySelectorAll('.screen:not(.is-hidden) .tabs svg')].map((e) => {
          const b = e.getBoundingClientRect(), d = g.getImageData(Math.round(b.left), Math.round(b.top), b.width, b.height).data;
          let gray = 0, blue = 0;
          for (let i = 0; i < d.length; i += 4) { gray += near(d, i, [131, 135, 139]); blue += near(d, i, [0, 107, 229]); }
          return b.width + (Math.max(gray, blue) < 40 ? ' 빔' : blue > gray ? ' 파랑' : ' 회색');
        });
      })()`, [28, 28, 24, 28, 32].map((size, i) => `${size} ${i === on ? '파랑' : '회색'}`), `${name} 아이콘`);
    }
  },
  async 고른_칩_색(T) {
    // 고른 칩은 어느 화면에서나 검정(css/base.css 의 --chip-on). 색을 바꾸면 여기도 고친다
    const ON = 'rgb(48, 53, 63)', TEXT = 'rgb(241, 247, 253)';
    const look = `(() => {
      const root = [...document.querySelectorAll('dialog[open]')].pop() || document.querySelector('.screen:not(.is-hidden)');
      const all = [...root.querySelectorAll('.pill, .sort-chip, .wt-topic, .nw-hold, .nw-topic')].filter((e) => e.getClientRects().length), on = all.filter((e) => e.getAttribute('aria-pressed') === 'true');
      const say = (e) => e.textContent.trim() + ' ' + getComputedStyle(e).backgroundColor + ' ' + getComputedStyle(e).color;
      return [on.length > 0, on.filter((e) => !say(e).endsWith(' ${ON} ${TEXT}')).map(say), all.filter((e) => !on.includes(e) && getComputedStyle(e).backgroundColor === '${ON}').map(say)];
    })()`;
    const black = async (where) => { await T.at(where); await T.eq(look, [true, [], []], `${where} [고른 칩이 있음, 색이 다른 고른 칩, 고른 색인 안 고른 칩]`); };
    // 조건을 적용한 필터 버튼: 고른 칩 옆에 놓이는 그림이라 동그라미가 같은 색이다
    const button = () => T.eq(`(async () => { const { src } = document.querySelector('.screen:not(.is-hidden) :is(.filter-btn, .wt-filter) img'); return [src.split('/').pop(), (await (await fetch(src)).text()).match(/<circle[^>]* fill="([^"]+)"/)[1]]; })()`, ['filter-32-on.svg', '#30353F'], '필터 버튼의 켜진 그림');
    await T.open('list'); await T.tap('금액별'); await black('list'); // 처음에는 정렬 칩이 모두 꺼져 있다
    await T.tap('필터'); await T.tap('채권'); await T.tap('2개 상품 보기'); await black('list'); await button();
    await T.eq(`[...document.querySelectorAll('[data-screen="list"] .pill--x')].map((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector('path')).stroke])`, [[ON, TEXT]], '적용한 조건 칩과 × 그림'); await T.shot('chip-list-cond');
    await T.open('watch'); await black('watch'); await T.tap('.wt-filter'); await T.tap('브랜드'); await T.tap('NOVA'); await T.tap('2개 상품 보기'); await black('watch'); await button(); await T.shot('chip-watch-cond');
    await T.open('news'); await black('news'); await T.tap('금리'); await black('news'); await T.eq(`document.querySelector('.nw-topic[aria-pressed="true"]').textContent`, '금리', '주제도 켜짐'); await T.shot('chip-news');
    await T.tap('주제 더 보기'); await black('news + dlg-topic'); await T.shot('chip-dlg-topic');
    await T.open('detail'); await T.tap('볼 기간 정하기'); await black('detail + dlg-span'); await T.shot('chip-dlg-span');
    for (const name of ['send', 'send-amount', 'charge', 'charge-amount']) { await T.open(name); await T.tap('5만원'); await black(name); } // 0원에서 시작해 처음에는 고른 칩이 없다
    for (const name of ['points', 'point-amount', 'point-log', 'orders', 'survey-8', 'calendar', 'me-add', 'link-account', 'quiet', 'help', 'help-mail', 'privacy-log', 'my-file']) { await T.open(name); await black(name); }
  },
  async 아이폰_키보드(T) {
    // 아이폰은 키보드가 떠도 화면(layout viewport)은 그대로고 visualViewport 만 줄어든다 → 그 값만 바꿔 흉내 낸다. 390×844 에서 상태바 47 을 뺀 797, 키보드 328
    await T.open(); const [w, h] = await T.c.ev(`[innerWidth, innerHeight]`);
    const phone = `Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }); document.documentElement.classList.add('is-ios-app')`;
    const keyboard = (seen, top = 0) => T.c.ev(`(() => { const v = visualViewport; Object.defineProperty(v, 'height', { value: ${seen}, configurable: true }); Object.defineProperty(v, 'offsetTop', { value: ${top}, configurable: true }); v.dispatchEvent(new Event('resize')); })()`).then(() => T.wait(420));
    const place = (s) => `(() => { const b = document.querySelector('[data-screen="ai-chat"] ${s}').getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; })()`;
    const typing = `document.activeElement.className`;
    // [화면, 도구 막대가 빠진 보이는 높이, 그려진 막대의 윗변(키보드 위 57), 새 아이콘이면 상태바]
    for (const [height, seen, bar, top0 = 0] of [[844, 448, 459, 47], [874, 471, 482, 62], [797, 401, 412], [873, 459, 470], [647, 319, 330]]) {
      await T.c.size(w, height); await T.open('ai'); await T.c.ev(phone); await iphone(T, top0);
      await T.tap('.ai-ask'); await T.at('ai-chat'); await T.eq(typing, 'aic-input', `${height} 들어가면 바로 칠 수 있음`); await T.eq(place('.aic-ask'), [height - 152, height - 104], `${height} 키보드가 뜨기 전 자리`);
      await keyboard(seen); const [[top, end], [, chips]] = await T.c.ev(`[${place('.aic-ask')}, ${place('.talk-more')}]`);
      await T.eq(`${end} <= ${bar} && ${top} >= ${chips}`, true, `${height} 입력창 ${top}~${end} 이 질문(${chips})과 도구 막대(${bar}) 사이`); await T.shot(`ios-keyboard-${height}`);
      await keyboard(seen + 68); await T.eq(`${place('.aic-ask')}[0] + 36 <= ${bar}`, true, `${height} 막대가 보이는 높이에서 안 빠져도 치는 글자가 보임`);
    }
    await T.c.size(w, 797); await keyboard(401); await T.c.ev(`document.activeElement.blur()`); await keyboard(797); await T.c.ev(`document.querySelector('[data-screen="ai-chat"]').scrollTop = 0`); await T.eq(place('.aic-ask'), [645, 693], '키보드를 내리면 제자리');
    await T.c.ev(`document.querySelector('.aic-input').focus({ preventScroll: true })`); await keyboard(401, 396); await T.eq(place('.aic-ask'), [645, 693], '아이폰이 화면을 밀어 올렸으면(직접 누름) 그대로');
    await keyboard(401); await T.type('.aic-input', 'ETF가 뭐예요?'); await T.enter(); await keyboard(797); await T.has('ETF가 뭐예요?');
    await T.eq(`[${typing}, document.querySelector('.aic-ask').style.length, document.querySelector('.aic-sheet').style.length, innerHeight - ${place('.talk-dock')}[1]]`, ['talk-me', 0, 0, 0], '묻고 나면 키보드가 내려가고 입력창은 바닥');
    // 안드로이드·PC(navigator.standalone 없음): 보이는 높이가 줄어도 그대로
    await T.open('ai'); await T.tap('.ai-ask'); await T.at('ai-chat'); await keyboard(401); await T.eq(place('.aic-ask'), [645, 693], '안드로이드·PC 는 그대로');
    await T.c.size(w, h);
  },
  아이폰_상태바1: statusBar(0, 0), 아이폰_상태바2: statusBar(1, 0), 아이폰_상태바3: statusBar(2, 0),
  아이폰_새상태바1: statusBar(0, 47), 아이폰_새상태바2: statusBar(1, 47), 아이폰_새상태바3: statusBar(2, 62),
  아이폰_비침1: seeThrough(0, 47), 아이폰_비침2: seeThrough(1, 62), 아이폰_비침3: seeThrough(2, 47),
  async 아이폰_새아이콘(T) {
    // 홈 화면에 추가할 때 아이콘에 적힐 상태바 태그: iOS 26 이상의 사파리에서만 넣는다. 다 뜬 뒤에도 하나뿐이다
    const tags = `[...document.querySelectorAll('[name="apple-mobile-web-app-status-bar-style"]')].map((m) => m.content)`;
    const before = async (source) => (await T.c.send('Page.addScriptToEvaluateOnNewDocument', { source })).identifier, undo = (identifier) => T.c.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await T.open(); await T.eq(tags, [], '안드로이드·PC 에는 태그 없음');
    const safari = await before(`Object.defineProperty(navigator, 'standalone', { value: false })`);
    await T.open(); await T.eq(tags, ['black-translucent'], 'iOS 26 이상의 사파리');
    const past = await before(`const can = CSS.supports.bind(CSS); CSS.supports = (...a) => !/anchor-name/.test(a) && can(...a)`);
    await T.open(); await T.eq(tags, [], '옛 아이폰의 사파리'); await undo(past); await undo(safari);
    // 밀어 올리면 내용이 상태바 뒤로 비친다. 머리가 붙어 있는 화면도(모든 화면은 아이폰_비침 이 본다)
    for (const [name, y] of [['', 260], ['news', 200], ['invest', 200], ['list', 260], ['watch', 420], ['briefing', 260]]) {
      await T.open(name); await iphone(T, 47); await T.c.ev(`document.querySelector('.screen:not(.is-hidden)').scrollTop = ${y}`); await T.wait(80);
      const off = await fromTop(T, 47, await T.c.ev(TOP)), through = off.filter((d) => d > 12).length / off.length;
      await T.eq(`${through} > 0.05`, true, `${name || 'home'} 상태바 뒤로 비치는 점 ${(through * 100).toFixed(1)}%`);
    }
    await T.open('watch'); await iphone(T, 62); await T.c.ev(`document.querySelector('.screen:not(.is-hidden)').scrollTop = 420`); await T.wait(80); await T.eq(`document.querySelector('.wt-topic').getBoundingClientRect().top`, 70, '붙은 칩 줄은 상태바 아래 8');
    // 창: 아무리 길어도 상태바 밑으로 안 들어가고, 어둠은 상태바 뒤까지 덮는다
    await T.open('list'); await iphone(T, 62);
    await T.eq(`[...document.querySelectorAll('dialog')].filter((d) => { const x = d.appendChild(document.createElement('div')); x.style.height = '3000px'; d.style.animation = 'none'; d.showModal(); const top = d.getBoundingClientRect().top; d.close(); d.style.animation = ''; x.remove(); return top !== 62 + (d.matches('.sheet') ? 40 : 24); }).map((d) => d.id)`, [], '가장 길 때 상태바에 걸리는 창');
    await T.c.ev(`document.getElementById('dlg-filter').showModal()`); await T.settle(); const dim = await fromTop(T, 62, 'rgb(243, 244, 246)'); await T.eq(`${dim[0]} > 90`, true, `창이 열리면 상태바 뒤까지 어두움 ${dim[0]}`);
  },
  async 파랑_두_가지(T) {
    // 강조 파랑은 놓인 바탕의 밝기로만 나눈다(2026-12-30): 밝은 곳 rgb(0, 107, 229), 어두운 곳 rgb(43, 142, 255). 옛 파랑 셋은 어디에도 없다
    const HELPER = `(() => {
      const LIGHT = 'rgb(0, 107, 229)', DARK = 'rgb(43, 142, 255)';
      const OLD = new Set(['rgb(42, 122, 191)', 'rgb(45, 143, 255)', 'rgb(20, 84, 254)']);
      const ALL = new Set([LIGHT, DARK, ...OLD]);
      const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const parse = (s) => { const m = s && s.match(/rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)/); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
      const colorsIn = (s) => {
        if (!s || s === 'none' || s === 'transparent') return [];
        const out = [];
        for (const m of s.matchAll(/rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)/g)) {
          if (m[4] !== undefined && +m[4] === 0) continue;
          const rgb = 'rgb(' + m[1] + ', ' + m[2] + ', ' + m[3] + ')';
          if (ALL.has(rgb)) out.push(rgb);
        }
        return out;
      };
      const isDark = (el, selfOk) => {
        for (let q = selfOk ? el : el.parentElement; q; q = q.parentElement) {
          const cs = getComputedStyle(q);
          const bg = parse(cs.backgroundColor);
          if (bg && bg[3] >= 0.99) {
            const rgb = 'rgb(' + bg[0] + ', ' + bg[1] + ', ' + bg[2] + ')';
            if (q !== el || !ALL.has(rgb)) return lum(bg[0], bg[1], bg[2]) < 0.25;
          }
          if ((q !== el || (selfOk && cs.backgroundClip !== 'text')) && /gradient\\(/.test(cs.backgroundImage)) {
            const stops = [...cs.backgroundImage.matchAll(/rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)/g)].map((m) => [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]]);
            if (stops.length && stops.every((s) => s[3] >= 0.99 && !ALL.has('rgb(' + s[0] + ', ' + s[1] + ', ' + s[2] + ')'))) {
              return stops.reduce((sum, s) => sum + lum(s[0], s[1], s[2]), 0) / stops.length < 0.25;
            }
          }
        }
        return false;
      };
      const tag = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
      window.__checkBlues = (root, label) => {
        const wrong = [], old = []; let light = 0, dark = 0;
        const test = (e, prop, val, selfOk) => {
          for (const rgb of colorsIn(val)) {
            if (OLD.has(rgb)) { old.push(label + ' ' + tag(e) + ' ' + prop + '=' + rgb); continue; }
            const d = isDark(e, selfOk);
            if (d ? rgb !== DARK : rgb !== LIGHT) wrong.push(label + ' ' + tag(e) + ' ' + prop + '=' + rgb + ' on ' + (d ? 'dark' : 'light'));
            else if (d) dark++; else light++;
          }
        };
        const checkStyle = (e, cs, pseudo) => {
          const p = pseudo ? pseudo + ':' : '';
          test(e, p + 'color', cs.color, true);
          test(e, p + 'bg', cs.backgroundColor, !!pseudo);
          test(e, p + 'bgImg', cs.backgroundImage, !!pseudo || cs.backgroundClip === 'text');
          for (const s of ['Top', 'Right', 'Bottom', 'Left']) {
            if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none') test(e, p + 'border' + s, cs['border' + s + 'Color'], true);
          }
          if (cs.boxShadow !== 'none') test(e, p + 'shadow', cs.boxShadow, !!pseudo || /inset/.test(cs.boxShadow));
          if (!pseudo && e instanceof SVGElement) {
            test(e, 'fill', cs.fill, false);
            test(e, 'stroke', cs.stroke, false);
            test(e, 'stopColor', cs.stopColor, false);
          }
        };
        for (const e of [root, ...root.querySelectorAll('*')]) {
          if (!e.getClientRects().length) continue;
          const cs = getComputedStyle(e);
          if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
          checkStyle(e, cs, '');
          for (const ps of ['::before', '::after']) {
            const pcs = getComputedStyle(e, ps);
            if (pcs.content && pcs.content !== 'none' && pcs.visibility !== 'hidden' && +pcs.opacity > 0) checkStyle(e, pcs, ps);
          }
        }
        return { wrong, old, light, dark };
      };
      return 1;
    })()`;
    await T.open();
    for (let i = 0; i < 60 && await T.c.ev(`!!document.querySelector('.is-later')`); i++) await T.wait(100);
    await T.c.ev(HELPER);
    // 홈(접힘·펼침) · 송금 버튼(어두운 카드 위의 밝은 버튼) · 토스트
    const run = async (expr) => T.c.ev(expr);
    const wrong = [], old = [], darkAt = new Set(); let lightTotal = 0;
    const merge = (label, r) => { wrong.push(...r.wrong); old.push(...r.old); lightTotal += r.light; if (r.dark > 0) darkAt.add(label); };
    merge('home', await run(`__checkBlues(document.querySelector('[data-screen="home"]'), 'home-folded')`));
    await T.eq(`(() => { const b = document.querySelector('.summary .btn--secondary'), c = getComputedStyle(b); return [c.backgroundColor, c.color, c.borderTopColor]; })()`, ['rgb(241, 247, 253)', 'rgb(0, 107, 229)', 'rgb(0, 107, 229)'], '홈 송금 버튼은 밝은 파랑');
    await T.tap('투자 개요 펼치기');
    merge('home', await run(`__checkBlues(document.querySelector('[data-screen="home"]'), 'home-unfolded')`));
    await T.tap('#fav-home [data-fav], .watch-card [data-fav]'); await T.wait(250);
    merge('toast', await run(`__checkBlues(document.querySelector('.toast'), 'toast')`));
    await T.c.ev(`document.querySelector('.toast button').click()`); await T.wait(200);
    // 모든 화면 119개(+ 상세의 상세정보 탭)
    const all = await run(`(() => {
      const wrong = [], old = [], dark = []; let light = 0;
      for (const s of document.querySelectorAll('.screen')) {
        const n = s.dataset.screen;
        document.querySelectorAll('.screen').forEach((x) => { x.inert = x !== s; x.classList.toggle('is-hidden', x.inert); });
        const r = __checkBlues(s, n);
        wrong.push(...r.wrong); old.push(...r.old); light += r.light; if (r.dark > 0) dark.push(n);
        if (n === 'detail') {
          document.getElementById('dt-tab2').click();
          const r2 = __checkBlues(s, 'detail-return');
          wrong.push(...r2.wrong); old.push(...r2.old); light += r2.light; if (r2.dark > 0) dark.push('detail-return');
          document.getElementById('dt-tab3').click();
          const r3 = __checkBlues(s, 'detail-info');
          wrong.push(...r3.wrong); old.push(...r3.old); light += r3.light; if (r3.dark > 0) dark.push('detail-info');
          document.getElementById('dt-tab1').click();
        }
      }
      return { wrong, old, light, dark };
    })()`);
    wrong.push(...all.wrong); old.push(...all.old); lightTotal += all.light; all.dark.forEach((d) => darkAt.add(d));
    // AI 대화: 물은 뒤의 파란 말풍선과 막대
    await T.open('ai-chat'); await T.c.ev(HELPER); await T.tap('가스터빈이 뭔지 궁금해'); await T.wait(1300);
    merge('ai-chat-talk', await run(`__checkBlues(document.querySelector('[data-screen="ai-chat"]'), 'ai-chat-talk')`));
    // 창과 시트
    const dlgs = await run(`(() => {
      const wrong = [], old = [], dark = []; let light = 0;
      for (const id of ['dlg-order-buy', 'dlg-filter', 'dlg-topic', 'dlg-span', 'dlg-confirm', 'dlg-photo', 'dlg-logout', 'dlg-cert', 'dlg-leave']) {
        const d = document.getElementById(id); if (!d) continue;
        d.style.animation = 'none'; d.showModal();
        const r = __checkBlues(d, id);
        d.close(); d.style.animation = '';
        wrong.push(...r.wrong); old.push(...r.old); light += r.light; if (r.dark > 0) dark.push(id);
      }
      return { wrong, old, light, dark };
    })()`);
    wrong.push(...dlgs.wrong); old.push(...dlgs.old); lightTotal += dlgs.light; dlgs.dark.forEach((d) => darkAt.add(d));
    await T.eq(JSON.stringify(wrong.slice(0, 10)), [], `바탕과 어긋난 파랑 ${wrong.length}건`);
    await T.eq(JSON.stringify(old.slice(0, 10)), [], `옛 파랑 ${old.length}건`);
    await T.eq(`${lightTotal} > 100`, true, `밝은 곳 파랑 확인 ${lightTotal}곳`);
    await T.eq(JSON.stringify(['home', 'order-buy-done', 'order-sell-done', 'point-done', 'send-done', 'charge-done', 'link-done', 'toast'].filter((n) => !darkAt.has(n))), [], '어두운 곳 파랑이 실제로 있는 화면');
  },
  async 뎁스_단축(T) {
    // 깊은 뎁스(4클릭+) 4곳 단축 (2026-12-30): propensity→survey-sheet, my-file-done→my-file-get, cert→pin-forgot, help→privacy-officer
    const noOverflow = (name) => T.eq(`document.querySelector('[data-screen="${name}"]').scrollWidth <= innerWidth`, true, `${name} 가로 넘침 없음`);

    // 1) 내 투자 성향(미완주 10/20) → 답한 내용 확인서(16→2클릭) + 완주 후 기존 확인서 표시 유지
    await T.open('propensity');
    await T.has('설문 20개 중 10개에 답했어요', '이어서 답하기', '지금까지 답한 내용 보기');
    await noOverflow('propensity');
    await T.tap('지금까지 답한 내용 보기');
    await T.at('survey-sheet');
    await T.stack('propensity', 'survey-sheet');
    await T.has('작성 중', '답변 10개 · 10개 남음', '10문항 답변 완료', '아직 답하지 않은 10문항', '10문항 답변 완료 · 아직 답하지 않은 10문항이 있어요.', '6/6개', '4/5개', '0/3개', '0/2개', '0/4개', '130만원', '거의 전부예요');
    await T.not('확인 완료', '2027. 4. 20');
    await T.tap('목적과 기간');
    await T.has('목돈 만들기', '거의 없을 거예요', '답하기 전');
    await T.eq(`[...document.querySelectorAll('[data-screen="survey-sheet"] [data-doc]')].filter((e) => !e.textContent.trim()).length`, 0, '확인서 빈 답변 없음');
    await noOverflow('survey-sheet');
    await T.tap('이어서 답하기');
    await T.at('survey-11');
    await T.back();
    await T.at('survey-sheet');
    await T.back();
    await T.at('propensity');
    await T.stack('propensity');
    // 완주(20/20) 후에는 기존 확인 완료 상태로 표시
    await T.c.ev(`Nov.go('survey-review')`); await T.settle();
    await T.tap('확인하기'); await T.tap('인증서로 확인하기'); await face(T);
    await T.at('survey-done'); await T.tap('내 투자 성향 보기'); await T.at('propensity');
    await T.has('답한 내용 확인서 보기'); await T.not('지금까지 답한 내용 보기');
    await T.tap('답한 내용 확인서 보기'); await T.at('survey-sheet');
    await T.has('확인 완료', '답변 20개 · 적극투자형', '2027. 4. 20', '6개', '5개');
    await T.not('작성 중', '답하기 전', '아직 답하지 않은');

    // 2) 파일 요청 완료 → 준비 완료 시 '지금 바로 파일 받기' 직행 (10→5클릭)
    await T.open('rights');
    await T.tap('내 정보 내려받기'); await T.at('my-file');
    await T.tap('파일 만들기'); await T.at('my-file-done'); await T.stack('rights', 'my-file-done');
    await T.has('파일을 만들기 시작했어요', '확인');
    await T.not('파일이 준비됐어요', '지금 바로 파일 받기');
    await T.wait(4300);
    await T.has('파일이 준비됐어요', '지금 바로 내려받거나 나중에 알림에서 받을 수 있어요.', '파일 생성이 끝났어요', '지금 바로 파일 받기', '나중에');
    await T.not('파일을 만들기 시작했어요');
    await noOverflow('my-file-done');
    await T.tap('지금 바로 파일 받기');
    await T.at('my-file-get');
    await T.stack('rights', 'my-file-done', 'my-file-get');
    await T.has('파일이 다 됐어요', '파일 받기');
    await T.back();
    await T.at('my-file-done');
    await T.stack('rights', 'my-file-done');
    await T.tap('나중에');
    await T.at('rights');
    await T.stack('rights');

    // 3) 인증서 관리 → 간편 비밀번호 분실 직행 (4→3클릭, 기존 pin 경로 유지)
    await T.open('cert');
    await T.has('간편 비밀번호', '간편 비밀번호를 잊었어요', '본인 확인 뒤 새로 설정해요');
    await noOverflow('cert');
    await T.tap('간편 비밀번호를 잊었어요');
    await T.at('pin-forgot');
    await T.stack('cert', 'pin-forgot');
    await T.has('비밀번호를 잊으셨나요?', '본인 확인하고 새로 정하기');
    await T.back();
    await T.at('cert');
    await T.stack('cert');
    await T.tap('간편 비밀번호');
    await T.at('pin');
    await T.has('비밀번호를 잊었어요');
    await T.back();
    await T.at('cert');

    // 4) 고객센터 → 개인정보 담당자 문의 직행 (4→3클릭)
    await T.open('help');
    await T.has('개인정보 담당자 문의', '개인정보 처리·권리 관련 상담');
    await noOverflow('help');
    await T.tap('개인정보 담당자 문의');
    await T.at('privacy-officer');
    await T.stack('help', 'privacy-officer');
    await T.has('개인정보 담당자에게', '개인정보 보호책임자');
    await T.back();
    await T.at('help');
    await T.stack('help');
  },
};
