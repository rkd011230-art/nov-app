// 흐름 시험: 헤드리스 Chrome 에서 진짜로 눌러 가며 화면·글·뒤로 가기 기록을 확인한다. 장면은 flow-scenes.mjs
//   npm run build && npm run start   (다른 창에서)
//   node _ref/tools/flow.mjs                     장면 모두
//   node _ref/tools/flow.mjs --w=393 송금 설문     폭과 장면을 골라서
//   --part=0/4 넷으로 나눈 첫 번째만 · --url=주소 · --shots=폴더 장면 속 T.shot() 을 그림으로 남긴다
import { join } from 'node:path';
import { launch, names, option, share, wait } from './cdp.mjs';
import { SCENES } from './flow-scenes.mjs';

const URL = option('url', 'http://localhost:5180/');
const WIDTH = +option('w', 360);
const HEIGHT = +option('h', 780);
const SHOTS = option('shots', '');
const LIMIT = 55000; // 장면 하나에 주는 시간

const c = await launch();
await c.size(WIDTH, HEIGHT);
await c.send('Browser.setDownloadBehavior', { behavior: 'deny' }); // 파일 받기는 눌러만 보고 저장하지 않는다

// 페이지 안에서 쓰는 찾기: 선택자(. # [ 로 시작)거나, 보이는 글·이름표. 창이 열려 있으면 그 창 안에서만 찾는다
const FIND = `window.__find = (q, nth) => {
  const shown = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const root = [...document.querySelectorAll('dialog[open]')].pop() || document.querySelector('.screen:not(.is-hidden)');
  if (!root) return null;
  if (/^[.#\\[]/.test(q) || /^(input|button|a|textarea)\\b/.test(q)) return [...root.querySelectorAll(q)].filter(shown)[nth || 0] || null;
  const bare = (s) => (s || '').replace(/\\s+/g, '');
  const want = bare(q);
  const all = [...root.querySelectorAll('a, button, [role=checkbox], [role=radio], label, input')].filter(shown);
  let found = all.filter((e) => bare(e.innerText) === want || bare(e.getAttribute('aria-label')) === want);
  if (!found.length) found = all.filter((e) => bare(e.innerText).includes(want));
  return found[nth || 0] || null;
}`;

const q = JSON.stringify;
const bare = (s) => s.replace(/\s+/g, '');
let right = 0;
let wrong = 0;

