// Nov · 104 일일브리핑: 카드를 옆으로 밀면 다음 소식이 나온다 (1위 ~ 10위)
//
//   왼쪽으로 밀면 위 카드가 기울며 빠지고 다음 카드가 드러난다. 오른쪽으로 밀면 앞 카드가 왼쪽에서 되돌아와 덮는다
//   #/briefing?n=4  그 소식을 맨 위에 놓고 연다(뉴스 목록에서 들어올 때). 없으면 1위부터
//   카드는 index.html 에 모두 있고, 지금 카드와 넘기는 동안의 옆 카드만 켠다(나머지는 hidden)
(function () {
  'use strict';

  var page = document.querySelector('.screen[data-screen="briefing"]');
  var stack = page.querySelector('.br-stack');
  var cards = all('.br-card', stack), dots = all('.br-dot', page), turns = all('[data-br]', stack);
  var days = page.querySelector('.br-days'), said = stack.querySelector('[role="status"]');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var LAST = cards.length - 1;
  var GLIDE = 280;   // 손을 뗀 뒤 움직이는 시간(css/briefing.css 의 0.28s)
  var EDGE = 20;     // 화면 왼쪽 끝에서 시작한 손짓은 iPhone 의 '뒤로' 몫
  var now = 0;
  var side = 0;      // 곁에 꺼내 놓은 카드: 1 다음 · -1 앞 · 0 없음
  var drag = null;   // 누르고 있는 동안
  var finish = null; // 움직이는 중이면, 바로 제자리에 놓는 함수
  var hinted = false, hintTimer = 0;

  function all(sel, root) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }

  /* ── 놓기 ── */
  // 넘길 때 드러나는 카드와 그 위에서 움직이는 카드를 정한다
  function lay(dir) {
    if (side === dir) return;
    clear();
    if (!cards[now + dir] || !dir) return;
    side = dir;
    var next = cards[now + dir];
    next.hidden = false;
    next.classList.add('is-side');
    (dir > 0 ? cards[now] : next).classList.add('is-top');
    (dir > 0 ? next : cards[now]).classList.add('is-below');
  }
  function clear() {
    side = 0;
    stack.classList.remove('is-gliding');
    cards.forEach(function (c, i) {
      c.hidden = i !== now;
      c.classList.remove('is-side', 'is-top', 'is-below');
      c.removeAttribute('style');
    });
  }
  // p: 0(그대로) ~ 1(다 넘어감)
  function place(p) {
    var w = stack.offsetWidth, far = w + 60;
    var out = side > 0 ? p : 1 - p; // 위 카드가 왼쪽으로 빠져 있는 정도
    var x = side > 0 && p < 1 ? -p * w : -out * far;
    var top = stack.querySelector('.is-top'), below = stack.querySelector('.is-below');
    top.style.transform = 'translateX(' + x + 'px) rotate(' + -Math.min(out * 11.4, 8) + 'deg)';
    top.style.setProperty('--lift', Math.min(out * 2.5, 1));
    below.style.setProperty('--shade', 1 - out);
  }

  /* ── 고른 카드로 맞추기 ── */
  function draw() {
    clear();
    days.style.setProperty('--at', now);
    days.setAttribute('aria-label', '소식 ' + cards.length + '개 중 ' + (now + 1) + '번째');
    dots.forEach(function (d, i) { d.classList.toggle('is-past', i < now); d.classList.toggle('is-now', i === now); });
    stack.setAttribute('data-left', Math.min(LAST - now, 3));
    turns.forEach(function (b) { b.disabled = !cards[now + Number(b.getAttribute('data-br'))]; });
    // 옆 카드 그림은 미리 받아 둔다
    [now - 1, now, now + 1].forEach(function (i) { if (cards[i]) all('img', cards[i]).forEach(function (im) { im.loading = 'eager'; }); });
  }
  function turnTo(i) {
    var before = stack.offsetHeight;
    now = i;
    draw();
    said.textContent = cards[now].querySelector('.br-rank').textContent + ', ' + cards[now].querySelector('.br-news-title').innerText.replace(/\s+/g, ' ');
    var after = stack.offsetHeight;
    if (before !== after && !calm.matches && cards[now].animate) {
      cards[now].animate([{ height: before + 'px', overflow: 'clip' }, { height: after + 'px', overflow: 'clip' }], { duration: 200, easing: 'ease-out' });
    }
  }
  // 아래까지 읽다가 넘기면 새 카드의 처음부터 보이게
  function toTop() {
    var y = stack.getBoundingClientRect().top - page.getBoundingClientRect().top;
    var bar = page.querySelector('.br-gnb').offsetHeight;
    if (y < bar) page.scrollTo({ top: page.scrollTop + y - bar - 12, behavior: calm.matches ? 'auto' : 'smooth' });
  }

  /* ── 움직이기 ── */
  function glide(go) {
    var to = now + side;
    if (go) toTop();
    if (calm.matches) { if (go) turnTo(to); else clear(); return; }
    void stack.offsetWidth; // 지금 자리를 먼저 그려 두어야 거기서부터 움직인다
    stack.classList.add('is-gliding');
    if (side) place(go ? 1 : 0); else cards[now].style.transform = 'none';
    var timer = setTimeout(function () { finish(); }, GLIDE);
    finish = function () {
      clearTimeout(timer);
      finish = null;
      if (go) turnTo(to); else clear();
    };
  }
  function step(dir) {
    quiet();
    if (!cards[now + dir]) return;
    lay(dir);
    place(0);
    glide(true);
  }

  /* ── 손짓 ── */
  stack.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary || e.button > 0) return;
    if (e.pointerType !== 'mouse' && e.clientX - page.getBoundingClientRect().left < EDGE) return;
    quiet();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, live: false, dx: 0, path: [[e.timeStamp, e.clientX]] };
  });
  stack.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.path.push([e.timeStamp, e.clientX]);
    if (!drag.live) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dy) >= Math.abs(dx)) { drag = null; return; } // 위아래로 읽는 중
      drag.live = true;
      drag.x = e.clientX;
      stack.setPointerCapture(drag.id);
      stack.classList.add('is-dragging');
      window.getSelection().removeAllRanges();
      return;
    }
    drag.dx = dx;
    lay(dx < 0 ? 1 : dx > 0 ? -1 : 0);
    if (side) place(Math.min(Math.abs(dx) / stack.offsetWidth, 1));
    else cards[now].style.transform = 'translateX(' + dx * 0.22 + 'px)'; // 처음과 끝에서는 조금만 끌려온다
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.live) return;
    stack.classList.remove('is-dragging');
    // 마지막 0.1초의 빠르기(px/ms). 멈췄다가 뗀 것은 튕긴 것이 아니다
    var last = d.path[d.path.length - 1];
    var from = d.path.filter(function (p) { return p[0] >= last[0] - 100; })[0];
    var v = e.timeStamp - last[0] > 80 ? 0 : (last[1] - from[1]) / Math.max(last[0] - from[0], 1);
    var far = Math.abs(d.dx) > stack.offsetWidth * 0.28;
    var flick = Math.abs(v) > 0.3 && v * d.dx > 0 && Math.abs(d.dx) > 16;
    var back = Math.abs(v) > 0.3 && v * d.dx < 0; // 밀다가 되돌리며 뗐다
    glide(e.type === 'pointerup' && side !== 0 && (flick || far && !back));
  }
  stack.addEventListener('pointerup', release);
  stack.addEventListener('pointercancel', release);
  stack.addEventListener('dragstart', function (e) { e.preventDefault(); }); // 마우스로 밀 때 그림이 끌려 나오지 않게

  stack.addEventListener('keydown', function (e) {
    var dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!dir || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    step(dir);
  });
  turns.forEach(function (b) { b.addEventListener('click', function () { step(Number(b.getAttribute('data-br'))); }); });

  /* ── 처음 한 번: 카드가 살짝 밀렸다 돌아와 넘길 수 있음을 알린다 ── */
  function hint() {
    if (drag || finish || calm.matches || !cards[now + 1] || !stack.animate || page.classList.contains('is-hidden')) return;
    if (stack.getBoundingClientRect().top > window.innerHeight - 160) return;
    hinted = true;
    lay(1);
    place(0);
    var a = cards[now].animate([{ transform: 'none' }, { transform: 'translateX(-40px) rotate(-1.4deg)', offset: 0.45 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
    finish = function () { finish = null; a.onfinish = null; a.cancel(); clear(); };
    a.onfinish = finish;
  }
  // 하던 움직임을 멈추고 제자리에
  function quiet() {
    clearTimeout(hintTimer);
    if (finish) finish();
  }

  function enter(dir) {
    quiet();
    drag = null;
    if (dir !== 'pop') {
      var n = Number((location.hash.match(/[?&]n=(\d+)/) || [])[1]) || 1;
      now = Math.min(Math.max(n, 1), LAST + 1) - 1;
      said.textContent = '';
      draw();
    }
    if (!hinted) hintTimer = setTimeout(hint, 1000);
  }
  document.addEventListener('screen:show', function (e) { if (e.detail.name === 'briefing') enter(e.detail.dir); else quiet(); });
  new ResizeObserver(function () { if (stack.offsetHeight) stack.style.setProperty('--lean', Math.min(580 / stack.offsetHeight, 1)); }).observe(stack);
  if (window.Nov.current() === 'briefing') enter(null);
})();
