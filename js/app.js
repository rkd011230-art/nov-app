// Nov · 화면 전환 (한 페이지 앱)
// 주소: #/ 홈, #/list 상품 목록, #/detail 상품 상세 … (index.html 의 data-screen). 없는 화면으로 가는 링크는 아무 일도 하지 않는다.
// 상품마다 다른 화면(상세 · 구매 · 판매)은 뒤에 상품을 붙인다: #/detail?p=core-bio. 안 붙이면 기준 상품이다. 어느 상품인지는 Nov.item() 으로 읽는다.
// 앞으로 가기는 새 화면이 오른쪽에서 밀려 들어오고, 뒤로(버튼·브라우저·안드로이드 뒤로)는 반대로 나간다.
// 탭바(data-tab: 홈·뉴스·관심·AI)는 밀지 않고 바로 바꾸고, 기록을 [홈, 탭] 으로 정리한다 → 뒤로 = 탭에서 홈, 홈에서 앱 나가기.
//
// 링크에 붙이는 말
//   data-back    뒤로. 앱 안 기록이 없으면 href 화면으로
//   data-tab     탭 이동(밀지 않음)
//   data-replace 지금 화면 자리에 바꿔 끼움 → 뒤로 가도 지금 화면은 안 나온다
//   data-swap    바꿔 끼우되 움직임 없이 (구매하기 ↔ 판매하기)
//   data-unwind  지나온 화면이면 거기까지 되돌아가고, 아니면 바꿔 끼움
// 완료 화면은 Nov.finish('order-buy-done', 'order-buy') 처럼 부른다: 흐름의 첫 화면까지 되감고 그 자리에 완료 화면을 놓는다.
//   'survey-*' 처럼 적으면 그 이름으로 시작하는 화면이 이어진 구간 전체를 되감는다.
// 창: data-open="창 id" 로 열고 data-close 로 닫는다. 바깥을 누르거나 시트를 끌어내려도 닫힌다.
(function () {
  'use strict';

  var screens = {};
  document.querySelectorAll('.screen[data-screen]').forEach(function (el) {
    screens[el.getAttribute('data-screen')] = el;
  });

  var DURATION = 320;
  var EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 아래에서 '길(way)' 은 주소에서 #/ 를 뺀 것(detail?p=core-bio), '이름(name)' 은 ? 앞(detail)이다. 기록에는 길을 적고 화면은 이름으로 찾는다
  var current = null;
  var way = '';         // 지금 길
  var index = 0;        // 앱 안에서 쌓인 기록 깊이 (history.state.i)
  var stack = [];       // 기록 칸마다 어떤 길인지 (history.state.s)
  var tops = {};        // 길마다 보던 스크롤 자리
  var busy = null;      // 진행 중인 전환 정리 함수

  function wayFromHash(hash) {
    var to = String(hash || '').replace(/^#\/?/, '').split('#')[0];
    return to === '' || to.charAt(0) === '?' ? 'home' : to;
  }

  function nameOfWay(to) { return String(to).split('?')[0]; }
  function screenOf(to) { return screens[nameOfWay(to)]; }

  // 기록에서 그 화면이 있는 가장 가까운 칸 (from 칸부터 앞으로)
  function seek(to, from) {
    for (var j = from; j >= 0; j--) if (nameOfWay(stack[j]) === nameOfWay(to)) return j;
    return -1;
  }

  function hashFor(to) {
    return to === 'home' ? '#/' : '#/' + to;
  }

  function nameOf(el) {
    return el ? el.getAttribute('data-screen') : '';
  }

  function activate(el) {
    if (full) fullFont(el);
    el.classList.remove('is-hidden');
    el.classList.add('is-seen'); // 한 번 본 화면은 숨어도 배치를 남겨 스크롤 자리를 지킨다 (css/base.css)
    el.removeAttribute('inert');
    el.removeAttribute('aria-hidden');
    tell(el);
  }

  function deactivate(el) {
    if (coming()) fold(el);
    el.classList.add('is-hidden');
    el.setAttribute('inert', '');
    el.setAttribute('aria-hidden', 'true');
    el.style.zIndex = '';
  }

  // 새 화면(.screen--sub)은 숨을 때 display:none 이라 스크롤 자리를 잃고, 상품 상세(data-fresh)는 상품마다 내용이 다르다
  // → 자리를 적어 두었다가, 뒤로 올 때만 되돌린다
  function placeScroll(el, dir) {
    if (!el.classList.contains('screen--sub') && !el.hasAttribute('data-fresh')) return;
    el.scrollTop = dir === 'pop' ? tops[way] || 0 : 0;
  }

  // dir: 'push'(앞으로) | 'pop'(뒤로) | null(애니메이션 없이)
  function show(to, dir) {
    var next = screenOf(to);
    if (!next || to === way) return;
    while (busy) busy(); // 준비를 기다리던 화면이면 바로 켜지고, 움직이던 화면이면 제자리에 놓인다
    closeAll();

    var name = nameOfWay(to);
    var prev = current;
    if (name !== 'home') fullFont(next); // 홈은 자기 글꼴이 따로 있다(css/home.css)
    if (prev) tops[way] = prev.scrollTop;
    current = next;
    way = to;
    // 준비가 안 된 화면은 바로 켜지 않는다(아래 '안 본 화면 준비'). 새 화면은 잴 글자가 거의 없으면 그대로 켜고, 입력 화면은 누른 그 순간에 켜야 키보드가 올라온다
    var whole = dir === 'pop' && tops[to] > 0; // 보던 자리로 돌아가려면 아래쪽까지 있어야 한다
    var early = prev && prev !== next && (unready(next) || closed(next, whole)) && !next.querySelector('[data-autofocus]') && !(next.matches('.screen--sub') && measure(next, performance.now() + 8));
    if (prev !== next && !early) activate(next);
    placeScroll(next, dir);
    // 화면이 보이기 직전에 알린다 → js/flows.js · js/market.js 가 숫자·고른 것을 맞춰 놓는다
    next.dispatchEvent(new CustomEvent('screen:show', { bubbles: true, detail: { name: name, dir: dir, from: nameOf(prev) } }));
    if (next.hasAttribute('data-fresh')) placeScroll(next, dir); // 내용이 다 그려진 뒤라야 그 자리까지 내려간다
    if (prev === next) { focusScreen(next); return; } // 같은 화면에서 상품만 바뀜
    // iPhone 은 누르는 그 순간에 포커스해야 키보드가 올라오므로 전환 애니메이션 전에 미리 준다
    var autofocus = dir && next.querySelector('[data-autofocus]');
    if (autofocus) { try { autofocus.focus({ preventScroll: true }); } catch (e) {} }
    document.title = name === 'home' ? 'Nov' : 'Nov · ' + (next.getAttribute('aria-label') || name);

    if (!early) { move(prev, next, dir); return; }
    var go = busy = function () {
      busy = null;
      activate(next);
      placeScroll(next, dir);
      move(prev, next, dir);
    };
    [next].concat(parts(next)).forEach(function (b) { texts.delete(b); }); // screen:show 에서 글이 바뀌었을 수 있다
    prepare(next, go, whole);
  }

  function refreshVeil(el) {
    if (!el || !document.documentElement.classList.contains('is-ios-app')) return;
    var veil = el.querySelector('.top-veil');
    if (!veil) return;
    veil.style.setProperty('--veil-blur', '8.05px');
    requestAnimationFrame(function () { veil.style.removeProperty('--veil-blur'); });
  }

  // 전환 애니메이션(transform) 중에는 .screen 안의 position:fixed(하단 탭바 · 일일브리핑 버튼)가 iOS Safari 에서 사라졌다 끝난 뒤 뿅 뜬다 → 동안만 현재 뷰포트 자리에 고정해 함께 밀린다
  function pinFixed(el) {
    var pinned = [];
    if (!el) return pinned;
    var viewH = el.clientHeight || window.innerHeight;
    var scrollY = el.scrollTop || 0;
    el.querySelectorAll('.tabs--fixed, .nw-brief').forEach(function (n) {
      var cs = getComputedStyle(n);
      if (cs.position !== 'fixed' || cs.display === 'none') return;
      var bottom = parseFloat(cs.bottom) || 0;
      var h = n.offsetHeight || 60;
      n.style.position = 'absolute';
      n.style.bottom = 'auto';
      n.style.top = (scrollY + viewH - bottom - h) + 'px';
      pinned.push(n);
    });
    return pinned;
  }

  function unpinFixed(list) {
    list.forEach(function (n) {
      n.style.position = '';
      n.style.top = '';
      n.style.bottom = '';
    });
  }

  function move(prev, next, dir) {
    if (!prev || !dir || reduceMotion || !next.animate) {
      if (prev) deactivate(prev);
      if (prev) focusScreen(next); // 첫 진입은 포커스를 옮기지 않는다
      refreshVeil(next);
      resumeRest();
      return;
    }

    var pinned = pinFixed(prev).concat(pinFixed(next));
    var timing = { duration: DURATION, easing: EASE, fill: 'both' };
    var anims;
    if (dir === 'push') {
      prev.style.zIndex = '1';
      next.style.zIndex = '2';
      anims = [
        next.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], timing),
        prev.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-25%)' }], timing)
      ];
    } else {
      prev.style.zIndex = '2';
      next.style.zIndex = '1';
      anims = [
        prev.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], timing),
        next.animate([{ transform: 'translateX(-25%)' }, { transform: 'translateX(0)' }], timing)
      ];
    }

    var done = false;
    gliding = true;
    busy = function () {
      if (done) return;
      done = true;
      gliding = false;
      busy = null;
      anims.forEach(function (a) { a.cancel(); });
      unpinFixed(pinned);
      deactivate(prev);
      next.style.zIndex = '';
      focusScreen(next);
      refreshVeil(next);
      resumeRest();
    };
    anims[0].onfinish = busy;
  }

  /* ── 안 본 화면 준비 ──
     화면을 처음 켤 때 드는 시간은 거의 다 처음 보는 글자의 폭을 재는 일이다(굵기·크기마다 글자 하나하나. Safari 엔진이 특히 느리다). 첫 화면과 함께 재면 첫 그림이 늦고, 켤 때 재면 그때 멈춘다
     → 첫 화면이 뜬 뒤 안 보이는 글상자(.ink)에 글자만 조금씩 재 두고, 다 잰 화면부터 배치한다(is-ready, css/base.css). 그 전에 누르면 처음 보이는 데까지만 나눠 잰 뒤에 켠다
     canvas 로 재면 안 된다: 글꼴이 아직 오는 중이면 화면과 다른 길로 재서 켤 때 또 잰다 */
  var ink = document.createElement('div');
  ink.className = 'ink';
  ink.setAttribute('aria-hidden', 'true');
  var inked = {}; // 굵기·크기마다 이미 잰 글자
  var texts = new Map(); // 화면·덩어리마다 아직 안 본 글
  var fit = new Set(); // 바로 켜도 되는 화면
  var spots = new Map(); // 접어 둔 화면(아래 '글꼴')에서 보던 스크롤 자리
  function unready(el) { return !el.classList.contains('is-seen') && !fit.has(el); }

  // 첫 화면 높이 아래에 있기 쉬운 덩어리. 화면을 켤 때 다 못 쟀으면 닫아 두고(.is-later) 이어서 잰다. 위에서부터 차례로 연다
  var LATER = '.nw-group, .nw-items > li, #dt-panel1 > *';
  // 닫아 둔 덩어리 가운데 먼저 열 것. whole 이 아니면 바로 앞까지가 화면에 다 들어올 때만
  function closed(el, whole) {
    var b = el.querySelector('.is-later'), over = b && b.previousElementSibling;
    if (whole || !b) return b;
    while (over && !over.getClientRects().length) over = over.previousElementSibling; // 거르기로 숨긴 것
    return (over ? over.getBoundingClientRect().bottom : b.parentNode.getBoundingClientRect().top) < innerHeight ? b : null;
  }

  // end 때까지 잰다. 다 쟀으면 true (end 가 0 이면 이미 다 잰 것인지만 본다)
  function measure(el, end) {
    var list = texts.get(el), t;
    fullFont(el.closest('.screen'));
    if (!list) {
      texts.set(el, list = []);
      for (var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); (t = w.nextNode());) {
        if (t.data.trim() && !t.parentElement.closest('[hidden]') && (t.parentElement.closest(LATER) || el) === el) list.push(t); // 안쪽 덩어리의 글은 그 덩어리에서
      }
    }
    if (!ink.isConnected) document.body.appendChild(ink);
    while ((t = list[0])) {
      var cs = t.parentElement && getComputedStyle(t.parentElement);
      var font = cs && cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var seen = inked[font] || (inked[font] = {});
      var fresh = cs ? Array.from(t.data).filter(function (c) { return !seen[c]; }).slice(0, 8) : []; // 글자 하나에 2~4ms 걸린다
      if (!fresh.length) { list.shift(); continue; }
      if (performance.now() >= end) break;
      fresh.forEach(function (c) { seen[c] = true; });
      ink.style.font = font;
      ink.textContent = fresh.join('');
      ink.getBoundingClientRect(); // 여기서 잰다. offsetWidth 로 읽으면 Safari 엔진이 이따금 숨은 화면까지 통째로 배치한다
    }
    return !list.length;
  }
  // end 때까지 재고 배치한다. 켜도 되면(whole 이면 끝까지 다 되면) true
  function lay(el, end, whole) {
    whole = whole || spots.get(el) > 0;
    for (var part, at; ;) {
      part = el.matches('.is-ready, .is-seen') ? closed(el, whole) : el;
      if (!part) return true;
      at = performance.now();
      if (!measure(part, end) || performance.now() > at + 20) return false; // 한참 쟀으면 배치는 다음 번에
      if (part !== el) part.classList.remove('is-later');
      else {
        parts(el).forEach(function (b) { b.classList.toggle('is-later', !measure(b, 0)); });
        el.classList.add('is-ready');
      }
      if (performance.now() > end) return false;
    }
  }
  // 배치한 뒤나 켜기 직전에 알린다 → js/market.js 의 목록이 그제야 높이를 재며 카드를 놓는다
  function tell(el) {
    fit.add(el);
    if (spots.has(el)) { el.scrollTop = spots.get(el); spots.delete(el); }
    el.dispatchEvent(new CustomEvent('screen:ready', { bubbles: true }));
  }
  // 한 번 그린 뒤에. 타이머로 받으면 느린 휴대폰의 Chrome 에서 다음 프레임 뒤로 밀린다
  var after = new MessageChannel(), waits = [];
  after.port1.onmessage = function () { waits.shift()(); };
  function painted(then) { requestAnimationFrame(function () { waits.push(then); after.port2.postMessage(0); }); }
  // 눌러서 기다리는 화면: 프레임마다 0.1초 남짓만 잰다. 오래 걸렸으면 켜기(go)는 다음 프레임에 한다
  function prepare(el, go, whole) {
    if (busy !== go) return; // 그새 다른 화면으로 갔다
    var at = performance.now();
    if (!lay(el, at + 85, whole)) { painted(function () { prepare(el, go, whole); }); return; }
    tell(el);
    if (performance.now() < at + 40) go(); // 금방 끝났다
    else requestAnimationFrame(function () { if (unready(el)) prepare(el, go, whole); else if (busy === go) go(); }); // 그새 글꼴이 와서 접혔으면(fold) 다시 잰다
  }
  var MAIN = ['home', 'news', 'watch', 'ai', 'detail', 'list', 'insider', 'briefing', 'ai-chat']; // 숨어도 배치를 남기는 화면
  function parts(el) { return Array.from(el.querySelectorAll(LATER)); }
  // 아직 못 잰 것 가운데 다음에 잴 것: 화면마다 첫 화면에 들어올 만큼(200자쯤) → 그 나머지
  function unmeasured() {
    var first = [], rest = [];
    MAIN.forEach(function (k) {
      var left = 200;
      first.push(screens[k]);
      parts(screens[k]).forEach(function (b) { (left > 0 ? first : rest).push(b); if (!b.querySelector(LATER)) left -= b.textContent.length; });
    });
    return first.concat(rest).filter(function (b) { return !b.closest('.is-seen') && !(texts.has(b) && !texts.get(b).length); })[0];
  }
  // 한가할 때 조금씩: 보고 있는 화면의 남은 덩어리 → 안 본 화면을 처음 보이는 데까지 → 그 나머지. 글꼴이 오는 중이면 재기만 하고 배치는 하지 않는다
  var going = true;
  function prepareAll() {
    var end = performance.now() + 24, next;
    going = true;
    if (!busy) {
      if (closed(current, true)) lay(current, end, true);
      else if (coming()) {
        if (!(next = unmeasured())) { going = false; return; }
        measure(next, end);
      }
      else if ((next = MAIN.map(function (k) { return screens[k]; }).filter(unready)[0])) { if (lay(next, end)) tell(next); }
      else if ((next = document.querySelector('.is-later'))) lay(next.closest('.screen'), end, true);
      else { going = false; return; }
    }
    setTimeout(prepareAll, busy ? 60 : 0);
  }
  // 다 재기 전에 내리면 거기까지는 바로 연다
  document.addEventListener('scroll', function (e) {
    for (var b; e.target === current && (b = closed(current));) b.classList.remove('is-later');
  }, { capture: true, passive: true });

  /* ── 글꼴 ──
     휴대폰에서는 굵기마다 따로, 늦게 온다(느린 통신에서 1.5~6초, 드문 글자는 칠 때). 기다리지 않고 그때까지 쓰는 글꼴로 재 두고, 하나가 오면 그 굵기만 다시 잰다
     글꼴이 오면 브라우저는 배치한 적 있는 화면을 모두 한꺼번에 다시 배치하고, 그 전에 끼어들 틈이 없다 → 오는 동안에는 안 본 화면을 배치하지 않고, 보고 나온 화면은 접어 둔다. 글자만 재 두었으면 펴는 것은 금방이다 */
  function coming() { return document.fonts.status === 'loading'; }
  // 홈이 아닌 화면과 창을 우리 글꼴로 바꾼다(css/base.css). 처음 부를 때 글꼴 파일을 받기 시작하고(보이는 그림이 다 온 뒤, 그 전에 누르면 누른 그때), 세 굵기가 다 온 뒤에 켠다
  // · 오기 전에 켜 두면 Safari 엔진이 글자마다 안 온 글꼴부터 찾느라 재는 시간이 두 배가 되고, 굵기가 하나 올 때마다 보고 있는 화면을 다시 배치한다. 그동안 보이는 것은 켜나 안 켜나 폰의 글꼴이다
  // · 문서에 한 번에 켜면 화면 115개의 스타일을 모두 다시 계산하느라 멈춘다 → 보이는 것부터, 나머지는 켜거나 잴 때 하나씩
  var asked = false, full = false; // 불렀나 · 다 왔나
  function fullFont(el) {
    if (!asked) {
      asked = true;
      [400, 500, 600].forEach(function (w) { document.fonts.load(w + ' 16px "Nov Sans"').then(watchFonts, watchFonts); });
    }
    if (full && el !== screens.home) el.classList.add('has-font');
  }
  function fold(el) {
    if (MAIN.indexOf(nameOf(el)) < 0 || !el.matches('.is-ready, .is-seen')) return;
    spots.set(el, el.scrollTop);
    el.classList.remove('is-ready', 'is-seen');
    fit.delete(el);
  }
  var fonts = new Map(); // 글꼴 → 왔는지
  function watchFonts() {
    document.fonts.forEach(function (f) {
      var was = fonts.get(f), here = f.status === 'loaded';
      if (was === here) return;
      fonts.set(f, here);
      if (!here) { f.loaded.then(watchFonts, function () {}); return; }
      if (was === undefined) return; // 처음부터 있던 글꼴
      Object.keys(inked).forEach(function (k) { if (k.indexOf(f.weight + ' ') === 0) delete inked[k]; });
      texts.clear();
    });
    if (asked && !full && !coming()) { // 못 받은 굵기가 있어도 더 올 것이 없으면 켠다
      full = true;
      texts.clear();
      document.querySelectorAll('.screen, dialog[open]').forEach(function (el) { if (el.matches('.is-hidden')) fold(el); else fullFont(el); });
    }
    if (coming()) document.querySelectorAll('.screen.is-hidden').forEach(function (s) { if (s !== current) fold(s); });
    if (!going) prepareAll();
  }

  function focusScreen(el) {
    // 입력 화면(AI 대화)은 입력창에 포커스 → 폰 키보드가 올라온다
    // 첫 제목이 안 보이면(접힌 홈) 그 화면 자체에 준다
    var head = el.querySelector('h1, h2');
    var target = el.querySelector('[data-autofocus]') || (head && head.getClientRects().length ? head : el);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
  }

  /* ── 기록 ── */
  function save(how) {
    history[how]({ i: index, s: stack }, '', hashFor(stack[index]));
  }

  function push(to) {
    if (!screenOf(to) || to === way || pending) return;
    index += 1;
    stack = stack.slice(0, index).concat(to);
    save('pushState');
    show(to, 'push');
  }

  // 지금 자리에 바꿔 끼움
  function replace(to, dir) {
    if (!screenOf(to) || pending) return;
    stack = stack.slice(0, index).concat(to);
    save('replaceState');
    show(to, dir === undefined ? 'push' : dir);
  }

  // 기록 n칸을 되감은 뒤(popstate 에서) 이어서 할 일
  var pending = null;
  function rewind(n, then) {
    if (pending) return;
    if (n <= 0) { then(); return; }
    pending = then;
    history.go(-n);
  }

  function unwind(to) {
    if (!screenOf(to)) return;
    var j = seek(to, index - 1);
    if (j >= 0) rewind(index - j, function () { show(stack[index], 'pop'); });
    else replace(to, 'pop');
  }

  // 흐름을 마침: from(첫 화면)까지 되감고 그 자리에 to 를 놓는다
  function finish(to, from) {
    if (!screenOf(to)) return;
    var j = index;
    if (from && from.slice(-1) === '*') {
      var head = from.slice(0, -1);
      while (j > 0 && stack[j - 1].indexOf(head) === 0) j -= 1;
    } else if (from) {
      j = seek(from, index);
      if (j < 0) j = index;
    }
    // 바로 앞이 이미 그 화면이면 거기로 돌아간다 (문의 내역 → 새로 문의하기 → 문의 내역)
    if (j > 0 && stack[j - 1] === to) { rewind(index - j + 1, function () { show(to, 'pop'); }); return; }
    rewind(index - j, function () { replace(to, 'push'); });
  }

  function goBack(to) {
    if (pending) return;
    if (index > 0) { history.back(); return; }
    // 앱 안 기록이 없으면(목록 주소로 바로 들어온 경우) 홈(또는 링크가 적어 둔 화면)으로 바꿔 끼운다
    replace(screenOf(to) ? to : 'home', 'pop');
  }

  // 앱 안 링크(#/...) 가로채기
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    if (a.getAttribute('aria-disabled') === 'true') return;

    var to = wayFromHash(a.getAttribute('href'));
    if (a.hasAttribute('data-back')) { goBack(to); return; }
    if (a.hasAttribute('data-tab')) { goTab(to); return; }
    if (a.hasAttribute('data-replace')) { replace(to); return; }
    if (a.hasAttribute('data-swap')) { replace(to, null); return; }
    if (a.hasAttribute('data-unwind')) { unwind(to); return; }
    push(to);
  });

  // 탭 이동: 지금 탭을 또 누르면 맨 위로. 앱 안 기록이 쌓여 있으면 맨 처음으로 되감은 뒤(popstate 에서) 정리한다
  function goTab(name) {
    if (!screens[name] || pending) return;
    if (screens[name] === current) {
      closeAll();
      current.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      return;
    }
    rewind(index, function () { settleTab(name); });
  }
  function settleTab(name) {
    index = 0;
    stack = ['home'];
    save('replaceState');
    if (name !== 'home') {
      index = 1;
      stack = ['home', name];
      save('pushState');
    }
    show(name, null);
  }

  window.addEventListener('popstate', function (e) {
    var to = wayFromHash(location.hash);
    if (!screenOf(to)) to = 'home';
    var st = e.state;
    if (pending) {
      var then = pending;
      pending = null;
      index = st && typeof st.i === 'number' ? st.i : 0;
      stack = st && st.s ? st.s : [to];
      then();
      return;
    }
    if (!st || typeof st.i !== 'number') {
      // 주소창에서 #/… 를 직접 고친 경우: 새 칸으로 친다
      index += 1;
      stack = stack.slice(0, index).concat(to);
      save('replaceState');
      show(to, 'push');
      return;
    }
    var dir = st.i < index ? 'pop' : 'push';
    index = st.i;
    stack = st.s || [to];
    show(to, dir);
  });

  /* ── 창: 가운데 확인 창(.dlg) · 아래 시트(.sheet) ── */
  function openDialog(id) {
    var d = typeof id === 'string' ? document.getElementById(id) : id;
    if (!d || d.open) return;
    fullFont(d);
    d.classList.remove('is-closing');
    d.style.transform = '';
    d.dispatchEvent(new CustomEvent('dialog:open', { bubbles: true, detail: { id: d.id } }));
    d.showModal();
    d.scrollTop = 0;
    var h = Array.prototype.filter.call(d.querySelectorAll('h2'), function (t) { return t.getClientRects().length; })[0] || d;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    try { h.focus({ preventScroll: true }); } catch (e) {}
  }

  function closeDialog(d, now) {
    if (!d || !d.open) return;
    if (now || reduceMotion) { d.classList.remove('is-closing'); d.close(); return; }
    if (d.classList.contains('is-closing')) return;
    d.classList.add('is-closing');
    setTimeout(function () { d.classList.remove('is-closing'); d.style.removeProperty('--drag'); d.style.transform = ''; if (d.open) d.close(); }, d.classList.contains('sheet') ? 200 : 140);
  }

  function closeAll() {
    document.querySelectorAll('dialog[open]').forEach(function (d) { closeDialog(d, true); });
  }

  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]');
    if (o) { if (!busy) openDialog(o.getAttribute('data-open')); return; }
    var c = e.target.closest('[data-close]');
    if (c) { closeDialog(c.closest('dialog')); return; }
    // 바깥(어두운 곳)을 누르면 닫는다
    if (e.target.tagName === 'DIALOG') {
      var r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog(e.target);
    }
  });

  // 시트는 손잡이를 잡고 끌어내려 닫는다
  document.addEventListener('pointerdown', function (e) {
    var grip = e.target.closest && e.target.closest('.sheet .grip');
    if (!grip || e.button) return;
    var sheet = grip.closest('.sheet');
    var from = e.clientY, last = from, at = e.timeStamp, speed = 0;
    grip.setPointerCapture(e.pointerId);
    function move(ev) {
      var dy = Math.max(0, ev.clientY - from);
      speed = (ev.clientY - last) / Math.max(1, ev.timeStamp - at);
      last = ev.clientY; at = ev.timeStamp;
      sheet.style.transform = 'translateY(' + dy + 'px)';
    }
    function up(ev) {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      var dy = Math.max(0, ev.clientY - from);
      if (ev.type === 'pointerup' && (dy > 96 || (dy > 24 && speed > 0.5))) {
        sheet.style.setProperty('--drag', dy + 'px');
        closeDialog(sheet);
        return;
      }
      sheet.style.transform = '';
      if (dy && sheet.animate && !reduceMotion) sheet.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 180, easing: EASE });
    }
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  });

  /* ── 다른 파일이 쓰는 것 ── */
  window.Nov = {
    go: push,
    back: goBack,
    tab: goTab,
    replace: replace,
    unwind: unwind,
    finish: finish,
    open: openDialog,
    close: closeDialog,
    closeAll: closeAll,
    current: function () { return nameOf(current); },
    item: function () { return (way.match(/[?&]p=([\w-]+)/) || [])[1] || ''; }, // 지금 화면이 보여 주는 상품
    stack: function () { return stack.slice(0, index + 1).map(nameOfWay); },
    moving: function () { return !!(busy || pending); }
  };

  // 첫 화면. 새로고침이면 쌓여 있던 기록을 이어 쓴다
  var start = wayFromHash(location.hash);
  if (!screenOf(start)) start = 'home';
  var old = history.state;
  if (old && old.s && old.s[old.i] === start) { index = old.i; stack = old.s; } else { index = 0; stack = [start]; }
  save('replaceState');
  Object.keys(screens).forEach(function (k) { if (k !== nameOfWay(start)) deactivate(screens[k]); });
  show(start, null);
  // 상품 상세를 바로 열었으면 js/market.js 가 그 상품으로 그릴 때까지 가려 둔다(기준 상품이 잠깐 비치지 않게)
  if (window.Nov.item() && current.querySelector('.detail')) current.querySelector('.detail').style.visibility = 'hidden';

  // 그림은 모두 보일 때 받는다(loading=lazy, app/read-page.ts 가 붙인다) → 첫 화면이 다 뜬 뒤 나머지를 여섯 장씩 이어서 받아 두면 넘길 때 비지 않는다.
  // 보고 있는 화면의 것부터 받는다. 새 Image 로 따로 받지 않고 그림 자신에게서 lazy 를 떼는 까닭: 배포본의 그림은 쓸 때마다 서버에 다시 묻는 파일이라, 제자리에 받아 두어야 보일 때 기다리지 않는다
  var LAZY = 'img[loading="lazy"]';
  var room = 6; // 한꺼번에 받는 수
  // 화면이 움직이는 동안에는 새로 부르지 않는다(그림이 한꺼번에 오면 푸느라 멈칫한다). 켜기를 기다리는 동안에는 곧 켜질 화면의 것만 부른다
  var gliding = false, held = false; // 움직이는 중인가 · 그래서 미뤘나
  function resumeRest() {
    if (held) { held = false; setTimeout(fetchRest, 0); }
  }
  function fetchRest() {
    var im;
    while ((!gliding || room === Infinity) && room > 0 && (im = current.querySelector(LAZY) || !busy && document.querySelector(LAZY))) {
      im.removeAttribute('loading');
      if (im.complete) continue;
      room -= 1;
      whenDone(im, function () { room += 1; fetchRest(); });
    }
    if (busy) held = true;
    else if (room > 0) room = Infinity; // 다 불렀다. 이 뒤로 새로 그리는 것은 기다리지 않고 바로
  }
  function whenDone(im, then) {
    function done() { im.removeEventListener('load', done); im.removeEventListener('error', done); then(); }
    im.addEventListener('load', done);
    im.addEventListener('error', done);
  }
  // 지금 보이는 그림이 다 온 뒤에. 화면을 옮기는 중이면 다 옮긴 뒤에 본다: 아직 못 잰 화면에서 그림 자리를 물으면 그 화면을 한 번에 배치하느라 몇 초 멈춘다
  function afterSeen(then) {
    if (busy) { setTimeout(function () { afterSeen(then); }, 60); return; }
    var left = 1;
    function one() { left -= 1; if (!left) then(); }
    current.querySelectorAll('img').forEach(function (im) {
      var b = im.getBoundingClientRect();
      if (im.complete || !b.width || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) return;
      left += 1;
      whenDone(im, one);
    });
    one();
  }
  function startRest() {
    fetchRest();
    // 상품 상세나 지수 차트처럼 js 가 나중에 다시 그린 그림도 받아 둔다
    new MutationObserver(function (list) {
      if (list.some(function (m) { return Array.prototype.some.call(m.addedNodes, function (n) { return n.nodeType === 1; }); })) fetchRest();
    }).observe(document.body, { childList: true, subtree: true });
  }
  watchFonts();
  ['loading', 'loadingdone'].forEach(function (k) { document.fonts.addEventListener(k, watchFonts); });
  requestAnimationFrame(function () { setTimeout(function () { afterSeen(function () { fullFont(current); prepareAll(); }); }, 0); }); // 한 번 그린 뒤에
  if (document.readyState === 'complete') afterSeen(startRest); else window.addEventListener('load', function () { afterSeen(startRest); });
})();
