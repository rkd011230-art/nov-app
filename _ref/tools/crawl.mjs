// 링크 시험: 화면마다 보이는 링크를 하나씩 진짜로 눌러 본다
//   맞는 화면(과 ?p= 상품 · ?n= 카드)으로 가는지 · 다른 것에 가려지지 않았는지 · 기록이 맞는지 · 뒤로 가면 보던 자리인지
//   npm run build && npm run start   (다른 창에서)
//   node _ref/tools/crawl.mjs [--w=360] [--url=주소] [--part=0/4] [화면…]
// 회원 탈퇴(leave)의 '자산 정리하러 가기'는 다녀오면 없어지는 것이 맞다 → '사라진 링크' 1건은 정상
import { launch, names, option, share, wait } from './cdp.mjs';

const URL = option('url', 'http://localhost:5180/');
const WIDTH = +option('w', 360);
const HEIGHT = +option('h', 780);
const KEEPS = ['data-back', 'data-tab', 'data-replace', 'data-swap', 'data-unwind']; // 기록을 새로 쌓지 않는 링크

const c = await launch();
await c.size(WIDTH, HEIGHT);
await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

const idle = async () => { await wait(15); for (let i = 0; i < 60 && (await c.ev('Nov.moving()')); i++) await wait(20); };
const open = async (name, wide) => { // wide: 홈의 위 시트를 펼친 모습
  await c.go('about:blank');
  await c.go(`${URL}#/${name === 'home' ? '' : name}`);
  for (let i = 0; i < 60 && !(await c.ev('!!window.Nov')); i++) await wait(50);
  await c.ev(`window.__now = () => document.querySelector('.screen:not(.is-hidden)');
    // 꺼진 링크(aria-disabled)는 눌러도 가지 않는 것이 맞다: 금액 넣기를 바로 열면 0원이라 '0원으로 바꾸기' 가 꺼져 있다
    window.__links = () => [...__now().querySelectorAll('a[href^="#/"]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getAttribute('aria-disabled') !== 'true'); 1`);
  await idle();
  if (wide) {
    const [x, y] = await c.ev(`(() => { const b = document.querySelector('.ovm-open').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    await c.press(x, y);
    await idle();
    if (await c.ev(`document.querySelector('.home').classList.contains('is-folded')`)) say(name, '홈이 안 펼쳐짐');
  }
};

let taps = 0;
let wrong = 0;
const say = (name, message) => { wrong++; console.log(`  ✗ ${name} · ${message}`); };

// 다시 읽지 않고 이 화면만 남은 기록으로 되돌린다
const reset = async (name, wide) => {
  if ((await c.ev('Nov.stack().length')) > 1) { await c.ev(`Nov.tab('home')`); await idle(); }
  if ((await c.ev('Nov.current()')) !== name) { await c.ev(`Nov.replace(${JSON.stringify(name)}, null)`); await idle(); }
  const stack = await c.ev('Nov.stack()');
  if (stack.length !== 1 || stack[0] !== name) await open(name, wide);
};

await open('home');
const list = share(names().length ? names() : await c.ev(`[...document.querySelectorAll('[data-screen]')].map((s) => s.dataset.screen)`));

// 홈은 접힌 모습과 펼친 모습에 있는 링크가 달라서 둘 다 본다
const views = list.flatMap((name) => (name === 'home' ? [[name, false], [name, true]] : [[name, false]]));
for (const [name, wide] of views) {
  await open(name, wide);
  const here = await c.ev('Nov.current()');
  if (here !== name) { say(name, `열었더니 ${here}`); continue; }
  const count = await c.ev('__links().length');
  for (let k = 0; k < count; k++) {
    for (let i = 0; i < 20 && (await c.ev('__links().length')) < count; i++) await wait(20); // 되돌아온 화면이 다 그려질 때까지
    const p = await c.ev(`(() => {
      const e = __links()[${k}];
      if (!e) return null;
      let box = e; // 카드 전체를 덮는 링크는 자기 크기가 0 이라 카드 크기로 잰다
      if (e.getBoundingClientRect().width < 1 || e.getBoundingClientRect().height < 1) box = e.offsetParent;
      box.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      const b = box.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, top = document.elementFromPoint(x, y);
      return {
        x, y, ok: !!top && (top === e || e.contains(top)), over: top && (top.closest('[class]') || top).className,
        to: e.getAttribute('href').slice(2) || 'home', keeps: ${JSON.stringify(KEEPS)}.some((a) => e.hasAttribute(a)),
        label: (e.getAttribute('aria-label') || e.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 30), scroll: __now().scrollTop,
      };
    })()`);
    if (!p) { say(name, `사라진 링크 ${k + 1}/${count}`); continue; }
    if (!p.ok) { say(name, `[${p.label}] 가려짐 → ${p.over}`); continue; }
    taps++;
    await c.press(p.x, p.y);
    await idle();
    const after = await c.ev(`({ name: Nov.current(), item: (location.hash.match(/\\?[a-z]=(.*)/) || [])[1] || '', stack: Nov.stack().join(' > ') })`);
    const [to, item = ''] = p.to.split(/\?[a-z]=/); // ?p= 상품 · ?n= 일일브리핑의 카드
    if (after.name !== to || after.item !== item) say(name, `[${p.label}] → ${p.to} 인데 ${after.name} ${after.item}`);
    if (p.keeps || after.name === name) { await reset(name, wide); continue; }
    if (after.stack !== `${name} > ${to}`) say(name, `[${p.label}] 기록 ${after.stack}`);
    await c.ev('history.back()');
    await idle();
    const back = await c.ev(`({ name: Nov.current(), scroll: __now().scrollTop })`);
    if (back.name !== name) { say(name, `[${p.label}] 뒤로 → ${back.name}`); await open(name, wide); }
    else if (Math.abs(back.scroll - p.scroll) > 1) say(name, `[${p.label}] 뒤로 온 자리 ${p.scroll} → ${back.scroll}`);
  }
  if (c.logs.length) { say(name, `콘솔 ${c.logs.slice(0, 2).join(' / ').slice(0, 300)}`); c.logs.length = 0; }
}
await c.close();
console.log(`화면 ${list.length} · 누름 ${taps} · 문제 ${wrong}`);
process.exit(0);
