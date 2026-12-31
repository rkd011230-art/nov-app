// Nov · 값이 이어지는 버튼이 하는 일: 관심 상품 · 설문 · 주문 · 포인트 투자 · 송금 · 인증 · 계좌 연결 · 문의 · 내 정보 · 파일
// 서버가 없는 시연용이라 값은 모두 이 파일 안에만 있다 → 새로고침하면 처음 값으로 돌아간다
//
//   data-act="이름" data-v="값"   누르면 ACT[이름](값, 누른 것)
//   data-bind="키"               bind('키', 글) 이 같은 키를 쓰는 곳을 모두 바꾼다
//   data-need="키"               need('키', 될 때) 가 버튼을 켜고 끈다
//   data-fav="상표 이름"          하트. 이름이 같으면 어느 화면에 있든 같은 상품이다
//   ENTER[화면 이름](dir, from)    그 화면이 보이기 직전에 할 일
// 고르기·숫자판 같은 부품은 js/common.js 가 알려 주고(pick · step · key), 화면 이동은 js/app.js(window.Nov)가 맡는다
// 상품 자료는 js/products.js(NovData), 상품 목록 · 상세 · 차트 기간은 js/market.js 가 맡는다
(function () {
  'use strict';

  var ACT = {};
  var ENTER = {};
  var D = window.NovData;

  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function one(sel, root) { return (root || document).querySelector(sel); }
  function screen(name) { return one('.screen[data-screen="' + name + '"]'); }
  function num(n) { return n.toLocaleString('ko-KR'); }
  function won(n) { return num(n) + '원'; }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function checked(el) { return el.getAttribute('aria-checked') === 'true'; }

  // 줄바꿈(\n)은 <br> 로
  function write(el, text) {
    var lines = String(text).split('\n');
    if (lines.length === 1 && !el.children.length) { if (el.textContent !== lines[0]) el.textContent = lines[0]; return; }
    el.textContent = '';
    lines.forEach(function (line, i) {
      if (i) el.appendChild(document.createElement('br'));
      el.appendChild(document.createTextNode(line));
    });
  }
  // 화면에 적힌 글을 한 줄로 읽는다 (<br> 은 빈칸)
  function read(el) {
    return Array.prototype.map.call(el.childNodes, function (n) {
      return n.nodeName === 'BR' ? ' ' : n.childNodes.length ? read(n) : n.textContent;
    }).join('').replace(/\s+/g, ' ').trim();
  }
  function bind(key, text) { all('[data-bind="' + key + '"]').forEach(function (el) { write(el, text); }); }
  function bar(key, width) { all('[data-bar="' + key + '"]').forEach(function (el) { el.style.width = width; }); }
  function need(key, ok) {
    all('[data-need="' + key + '"]').forEach(function (b) {
      if (b.tagName === 'A') b.setAttribute('aria-disabled', String(!ok)); else b.disabled = !ok;
    });
  }
  // 켜면 a 모양, 끄면 b 모양
  function look(el, on, a, b) {
    a.split(' ').forEach(function (c) { el.classList.toggle(c, on); });
    b.split(' ').forEach(function (c) { el.classList.toggle(c, !on); });
  }
  function bottom() {
    var s = one('.screen:not(.is-hidden)');
    s.scrollTo({ top: s.scrollHeight, behavior: 'smooth' });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled || window.Nov.moving()) return;
    var run = ACT[b.getAttribute('data-act')];
    if (run) run(b.getAttribute('data-v'), b);
  });
  function enter(name, dir, from) { if (ENTER[name]) ENTER[name](dir, from); }
  document.addEventListener('screen:show', function (e) { hideToast(); enter(e.detail.name, e.detail.dir, e.detail.from); });

  /* ── 토스트: 한 일을 잠깐 알려 준다(Figma Controls v1 Toast). 되돌릴 수 있는 일은 오른쪽에 행동을 하나 둔다 ── */
  var toastEl = one('.toast'), toastTimer = 0, toastRun = null;
  function toast(text, action, run) {
    // 탭바·아래 버튼 줄이 있으면 그 위 12 에 놓는다. 없으면 화면 아래 32(css/sub.css)
    var tops = all('.tabs--fixed, .foot:not(.foot--end) > *, .dock > *, .dt-buy > *', one('.screen:not(.is-hidden)'))
      .filter(function (el) { return el.getClientRects().length; })
      .map(function (el) { return el.getBoundingClientRect().top; })
      .filter(function (y) { return y > innerHeight / 2; });
    if (tops.length) toastEl.style.setProperty('--at', Math.round(innerHeight - Math.min.apply(null, tops) + 12) + 'px');
    else toastEl.style.removeProperty('--at');
    var b = one('button', toastEl);
    one('span', toastEl).textContent = text;
    b.textContent = action || '';
    b.hidden = !action;
    toastRun = run || null;
    toastEl.classList.add('has-font', 'is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, action ? 5000 : 3000); // 되돌릴 수 있을 때는 조금 더 오래
  }
  function hideToast() {
    clearTimeout(toastTimer);
    toastEl.classList.remove('is-on');
    toastRun = null;
  }
  one('button', toastEl).addEventListener('click', function () { var run = toastRun; hideToast(); if (run) run(); });

  /* ── 관심 상품: 모든 하트 · 관심 화면의 목록 · 홈의 관심목록이 FAVS 하나를 보고 그려진다 ── */
  // 처음 값은 관심 화면(index.html 의 data-item 줄)에서 읽는다. 하트로 새로 넣는 상품은 누른 카드에 적힌 값을 옮긴다
  var FAVS = [];     // 상품 이름(data-fav 와 같은 말). 앞이 맨 위
  var FAV_ROW = {};  // 관심 화면에 놓는 줄
  var FAV_CARD = {}; // 홈에 놓는 카드. 위 셋만 보인다
  var favList = one('.wt-list'), favHome = one('.watch-list');
  var favRow0 = favList.firstElementChild.cloneNode(true), favCard0 = favHome.firstElementChild.cloneNode(true);
  // 상표 그림: 줄에 놓는 동그라미(보통 · 이름에 S&P500 이 있을 때), 홈 카드에 놓는 글자와 그 크기
  var BRAND = {
    CoRE: { dot: 'news/logo-c.svg', sp: 'watch/logo-1.svg', word: 'icons/logo-core.svg', w: 49, h: 14.2197 },
    NOVA: { dot: 'news/logo-n.svg', sp: 'watch/logo-3.svg', word: 'icons/logo-nova.svg', w: 54.0002, h: 13.0273 },
    EQUIS: { dot: 'news/logo-e.svg', sp: 'watch/logo-4.svg', word: 'icons/logo-equis.svg', w: 56.5641, h: 14.2179 },
    METU: { dot: 'news/logo-m.svg', word: 'news/logo-m.svg', w: 16, h: 16 } // 글자 로고가 없어 홈 카드에도 동그라미를 쓴다
  };

  function copyChips(from, to) {
    to.textContent = '';
    all('.chip-row > .chip', from).forEach(function (c) {
      c = c.cloneNode(true);
      c.classList.remove('chip--17');
      to.appendChild(c);
    });
  }
  // 상품 카드(box)에 적힌 값으로 관심 화면의 줄을 만든다. 카드가 없는 상세 화면에서는 상품 자료를 쓴다. '(합성)' 은 처음부터 있던 줄처럼 뺀다.
  // 다만 빼면 이름이 같아지는 다른 상품이 상품 자료에 있으면('EQUIS 미국S&P500 배당귀족커버드콜') 살려 적는다
  function favRow(key, box) {
    var li = favRow0.cloneNode(true);
    var p = D.byName(key);
    var name = key.replace('(합성)', '');
    if (name !== key && D.byName(name)) name = key;
    var brand = BRAND[key.split(' ')[0]];
    var worded = brand.sp && name.indexOf('S&P500') >= 0; // 그림 안에 상표 이름이 적혀 있다 → 글에서는 뺀다
    var logo = one('img', li), change = box && one('.product-change, .pick-info > .t-12m', box), to = one('.wt-chg', li);
    li.setAttribute('data-item', key);
    logo.src = 'assets/' + (worded ? brand.sp : brand.dot);
    one('.wt-name', li).textContent = worded ? name.slice(name.indexOf(' ') + 1) : name;
    one('.product-link', li).setAttribute('href', D.link(p));
    if (box) copyChips(box, one('.chip-row', li));
    else one('.chip-row', li).innerHTML = p.tags.map(function (t) { return '<span class="chip t-11s">' + t.replace('&', '&amp;') + '</span>'; }).join('');
    to.textContent = box ? change.textContent : D.change(p);
    look(to, box ? change.classList.contains('is-down') : p.p[1] < 0, 'is-down', 'is-up');
    one('.wt-price', li).textContent = box ? one('.product-price, .pick-price', box).textContent : won(p.p[0]);
    return li;
  }
  // 관심 화면의 줄로 홈 카드를 만든다
  function favCard(key, row) {
    var li = favCard0.cloneNode(true);
    var word = key.split(' ')[0], brand = BRAND[word];
    var logo = one('.logo-box img', li), change = one('.wt-chg', row), to = one('.watch-price .t-13m', li);
    var down = change.classList.contains('is-down');
    logo.parentNode.className = 'logo-box logo-box--' + word.toLowerCase();
    logo.src = 'assets/' + brand.word;
    logo.setAttribute('width', brand.w);
    logo.setAttribute('height', brand.h);
    logo.alt = word;
    one('.product-link', li).textContent = one('.wt-name', row).textContent.replace(word + ' ', '');
    one('.product-link', li).setAttribute('href', one('.product-link', row).getAttribute('href'));
    copyChips(row, one('.chip-row', li));
    to.textContent = (down ? '-' : '+') + change.textContent.match(/[\d.]+%/)[0];
    look(to, down, 'is-down', 'is-up');
    one('.watch-price .t-20s', li).textContent = one('.wt-price', row).textContent;
    one('[data-fav]', li).setAttribute('data-fav', key);
    return li;
  }
  function addFav(key, row) {
    FAV_ROW[key] = row;
    FAV_CARD[key] = favCard(key, row);
  }
  function drawFavs() {
    favList.textContent = '';
    favHome.textContent = '';
    FAVS.forEach(function (key, k) {
      favList.appendChild(FAV_ROW[key]);
      if (k < 3) favHome.appendChild(FAV_CARD[key]);
    });
    favList.hidden = favHome.hidden = !FAVS.length;
    all('[data-fav-none]').forEach(function (p) { p.hidden = FAVS.length > 0; });
    [document].concat(all('template').map(function (t) { return t.content; })).forEach(function (root) {
      all('[data-fav]', root).forEach(function (b) {
        var on = FAVS.indexOf(b.getAttribute('data-fav')) >= 0;
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', on ? '관심 해제' : '관심 등록');
      });
    });
  }
  function favsChanged(added) { document.dispatchEvent(new CustomEvent('favs', { detail: { added: added || '' } })); }
  all('[data-item]', favList).forEach(function (row) {
    FAVS.push(row.getAttribute('data-item'));
    addFav(row.getAttribute('data-item'), row);
  });
  drawFavs();
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fav]');
    if (!b) return;
    var key = b.getAttribute('data-fav');
    var box = b.closest('.product, .pick-card');
    var at = FAVS.indexOf(key);
    var place = all('[data-fav]', favHome).indexOf(b);
    if (at >= 0) {
      FAVS.splice(at, 1);
      // 잘못 눌러 뺀 것은 바로 되돌릴 수 있다(2026-12-30). 전에는 묻지도 알리지도 않고 사라졌다
      toast('관심에서 뺐어요', '되돌리기', function () {
        if (FAVS.indexOf(key) >= 0) return;
        FAVS.splice(Math.min(at, FAVS.length), 0, key);
        drawFavs();
        favsChanged(key);
      });
    } else {
      hideToast();
      // 한 번 있던 줄은 그대로 돌아온다(카드로 다시 만들면 '미국나스닥100…' 앞에 NOVA 가 붙어 360 에서 등락과 겹쳤다)
      if (!FAV_ROW[key]) addFav(key, favRow(key, box));
      FAVS.unshift(key);
    }
    drawFavs();
    favsChanged(at < 0 && key);
    // 홈 카드의 하트를 끄면 그 카드가 사라진다 → 그 자리에 온 하트로 포커스를 옮긴다
    if (place >= 0) (all('[data-fav]', favHome)[place] || one('.section-title a')).focus({ preventScroll: true });
  });

  /* ── 노브 인증서: 없으면 주문·송금·투자·연결을 할 수 없다 ── */
  var CERT = { has: true, from: '2026. 3. 2', to: '2029. 3. 1' };

  function drawCert() {
    all('[data-cert]').forEach(function (part) { part.hidden = (part.getAttribute('data-cert') === 'has') !== CERT.has; });
    bind('ct-from', CERT.from);
    bind('ct-to', CERT.to);
    bind('cr-desc', CERT.has ? '새로 받으면 지금 인증서는 없어져요.' : '본인 확인을 하고 새로 받아요.');
    bind('cr-now', CERT.has ? '오늘 없어져요' : '없어요');
  }
  // 돈이 움직이는 일 · 설문 답 확정 · 계좌 연결은 모두 확인 화면(#/verify)에서 간편 비밀번호나 Face ID 로 확인한 뒤에 한다(2026-12-30).
  // 전에는 인증서만 있으면 바로 끝나서 인증서 관리의 '주문·송금할 때 얼굴로 확인해요' 와 달랐고, 송금은 두 번 누르면 나갔다
  // what = { art 그림, t 무엇을 확인하는지, d 얼마·어디, pin 비밀번호로만 }. 계좌 연결은 화면의 링크로 들어와 ASK 가 비어 있다
  var ASK = null;
  function certified(what, run) {
    if (!CERT.has) { window.Nov.go('cert'); return; }
    what.run = run;
    ASK = what;
    window.Nov.go('verify');
  }
  function certOn(key) { var b = one('[data-cert-opt="' + key + '"]'); return !b || checked(b); } // 인증서 관리의 스위치: face · big
  function newCert() { CERT = { has: true, from: '2026. 4. 20', to: '2029. 4. 19' }; drawCert(); }

  ACT['cert-off'] = function () {
    CERT.has = false;
    drawCert();
    window.Nov.closeAll();
    screen('cert').scrollTop = 0;
  };
  // 계좌 연결은 인증서로 확인하는 화면(#/verify)부터 막는다
  document.addEventListener('click', function (e) {
    if (CERT.has || !e.target.closest || !e.target.closest('a[href="#/verify"]')) return;
    e.preventDefault();
    e.stopPropagation();
    window.Nov.go('cert');
  }, true);

  /* ── 투자 성향 설문 ── */
  var LAST = 20;
  var Q = {
    answered: {},  // 답한 문항. 처음에는 1~10번까지 답해 둔 상태
    kept: null,    // 인증서로 확인한 답 (확인서·통계에 쓰임)
    left: 2,       // 오늘 다시 할 수 있는 횟수 (하루 3번)
    fix: null      // '고치기' 로 들어온 묶음 [처음, 끝]
  };
  for (var i = 1; i <= 10; i++) Q.answered[i] = true;

  var TERM = [
    { t: '1년 안에', end: '', s: '1년 안', left: 0, width: 21 },
    { t: '1년에서 3년', end: ' 사이', s: '1~3년', left: 21, width: 29 },
    { t: '3년에서 5년', end: ' 사이', s: '3~5년', left: 50, width: 29 },
    { t: '5년 넘게', end: '', s: '5년 넘게', left: 79, width: 21 }
  ];
  var WAVE = [1000, 3000, 5000, 10000];
  var WAVE_H = [10, 20, 30, 44];

  function options(n) { return all('[role="radio"], [role="checkbox"]', screen('survey-' + n)); }
  function manwon(m) { return m ? m + '만원' : '0원'; }
  function income() { return Number(one('[data-q1]').value); }
  function living() { return Number(one('[data-split] input').value); }
  function termNow() { return all('button', one('[data-q8]')).findIndex(function (b) { return b.getAttribute('aria-pressed') === 'true'; }); }

  // 문항마다 고른 것: v = 통계에 쓰는 값(번호·금액), t = 확인 화면에 적는 글
  var ANSWER = {
    1: function () { var m = income(); return { v: m, t: m === 300 ? '300만원 넘게' : manwon(m) }; },
    3: function () { var m = income() - living(); return { v: m, t: m ? '한 달 ' + manwon(m) : '지금은 없어요' }; },
    8: function () { var k = termNow(); return { v: k, t: TERM[k].t + TERM[k].end }; },
    13: function () { return radio(13, function (o) { return all('.range-num em', o).map(read).join('~'); }); },
    14: function () { var k = Number(one('[data-q14]').value); return { v: k, t: '±' + won(WAVE[k]) }; },
    16: function () {
      var names = [], first = -1;
      options(16).forEach(function (o, k) { if (checked(o)) { names.push(read(o)); if (first < 0) first = k; } });
      return { v: { first: first, name: names[0], n: names.length }, t: names.slice(0, 3).join('·') + (names.length > 3 ? ' 외 ' + (names.length - 3) + '개' : '') };
    },
    18: function () {
      var know = all('.seg', screen('survey-18')).filter(function (s) { return s.lastElementChild.getAttribute('aria-pressed') === 'true'; }).length;
      return { v: know, t: know ? '4개 중 ' + know + '개를 알아요' : '아직 잘 몰라요' };
    },
    20: function () { return radio(20, function (o) { return read(o).replace(/^네, /, ''); }); }
  };
  function radio(n, text) {
    var list = options(n);
    var k = list.findIndex(checked);
    return { v: k, t: text(list[k]) };
  }
  function answers() {
    var out = {};
    for (var n = 1; n <= LAST; n++) {
      out[n] = ANSWER[n] ? ANSWER[n]() : radio(n, function (o) { return read(one('.opt-t, .t-16s', o)).replace('~ ', '~'); });
    }
    return out;
  }
  function fillAnswers(attr, list) {
    all('[' + attr + ']').forEach(function (el) { write(el, list[el.getAttribute(attr)].t); });
  }

  // 1번: 한 달에 들어오는 돈 → 3번의 막대도 같은 비율로 맞춘다
  function drawIncome() {
    var input = one('[data-q1]');
    var a = ANSWER[1]();
    bind('q1', a.t);
    input.setAttribute('aria-valuetext', a.t);
    input.parentNode.style.setProperty('--v', (a.v / 3).toFixed(1) + '%');
    var life = one('[data-split] input');
    var share = Number(life.max) ? life.value / life.max : 0.57;
    life.max = a.v;
    life.value = Math.round(a.v * share);
    drawSplit();
  }
  // 3번: 생활에 쓰는 돈 ↔ 투자에 쓸 돈
  function drawSplit() {
    var input = one('[data-split] input');
    var sum = income(), life = living(), rest = sum - life;
    var p = sum ? life / sum * 100 : 50;
    one('[data-split]').style.setProperty('--p', p.toFixed(1) + '%');
    bind('q3-of', '한 달 ' + manwon(sum) + ' 가운데');
    bind('q3', manwon(rest));
    bind('q3-life', p < 28 ? '' : '생활 ' + manwon(life)); // 좁으면 글자를 숨긴다
    bind('q3-inv', p > 72 ? '' : '투자 ' + manwon(rest));
    input.setAttribute('aria-valuetext', '투자에 ' + manwon(rest));
  }
  // 8번: 언제쯤 쓸 돈인지
  function drawTerm() {
    var k = termNow();
    bind('q8', TERM[k].t);
    bind('q8-end', TERM[k].end);
    var on = one('.years-on');
    on.style.left = TERM[k].left + '%';
    on.style.width = TERM[k].width + '%';
    all('.years-dot', one('[data-years]')).forEach(function (d, j) { d.classList.toggle('is-on', j === k || j === k + 1); });
    all('span', one('[data-years-t]')).forEach(function (s, j) { look(s, j === k || j === k + 1, 't-12s c-title', 't-12m c-sub'); });
  }
  // 14번: 하루 출렁임
  function drawWave() {
    var input = one('[data-q14]');
    var k = Number(input.value);
    bind('q14', '±' + won(WAVE[k]));
    bind('q14-up', '+' + won(WAVE[k]));
    bind('q14-dn', '-' + won(WAVE[k]));
    input.setAttribute('aria-valuetext', '±' + won(WAVE[k]));
    input.parentNode.style.setProperty('--v', (k * 100 / 3).toFixed(1) + '%');
    all('i', input.parentNode).forEach(function (d, j) { d.classList.toggle('is-on', j <= k); });
    one('[data-wave]').style.setProperty('--h', WAVE_H[k]);
    all('span', one('[data-wave-t]')).forEach(function (s, j) { look(s, j === k, 't-12s c-title', 't-12m c-sub'); });
  }
  // 16번: 하나는 골라야 넘어간다
  function drawFields() {
    var n = options(16).filter(checked).length;
    bind('q16', n ? n + '개 골랐어요' : '하나 이상 골라 주세요');
    one('[data-act="q-next"]', screen('survey-16')).disabled = !n;
  }

  ACT['q1-add'] = function (v) {
    one('[data-q1]').value = Math.min(300, income() + Number(v));
    drawIncome();
  };
  ACT['q-next'] = function (v, el) {
    var n = Number(el.closest('[data-q]').getAttribute('data-q'));
    Q.answered[n] = true;
    if (Q.fix && n >= Q.fix[1]) window.Nov.unwind('survey-review');
    else window.Nov.go(n === LAST ? 'survey-review' : 'survey-' + (n + 1));
  };
  ACT['q-prev'] = function (v, el) {
    var n = Number(el.closest('[data-q]').getAttribute('data-q'));
    var past = window.Nov.stack();
    var before = past[past.length - 2];
    if (before === 'survey-' + (n - 1) || (Q.fix && n === Q.fix[0] && before === 'survey-review')) window.Nov.back();
    else window.Nov.replace('survey-' + (n - 1), 'pop');
  };
  ACT['q-later'] = function () { Q.fix = null; window.Nov.unwind('propensity'); };
  ACT['q-resume'] = function () {
    var n = 1;
    while (n <= LAST && Q.answered[n]) n += 1;
    Q.fix = null;
    window.Nov.go(n > LAST ? 'survey-review' : 'survey-' + n);
  };
  ACT['q-fix'] = function (v) {
    Q.fix = v.split('-').map(Number);
    window.Nov.go('survey-' + Q.fix[0]);
  };
  ACT['q-confirm'] = function () {
    certified({ art: 'survey', t: '설문 답을 확인해요', d: '문항 ' + LAST + '개' }, function () {
      if (Q.kept) Q.left = Math.max(0, Q.left - 1);
      keepAnswers();
      window.Nov.finish('survey-done', 'survey-*');
    });
  };
  ACT['redo-ask'] = function () { window.Nov.open(Q.left ? 'dlg-redo' : 'dlg-redo-end'); };
  ACT.redo = function () { Q.fix = null; window.Nov.go('survey-1'); };

  function keepAnswers() {
    Q.kept = answers();
    for (var n = 1; n <= LAST; n++) Q.answered[n] = true;
    drawSheet();
    drawLikes(Q.kept);
    drawRedo();
  }
  function drawRedo() {
    bind('redo-left', Q.left + '번');
    if (!Q.left) {
      bind('redo-t', '오늘은 3번을 모두 했어요');
      bind('redo-d', '내일 다시 할 수 있어요.');
    }
    all('[data-redo-bars]').forEach(function (box) {
      all('i', box).forEach(function (b, k) { look(b, k < Q.left, 'bg-brand', 'bg-lv'); });
    });
  }
  // 설문을 마친 화면의 '이렇게 반영할게요'
  function drawLikes(a) {
    var later = a[15].v === 1;
    var wild = a[14].v === 3;
    bind('like-pay', later ? '다시 담는 상품을 먼저' : '매달 받는 상품을 먼저');
    bind('like-pay-d', later ? '번 돈을 다시 넣는 상품을 더 추천해요' : '분배금을 주는 상품을 더 추천해요');
    bind('like-field', a[16].t + ' 분야');
    bind('like-wave', wild ? '출렁여도 괜찮게' : '출렁임은 견딜 만큼만');
    bind('like-wave-d', wild ? '크게 움직이는 상품도 함께 추천해요' : '크게 오르내리는 상품은 덜 추천해요');
  }

  // 부분별 통계: 고른 답 → 카드 글(v·d)과 막대(h, %) 또는 같은 답 수(n, 10명 가운데)
  function rank(tops) { return function (k) { return { v: '상위 ' + tops[k] + '%', d: '또래 100명 중 ' + tops[k] + '번째', h: 100 - tops[k] }; }; }
  function level(names, marks) { return function (k) { return { v: names[k], h: marks[k] }; }; }
  function same(names, counts) { return function (k) { return { v: names[k], d: '10명 중 ' + counts[k] + '명이 같은 답', n: counts[k] }; }; }
  var STAT = {
    1: function (m) { return { v: '월 ' + m + '만원' + (m === 300 ? '+' : ''), h: Math.min(100, m / 2.097) }; },
    3: function (m) { return { v: '월 ' + m + '만원', h: Math.min(100, m / 0.8) }; },
    4: rank([62, 38, 20, 8]),
    5: rank([71, 45, 27, 14]),
    7: same(['목돈 만들기', '내 집 마련', '여행·취미', '노후 준비', '공부·배움', '그냥 불리기'], [4, 2, 1, 1, 1, 1]),
    8: level(TERM.map(function (t) { return t.s; }), [18, 45, 70, 90]),
    10: same(['거의 없음', '가끔 있음', '자주 있음'], [3, 5, 2]),
    11: level(['한 달 미만', '6개월쯤', '1년쯤', '오를 때까지'], [12, 40, 62, 90]),
    13: level(['손실 없이', '5천원까지', '1만원까지', '2만원까지'], [6, 40, 72, 94]),
    14: level(WAVE.map(function (w) { return '±' + won(w); }), [20, 45, 68, 92]),
    15: same(['매달 조금씩', '나중에 크게'], [6, 4]),
    16: function (a) {
      var n = [7, 6, 2, 5, 2, 3, 2, 2, 4][a.first];
      return { v: a.name + (a.n > 1 ? ' 외 ' + (a.n - 1) + '개' : ''), d: '10명 중 ' + n + '명도 ' + a.name, n: n };
    },
    17: same(['처음 들었어요', '이름만 알아요', '알고 있어요', '사 본 적 있어요'], [1, 3, 5, 1]),
    18: function (k) { return { v: '4개 중 ' + k + '개', h: [10, 34, 58, 78, 94][k] }; },
    19: same(['이번이 처음', '1년 미만', '1~3년', '3년 넘게'], [2, 6, 1, 1]),
    20: same(['알고 있어요', '처음 알았어요'], [8, 2])
  };
  function drawProfile() {
    var done = !!Q.kept;
    var now = Q.kept || answers();
    var count = Object.keys(Q.answered).length;
    all('[data-when]', screen('propensity')).forEach(function (el) {
      var when = el.getAttribute('data-when');
      if (when === 'before') el.hidden = done;
      else if (when === 'after') el.hidden = !done;
      else el.hidden = (when === 'answered') !== !!Q.answered[el.getAttribute('data-stat')];
    });
    bind('q-count', count + '개');
    bar('q-count', count * 5 + '%');
    all('[data-stat]:not([data-when="none"])', screen('propensity')).forEach(function (card) {
      var n = card.getAttribute('data-stat');
      var s = STAT[n](now[n].v);
      write(one('[data-s="v"]', card), s.v);
      if (s.d) write(one('[data-s="d"]', card), s.d);
      if ('h' in s) one('[data-s="h"]', card).style.setProperty('--v', s.h.toFixed(0) + '%');
      if (s.n) all('i', one('[data-s="n"]', card)).forEach(function (dot, k) { dot.classList.toggle('is-on', k < s.n); });
    });
  }
  function drawSheet() {
    var done = !!Q.kept;
    var now = Q.kept || answers();
    var count = done ? LAST : Object.keys(Q.answered).length;
    var remain = LAST - count;
    var root = screen('survey-sheet');
    bind('sh-desc', done ? '확인한 답변을 그대로 보관하고 있어요.' : '지금까지 답한 내용을 먼저 확인할 수 있어요.');
    bind('sh-badge', done ? '확인 완료' : '작성 중');
    bind('sh-sum', done ? '답변 20개 · 적극투자형' : '답변 ' + count + '개 · ' + (remain ? remain + '개 남음' : '확인 전'));
    bind('sh-prog', count + '문항 답변 완료');
    bind('sh-left', remain ? '아직 답하지 않은 ' + remain + '문항' : '모두 답했어요');
    bind('sh-note', done
      ? '그날이 되면 달라진 곳이 없는지 다시 여쭤볼게요.'
      : remain
        ? count + '문항 답변 완료 · 아직 답하지 않은 ' + remain + '문항이 있어요.'
        : '20문항을 모두 답했어요. 확인을 마치면 확인서가 완성돼요.');
    all('[data-sheet]', root).forEach(function (el) { el.hidden = (el.getAttribute('data-sheet') === 'done') !== done; });
    all('[data-doc-cnt]', root).forEach(function (el) {
      var r = el.getAttribute('data-doc-cnt').split('-').map(Number);
      var total = r[1] - r[0] + 1, got = 0;
      for (var n = r[0]; n <= r[1]; n++) if (done || Q.answered[n]) got += 1;
      write(el, done ? total + '개' : got + '/' + total + '개');
    });
    all('[data-doc]', root).forEach(function (el) {
      var n = Number(el.getAttribute('data-doc'));
      var has = done || !!Q.answered[n];
      write(el, has ? now[n].t : '답하기 전');
      look(el, has, 'c-title', 'c-sub');
    });
  }
  ENTER.propensity = drawProfile;
  ENTER['survey-sheet'] = drawSheet;
  ENTER['survey-review'] = function () { Q.fix = null; fillAnswers('data-ans', answers()); };

  /* ── 구매 · 판매 주문 (b 구매, s 판매) ── */
  // 주문가능현금은 이 값 하나. 송금하면 줄고 채우면 는다(주문은 체결 전이라 안 바뀐다). 홈 · 주문서 · 송금 · 채우기 · 탈퇴가 함께 본다(data-bind="cash")
  var CASH = 123350;
  // 가진 상품(내 투자). 모두 1주씩이고 값은 살 때 가격이다(상세의 '살 때보다 +280원'). 주문 내역의 두 건(7,280 · 3,480원)만 원래 있던 값이고 나머지는 예시로 지었다
  var PAID = { 'core-noble-cc': 7280, 'nova-noble': 3480, 'equis-noble-ccs': 7280, 'core-chip-2x': 4890, metu: 2470, 'core-consumer': 1020, 'nova-agg-bond': 1570 };
  var HAVE = Object.keys(PAID);
  var GOODS;  // 주문하는 상품
  var PRICE;  // 그 상품의 지금 가격
  var LOW, HIGH; // 고를 수 있는 가격: 호가표의 맨 아래와 맨 위
  var ORDER;

  function drawCash() {
    bind('cash', won(CASH));
    MONEY.s.max = CASH;
  }
  // 상세 화면 아래의 보유 한 줄과 판매하기 버튼(js/market.js 가 상품을 그릴 때 부른다): 가진 상품이 아니면 null
  window.NovOwn = function (p) { return PAID[p.id] ? { qty: 1, gain: p.p[0] - PAID[p.id] } : null; };

  function resetOrder(p) {
    GOODS = p;
    PRICE = p.p[0];
    // 수량은 1주부터(2026-12-30). 전에는 어느 상품이든 5주로 열려 5배 금액이 먼저 보였다
    ORDER = { b: { price: PRICE, qty: 1, market: false }, s: { price: PRICE, qty: 1, market: false } };
    drawGoods();
    drawOrder('b');
    drawOrder('s');
  }
  // 상품이 바뀌면 함께 바뀌는 것: 이름 · 지금 가격 · 호가 · 오늘 흐름
  function drawGoods() {
    var p = GOODS, up = p.p[1] >= 0, rows = D.ladder(p), step = D.tick(PRICE);
    HIGH = rows[0].price;
    LOW = rows[rows.length - 1].price;
    bind('g-name', p.n);
    bind('g-name2', D.twoLines(p));
    all('[data-now]').forEach(function (el) {
      el.innerHTML = '<em class="t-14s c-title">' + won(PRICE) + ' </em>(' + D.today(p) + ')';
      look(el, up, 'is-up', 'is-down');
    });
    all('[data-book]').forEach(function (book) {
      book.innerHTML = rows.map(function (r) {
        return '<li><button type="button" data-price="' + r.price + '" aria-pressed="false"><b class="t-14s c-title">' + num(r.price) + '</b>' +
          '<span class="t-11m' + (r.rate > 0 ? ' is-up' : r.rate < 0 ? ' is-down' : '') + '">(' + (r.rate > 0 ? '+' : '') + r.rate.toFixed(2) + '%)</span>' +
          '<span class="book-vol t-12m ' + (r.sell ? 'is-down' : 'is-up') + '" style="--w:' + r.w + 'px">' + num(r.qty) + '</span></button></li>';
      }).join('');
    });
    all('[data-flow]').forEach(function (el) {
      el.innerHTML = '어제보다 <em class="' + (up ? 'is-up' : 'is-down') + '">' + won(Math.abs(p.p[1])) + '</em> ' + (up ? '올랐어요' : '내렸어요');
      el.parentNode.querySelector('.flow').src = p === D.list[0] ? 'assets/img/chart-order.svg' : D.picture(D.mini(p, 208, 84), 208, 84);
    });
    ['b', 's'].forEach(function (k) {
      all('[data-stepper="' + k + '-price"] [data-step]').forEach(function (b, j) { b.setAttribute('aria-label', '가격 ' + won(step) + (j ? ' 올리기' : ' 내리기')); });
    });
    all('.seg a[href^="#/order-"]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').split('?')[0] + (p === D.list[0] ? '' : '?p=' + p.id)); });
  }
  function drawOrder(k) {
    var o = ORDER[k];
    var box = one('[data-order="' + k + '"]');
    var have = HAVE.indexOf(GOODS.id) >= 0 ? 1 : 0;
    var max = k === 'b' ? Math.floor(CASH / o.price) : have; // 가진 돈으로 살 수 있는 만큼 · 가진 만큼
    o.qty = max ? clamp(o.qty, 1, max) : k === 'b' ? 1 : 0;
    var total = o.price * o.qty;
    var gap = o.price - PRICE;
    bind(k + '-price', won(o.price));
    bind(k + '-tag', gap ? '현재가 ' + (gap > 0 ? '+' : '-') + won(Math.abs(gap)) : '현재가');
    bind(k + '-qty', o.qty + '주');
    bind(k + '-unit', k === 'b' ? '1주에 ' + won(o.price) : have ? '가진 1주를 모두 팔아요' : '아직 가진 게 없어요');
    bind(k + '-total', won(total));
    bind(k + '-left', won(k === 'b' ? Math.abs(CASH - total) : CASH + total));
    need(k + '-ok', max > 0 || k === 'b');
    if (k === 'b') {
      bind('b-left-t', max ? '구매 후 남는 현금' : '모자란 돈');
      one('[data-bind="b-left"]', box).classList.toggle('is-up', !max);
      // 돈이 모자라면 버튼이 채우기로 데려간다(2026-12-30). 전에는 '○원이 모자라요' 로 꺼지기만 하고 갈 곳이 없었다
      bind('b-go', max ? '구매하기' : '모자란 ' + won(total - CASH) + ' 채우기');
      all('[data-bind="b-go"]').forEach(function (b) {
        if (max) { b.setAttribute('data-open', 'dlg-order-buy'); b.removeAttribute('data-act'); }
        else { b.removeAttribute('data-open'); b.setAttribute('data-act', 'fill'); b.setAttribute('data-v', total - CASH); }
      });
    } else {
      bind('s-have', have + '주');
      bind('s-go', have ? '판매하기' : '판매할 상품이 없어요');
    }
    bind(k + '-pay', o.market ? '시장가(지금 ' + won(o.price) + ')' : won(o.price));
    all('[data-price]', box).forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-price')) === o.price)); });
    all('[data-pay] button', box).forEach(function (b, j) { b.setAttribute('aria-pressed', String(o.market === (j === 1))); });
    function step(key, by) { return one('[data-stepper="' + k + '-' + key + '"] [data-step="' + by + '"]', box); }
    step('price', -1).disabled = o.market || o.price <= LOW;
    step('price', 1).disabled = o.market || o.price >= HIGH;
    step('qty', -1).disabled = !max;
    step('qty', 1).disabled = o.qty >= max;
  }
  // 구매 ↔ 판매 탭을 오갈 때는 그대로 두고, 새로 들어오거나 다른 상품일 때만 처음 값으로
  ENTER['order-buy'] = ENTER['order-sell'] = function (dir) {
    var p = D.byId[window.Nov.item()] || D.list[0];
    if (dir === 'push' || !ORDER || p !== GOODS) resetOrder(p);
    else { drawOrder('b'); drawOrder('s'); } // 채우고 돌아오면 주문가능현금이 달라져 있다
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-price]');
    if (!b) return;
    var k = b.closest('[data-order]').getAttribute('data-order');
    ORDER[k].price = Number(b.getAttribute('data-price'));
    ORDER[k].market = false;
    drawOrder(k);
  });
  function setMarket(k, on) {
    ORDER[k].market = on;
    if (on) ORDER[k].price = PRICE;
    drawOrder(k);
  }
  function stepOrder(k, what, by) {
    if (what === 'price') ORDER[k].price = clamp(ORDER[k].price + by * D.tick(PRICE), LOW, HIGH);
    else ORDER[k].qty += by;
    drawOrder(k);
  }
  ACT.order = function (k) {
    var total = ORDER[k].price * ORDER[k].qty;
    certified({
      art: 'cart', t: (k === 'b' ? '구매' : '판매') + ' 주문을 확인해요', d: ORDER[k].qty + '주 · 총 ' + won(total),
      pin: total > 100000 && certOn('big') // 인증서 관리의 '큰 주문은 한 번 더 확인': 10만원이 넘으면 Face ID 대신 비밀번호로
    }, function () {
      window.Nov.finish(k === 'b' ? 'order-buy-done' : 'order-sell-done', k === 'b' ? 'order-buy' : 'order-sell');
    });
  };

  // 주문 내역에서 산 주문 하나 보기
  var BOUGHT = {
    core: { p: 'core-noble-cc', day: '3월 3일(화)', time: '오전 9:05', name: 'CoRE 미국S&P500\n배당귀족커버드콜(합성)', paid: 7280, now: 7560, bar: 183 },
    nova: { p: 'nova-noble', day: '3월 16일(월)', time: '오전 9:21', name: 'NOVA 미국S&P500\n배당귀족', paid: 3480, now: 3540, bar: 187 }
  };
  ACT['view-buy'] = function (v) {
    var o = BOUGHT[v];
    bind('o-desc', o.day + '에 산 주문이에요.');
    bind('o-day', o.day);
    bind('o-name', o.name);
    bind('o-unit', '1주 · 한 주 ' + won(o.paid));
    bind('o-paid', won(o.paid));
    bind('o-gain', '지금까지 +' + won(o.now - o.paid));
    bind('o-was', won(o.paid));
    bar('o-was', 'calc(' + o.bar + 'px + var(--k) * 0.9697)');
    bind('o-now', won(o.now));
    bind('o-when', o.day + ' ' + o.time);
    bind('o-one', won(o.paid));
    one('[data-o-link]').setAttribute('href', D.link(D.byId[o.p]));
    window.Nov.go('order-buy-view');
  };

  /* ── 금액 넣기: 포인트 투자(p) · 송금(s) · 채우기(c) ── */
  // 금액 화면에서는 draft 만 바뀌고, '바꾸기' 를 눌러야 now 가 된다. 그냥 뒤로 가면 원래 금액 그대로
  // 모인 포인트는 이 값 하나. 홈·포인트 분석·포인트 내역·금액 넣기가 모두 이것을 보고, 투자하면 그만큼 준다(새로고침하면 처음 값)
  var points = 21340;
  // 송금과 채우기는 금액을 비운 채 연다(2026-12-30). 전에는 송금이 5만원을 고른 채 열려 두 번 누르면 나갔다
  var FILL_MAX = 1000000; // 채우기는 한 번에 100만원까지
  var MONEY = {
    p: { max: points, now: points, draft: 0, typing: false, fresh: true },
    s: { max: CASH, now: 0, draft: 0, typing: false, fresh: true },
    c: { max: FILL_MAX, now: 0, draft: 0, typing: false, fresh: true }
  };
  var TO = {
    kb: { name: '국민은행', acct: 'KB국민ONE통장 - 저축예금', no: '3842-****-3343' },
    shinhan: { name: '신한은행', acct: '쏠편한 입출금통장', no: '1102-****-8821' }
  };
  var sendTo = 'kb', fillFrom = 'kb';
  var hasAccount = true; // 연결된 계좌가 하나라도 있는지

  function drawMoney(k) {
    var m = MONEY[k];
    var n = m.typing ? m.draft : m.now;
    if (k === 'p') drawPoints(n); else if (k === 's') drawSend(n); else drawFill(n);
    all('[data-amounts="' + k + '"] [data-v]').forEach(function (b) {
      var v = b.getAttribute('data-v');
      b.setAttribute('aria-pressed', String((v === 'all' ? m.max : Number(v)) === n));
    });
    all('[data-amount-ok="' + k + '"]').forEach(function (b) { b.setAttribute('aria-disabled', String(!n)); });
  }
  // 52% · 36% · 나머지, 10원 단위. 투자할 돈(고배당 | 반도체·AI | 소비·채권, 적극투자형 기준)과
  // 모인 포인트(송금 잔돈 | 결제 잔돈 | 카드 포인트)를 같은 비율로 나눈다. 투자해도 도넛의 %는 그대로다
  function split(n) {
    var a = Math.min(n, Math.round(n * 0.052) * 10);
    var b = Math.min(n - a, Math.round(n * 0.036) * 10);
    return [a, b, n - a - b];
  }
  function drawSaved() {
    var s = split(points);
    MONEY.p.max = points;
    bind('pt', won(points));
    bind('pt-a', won(s[0]));
    bind('pt-b', won(s[1]));
    bind('pt-c', num(s[2]) + 'P');
    all('[data-points]').forEach(function (el) { el.hidden = (el.getAttribute('data-points') === 'some') !== (points > 0); });
    need('points', points > 0);
  }
  function drawPoints(n) {
    var s = split(n);
    bind('p-amt', won(n));
    bind('p-num', num(n));
    bind('p-of', !points ? '' : n === points ? '모인 포인트 전부' : '남는 포인트 ' + won(points - n));
    bind('p-a', won(s[0]));
    bind('p-b', won(s[1]));
    bind('p-c', won(s[2]));
    bind('p-after', won(21340 + n)); // 내 투자는 체결된 돈만 센다. 신청만 한 포인트는 아직 안 들어 있다
    bind('p-left', won(points - n));
  }
  // 보내고 남는 돈의 1,000원 아래는 잔돈으로 모은다
  function drawSend(n) {
    var rest = CASH - n;
    var change = n ? rest % 1000 : 0; // 아직 금액을 안 정했으면 잔돈도 없다
    var to = TO[sendTo];
    bind('s-amt', won(n));
    bind('s-num', num(n));
    bar('s-amt', (CASH ? n / CASH * 100 : 0).toFixed(1) + '%');
    bind('s-chg', won(change));
    all('[data-amt]').forEach(function (el) { el.hidden = (el.getAttribute('data-amt') === 'some') !== n > 0; });
    bind('s-of', !n ? '금액을 정하면 얼마가 모이는지 알려드려요' : !rest ? '보내고 남는 돈이 없어요' : change ? '보내고 남는 돈 ' + won(rest) + ' 가운데 ' + won(change) : '남는 돈 ' + won(rest) + '에는 잔돈이 없어요');
    bind('s-rest', won(rest - change));
    bind('sd-go', n ? won(n) + ' 보내기' : '보낼 금액을 정해 주세요');
    need('send-ok', n > 0 && hasAccount);
    bind('s-plus', change ? '+' + won(change) : '0원');
    bind('s-done', change ? '잔돈 ' + won(change) + '은 투자 포인트로 모였어요.' : '내 계좌로 바로 보냈어요.');
    bind('s-desc', to.name + ' ' + to.no + ' 계좌로 보내요.');
    bind('s-bank', to.name);
    bind('s-acct', to.acct);
    bind('s-no', to.no);
  }
  // 채우기: 연결된 내 계좌에서 주문가능현금으로 가져온다
  function drawFill(n) {
    var to = TO[fillFrom];
    bind('ch-amt', won(n));
    bind('ch-num', num(n));
    bind('ch-after', won(CASH + n));
    bind('ch-go', n ? won(n) + ' 채우기' : '채울 금액을 정해 주세요');
    need('fill-ok', n > 0 && hasAccount);
    bind('ch-desc', to.name + ' ' + to.no + ' 계좌에서 가져와요.');
    bind('ch-bank', to.name);
    bind('ch-acct', to.acct);
    bind('ch-no', to.no);
  }
  function setMoney(k, n) {
    MONEY[k][MONEY[k].typing ? 'draft' : 'now'] = Math.min(n, MONEY[k].max);
    drawMoney(k);
  }
  function typeMoney(k, key) {
    var m = MONEY[k];
    var s = String(m.draft);
    s = key === 'del' ? s.slice(0, -1) : (m.fresh ? '' : s) + key; // 처음 누른 숫자부터 새로 쓴다
    m.fresh = false;
    setMoney(k, Number(s));
  }
  function showMoney(k, first) {
    return function (dir) {
      MONEY[k].typing = false;
      if (dir === 'push') MONEY[k].now = first();
      drawMoney(k);
    };
  }
  function typeOn(k) {
    return function () {
      MONEY[k].typing = true;
      MONEY[k].fresh = true;
      MONEY[k].draft = MONEY[k].now;
      drawMoney(k);
    };
  }
  var showPoints = showMoney('p', function () { return points; });
  ENTER['point-invest'] = function (dir) {
    showPoints(dir);
    bind('p-desc', points ? '노브 AI가 성향에 맞게 나눠 담아요.' : '모인 포인트를 모두 투자했어요.\n포인트가 쌓이면 다시 투자할 수 있어요.');
  };
  ENTER['point-amount'] = typeOn('p');
  ENTER.send = showMoney('s', function () { return 0; });
  ENTER['send-amount'] = typeOn('s');
  // 채우기: 주문서에서 '모자란 ○원 채우기' 로 들어오면 그 금액이 미리 들어 있고, 마치면 주문서로 돌아간다
  var fillFirst = 0, fillBack = false;
  ACT.fill = function (v) { fillFirst = Number(v) || 0; window.Nov.go('charge'); };
  var showFill = showMoney('c', function () { var n = fillFirst; fillBack = n > 0; fillFirst = 0; return n; });
  ENTER.charge = function (dir) {
    showFill(dir);
    all('[data-fill]').forEach(function (el) { el.hidden = (el.getAttribute('data-fill') === 'order') !== fillBack; });
  };
  ENTER['charge-amount'] = typeOn('c');
  document.addEventListener('click', function (e) {
    var chip = e.target.closest('[data-amounts] [data-v]');
    if (chip) {
      var k = chip.closest('[data-amounts]').getAttribute('data-amounts');
      var v = chip.getAttribute('data-v');
      MONEY[k].fresh = true;
      setMoney(k, v === 'all' ? MONEY[k].max : Number(v));
      return;
    }
    var ok = e.target.closest('[data-amount-ok]');
    if (ok && ok.getAttribute('aria-disabled') !== 'true') {
      var m = MONEY[ok.getAttribute('data-amount-ok')];
      m.typing = false;
      m.now = m.draft;
      drawMoney(ok.getAttribute('data-amount-ok'));
    }
  });
  ACT['pay-points'] = function () {
    certified({ art: 'coin', t: '포인트 투자를 확인해요', d: '세 곳에 ' + won(MONEY.p.now) }, function () {
      points -= MONEY.p.now;
      drawSaved();
      window.Nov.finish('point-done', 'point-invest');
    });
  };
  ACT.send = function () {
    var n = MONEY.s.now;
    if (!n) return;
    certified({ art: 'bank', t: '송금을 확인해요', d: TO[sendTo].name + ' 계좌로 ' + won(n) }, function () {
      var rest = CASH - n, change = rest % 1000;
      CASH = rest - change; // 보낸 돈과 포인트로 모인 잔돈이 빠진다
      points += change;
      drawSaved();
      drawCash();
      window.Nov.finish('send-done', 'send');
    });
  };
  ACT.charge = function () {
    var n = MONEY.c.now;
    if (!n) return;
    certified({ art: 'bank', t: '채우기를 확인해요', d: TO[fillFrom].name + '에서 ' + won(n) }, function () {
      CASH += n;
      drawCash();
      bind('ch-now', won(CASH));
      window.Nov.finish('charge-done', 'charge');
    });
  };

  /* ── 마이데이터: 연결된 곳 ── */
  var BANKS = {
    kb: { name: '국민은행', kind: 'bank', acct: 'KB국민ONE통장 - 저축예금', no: '3842-****-3343', type: '입출금 계좌', logo: 'bank/kb-48.svg', size: 48, sum: 6200, add: 200, bars: [33, 43, 38, 52, 28, 47, 43, 9] },
    nh: { name: 'NH투자증권', kind: 'stock', acct: 'CMA 발행어음', no: '342-**-3343', type: 'CMA 계좌', logo: 'bank/nh.svg', size: 48, sum: 3100, add: 0, bars: [30, 41, 26, 44, 37, 52, 33, 4] },
    shinhan: { name: '신한은행', kind: 'bank', acct: '쏠편한 입출금통장', no: '1102-****-8821', type: '입출금 계좌', logo: 'bank/shinhan.svg', size: 52, sum: 7680, add: 160, bars: [39, 28, 47, 35, 52, 41, 46, 8] },
    koreainvest: { name: '한국투자증권', kind: 'stock', acct: '위탁계좌 (노브)', no: '2938-**-4938', type: '위탁 계좌', logo: 'bank/koreainvest.svg', size: 45, sum: 1800, add: 0, bars: [22, 34, 52, 27, 40, 31, 45, 4] }
  };
  var LINKS = ['kb', 'nh', 'shinhan', 'koreainvest'];
  var bankNow = 'kb';

  // 거르기(전체·은행·증권사)를 지금 고른 칩으로 다시 건다
  function refilter(id) {
    var group = one('[data-filter="' + id + '"]');
    group.dispatchEvent(new CustomEvent('pick', { bubbles: true, detail: { el: group, on: true } }));
  }
  function drawLinks() {
    var n = LINKS.length;
    all('[data-links] [data-link]').forEach(function (li) { li.hidden = LINKS.indexOf(li.getAttribute('data-link')) < 0; });
    one('[data-links]').hidden = !n;
    one('[data-links-none]').hidden = n > 0;
    one('[data-open="dlg-unlink-all"]').hidden = !n;
    all('#asset-list [data-link]').forEach(function (card) { card.toggleAttribute('data-gone', LINKS.indexOf(card.getAttribute('data-link')) < 0); });
    refilter('asset-list');
    bind('links-n', n);
    bind('links-n2', n);
    bind('links-s', n ? '잘 불러오는 중' : '');
    bind('links-menu', n ? '자산 ' + n + '개 연결' : '연결된 자산 없음');
    // 연결을 끊은 계좌로는 송금할 수 없다
    // 송금의 받는 계좌와 채우기의 가져올 계좌: 연결이 끊긴 곳은 숨기고, 고른 곳이 사라졌으면 남은 첫 곳을 고른다
    [['[data-send-to]', 's'], ['[data-fill-from]', 'c']].forEach(function (pair) {
      var to = all(pair[0] + ' [data-v]');
      to.forEach(function (o) { o.hidden = LINKS.indexOf(o.getAttribute('data-v')) < 0; });
      var left = to.filter(function (o) { return !o.hidden; });
      hasAccount = left.length > 0;
      if (left.length && !left.some(checked)) {
        to.forEach(function (o) { o.setAttribute('aria-checked', String(o === left[0])); });
        if (pair[1] === 's') sendTo = left[0].getAttribute('data-v'); else fillFrom = left[0].getAttribute('data-v');
      }
    });
    all('[data-send-none]').forEach(function (p) { p.hidden = hasAccount; });
    drawMoney('s');
    drawMoney('c');
  }
  // 새로 연결한 곳은 국민은행 줄·카드를 본떠 하나 더 만든다
  function addBank(name, kind) {
    var id = Object.keys(BANKS).filter(function (k) { return BANKS[k].name === name; })[0];
    if (!id) {
      id = 'new-' + Object.keys(BANKS).length;
      var tail = 1000 + name.split('').reduce(function (n, c) { return n + c.charCodeAt(0); }, 0) % 9000;
      BANKS[id] = { name: name, kind: kind, acct: kind === 'bank' ? '입출금통장' : '종합 계좌', no: '3333-****-' + tail, type: kind === 'bank' ? '입출금 계좌' : '위탁 계좌', logo: 'art/bank.webp', size: 48 };
      var row = one('[data-links] [data-link="kb"]').cloneNode(true);
      row.classList.add('ln-t');
      row.style.setProperty('--l', '62px');
      row.setAttribute('data-link', id);
      one('[data-act]', row).setAttribute('data-v', id);
      one('.t-16s', row).textContent = name;
      one('.t-13m', row).textContent = BANKS[id].acct;
      one('img', row).src = 'assets/art/bank.webp';
      one('[data-links]').appendChild(row);
      var card = one('#asset-list [data-link="kb"]').cloneNode(true);
      card.setAttribute('data-link', id);
      card.setAttribute('data-kind', kind);
      one('img', card).src = 'assets/art/bank.webp';
      one('.t-14s', card).textContent = name;
      all('p', card).forEach(function (p, k) { p.textContent = k ? BANKS[id].no : BANKS[id].acct; });
      one('#asset-list').appendChild(card);
    }
    var b = BANKS[id];
    b.on = '2026. 4. 20';
    b.ask = '2027. 4. 20';
    b.sum = b.sum || 0;
    b.bars = b.bars || [4, 4, 4, 4, 4, 4, 4, 9];
    LINKS.push(id);
  }
  function unlink(id) {
    LINKS = LINKS.filter(function (k) { return k !== id; });
    // 끊은 곳은 '계좌 연결하기' 목록에 다시 나온다
    var list = one('#bank-list');
    var row = all('li', list).filter(function (li) { return read(one('.row-x > span', li)) === BANKS[id].name; })[0];
    if (!row) {
      row = list.lastElementChild.cloneNode(true);
      row.setAttribute('data-kind', BANKS[id].kind);
      one('.row-x > span', row).textContent = BANKS[id].name;
      list.appendChild(row);
    }
    row.removeAttribute('data-gone');
    one('[role="checkbox"]', row).setAttribute('aria-checked', 'false');
  }

  ACT.bank = function (id) {
    var b = BANKS[bankNow = id];
    bind('bk-name', b.name);
    bind('bk-acct', b.acct);
    bind('bk-no', b.no);
    bind('bk-kind', b.type);
    bind('bk-on', b.on || '2026. 3. 2');
    bind('bk-ask', b.ask || '2027. 3. 2');
    bind('bk-last', '오늘');
    bind('bk-sum', won(b.sum));
    bind('bk-chg', b.add ? '오늘 +' + b.add : '오늘은 없어요');
    all('[data-bind="bk-chg"]').forEach(function (el) { look(el, !!b.add, 'is-up', 'c-sub'); });
    bind('bk-from', b.on ? '연결하기 전' : '3월 첫 주');
    var logo = one('[data-bk-logo]');
    logo.src = 'assets/' + b.logo;
    logo.width = logo.height = b.size;
    all('i', one('[data-bk-bars]')).forEach(function (el, k) {
      el.style.height = b.bars[k] + 'px';
      el.style.marginTop = 52 - b.bars[k] + 'px';
    });
    window.Nov.go('bank');
  };
  ACT['bank-load'] = function (v, el) {
    el.disabled = true;
    bind('bk-last', '불러오는 중');
    setTimeout(function () { el.disabled = false; bind('bk-last', '방금'); }, 1000);
  };
  ACT.unlink = function () { unlink(bankNow); drawLinks(); window.Nov.unwind('mydata'); };
  ACT['unlink-all'] = function () { LINKS.slice().forEach(unlink); drawLinks(); window.Nov.closeAll(); };

  /* ── 여러 개 고르기: 연결할 곳 · 받을 정보 · 멈출 정보 · 지울 정보 ── */
  function picked(key) {
    return all('[data-picks="' + key + '"] [role="checkbox"]').filter(function (b) { return checked(b) && !b.closest('li').hasAttribute('data-gone'); });
  }
  function names(key) { return picked(key).map(function (b) { return read(one('.t-16s, .t-16m', b)); }); }
  // 둘까지는 이름을 다 적고, 넘으면 '외 N곳'
  function brief(list, unit) { return list.length > 2 ? list[0] + ' 외 ' + (list.length - 1) + unit : list.join(' · '); }
  function drawPicks(key) {
    var list = names(key);
    need(key, list.length > 0);
    if (key !== 'link') return;
    bind('lk-names', list.length ? brief(list, '곳') : '아직 없어요');
    bind('lk-n', list.length);
  }
  ENTER['link-account'] = function () { refilter('bank-list'); drawPicks('link'); };

  function linkPicked() {
    var rows = picked('link').map(function (b) { return b.closest('li'); });
    var list = names('link');
    rows.forEach(function (li) {
      addBank(read(one('.row-x > span', li)), li.getAttribute('data-kind'));
      li.setAttribute('data-gone', '');
      one('[role="checkbox"]', li).setAttribute('aria-checked', 'false');
    });
    bind('lk-lines', list.length > 3 ? list.slice(0, 2).join('\n') + ' 외 ' + (list.length - 2) + '곳' : list.join('\n'));
    drawLinks();
    window.Nov.finish('link-done', 'link-account');
  }

  /* ── 간편 비밀번호: 확인(v) · 바꾸기(n) ── */
  // 시연용이라 아무 숫자나 통하고, 같은 숫자 여섯 개만 틀린 것으로 친다
  var PIN = { v: '', n: '', wrong: 0, step: 1, first: '', mode: 'change', wait: false };
  var PIN_TEXT = ['', '지금 쓰는 비밀번호를 먼저 눌러 주세요.', '새로 쓸 비밀번호 6자리를 눌러 주세요.', '새 비밀번호를 한 번 더 눌러 주세요.'];

  function drawPins(who) {
    var box = one('[data-pins="' + who + '"]');
    all('i', box).forEach(function (dot, k) { dot.classList.toggle('is-on', k < PIN[who].length); });
    box.setAttribute('aria-label', '6자리 가운데 ' + PIN[who].length + '자리');
  }
  function clearPins(who) { PIN[who] = ''; drawPins(who); }
  function typePin(who, key) {
    if (PIN.wait) return;
    if ((who === 'v' || PIN.step === 1) && PIN.wrong >= 5) { window.Nov.open('dlg-locked'); return; }
    PIN[who] = key === 'del' ? PIN[who].slice(0, -1) : PIN[who] + key;
    drawPins(who);
    if (PIN[who].length < 6) return;
    PIN.wait = true; // 여섯째 점이 보인 뒤에 넘어간다
    setTimeout(function () {
      PIN.wait = false;
      if (window.Nov.current() === (who === 'v' ? 'verify' : 'pin')) { if (who === 'v') checkPin(PIN.v); else nextPin(PIN.n); }
    }, 240);
  }
  function same6(code) { return /^(\d)\1{5}$/.test(code); }
  function showWrong(on) { all('[data-pin-err]').forEach(function (p) { p.hidden = !on; }); }
  // 지금 쓰는 비밀번호가 틀렸을 때: 두 화면이 횟수를 함께 세고, 5번이면 잠근다
  function missPin(who) {
    clearPins(who);
    PIN.wrong += 1;
    bind('v-left', 5 - PIN.wrong);
    showWrong(PIN.wrong < 5);
    if (PIN.wrong >= 5) window.Nov.open('dlg-locked');
  }
  function checkPin(code) {
    if (same6(code)) { missPin('v'); return; }
    PIN.wrong = 0;
    showWrong(false);
    passed();
  }
  function passed() {
    var run = ASK ? ASK.run : linkPicked;
    ASK = null;
    run();
  }
  function setPinStep(n, bad) {
    PIN.step = n;
    clearPins('n');
    showWrong(false);
    bind('pn-desc', PIN_TEXT[n]);
    bind('pn-step', '3단계 중 ' + n + '단계');
    all('[data-pin-step]').forEach(function (part) {
      part.hidden = part.getAttribute('data-pin-step') !== String(n);
      if (part.getAttribute('data-pin-step') !== '1') look(one('p', part), !!bad && !part.hidden, 'is-up', 'c-sub');
    });
    write(one('[data-pin-step="3"] p'), n === 3 && bad ? '두 번이 달라요. 다시 눌러 주세요' : '두 번이 같아야 바뀌어요');
  }
  function nextPin(code) {
    if (PIN.step === 1) {
      if (same6(code)) { missPin('n'); return; }
      PIN.wrong = 0;
      setPinStep(2);
      return;
    }
    if (PIN.step === 2) {
      var easy = same6(code) || code === ME.birth.replace(/\D/g, '').slice(2); // 생일도 쉬운 번호다
      PIN.first = code;
      setPinStep(easy ? 2 : 3, easy);
      return;
    }
    if (code !== PIN.first) { setPinStep(3, true); return; }
    PIN.wrong = 0;
    if (PIN.mode === 'renew') { newCert(); window.Nov.finish('cert-done', 'cert-renew'); } else window.Nov.finish('pin-done', 'pin*');
  }
  ENTER.verify = function () {
    clearPins('v');
    showWrong(false);
    // 무엇을 확인하는지 카드에 적는다. 계좌 연결은 원래 적혀 있던 그대로
    one('[data-ask-art]').src = 'assets/art/' + (ASK ? ASK.art : 'link') + '.webp';
    bind('ask-t', ASK ? ASK.t : '계좌 연결을 허락해요');
    bind('ask-d', ASK ? ASK.d : '');
    all('[data-ask]').forEach(function (el) { el.hidden = (el.getAttribute('data-ask') === 'what') !== !!ASK; });
    var pin = !!ASK && ASK.pin;
    bind('ask-desc', pin ? '10만원이 넘는 주문은 비밀번호로 확인해요.' : '간편 비밀번호 6자리를 눌러 주세요.');
    one('[data-act="face"]').hidden = pin || !certOn('face'); // Face ID 를 꺼 두었거나 큰 주문이면 비밀번호로만
  };
  ENTER['link-consent'] = function () { ASK = null; }; // 주문을 확인하다 돌아 나와 계좌를 연결할 때 앞의 것이 남지 않게
  ENTER.pin = function (dir) {
    if (dir === 'pop') { clearPins('n'); showWrong(false); return; }
    if (!PIN.next) { PIN.mode = 'change'; setPinStep(1); return; }
    // 인증서 다시 받기 · 비밀번호를 잊었을 때: 본인 확인을 마쳤으니 2단계부터
    PIN.mode = PIN.next;
    PIN.next = null;
    setPinStep(2);
  };
  ACT['pin-new'] = function (v) { PIN.next = v; window.Nov.go('pin'); };
  ACT.face = function () {
    if (PIN.wait) return;
    PIN.wait = true;
    PIN.v = '······';
    drawPins('v');
    setTimeout(function () { PIN.wait = false; if (window.Nov.current() === 'verify') { PIN.wrong = 0; passed(); } }, 500);
  };

  /* ── 알림 · 방해 금지 ── */
  function countNew() {
    var n = all('[data-new]').filter(function (dot) { return !dot.closest('li').hidden; }).length;
    bind('new-n', n ? '새 알림 ' + n + '개' : '모두 읽었어요');
  }
  document.addEventListener('click', function (e) {
    var row = e.target.closest('[data-screen="notice"] li a');
    var dot = row && one('[data-new]', row);
    if (dot) { dot.remove(); countNew(); }
  });

  var QUIET = { on: true, from: 44, to: 16 }; // 30분을 1로 센 시각: 밤 10시 ~ 아침 8시
  function clock(t) {
    var h = Math.floor(t / 2);
    var part = !h ? '밤' : h < 6 ? '새벽' : h < 10 ? '아침' : h < 12 ? '오전' : h === 12 ? '낮' : h < 18 ? '오후' : h < 21 ? '저녁' : '밤';
    return part + ' ' + (h % 12 || 12) + (t % 2 ? ':30' : '시');
  }
  function drawQuiet() {
    var a = QUIET.from, b = QUIET.to;
    bind('qt-from', clock(a));
    bind('qt-to', clock(b));
    bind('qt-span', QUIET.on ? clock(a) + ' ~ ' + clock(b) : '꺼짐');
    function piece(k, from, to) {
      var el = one('[data-day-bar="' + k + '"]');
      el.style.left = from / 0.48 + '%';
      el.style.width = (to - from) / 0.48 + '%';
    }
    // 자정을 넘기면 두 토막
    piece(1, a > b ? 0 : a, b);
    piece(2, a, a > b ? 48 : a);
  }
  function stepQuiet(key, by) {
    var other = key === 'from' ? 'to' : 'from';
    QUIET[key] = (QUIET[key] + by + 48) % 48;
    if (QUIET[key] === QUIET[other]) QUIET[key] = (QUIET[key] + by + 48) % 48;
    drawQuiet();
  }
  // 전체 알림을 끄면 주문 체결만 남고, 다시 켜면 끄기 전 그대로 돌아온다
  var alarmsWere = null;
  function setAlarms(on) {
    var list = all('[data-alarm="one"]');
    if (!on) alarmsWere = list.map(checked);
    list.forEach(function (b, k) { b.setAttribute('aria-checked', String(on && (!alarmsWere || alarmsWere[k]))); });
    bind('alarm-on', on ? '켜짐' : '꺼짐');
  }
  function setAlarm(on) {
    var whole = one('[data-alarm="all"]');
    if (!on || checked(whole)) return;
    whole.setAttribute('aria-checked', 'true'); // 하나라도 켜면 전체도 켜진 것
    bind('alarm-on', '켜짐');
  }

  /* ── 고객센터: 답 보기 · 채팅 · 이메일 ── */
  ACT.help = function (topic) {
    all('[data-topic]').forEach(function (part) { part.hidden = part.getAttribute('data-topic') !== topic; });
    if (window.Nov.current() !== 'help-answer') { window.Nov.go('help-answer'); return; }
    screen('help-answer').scrollTop = 0;
    var h = one('[data-topic="' + topic + '"] .t-24s');
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-help] button');
    if (!b) return;
    var box = b.closest('[data-help]');
    all('button', box).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    write(one('[data-help-t]', box), read(b) === '네' ? '도움이 됐다니 다행이에요' : '더 쉽게 고쳐 볼게요');
  });

  var REPLIES = [
    [/분배금|배당/, '분배금은 매달 14일쯤 들어와요. 다음은\n5월 14일(목)에 들어올 예정이에요.'],
    [/포인트|잔돈/, '잔돈과 포인트는 하루 한 번 모여요.\n카드 포인트는 1P를 1원으로 계산해요.'],
    [/주문|구매|판매|취소/, '체결되기 전 주문은 취소할 수 있어요.\n주문 내역에서 바로 볼 수 있어요.'],
    [/수수료/, '노브는 사고팔 때 수수료를 받지 않아요.'],
    [/고마|감사/, '저도 감사해요. 더 궁금한 게 있으면\n언제든 말씀해 주세요.']
  ];
  function say(text, mine) {
    var box = document.createElement('div');
    box.className = 'msg mt-12' + (mine ? ' msg--me' : '');
    var p = document.createElement('p');
    p.className = 't-14m' + (mine ? ' c-white' : '');
    write(p, text);
    box.appendChild(p);
    var time = one('[data-chat-time]');
    time.parentNode.insertBefore(box, time);
    time.textContent = '방금';
    bottom();
  }
  function chat(text) {
    say(text, true);
    var hit = REPLIES.filter(function (r) { return r[0].test(text); })[0];
    setTimeout(function () { say(hit ? hit[1] : '남겨 주신 내용을 확인하고 있어요.\n조금만 기다려 주세요.'); }, 1000);
  }

  function countMail() {
    var form = one('[data-mail-form]');
    bind('ml-len', num(form.body.value.length) + ' / 1,000');
  }
  function sendMail(form) {
    var empty = [form.title, form.body].filter(function (f) { return !f.value.trim(); })[0];
    if (empty) { empty.focus(); return; }
    // 문의 내역 맨 위에 새 줄
    var list = one('[data-mails]');
    var li = list.firstElementChild.cloneNode(true);
    var kind = read(one('[data-mail-kind] [aria-pressed="true"]'));
    li.className = 'ln-t';
    li.firstElementChild.classList.add('pb-15');
    all('.t-13m', li).forEach(function (s, k) { s.textContent = k ? '4월 20일 · ' + kind : '답변 기다리는 중'; });
    one('.t-16s', li).textContent = form.title.value.trim();
    list.insertBefore(li, list.firstElementChild);
    bind('ml-state', '답변 기다리는 중 ' + all('li', list).filter(function (x) { return /기다리는/.test(x.textContent); }).length + '건');
    window.Nov.finish('help-list', 'help-mail');
    form.title.value = '';
    form.body.value = '';
    form.body.parentNode.setAttribute('data-v', '');
    one('[data-mail-file]').value = '';
    bind('ml-photo', '3장까지');
    countMail();
  }
  ACT['mail-photo'] = function () { one('[data-mail-file]').click(); };

  /* ── AI 에게 물어보기 ── */
  // 답은 index.html 의 <template data-q="질문" data-next="이어서|물을 것"> 에 있다. 직접 적은 말은 낱말로 찾는다
  var WORDS = [
    [/가스터빈/, '가스터빈이 뭔지 궁금해'], [/금리/, '금리인상이 나하고 무슨 상관이 있을까?'], [/분배금.*(달마다|매달|달라|다를|줄)/, '분배금은 왜 달마다 다를까요?'],
    [/분배금|배당금/, '분배금이 뭐예요?'], [/레버리지.*(오래|불리|장기)/, '레버리지는 왜 오래 들면 불리할까요?'], [/레버리지|2배/, '레버리지가 뭐예요?'],
    [/합성/, '합성 ETF가 뭐예요?'], [/리밸런싱|비중 ?조정/, '리밸런싱이 뭐예요?'], [/나눠|나누|분산/, '왜 나눠 담아요?'],
    [/전자설비|전력|비중/, '오늘 왜 전자설비 비중이 높아졌는지 궁금해'], [/etf/i, 'ETF가 뭐예요?']
  ];
  function answerOf(text) {
    var list = all('template[data-q]');
    function find(q) { return list.filter(function (t) { return t.getAttribute('data-q') === q; })[0]; }
    var hit = WORDS.filter(function (w) { return w[0].test(text); })[0];
    return find(text) || (hit && find(hit[1])) || find('');
  }
  // 묻고 답하는 일은 모두 AI 대화(#/ai-chat) 한 화면에서 일어난다. 화면을 넘기지 않고 대화가 아래로 길어진다
  var sheet = one('.aic-sheet'), talk = one('[data-talk]'), more = one('[data-talk-more]');
  var askForm = one('[data-ai-form]'), askInput = one('input', askForm);
  var FIRST = more.innerHTML; // 묻기 전의 추천 질문
  var calm = !sheet.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function move(el, from, to, ms, wait) {
    if (!calm) el.animate([from, to], { duration: ms, delay: wait || 0, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' });
  }
  function rise(el, wait) { move(el, { opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }, 280, wait); }
  // 놓인 자리가 바뀐 것은 옛 자리에서 미끄러져 온다
  function slide(el, old) {
    var dy = old.top - el.getBoundingClientRect().top;
    if (dy) move(el, { transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }, 360);
  }
  // 고르지 않은 추천 질문은 제자리에서 사라진다(고른 것은 내 말풍선이 되어 올라간다)
  function dropChips(picked) {
    if (!more.hidden && !calm) {
      var ghost = more.cloneNode(true);
      ghost.removeAttribute('data-talk-more');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.classList.add('talk-more--gone');
      ghost.style.top = more.offsetTop + 'px';
      all('button', more).forEach(function (b, i) {
        ghost.children[i].disabled = true;
        if (b === picked) ghost.children[i].style.visibility = 'hidden';
      });
      sheet.appendChild(ghost);
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
      setTimeout(function () { ghost.remove(); }, 160);
    }
    more.hidden = true;
  }
  // 새로 붙은 곳까지 따라 내려간다. 답이 길면 물은 말이 머리 바로 아래에 오는 데까지만
  function follow(me) {
    if (window.Nov.current() !== 'ai-chat') return;
    var page = sheet.closest('.screen');
    var top = me.offsetTop - one('.aic-gnb', sheet).offsetHeight - 12;
    page.scrollTo({ top: Math.min(top, page.scrollHeight - page.clientHeight), behavior: calm ? 'auto' : 'smooth' });
  }

  function ask(text, chip) {
    var first = !sheet.classList.contains('is-talk');
    var tabs = one('.tabs', sheet);
    var from = (chip || askInput).getBoundingClientRect(), oldAsk = askForm.getBoundingClientRect(), oldTabs = tabs.getBoundingClientRect();
    dropChips(chip);
    sheet.classList.add('is-talk');
    askForm.style.removeProperty('--y');
    sheet.style.removeProperty('--kb-pad');
    askInput.placeholder = '이어서 물어보세요';
    askInput.removeAttribute('data-autofocus'); // 답에서 다른 화면을 보고 돌아올 때 키보드가 대화를 가리지 않게

    var me = document.createElement('li');
    me.className = 'talk-me';
    me.tabIndex = -1;
    me.innerHTML = '<p class="t-14m c-white talk-q"></p>';
    me.firstChild.textContent = text;
    talk.appendChild(me);
    var li = document.createElement('li');
    li.className = 'talk-ai talk-wait';
    li.innerHTML = '<p class="dots" aria-label="답을 쓰는 중"><i></i><i></i><i></i></p>';
    talk.appendChild(li);
    if (chip || first) me.focus({ preventScroll: true }); // 폰 키보드를 내려 답이 보이게 한다

    // 누른 칩(또는 입력창)의 글자 자리에서 내 말풍선 자리로 옮겨 간다
    var to = me.getBoundingClientRect();
    var dx = from.left + (chip ? 34 : 0) - to.left - 15, dy = from.top + from.height / 2 - to.top - to.height / 2;
    move(me, { transform: 'translate(' + dx + 'px,' + dy + 'px)', backgroundColor: '#fff' }, { transform: 'none', backgroundColor: getComputedStyle(me).backgroundColor }, 360);
    move(me.firstChild, { color: '#000' }, { color: '#fff' }, 360);
    rise(li, 200);
    follow(me); // 미끄러지는 탭바가 화면 길이를 늘리기 전에 갈 곳을 정한다
    slide(askForm, oldAsk);
    slide(tabs, oldTabs);

    setTimeout(function () {
      if (!li.isConnected) return; // 그사이 새 대화를 시작했다
      var t = answerOf(text);
      var small = li.getBoundingClientRect();
      li.classList.remove('talk-wait');
      li.textContent = '';
      Array.prototype.forEach.call(t.content.querySelector('div').children, function (el) { li.appendChild(el.cloneNode(true)); });
      // 점 셋이 있던 말풍선이 그대로 커지며 답이 된다
      var big = li.getBoundingClientRect();
      move(li, { clipPath: 'inset(-14px ' + (big.width - small.width) + 'px ' + (big.height - small.height) + 'px -1px round 0 12px 12px 12px)' }, { clipPath: 'inset(-14px -1px -1px -1px round 0 12px 12px 12px)' }, 320);
      Array.prototype.forEach.call(li.children, function (el, i) { rise(el, 80 + i * 60); });
      more.textContent = '';
      more.setAttribute('aria-label', '이어서 물어보세요');
      more.hidden = !!one('.talk-wait', talk); // 답을 더 기다리는 중이면 그 답 뒤에 낸다
      t.getAttribute('data-next').split('|').forEach(function (q, i) {
        var b = document.createElement('button');
        b.className = 'aic-chip t-14m';
        b.type = 'button';
        b.setAttribute('data-act', 'ask');
        b.setAttribute('data-v', q);
        b.innerHTML = '<img src="assets/ai/spark.svg" width="18" height="18" alt="">';
        b.appendChild(document.createTextNode(q));
        more.appendChild(b);
        rise(b, 260 + i * 60);
      });
      follow(me);
    }, 900);
  }
  ACT.ask = ask;
  // 아이폰: 키보드가 떠도 화면 높이는 그대로고, 화면을 넘기며 준 포커스(preventScroll, js/app.js)에는 입력창을 올려 주지도 않아 키보드에 가린다
  // → 묻기 전의 입력창을 추천 질문과 키보드 사이 가운데로 올린다(보이는 높이 = visualViewport). 키보드 위 도구 막대가 그 높이에서 안 빠져도 가리지 않게 바닥에 붙이지 않는다
  // 안드로이드·PC 에는 navigator.standalone 이 없다
  function overKeyboard() {
    var typing = document.activeElement === askInput && !sheet.classList.contains('is-talk');
    if (navigator.standalone === undefined || !(typing || askForm.style.getPropertyValue('--y') || sheet.style.getPropertyValue('--kb-pad'))) return;
    var old = askForm.getBoundingClientRect(), view = window.visualViewport;
    askForm.style.removeProperty('--y');
    if (!typing) {
      sheet.style.removeProperty('--kb-pad');
    } else {
      var end = view.offsetTop + view.height - old.height;
      var base = askForm.getBoundingClientRect();
      if (base.top > end) {
        var gap = function () { return (end - more.getBoundingClientRect().bottom) / 2; };
        if (gap() < 12) {
          var page = sheet.closest('.screen'), need = Math.ceil(24 - gap() * 2);
          var cur = parseFloat(sheet.style.getPropertyValue('--kb-pad')) || 0;
          sheet.style.setProperty('--kb-pad', Math.max(cur, page.scrollTop + need) + 'px');
          page.scrollTop += need; // 작은 폰: 질문도 함께 올린다
          base = askForm.getBoundingClientRect();
        }
        askForm.style.setProperty('--y', end - Math.max(gap(), 12) - base.top + 'px');
      } else {
        sheet.style.removeProperty('--kb-pad');
      }
    }
    slide(askForm, old);
  }
  if (window.visualViewport) ['resize', 'scroll'].forEach(function (type) { window.visualViewport.addEventListener(type, overKeyboard); });
  askInput.addEventListener('blur', overKeyboard);
  // 새로 들어오면 새 대화로 시작하고, 답에서 다른 화면을 보고 돌아오면(또는 거기서 다시 물으러 오면) 하던 대화를 잇는다
  ENTER['ai-chat'] = function (dir) {
    var way = window.Nov.stack();
    if (dir === 'pop' || way.indexOf('ai-chat') < way.length - 1) return;
    all('li', talk).slice(1).forEach(function (li) { li.remove(); });
    more.innerHTML = FIRST;
    more.setAttribute('aria-label', '이런 걸 물어보세요');
    more.hidden = false;
    sheet.classList.remove('is-talk');
    askForm.style.removeProperty('--y');
    sheet.style.removeProperty('--kb-pad');
    askInput.value = askInput.placeholder = '';
    askInput.setAttribute('data-autofocus', '');
    sheet.closest('.screen').scrollTop = 0;
  };

  /* ── 검색 ── */
  function search(term) {
    one('#q').value = term;
    var box = one('[data-recent]');
    var list = one('.chips', box);
    all('li', list).forEach(function (li) { if (one('a', li).getAttribute('data-term') === term) li.remove(); });
    var li = document.createElement('li');
    li.innerHTML = '<span class="pill pill--x"><a class="tap" href="#/list"></a><button class="tap" type="button" data-act="unterm"><svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2L8 8M8 2L2 8"/></svg></button></span>';
    var a = one('a', li);
    a.textContent = term;
    a.setAttribute('data-term', term);
    one('button', li).setAttribute('aria-label', term + ' 지우기');
    list.insertBefore(li, list.firstChild);
    all('li', list).slice(6).forEach(function (old) { old.remove(); });
    box.hidden = false;
    document.dispatchEvent(new CustomEvent('find', { detail: { q: term } })); // js/market.js 가 목록을 거른다
  }
  ACT.unterm = function (v, el) {
    el.closest('li').remove();
    one('[data-recent]').hidden = !one('[data-recent] li');
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-term]');
    if (a) { search(a.getAttribute('data-term')); return; }
    if (e.target.closest('[data-clear-recent]')) {
      all('[data-recent] li').forEach(function (li) { li.remove(); });
      one('[data-recent]').hidden = true;
    }
  });

  /* ── 뉴스: 보유 종목과 주제를 함께 거른다 ── */
  // 기사의 data-about 에 주제를 적는다(여러 개면 쉼표로). data-only 기사는 그 주제를 골랐을 때만 나온다
  var NEWS = { kind: 'all', topic: '', pick: '' };
  var newsGroups = all('.nw-group');
  newsGroups.forEach(function (g) { g._sub = one('.nw-gsub', g).innerHTML; });

  function about(row, topic) { return row.getAttribute('data-about').split(',').indexOf(topic) >= 0; }
  function setKind(kind) {
    NEWS.kind = kind;
    all('.nw-holds [data-v]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === kind)); });
    if (kind === 'all') one('.nw-holds').scrollLeft = 0;
  }
  function drawNews() {
    var topic = NEWS.topic, none = one('[data-news-none]'), left = 0;
    // 주제마다 앞세울 묶음(data-first)이 있으면 맨 위로
    newsGroups.slice().sort(function (a, b) { return (b.getAttribute('data-first') === topic) - (a.getAttribute('data-first') === topic); })
      .forEach(function (g) { none.parentNode.insertBefore(g, none); });
    newsGroups.forEach(function (g) {
      var n = 0;
      all('[data-about]', g).forEach(function (row) {
        row.hidden = topic ? !about(row, topic) : row.hasAttribute('data-only');
        if (!row.hidden) n += 1;
      });
      g.hidden = !n || (NEWS.kind !== 'all' && g.getAttribute('data-kind') !== NEWS.kind);
      if (!g.hidden) left += n;
      if (topic) one('.nw-gsub', g).textContent = topic + ' 소식 ' + n + '개'; else one('.nw-gsub', g).innerHTML = g._sub;
    });
    all('.nw-topics [data-v]').forEach(function (b) {
      var on = b.getAttribute('data-v') === topic;
      b.setAttribute('aria-pressed', String(on));
      if (b.hasAttribute('data-more')) b.hidden = !on; // 줄에 없던 주제는 골랐을 때만 칩이 생긴다
    });
    none.hidden = left > 0;
    bind('nw-none', left ? '' : NEWS.kind + '에는 ' + topic + ' 소식이 아직 없어요.');
    bind('nw-wide', topic + ' 소식 모두 보기');
  }
  ACT.topic = function (v) { NEWS.topic = NEWS.topic === v ? '' : v; drawNews(); };
  ACT['topic-wide'] = function () { setKind('all'); drawNews(); };

  function drawTopics() {
    var pick = NEWS.pick, chip = one('#dlg-topic .pill[data-v="' + pick + '"]');
    all('#dlg-topic .pill').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === pick)); });
    need('topic', !!pick);
    bind('tp-go', chip ? (chip.getAttribute('data-short') || pick) + ' 소식 ' + all('#news-list [data-about]').filter(function (row) { return about(row, pick); }).length + '개 보기' : '주제를 골라 주세요');
  }
  // 창에서 고르면 종목은 '전체'로 되돌린다 → 버튼에 적힌 개수와 보이는 개수가 같다
  function applyTopic(topic) {
    setKind('all');
    NEWS.topic = topic;
    drawNews();
    window.Nov.close(document.getElementById('dlg-topic'));
  }
  ACT['topic-pick'] = function (v) { NEWS.pick = NEWS.pick === v ? '' : v; drawTopics(); };
  ACT['topic-go'] = function () { applyTopic(NEWS.pick); };
  ACT['topic-all'] = function () { applyTopic(''); };
  document.addEventListener('dialog:open', function (e) {
    if (e.detail.id === 'dlg-topic') { NEWS.pick = NEWS.topic; drawTopics(); }
  });

  /* ── AI 탭의 증시 캘린더: 앞뒤 주로 넘긴다 ── */
  // 2026년 4월 19일(일)부터 다섯 주. 처음 보이는 주는 4월 26일 주다. 일정은 같은 화면의 .ai-events[data-weeks]
  var WEEKS = 5;
  var week = 1;
  var days = all('[data-week] .ai-days-track > span');
  function dayAt(k) { // k: 일요일 0 ~ 토요일 6. 가장자리에 비치는 앞날(-1)과 뒷날(7·8)도 있다
    var d = new Date(2026, 3, 19 + week * 7 + k);
    return '<small>' + '일월화수목금토'.charAt(d.getDay()) + '</small>' + d.getDate();
  }
  ACT.week = function (by) {
    week = clamp(week + Number(by), 0, WEEKS - 1);
    days.forEach(function (el, i) { el.innerHTML = dayAt(i - 1); });
    all('.ai-events').forEach(function (ul) { ul.hidden = ul.getAttribute('data-weeks').split(' ').indexOf(String(week)) < 0; });
    one('[data-act="week"][data-v="-1"]').disabled = week === 0;
    one('[data-act="week"][data-v="1"]').disabled = week === WEEKS - 1;
    one('[data-week]').scrollLeft = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [one('.ai-days-track'), one('.ai-events:not([hidden])')].forEach(function (el) {
      if (el.animate) el.animate([{ opacity: 0, transform: 'translateX(' + Number(by) * 24 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
    });
  };

  /* ── 증시 캘린더: 일정이 잡힌 4·5월만 ── */
  var MONTHS = {
    4: { blank: 3, days: 30, marks: { 23: 'report', 30: 'report' } },
    5: { blank: 5, days: 31, marks: { 12: 'index', 14: 'pay', 21: 'report', 28: 'index' } }
  };
  var month = 4;
  function drawMonth() {
    var m = MONTHS[month];
    var html = '';
    for (var k = 0; k < m.blank; k++) html += '<span></span>';
    for (var d = 1; d <= m.days; d++) {
      var today = month === 4 && d === 20;
      html += '<span class="cal-day' + (month === 4 && d < 20 ? ' is-past' : today ? ' is-today' : '') + '"' + (today ? ' aria-current="date"' : '') + '><b>' + d + '</b>' + (m.marks[d] ? '<i class="dot dot--' + m.marks[d] + '"></i>' : '') + '</span>';
    }
    one('[data-cal-grid]').innerHTML = html;
    one('[data-cal-title]').textContent = '2026년 ' + month + '월';
    one('[data-cal-move="-1"]').disabled = !MONTHS[month - 1];
    one('[data-cal-move="1"]').disabled = !MONTHS[month + 1];
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cal-move]');
    if (!b) return;
    var by = Number(b.getAttribute('data-cal-move'));
    month = by ? month + by : 4;
    drawMonth();
  });

  /* ── 내 투자 현황 (AC-1): 다크 요약 비중 막대·범례 탭 ↔ 3D 글래스 스와이프 덱 ↔ 하단 보유 종목 양방향 연동 ── */
  var INV_NAMES = ['고배당 ETF', '반도체·AI ETF', '소비·채권 ETF'];
  var invRoot = screen('invest');
  var invDeck = one('[data-inv-deck]', invRoot);
  var invCards = all('[data-inv-card]', invRoot);
  var invTabs = all('[data-inv-tab]', invRoot);
  var invSegs = all('[data-inv-seg]', invRoot);
  var invDots = all('[data-inv-dot]', invRoot);
  var invPanels = all('[data-inv-panel]', invRoot);
  var invSecTitle = one('[data-inv-sec-title]', invRoot);
  var invPrefBtns = all('[data-act="theme-like"]', invRoot);
  var invIdx = 0;
  var invPref = [null, null, null];
  var invLockUntil = 0;
  var invScrollTimer = 0;

  function invStep() {
    if (invCards.length > 1) {
      var d = invCards[1].offsetLeft - invCards[0].offsetLeft;
      if (d > 0) return d;
    }
    return (invCards[0] ? invCards[0].offsetWidth : 316) + 10;
  }
  function invDrawPref() {
    var cur = invPref[invIdx];
    invPrefBtns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === cur));
    });
  }
  function setInvestTheme(k, opts) {
    opts = opts || {};
    k = clamp(Number(k) || 0, 0, INV_NAMES.length - 1);
    invIdx = k;
    invTabs.forEach(function (t, j) {
      var on = j === k;
      t.setAttribute('aria-selected', String(on));
      if (on) t.removeAttribute('tabindex'); else t.setAttribute('tabindex', '-1');
    });
    invSegs.forEach(function (s, j) { s.classList.toggle('is-on', j === k); });
    invCards.forEach(function (c, j) { c.classList.toggle('is-on', j === k); });
    invDots.forEach(function (d, j) {
      d.classList.toggle('is-on', j === k);
      d.setAttribute('aria-current', String(j === k));
    });
    invPanels.forEach(function (p, j) { p.hidden = j !== k; });
    if (invSecTitle) invSecTitle.textContent = INV_NAMES[k] + '에 담긴 상품 2개';
    invDrawPref();
    if (opts.scroll !== false && invDeck) {
      var target = Math.round(k * invStep());
      var instant = !!opts.instant || calm;
      invLockUntil = Date.now() + (instant ? 450 : 650);
      if (instant) invDeck.scrollLeft = target;
      else invDeck.scrollTo({ left: target, behavior: 'smooth' });
    }
  }
  ENTER.invest = function (dir) {
    if (dir !== 'pop') invIdx = 0;
    invLockUntil = Date.now() + 500;
    setInvestTheme(invIdx, { instant: true });
    requestAnimationFrame(function () {
      if (window.Nov.current() === 'invest') {
        invLockUntil = Date.now() + 400;
        invDeck.scrollLeft = Math.round(invIdx * invStep());
      }
    });
  };
  ACT['theme-like'] = function (v) {
    var name = INV_NAMES[invIdx];
    if (invPref[invIdx] === v) {
      invPref[invIdx] = null;
      invDrawPref();
      toast(name + ' 비중 요청을 취소했어요');
      return;
    }
    invPref[invIdx] = v;
    invDrawPref();
    toast('다음 조정부터 ' + name + ' 비중을 ' + (v === 'more' ? '늘릴게요' : '줄일게요'));
  };
  if (invRoot && invDeck) {
    invRoot.addEventListener('click', function (e) {
      var seg = e.target.closest('[data-inv-seg]');
      if (seg) { setInvestTheme(seg.getAttribute('data-inv-seg')); return; }
      var dot = e.target.closest('[data-inv-dot]');
      if (dot) { setInvestTheme(dot.getAttribute('data-inv-dot')); return; }
      var card = e.target.closest('[data-inv-card]');
      if (card && !invDragMoved) {
        var idx = Number(card.getAttribute('data-inv-card'));
        if (idx !== invIdx) setInvestTheme(idx);
      }
    });
    invDeck.addEventListener('scroll', function () {
      if (invDrag || Date.now() < invLockUntil || window.Nov.current() !== 'invest' || window.Nov.moving() || invRoot.classList.contains('is-hidden')) return;
      clearTimeout(invScrollTimer);
      invScrollTimer = setTimeout(function () {
        if (invDrag || Date.now() < invLockUntil || window.Nov.current() !== 'invest' || window.Nov.moving() || invRoot.classList.contains('is-hidden')) return;
        var step = invStep();
        if (!step) return;
        var near = clamp(Math.round(invDeck.scrollLeft / step), 0, INV_NAMES.length - 1);
        if (near !== invIdx) setInvestTheme(near, { scroll: false });
      }, 60);
    }, { passive: true });
    // 마우스 드래그로도 가로 스와이프 가능 (모바일 터치는 기본 scroll-snap 사용)
    var invDrag = null, invDragMoved = false;
    invDeck.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button) return;
      invDrag = { id: e.pointerId, x: e.clientX, left: invDeck.scrollLeft, moved: false };
      invDragMoved = false;
      invDeck.classList.add('is-dragging');
    });
    document.addEventListener('pointermove', function (e) {
      if (!invDrag || e.pointerId !== invDrag.id) return;
      var dx = e.clientX - invDrag.x;
      if (Math.abs(dx) > 6) invDrag.moved = true;
      invDeck.scrollLeft = invDrag.left - dx;
    });
    function endInvDrag(e) {
      if (!invDrag || (e && e.pointerId !== invDrag.id)) return;
      var d = invDrag;
      invDrag = null;
      invDeck.classList.remove('is-dragging');
      invDragMoved = d.moved;
      if (!d.moved) return;
      var dx = (e ? e.clientX : d.x) - d.x;
      var next = Math.abs(dx) >= 32 ? clamp(invIdx + (dx < 0 ? 1 : -1), 0, INV_NAMES.length - 1)
        : clamp(Math.round(invDeck.scrollLeft / invStep()), 0, INV_NAMES.length - 1);
      setInvestTheme(next);
      setTimeout(function () { invDragMoved = false; }, 0);
    }
    document.addEventListener('pointerup', endInvDrag);
    document.addEventListener('pointercancel', endInvDrag);
    invDeck.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  /* ── 칼럼 저장 ── */
  ACT.save = function (v, el) {
    var on = el.getAttribute('aria-pressed') !== 'true';
    el.setAttribute('aria-pressed', String(on));
    el.textContent = on ? '저장했어요' : '저장하기';
  };

  /* ── 내 정보 ── */
  // 처음 값은 화면(index.html 의 data-screen="me")에 적힌 글에서 읽는다 → 예시 정보를 바꿀 때 그 화면만 고치면 된다
  function mine(key) { return read(one('[data-bind="' + key + '"]', screen('me'))); }
  var ME = { name: mine('me-name'), birth: mine('me-birth'), phone: mine('me-phone'), addr: mine('me-addr'), nick: one('[data-in="nick"]').value, mail: '', job: '' };
  function drawMe() {
    bind('me-name', ME.name);
    bind('me-phone', ME.phone);
    bind('me-addr', ME.addr);
    bind('ad-now', ME.addr + (/군$/.test(ME.addr) ? '이에요' : '예요'));
  }
  drawMe();

  ACT.logout = function () { window.Nov.tab('home'); };
  // 탈퇴는 가진 자산을 모두 정리해야 할 수 있다. 시연이라 '자산 정리하러 가기' 로 다녀오면 정리한 것으로 친다
  var LEAVE = { went: false, clear: false };
  function drawLeave() {
    var ok = LEAVE.clear;
    bind('lv-t', ok ? '자산을 모두 정리했어요' : '아직 자산이 남아 있어요');
    bind('lv-d', ok ? '이제 탈퇴할 수 있어요.' : '모두 팔고 출금한 뒤에 탈퇴할 수 있어요.');
    bind('lv-inv', ok ? '0원' : '21,340원');
    bind('lv-cash', ok ? '0원' : won(CASH));
    one('[data-left]').hidden = ok;
    need('leave', ok && checked(one('[data-check="leave"]')));
  }
  ENTER.leave = function (dir) {
    if (dir === 'pop' && LEAVE.went) LEAVE.clear = true;
    LEAVE.went = false;
    drawLeave();
  };
  document.addEventListener('click', function (e) { if (e.target.closest('[data-left]')) LEAVE.went = true; });
  ACT.leave = function () { window.Nov.finish('leave-done', 'menu'); };
  ACT['ask-stop'] = function () { bind('st-what', brief(names('stop'), '가지')); window.Nov.finish('stop-done', 'stop'); };
  ACT['ask-erase'] = function () { bind('er-what', brief(names('erase'), '가지')); window.Nov.finish('erase-done', 'erase'); };

  // 프로필 사진: 노브 그림 · 내 사진 · 처음 사진
  function setPhoto(src, kind) {
    all('[data-avatar]').forEach(function (img) {
      img.src = src;
      img.parentNode.classList.toggle('avatar--art', kind === 'art');
      img.parentNode.classList.toggle('avatar--photo', kind === 'photo');
    });
  }
  ACT.photo = function (v) {
    setPhoto(v ? 'assets/art/' + v + '.webp' : 'assets/img/profile.png', v ? 'art' : '');
    all('.pic').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v)); });
    window.Nov.close(document.getElementById('dlg-photo'));
  };
  ACT['photo-in'] = function (v) {
    var input = one('[data-photo-file]');
    if (v === 'shot') input.setAttribute('capture', 'user'); else input.removeAttribute('capture');
    input.click();
  };

  // 부르는 이름을 바꾸면 '○○님' 이라고 부르는 곳을 모두 바꾼다
  function callMe(nick) {
    if (!nick || nick === ME.nick) return;
    var old = ME.nick + '님';
    function swap(root) {
      var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) if (walk.currentNode.data.indexOf(old) >= 0) walk.currentNode.data = walk.currentNode.data.split(old).join(nick + '님');
    }
    swap(one('.nov'));
    all('template').forEach(function (t) { swap(t.content); });
    ME.nick = nick;
  }
  ACT['me-save'] = function () {
    var mail = one('[data-in="mail"]');
    if (mail.value.trim() && !mail.checkValidity()) { mail.focus(); mail.reportValidity(); return; }
    callMe(one('[data-in="nick"]').value.trim());
    ME.mail = mail.value.trim();
    ME.job = read(one('[data-one="job"] [aria-pressed="true"]'));
    ['nick', 'mail', 'job'].forEach(function (key) {
      bind('me-' + key, ME[key]);
      all('[data-more-of="me-' + key + '"]').forEach(function (li) { li.hidden = !ME[key]; });
    });
    window.Nov.unwind('me');
  };

  // 틀린 정보 고치기
  var ROADS = [
    ['서울특별시 중구 세종대로 110', '서울특별시청'], ['서울특별시 종로구 세종대로 175', '세종문화회관'], ['서울특별시 종로구 세종대로 209', '정부서울청사'],
    ['경기도 수원시 팔달구 효원로 241', '수원시청'], ['서울특별시 용산구 서빙고로 137', '국립중앙박물관'], ['서울특별시 서초구 남부순환로 2406', '예술의전당'],
    ['서울특별시 중구 을지로 281', '동대문디자인플라자'], ['부산광역시 연제구 중앙대로 1001', '부산광역시청'], ['대전광역시 서구 둔산로 100', '대전광역시청'],
    ['제주특별자치도 제주시 문연로 6', '제주특별자치도청']
  ];
  function findRoads(text) {
    var key = text.replace(/\s/g, '');
    var hits = key ? ROADS.filter(function (r) { return r.join('').replace(/\s/g, '').indexOf(key) >= 0; }) : [];
    var list = one('[data-roads]');
    var row = list._row = list._row || list.firstElementChild.cloneNode(true);
    list.textContent = '';
    hits.forEach(function (r, k) {
      var li = row.cloneNode(true);
      if (k) li.className = 'ln-t';
      one('[role="radio"]', li).setAttribute('aria-checked', String(!k));
      one('.t-16s', li).textContent = r[0];
      one('.t-13m', li).textContent = r[1];
      list.appendChild(li);
    });
    list.hidden = !hits.length;
    one('[data-roads-none]').hidden = hits.length > 0;
    bind('fd-n', hits.length);
    need('road', hits.length > 0);
  }
  ACT['addr-pick'] = function () {
    bind('ad-road', read(one('[data-roads] [aria-checked="true"] .t-16s')));
    window.Nov.unwind('fix-address');
  };

  // 인증번호: 3분 안에 넣기. 화면을 떠나면 시계도 멈춘다
  var codeTimer = null, codeLeft = 178;
  function drawCode() { bind('ph-left', Math.floor(codeLeft / 60) + ':' + ('0' + codeLeft % 60).slice(-2)); }
  function startCode(sec) {
    clearInterval(codeTimer);
    codeLeft = sec;
    drawCode();
    codeTimer = setInterval(function () {
      if (window.Nov.current() !== 'fix-phone') { clearInterval(codeTimer); return; }
      codeLeft -= 1;
      drawCode();
      if (codeLeft <= 0) { clearInterval(codeTimer); codeNote('시간이 지났어요. ‘다시 받기’를 눌러 주세요.', true); }
    }, 1000);
  }
  function codeNote(text, bad) {
    bind('ph-note', text);
    all('[data-bind="ph-note"]').forEach(function (el) { el.classList.toggle('is-up', !!bad); });
  }
  ENTER['fix-phone'] = function () {
    one('[data-in="code"]').value = '';
    codeNote('인증번호는 3분 안에 넣어 주세요.');
    startCode(178);
  };
  ACT.code = function () {
    var input = one('[data-in="code"]');
    input.value = '';
    codeNote('새 인증번호를 보냈어요.');
    startCode(180);
    input.focus();
  };
  ACT.fix = function (what) {
    if (what === 'phone') {
      var phone = one('[data-in="phone"]'), code = one('[data-in="code"]');
      if (!/^01\d-\d{3,4}-\d{4}$/.test(phone.value)) { codeNote('새 전화번호를 끝까지 적어 주세요.', true); phone.focus(); return; }
      if (codeLeft <= 0) { codeNote('시간이 지났어요. ‘다시 받기’를 눌러 주세요.', true); return; }
      if (code.value.length < 6) { codeNote('인증번호 6자리를 넣어 주세요.', true); code.focus(); return; }
      if (same6(code.value)) { codeNote('인증번호가 맞지 않아요.', true); code.focus(); return; }
      ME.phone = phone.value.slice(0, 5) + '***-****';
      drawMe();
      bind('fx-phone', '전화번호 · 방금 바뀜');
    } else if (what === 'addr') {
      ME.addr = read(one('[data-bind="ad-road"]')).split(' ').filter(function (w) { return /[시도구군]$/.test(w); }).join(' '); // 시·구까지만 보인다
      drawMe();
      bind('fx-addr', '주소 · 방금 바뀜');
    } else {
      bind('fx-name', '성명 · 방금 확인');
    }
    // 들어온 곳으로 돌아간다: 내 정보에서 바로 왔으면 내 정보, 아니면 틀린 정보 고치기
    var past = window.Nov.stack();
    window.Nov.unwind(past[past.length - 2] === 'me' ? 'me' : 'fix-info');
  };

  /* ── 전화 상담: 상담원이 걸어 준다 ── */
  var callWho = '고객센터';
  function callWhen() { return read(one('[data-call] [aria-checked="true"]')); }
  function drawCall() { var w = callWhen(); bind('ca-pick', w === '지금 바로' ? w + ' · 10분 안' : w); }
  ENTER.call = function (dir, from) {
    if (dir !== 'push') return; // 번호를 바꾸고 돌아오면 고른 때를 그대로 둔다
    callWho = from === 'privacy-officer' ? '개인정보 담당자' : '고객센터';
    all('[data-call] [role="radio"]').forEach(function (r, k) { r.setAttribute('aria-checked', String(!k)); });
    drawCall();
  };
  ACT.call = function () {
    var w = callWhen();
    bind('ca-when', w);
    bind('ca-who', callWho);
    bind('ca-desc', (w === '지금 바로' ? '10분 안에' : w + '에') + ' 상담원이 전화드려요.');
    window.Nov.finish('call-done', 'call');
  };

  /* ── 파일: 내 정보 내려받기 · 약관과 상품 문서 ── */
  var FILE = { list: [], excel: false, ready: false, timer: 0 };
  var SHORT = ['가입 정보', '설문', '투자와 주문', '포인트와 잔돈', '연결한 곳 정보'];

  function drawFileDone() {
    var on = FILE.ready;
    bind('fl-title', on ? '파일이 준비됐어요' : '파일을 만들기 시작했어요');
    bind('fl-desc', on ? '지금 바로 내려받거나 나중에 알림에서 받을 수 있어요.' : '1분쯤 걸려요. 다 되면 알림으로 알려드려요.');
    bind('fl-bell-t', on ? '파일 생성이 끝났어요' : '다 되면 알림을 보내요');
    bind('fl-bell-d', on ? '지금 바로 받거나 알림에서도 다시 열 수 있어요' : '알림을 누르면 파일을 받을 수 있어요');
    all('[data-file-state]', screen('my-file-done')).forEach(function (el) {
      el.hidden = (el.getAttribute('data-file-state') === 'ready') !== on;
    });
  }
  ENTER['my-file-done'] = drawFileDone;

  ACT['file-make'] = function () {
    clearTimeout(FILE.timer);
    FILE.ready = false;
    var boxes = all('[data-picks="file"] [role="checkbox"]');
    FILE.list = picked('file').map(function (b) { return boxes.indexOf(b); });
    FILE.excel = one('[data-file-type]').lastElementChild.getAttribute('aria-pressed') === 'true';
    bind('fl-n', FILE.list.length);
    bind('fl-short', FILE.list.map(function (k) { return SHORT[k]; }).join(', '));
    bind('fl-type', FILE.excel ? '엑셀이에요' : 'PDF예요');
    bind('fl-ext', FILE.excel ? '엑셀' : 'PDF');
    var list = one('[data-file-list]');
    var row = list.firstElementChild.cloneNode(true);
    list.textContent = '';
    FILE.list.forEach(function (k, j) {
      var li = row.cloneNode(true);
      if (j) li.className = 'ln-t';
      one('.t-16s', li).textContent = read(one('.t-16s', boxes[k]));
      one('.t-13m', li).textContent = read(one('.t-13m', boxes[k]));
      list.appendChild(li);
    });
    drawFileDone();
    window.Nov.finish('my-file-done', 'my-file');
    FILE.timer = setTimeout(fileReady, 4000); // 실제로는 1분쯤
  };
  function fileReady() {
    FILE.ready = true;
    drawFileDone();
    var li = one('[data-file-ready]');
    li.hidden = false;
    if (!one('[data-new]', li)) one('.t-16s', li).insertAdjacentHTML('afterend', '<i class="dot-new ml-6" data-new></i>');
    countNew();
  }
  // 내 정보 표: [묶음 이름, [[이름, 값], …]]
  function myData() {
    var a = Q.kept || answers();
    var rows = function (sel, name, value) { return all(sel).map(function (r) { return [name(r), value(r)]; }); };
    var book = [
      ['가입 정보', [['성명', ME.name], ['생년월일', ME.birth], ['전화번호', ME.phone], ['주소', ME.addr]].concat(ME.mail ? [['이메일', ME.mail]] : [], ME.job ? [['직업', ME.job]] : [])],
      ['투자 성향 설문', [['투자 유형', '적극투자형']].concat(rows('[data-doc]', function (r) { return read(r.previousElementSibling); }, function (r) { return a[r.getAttribute('data-doc')].t; }))],
      ['투자와 주문 내역', [['내 투자', '21,340원'], ['4월 14일 분배금', '110원'], ['4월 8일 판매 · CoRE 반도체TOP10레버리지 2주', '12,400원'], ['3월 16일 구매 · NOVA 미국S&P500배당귀족 1주', '3,480원'], ['3월 3일 구매 · CoRE 미국S&P500배당귀족커버드콜(합성) 1주', '7,280원']]],
      ['포인트와 잔돈', [['모인 포인트', won(points)]].concat(rows('#log-list li', function (r) { return read(one('.t-16s, .t-16m, .t-14s, .t-14m', r)); }, function (r) { return '+' + num(Number(r.getAttribute('data-n'))) + '원'; }))],
      ['연결한 곳에서 불러온 정보', LINKS.map(function (k) { return [BANKS[k].name + ' · ' + BANKS[k].acct, BANKS[k].no]; })]
    ];
    return (FILE.list.length ? FILE.list : [0, 1, 2, 3]).map(function (k) { return book[k]; });
  }
  ACT['file-get'] = function () {
    var data = myData();
    if (FILE.excel) {
      var lines = ['묶음,이름,값'];
      data.forEach(function (g) { g[1].forEach(function (r) { lines.push([g[0], r[0], r[1]].map(function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; }).join(',')); }); });
      saveFile('노브 내 정보.csv', new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }));
      return;
    }
    var page = [['h', '노브 내 정보'], ['s', '2026. 4. 20에 만들었어요 · 시연용 자료예요']];
    data.forEach(function (g) { page.push(['t', g[0]]); g[1].forEach(function (r) { page.push(['r', r[0], r[1]]); }); });
    savePdf('노브 내 정보', page);
  };
  // 약관은 지금 화면의 조항을, 상품 문서는 예시 문서를 PDF 로 받는다
  ACT.doc = function (name) {
    var page = [['h', name]];
    var terms = /^(서비스 이용약관|개인정보처리방침|전자금융거래|마이데이터)/.test(name);
    if (terms) {
      var id = { '서비': 'terms-service', '개인': 'terms-privacy', '전자': 'terms-efin', '마이': 'terms-mydata' }[name.slice(0, 2)];
      page.push(['s', /\(/.test(name) ? '지난 약관 · 시연용 예시 문서예요' : '2026. 3. 2부터 쓰고 있어요 · 시연용 문서예요']);
      all('[data-fold]', screen(id)).forEach(function (b) {
        page.push(['t', read(one('.fold-t', b))], ['p', read(document.getElementById(b.getAttribute('aria-controls')))]);
      });
    } else {
      page.push(['s', (D.byId[window.Nov.item()] || D.list[0]).n], ['p', '이 파일은 화면을 보여 드리려고 만든 예시 문서예요.'], ['p', '실제 문서는 운용사 홈페이지와 금융감독원 전자공시에서 볼 수 있어요.']);
    }
    savePdf(name, page);
  };

  function saveFile(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  // 한글 글꼴을 파일에 넣지 않으려고, 글을 A4 그림으로 그려 PDF 로 묶는다
  // 줄 종류: h 큰 제목 · s 설명 · t 묶음 제목 · p 문단 · r 이름과 값
  function savePdf(name, lines) {
    var W = 1190, H = 1684, M = 110, pages = [], c, y;
    function sheet() {
      var el = document.createElement('canvas');
      el.width = W;
      el.height = H;
      c = el.getContext('2d');
      c.fillStyle = '#fff';
      c.fillRect(0, 0, W, H);
      c.textBaseline = 'top';
      y = M;
      pages.push(el);
    }
    function text(str, font, color, width, lead) {
      c.font = font;
      var line = '';
      var out = [];
      str.split(' ').forEach(function (w) {
        if (line && c.measureText(line + ' ' + w).width > width) { out.push(line); line = w; } else line = line ? line + ' ' + w : w;
      });
      out.concat(line).forEach(function (l) {
        if (y + lead > H - M) sheet();
        c.font = font;
        c.fillStyle = color;
        c.fillText(l, M, y);
        y += lead;
      });
    }
    var face = 'px ' + getComputedStyle(document.querySelector('.has-font') || document.body).fontFamily; // 화면과 같은 글꼴
    sheet();
    lines.forEach(function (l) {
      if (l[0] === 'h') text(l[1], '600 44' + face, '#181d27', W - M * 2, 60);
      if (l[0] === 's') { y += 6; text(l[1], '500 24' + face, '#6b6f73', W - M * 2, 34); }
      if (l[0] === 't') { y += 44; if (y > H - M - 120) sheet(); text(l[1], '600 30' + face, '#181d27', W - M * 2, 46); }
      if (l[0] === 'p') { y += 8; text(l[1], '400 26' + face, '#3b434a', W - M * 2, 42); }
      if (l[0] === 'r') {
        y += 8;
        if (y > H - M - 42) sheet();
        var top = y;
        text(l[1], '500 24' + face, '#6b6f73', W - M * 2 - 380, 36);
        c.font = '500 24' + face;
        c.fillStyle = '#181d27';
        c.textAlign = 'right';
        if (y > top) c.fillText(l[2], W - M, top);
        c.textAlign = 'left';
      }
    });

    var body = '%PDF-1.4\n', at = [];
    function obj(s) { at.push(body.length); body += at.length + ' 0 obj\n' + s + '\nendobj\n'; }
    obj('<< /Type /Catalog /Pages 2 0 R >>');
    obj('<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map(function (p, k) { return 3 + k * 3 + ' 0 R'; }).join(' ') + '] >>');
    pages.forEach(function (p, k) {
      var id = 3 + k * 3;
      var jpg = atob(p.toDataURL('image/jpeg', 0.9).split(',')[1]);
      var draw = 'q 595 0 0 842 0 0 cm /I Do Q';
      obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I ' + (id + 1) + ' 0 R >> >> /Contents ' + (id + 2) + ' 0 R >>');
      obj('<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n' + jpg + '\nendstream');
      obj('<< /Length ' + draw.length + ' >>\nstream\n' + draw + '\nendstream');
    });
    var end = body.length;
    body += 'xref\n0 ' + (at.length + 1) + '\n0000000000 65535 f \n' + at.map(function (n) { return ('000000000' + n).slice(-10) + ' 00000 n \n'; }).join('') +
      'trailer\n<< /Size ' + (at.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + end + '\n%%EOF';
    var bytes = new Uint8Array(body.length);
    for (var k = 0; k < body.length; k++) bytes[k] = body.charCodeAt(k);
    saveFile(name.replace(/[\\/:*?"<>|]/g, '') + '.pdf', new Blob([bytes], { type: 'application/pdf' }));
  }

  /* ── 부품이 알려 주는 일 나눠 주기 ── */
  document.addEventListener('pick', function (e) {
    var t = e.target, el = e.detail.el, on = e.detail.on;
    var has = function (sel) { return t.closest(sel); };
    if (has('[data-q8]')) drawTerm();
    else if (has('[data-screen="survey-16"]')) drawFields();
    else if (has('[data-pay]')) setMarket(has('[data-pay]').getAttribute('data-pay'), el === el.parentNode.lastElementChild);
    else if (has('[data-send-to]')) { sendTo = el.getAttribute('data-v'); drawMoney('s'); }
    else if (has('[data-fill-from]')) { fillFrom = el.getAttribute('data-v'); drawMoney('c'); }
    else if (has('[data-picks]')) drawPicks(has('[data-picks]').getAttribute('data-picks'));
    else if (has('.inv-leg')) setInvestTheme(el.getAttribute('data-inv-tab'));
    else if (has('.nw-holds')) { setKind(el.getAttribute('data-v')); drawNews(); }
    else if (has('[data-call]')) drawCall();
    else if (has('[data-check]')) drawLeave();
    else if (has('[data-agree]')) write(one('[data-agree-t]', t.closest('.row')), on ? '2026. 4. 20 동의' : '동의하지 않음');
    else if (has('[data-alarm]')) {
      var kind = has('[data-alarm]').getAttribute('data-alarm');
      if (kind === 'all') setAlarms(on);
      if (kind === 'one') setAlarm(on);
      if (kind === 'quiet') { QUIET.on = on; drawQuiet(); }
    }
  });
  document.addEventListener('step', function (e) {
    var key = e.detail.key.split('-');
    if (key[0] === 'qt') stepQuiet(key[1], e.detail.by);
    else if (key[0] === 'b' || key[0] === 's') stepOrder(key[0], key[1], e.detail.by);
  });
  document.addEventListener('key', function (e) {
    var who = e.detail.who;
    if (who === 'v' || who === 'n') typePin(who, e.detail.key); else typeMoney(who, e.detail.key);
  });
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.hasAttribute('data-q1')) drawIncome();
    else if (el.closest('[data-split]')) drawSplit();
    else if (el.hasAttribute('data-q14')) drawWave();
    else if (el.closest('[data-mail-form]')) countMail();
    else if (el.getAttribute('data-in') === 'code') el.value = el.value.replace(/\D/g, '').slice(0, 6);
    else if (el.getAttribute('data-in') === 'phone') {
      var d = el.value.replace(/\D/g, '').slice(0, 11);
      el.value = d.length < 4 ? d : d.length < 8 ? d.slice(0, 3) + '-' + d.slice(3) : d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(-4);
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target, n = el.files ? el.files.length : 0;
    if (el.hasAttribute('data-mail-file')) bind('ml-photo', n > 3 ? '3장까지만 붙일 수 있어요' : n ? n + '장 붙였어요' : '3장까지');
    if (el.hasAttribute('data-photo-file') && n) {
      setPhoto(URL.createObjectURL(el.files[0]), 'photo');
      all('.pic').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      window.Nov.close(document.getElementById('dlg-photo'));
      el.value = '';
    }
  });
  document.addEventListener('submit', function (e) {
    var form = e.target;
    var input = one('input', form);
    var text = input ? input.value.trim() : '';
    if (form.hasAttribute('data-mail-form')) { e.preventDefault(); sendMail(form); return; }
    if (form.hasAttribute('data-find-form')) { e.preventDefault(); input.blur(); findRoads(text); return; }
    if (!form.matches('[data-ai-form], [data-chat-form], [data-search]')) return;
    e.preventDefault();
    if (!text) return;
    if (form.hasAttribute('data-search')) { input.blur(); window.Nov.go('list'); search(text); return; }
    input.value = '';
    if (form.hasAttribute('data-ai-form')) ask(text); else chat(text);
  });

  // js/market.js 가 함께 쓰는 것
  window.Nov.act = ACT;
  window.Nov.enter = ENTER;
  window.Nov.bind = bind;
  window.Nov.look = look;
  window.Nov.favs = function () { return FAVS; };

  // 이 파일이 화면보다 늦게 실행됐으면 지금 화면을 맞춰 놓는다
  if (window.Nov) enter(window.Nov.current(), null, '');
})();