const T = {
  c, wait, url: URL,
  ok() { right++; },
  fail(message) { wrong++; console.log(`  ✗ ${T.scene} · ${message}`); },

  async open(hash = '') {
    c.logs.length = 0;
    await c.go('about:blank');
    await c.go(`${URL}#/${hash}`);
    await c.ev(`${FIND}; 1`);
    for (let i = 0; i < 40 && !(await c.ev('!!window.Nov')); i++) await wait(100);
    await wait(80);
  },
  async settle() { // 화면이 밀리거나 창이 열리고 닫히는 동안 기다린다(시트가 올라오는 중에 자리를 재면 빗나간다)
    for (let i = 0; i < 60; i++) {
      if (!(await c.ev(`!!(window.Nov && Nov.moving()) || [...document.querySelectorAll('dialog[open]')].some((d) => d.classList.contains('is-closing') || d.getAnimations().some((a) => a.playState === 'running'))`))) break;
      await wait(40);
    }
    await wait(30);
  },

  // 누르기·넣기
  async tap(what, nth = 0) {
    await T.settle();
    const p = await c.ev(`(() => {
      const e = __find(${q(what)}, ${nth});
      if (!e) return null;
      e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, top = document.elementFromPoint(x, y);
      return { x, y, ok: !!top && (top === e || e.contains(top) || top.contains(e)), over: top && (top.className || top.tagName), off: e.disabled || e.getAttribute('aria-disabled') === 'true' };
    })()`);
    if (!p) { T.fail(`못 찾음: ${what} (지금 ${await T.now()})`); return false; }
    if (!p.ok) T.fail(`가려짐: ${what} 위에 ${p.over}`);
    await c.press(p.x, p.y);
    await wait(30);
    await T.settle();
    return !p.off;
  },
  async type(what, text) { await T.tap(what); await c.send('Input.insertText', { text }); await wait(30); },
  async clear(what) { await c.ev(`(() => { const e = __find(${q(what)}); e.focus(); e.select(); })()`); },
  async key(key) {
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key, text: key.length === 1 ? key : undefined });
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key });
    await wait(15);
  },
  async enter() {
    for (const type of ['rawKeyDown', 'char', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
    await wait(40);
    await T.settle();
  },
  async pin(digits) { for (const d of digits) await T.tap(`[data-key="${d}"]`); await wait(330); await T.settle(); },
  async range(what, value) { await c.ev(`(() => { const e = __find(${q(what)}); e.value = ${value}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`); },
  async drag(x0, y0, x1, y1, steps = 6) {
    const mouse = (type, x, y, more = {}) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...more });
    await mouse('mousePressed', x0, y0, { clickCount: 1 });
    for (let i = 1; i <= steps; i++) { await mouse('mouseMoved', x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, { buttons: 1 }); await wait(12); }
    await mouse('mouseReleased', x1, y1, { clickCount: 1 });
    await wait(60);
    await T.settle();
  },
  async back() { await T.settle(); await c.ev('history.back()'); await wait(60); await T.settle(); },

  // 확인하기
  now: () => c.ev(`Nov.current() + (document.querySelector('dialog[open]') ? ' + ' + document.querySelector('dialog[open]').id : '')`),
  text: (where) => c.ev(`(() => {
    const e = ${where ? `document.querySelector(${q(where)})` : `[...document.querySelectorAll('dialog[open]')].pop() || document.querySelector('.screen:not(.is-hidden)')`};
    return e ? e.innerText : '';
  })()`),
  async at(name) { await T.settle(); const now = await T.now(); if (now === name) T.ok(); else T.fail(`있어야 할 화면 ${name}, 실제 ${now}`); },
  async has(...texts) { const all = bare(await T.text()); for (const t of texts) { if (all.includes(bare(t))) T.ok(); else T.fail(`안 보이는 글: ${t} (지금 ${await T.now()})`); } },
  async not(...texts) { const all = bare(await T.text()); for (const t of texts) { if (all.includes(bare(t))) T.fail(`보이면 안 되는 글: ${t}`); else T.ok(); } },
  async eq(expression, want, label = expression) { const got = await c.ev(expression); if (q(got) === q(want)) T.ok(); else T.fail(`${label} = ${q(got)} (바라던 ${q(want)})`); },
  async stack(...want) { await T.settle(); await T.eq('Nov.stack()', want, '기록'); },
  async shot(name) { if (!SHOTS) return; await T.settle(); await c.shot(join(SHOTS, `${name}.png`), { x: 0, y: 0, width: WIDTH, height: HEIGHT }); },
};

const list = share(names().length ? names() : Object.keys(SCENES));
for (const name of list) {
  if (!SCENES[name]) { T.scene = name; T.fail('그런 장면이 없음'); continue; }
  const began = Date.now();
  const before = wrong;
  T.scene = name;
  try {
    await Promise.race([SCENES[name](T), wait(LIMIT).then(() => { throw new Error('시간 초과'); })]);
  } catch (e) {
    T.fail(`멈춤 ${e.message.split('\n')[0]} · 지금 ${await T.now().catch(() => '?')}`);
  }
  await c.size(WIDTH, HEIGHT).then(() => c.send('Emulation.setSafeAreaInsetsOverride', { insets: {} })).catch(() => {}); // 장면이 바꾼 화면 크기와 아이폰 여백을 되돌린다
  if (c.logs.length) T.fail(`콘솔 ${c.logs.slice(0, 3).join(' / ').slice(0, 400)}`);
  console.log(`${wrong === before ? '✓' : '✗'} ${name} (${((Date.now() - began) / 1000).toFixed(1)}초)`);
}
await c.close();
console.log(`장면 ${list.length}개 · 맞음 ${right} · 틀림 ${wrong}`);
process.exit(wrong ? 1 : 0); // 남은 제한 시간 타이머를 기다리지 않는다
