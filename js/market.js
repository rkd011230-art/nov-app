// Nov · 상품 화면: 상품마다 다른 상세 · 차트 기간 · 목록 거르기와 찾기 · 관심 묶음
// 값과 계산은 js/products.js(NovData), 관심 상품과 주문은 js/flows.js 가 맡는다. 여기서는 그 값을 화면에 옮긴다
//
//   #/detail?p=상품      그 상품으로 그린다. 상품이 없으면 index.html 에 적힌 기준 상품 그대로
//   data-open="dlg-span"  볼 기간 정하기. 연 화면(상세 · 지수 셋)의 차트에 적용된다
//   data-open="dlg-filter" 필터. 연 화면(목록 · 관심)에 적용된다
//   #/list 로 새로 들어오면 목록은 늘 처음 상태(모두 · 정렬 칩은 모두 꺼짐 = 107 시안의 순서). 찾기(find 이벤트)와 '○○ 상품 보기' 는 들어간 뒤에 거른다
(function () {
  'use strict';

  var D = window.NovData, Nov = window.Nov;
  var ACT = Nov.act, ENTER = Nov.enter, bind = Nov.bind, look = Nov.look;
  var BASE = D.list[0];

  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function one(sel, root) { return (root || document).querySelector(sel); }
  function screen(name) { return one('.screen[data-screen="' + name + '"]'); }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>'); }
  function html(sel, text, root) { one(sel, root).innerHTML = esc(text); }
  function chips(tags) { return tags.map(function (t) { return '<span class="chip t-11s">' + esc(t) + '</span>'; }).join(''); }
  function tint(up) { return up ? 'is-up' : 'is-down'; }
  function press(list, el) { list.forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); }); }
  // 켜고 끄는 그림 단추(필터 · 볼 기간): 처음 그림을 적어 두고 바꿔 끼운다
  function swap(button, on, src) {
    var img = one('img', button);
    if (!img.hasAttribute('data-off')) img.setAttribute('data-off', img.getAttribute('src'));
    img.setAttribute('src', on ? src : img.getAttribute('data-off'));
  }

  /* ── 상품 상세 ── */
  var page = one('.detail', screen('detail'));
  var first = page.innerHTML; // 기준 상품을 그린 그대로. 상품이 바뀔 때마다 여기서 다시 시작한다
  var shown = BASE;
  var spans = {};             // 상품마다 마지막으로 보던 기간
  var LOGO = { 캐터필러: 'detail/logo-caterpillar.png', '로퍼 테크놀로지': 'detail/logo-roper.png', 월마트: 'detail/logo-walmart.png', '맥코믹 앤 컴퍼니': 'detail/logo-mccormick.png', 맥도날드: 'detail/logo-mcdonalds.png', 클로락스: 'detail/logo-clorox.png', '스탠리 블랙 앤 데커': 'detail/logo-stanley.png',
    삼성전자: 'insider/samsung.png', SK하이닉스: 'insider/skhynix-44.svg', 두산에너빌리티: 'insider/doosan-44.svg', KB금융: 'insider/kb-44.svg', 리노공업: 'insider/lino-44.png', 호텔신라: 'insider/shilla-44.png', 카카오: 'insider/kakao-44.png', 알파벳: 'ai/google.png' };
  var MARK = { NOVA: 'news/logo-n.svg', EQUIS: 'news/logo-e.svg', METU: 'news/logo-m.svg' };

  function logo(name) {
    return LOGO[name] ? '<img src="assets/' + LOGO[name] + '" width="28" height="28" alt="">' : '<i class="dt-logo-t" aria-hidden="true">' + esc(name.charAt(0)) + '</i>';
  }
  function art(name) { return '<img class="dt-card-art" src="assets/art/' + name + '.webp" width="68" height="68" alt="">'; }

  function drawDetail(p) {
    shown = p;
    page.innerHTML = first;
    if (p !== BASE) fillDetail(p, D.view(p));
    var q = p === BASE ? '' : '?p=' + p.id;
    one('.dt-go', page).setAttribute('href', '#/order-buy' + q);
    one('.dt-sell', page).setAttribute('href', '#/order-sell' + q);
    // 가진 상품이면 버튼 위에 한 줄(몇 주 · 살 때보다 얼마)과 판매하기가 나온다(2026-12-30). 전에는 상세에서 팔 길이 없었다
    var own = window.NovOwn(p);
    all('[data-own]', page).forEach(function (el) { el.hidden = !own; });
    if (own) one('.dt-own', page).innerHTML = own.qty + '주 보유 중 · 살 때보다 <em class="' + (own.gain < 0 ? 'is-down' : 'is-up') + '">' + (own.gain < 0 ? '-' : '+') + D.won(Math.abs(own.gain)) + '</em>';
    hearts(page);
  }
  function fillDetail(p, v) {
    function put(sel, text) { html(sel, text, page); }
    function rows(sel, list) { all(sel, page).forEach(function (row, i) { row.innerHTML = '<dt>' + esc(list[i][0]) + '</dt><dd>' + esc(list[i][1]) + '</dd>'; }); }

    // 요약
    one('[data-fav]', page).setAttribute('data-fav', favName(p));
    put('.dt-risk', v.risk);
    one('.dt-risk', page).classList.add('dt-risk--' + v.level);
    if (v.level === 6) one('.dt-risk', page).insertAdjacentHTML('beforeend', '<img src="assets/icons/warn-16.svg" width="16" height="16" alt="">');
    put('.dt-name', v.name);
    put('.dt-price', D.won(v.price));
    one('.dt-summary .chip-row', page).innerHTML = chips(p.tags);

    // 한눈에 보기
    var cards = all('.dt-card', page);
    html('p', v.prem, cards[0]);
    html('.dt-card-chip', v.premV, cards[0]);
    html('p', v.give, cards[1]);
    if (!v.pay) { one('img', cards[1]).outerHTML = art('chart'); cards[1].classList.add('dt-card--art'); }
    html('p', v.theme, cards[2]);
    one('img', cards[2]).outerHTML = art(v.art);
    cards[2].classList.add('dt-card--art');

    // 요약(소개·분배율·거래빈도)
    if (MARK[p.brand]) { var mark = one('.dt-info-logo', page); mark.src = 'assets/' + MARK[p.brand]; mark.alt = p.brand; }
    put('.dt-info h2', v.name);
    put('.dt-info > p', v.intro);
    var stats = all('.dt-stats dd', page);
    stats[0].textContent = v.rate;
    stats[1].textContent = v.trade;

    // 투자 비중
    put('.dt-band-lead', v.lead);
    function moved(h) { return '<em' + (h.m === '0%' ? '' : ' class="' + tint(h.up) + '"') + '>' + h.m + '</em>'; }
    var same = JSON.stringify(v.hold) === JSON.stringify(D.view(BASE).hold); // 담은 것이 기준 상품과 같으면 놓인 순서도 그대로
    if (!same) one('.dt-holdings', page).innerHTML = [v.hold.slice(0, 4), v.hold.slice(4)].map(function (line) {
      return '<div>' + line.map(function (h) { return '<span class="dt-co t-12m">' + logo(h.t) + '<span>' + esc(h.t) + ' ' + moved(h) + '</span></span>'; }).join('') + '</div>';
    }).join('');
    put('.dt-shares > p', v.split);
    one('.dt-shares ul', page).innerHTML = v.hold.map(function (h) {
      return '<li>' + logo(h.t) + '<p class="t-16m">' + esc(h.t) + '<small class="t-13m">한 달 ' + moved(h) + '</small></p><p class="t-16s">' + h.won + '<small class="t-13m">' + h.w + '</small></p></li>';
    }).join('') + (v.etc ? '<li class="dt-shares-etc"><p class="t-16m">' + esc(v.etc.t) + '</p><p class="t-16s"><small class="t-13m">' + v.etc.w + '</small>' + v.etc.won + '</p></li>' : '');

    // 위험
    if (v.level !== 2) one('.dt-gauge > img', page).src = 'assets/detail/gauge-' + v.level + '.svg';
    one('.dt-gauge', page).classList.add('dt-gauge--' + v.level);
    put('.dt-gauge-chip', v.risk);
    put('.dt-gauge-num', v.grade);
    put('.dt-risk-desc', v.riskText);
    all('.dt-risk-card', page).forEach(function (card, i) {
      html('p', v.cards[i][0] + '\n' + v.cards[i][1], card);
      html('strong', v.cards[i][2], card);
    });

    // 분배금
    if (v.pay) {
      put('.dt-pay-big b', D.num(v.pay.amount));
      put('.dt-pay-desc', v.pay.text);
      var open = v.pay.rows.length <= 8; // 세 달마다 주는 상품은 줄이 적어 처음부터 다 보인다
      one('#pay-rows', page).innerHTML = v.pay.rows.map(function (r, i) {
        var kind = (i > 3 && !open ? 'is-extra' : '') + (r.year ? ' dt-year' : '');
        return '<li' + (kind ? ' class="' + kind.trim() + '"' : '') + '><span>' + (r.year || r.t) + (r.wait ? ' <em class="dt-pay-chip">지급예정</em>' : '') + '</span><span>' + r.v + '</span></li>';
      }).join('');
      one('.dt-pay-more', page).hidden = open;
    } else {
      put('.dt-pay-big b', '0');
      one('.dt-pay-title .dt-note', page).hidden = true;
      put('.dt-pay-desc', '분배금을 나눠 주지 않고\n상품 가격에 그대로 더해요.');
      one('#pay-rows', page).hidden = one('.dt-pay-more', page).hidden = true;
    }

    // 산 사람들의 수익률
    var n = v.invest.n;
    put('.dt-inv-head', '10명 중 ' + n + '명이 수익을 보고 있어요.');
    one('.dt-ratio', page).setAttribute('aria-label', '수익 중 ' + n + '명, 손실 중 ' + (10 - n) + '명');
    one('.dt-ratio span', page).style.width = n * 10 + '%';
    var labels = all('.dt-ratio-labels span', page);
    labels[0].textContent = '수익 중 ' + n + '명';
    labels[1].textContent = '손실 중 ' + (10 - n) + '명';
    put('.dt-hold h3', v.invest.head);
    one('.dt-hold ul', page).innerHTML = v.invest.rows.map(function (r) {
      return '<li' + (r.best ? ' class="is-best"' : r.lost ? ' class="is-lost"' : '') + '><span class="t-14m">' + r.t + '</span><span class="bar"><i style="width:' + r.w.toFixed(2) + '%"></i></span><b class="t-14s">' + r.v + '</b></li>';
    }).join('');

    // 상세정보
    var facts = all('.dt-facts', page);
    facts[0].id = 'dt-facts1';
    facts[1].id = 'dt-facts2';
    rows('#dt-facts1 > div', v.facts);
    rows('#dt-facts2 > div', v.deals);
    put('.dt-fact-note', v.dealNote);

    drawPrice('1일');
    drawGain(0);
  }

  // 누적 수익률의 한 칸. k: 0 1주 · 1 1달 · 2 3달 · 3 1년 · 4 상장이후. 기준 상품의 1주는 처음 그림 그대로
  function drawGain(k) {
    var img = one('.dt-graph img', page), g = D.gain(shown, k, 362), why = D.view(shown).why;
    var kept = shown === BASE && !k;
    img.classList.toggle('is-tall', !kept);
    img.src = kept ? 'assets/detail/chart-return.svg' : D.picture(g, 362, 144);
    html('.dt-big:not(.dt-pay-big) b', kept ? '5.8' : g.text, page);
    html('.dt-return-desc', typeof why === 'string' ? why : why[g.up ? 0 : 1], page);
    all('.dt-graph .axis', page).slice(1).forEach(function (el, i) { el.textContent = kept ? 8 - i * 2 : g.axis[i]; });
  }

  ENTER.detail = function (dir) {
    var p = D.byId[Nov.item()] || BASE;
    if (dir === 'push') delete spans[p.id];
    if (dir === 'push' || p !== shown) drawDetail(p);
    if (spans[p.id]) drawSpan(spans[p.id]);
  };

  /* ── 차트 기간: 상세 · 코스피 · 코스닥 · S&P500 ── */
  // key: '1일' '1주' '3달' '1년' '5년' 또는 직접 정한 { t: 글, m: 몇 달, v: 시트에서 고른 것 }
  var KEYS = ['1일', '1주', '3달', '1년', '5년'];
  var CHART = {}; // 지수 화면마다 처음 그림과 지금 기간

  function drawSpan(key) {
    var name = Nov.current() in CHART ? Nov.current() : 'detail';
    var root = screen(name);
    if (name === 'detail') { spans[shown.id] = key; drawPrice(key); } else { CHART[name].key = key; drawIndex(name, key); }
    var tune = one('.dt-filter', root), own = typeof key === 'object';
    press(all('.dt-period [aria-pressed]', root), own ? null : all('.dt-period [aria-pressed]', root)[KEYS.indexOf(key)]);
    swap(tune, own, 'assets/icons/tune-32-on.svg');
    tune.setAttribute('aria-label', own ? '볼 기간 정하기, 지금 ' + key.t : '볼 기간 정하기');
  }
  function label(key) { return typeof key === 'object' ? key.t : key; }

  function drawPrice(key) {
    var c = D.span(shown, key, 358), img = one('.dt-chart', page), text = one('.dt-change', page);
    var kept = shown === BASE && key === '1일';
    img.src = kept ? 'assets/detail/chart-main.svg' : D.picture(c, 358, 142);
    img.alt = (key === '1일' ? '오늘' : '최근 ' + label(key)) + ' 가격 그래프';
    text.textContent = c.text;
    text.classList.toggle('is-down', !c.up);
  }

  ['index', 'index-kosdaq', 'index-sp500'].forEach(function (name) {
    var box = one('.idx-chart', screen(name)), text = one('.t-24s + .t-14m', screen(name));
    CHART[name] = { key: '1일', box: box, text: text, html: box.innerHTML, say: text.textContent, up: text.classList.contains('is-up') };
    ENTER[name] = function (dir) { if (dir === 'push' && CHART[name].key !== '1일') drawSpan('1일'); };
  });
  function drawIndex(name, key) {
    var o = CHART[name], day = key === '1일';
    var c = day ? { up: o.up, text: o.say } : D.indexSpan(name, key, 360);
    o.text.textContent = c.text;
    look(o.text, c.up, 'is-up', 'is-down');
    if (day) { o.box.innerHTML = o.html; return; }
    o.box.innerHTML = '<img src="' + D.picture(c, 360, 142, c.base) + '" width="360" height="142" alt="최근 ' + label(key) + ' ' + screen(name).getAttribute('aria-label').replace('&', '&amp;') + ' 그래프">' +
      c.ev.map(function (e) {
        return '<span class="idx-ev' + (c.up ? '' : ' idx-ev--dn') + '" style="--x:' + (e.x / 3.6).toFixed(2) + '%;top:' + (e.y - (c.up ? 42 : 5)).toFixed(1) + 'px"><em class="t-11s">' + esc(e.t) + '</em><i></i></span>';
      }).join('') + '<span class="t-11m c-sub idx-base" style="top:' + (c.base + (c.up ? 4 : -19)).toFixed(1) + 'px">' + c.was + '</span>';
  }

  /* ── 볼 기간 정하기 시트: 자주 보는 기간 칩과 '언제부터' 가 서로 맞물린다 ── */
  var SPAN = { v: '6', m: 6, max: 0 };
  function spanChips() { return all('[data-act="span-pick"]'); }
  function monthsOf(v) { return v === 'year' ? 3 : v === 'all' ? SPAN.max : Number(v); } // 올해 = 1월부터
  function drawSheet() {
    var year = SPAN.v === 'year', whole = SPAN.v === 'all';
    var name = year ? '올해' : whole ? '상장 이후' : D.spanName(SPAN.m);
    press(spanChips(), spanChips().filter(function (b) { return b.getAttribute('data-v') === SPAN.v; })[0]);
    bind('sp-from', D.spanFrom(SPAN.m));
    bind('sp-for', year ? '올해 들어 오늘까지 보여드려요.' : whole ? '상장한 날부터 오늘까지 보여드려요.' : '오늘까지 ' + name + '을 보여드려요.');
    bind('sp-go', name + ' 보기');
    one('[data-stepper="span"] [data-step="-1"]').disabled = SPAN.m >= SPAN.max;
    one('[data-stepper="span"] [data-step="1"]').disabled = SPAN.m <= 1;
  }
  function openSpan() {
    var index = Nov.current() in CHART;
    var key = index ? CHART[Nov.current()].key : spans[shown.id];
    SPAN.max = index ? 120 : Math.max(1, Math.floor(D.months(shown)));
    spanChips().forEach(function (b) { // 지수에는 상장한 날이 없고, 새 상품에는 3년 전이 없다
      var v = b.getAttribute('data-v');
      b.hidden = v === 'all' ? index : v !== 'year' && Number(v) > SPAN.max;
    });
    SPAN.v = key && key.v !== undefined ? key.v : '6';
    SPAN.m = key && key.v !== undefined ? Math.round(key.m) : 6;
    if (SPAN.v === 'year' || SPAN.v === 'all') SPAN.m = monthsOf(SPAN.v);
    drawSheet();
  }
  ACT['span-pick'] = function (v) { SPAN.v = v; SPAN.m = monthsOf(v); drawSheet(); };
  ACT['span-day'] = function () { drawSpan('1일'); Nov.closeAll(); };
  ACT['span-go'] = function () {
    var year = SPAN.v === 'year', whole = SPAN.v === 'all';
    drawSpan({ v: SPAN.v, t: year ? '올해' : whole ? '상장 이후' : D.spanName(SPAN.m), m: year ? 3.6 : whole ? D.months(shown) : SPAN.m });
    Nov.closeAll();
  };
  document.addEventListener('step', function (e) {
    if (e.detail.key !== 'span') return;
    SPAN.m = Math.min(SPAN.max, Math.max(1, SPAN.m - e.detail.by)); // 더하기 = 뒷달부터 = 짧아진다
    var chip = spanChips().filter(function (b) { return !b.hidden && monthsOf(b.getAttribute('data-v')) === SPAN.m; })[0];
    SPAN.v = chip ? chip.getAttribute('data-v') : '';
    drawSheet();
  });

  /* ── 하트: 새로 그린 카드와 상세도 js/flows.js 의 관심 상품과 맞춘다 ── */
  var favNames = {}; // 상품 → 화면에 적힌 하트 이름(띄어쓰기까지)
  all('[data-fav]').forEach(function (b) {
    var p = D.byName(b.getAttribute('data-fav'));
    if (p && !favNames[p.id]) favNames[p.id] = b.getAttribute('data-fav');
  });
  function favName(p) { return favNames[p.id] || p.n; }
  function hearts(root) {
    all('[data-fav]', root).forEach(function (b) {
      var on = Nov.favs().indexOf(b.getAttribute('data-fav')) >= 0;
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? '관심 해제' : '관심 등록');
    });
  }

  /* ── 상품 목록 ── */
  var LIST = { q: '', sel: [], sort: '' }; // sort 가 비면 처음 놓인 순서
  var list = screen('list');
  var cols = all('.products-col', list);
  var plan = cols.map(function (col) { return all('.product', col).map(own); }); // 처음 두 열에 놓인 상품
  var cards = {};
  all('.product', cols[0].parentNode).forEach(function (el) { cards[own(el).id] = el; });

  function own(card) { return D.byName(one('.product-link', card).textContent) || D.byName(one('[data-fav]', card).getAttribute('data-fav')); }
  function card(p) {
    if (cards[p.id]) return cards[p.id];
    var el = cards[p.id] = document.createElement('article');
    el.className = 'product';
    // 이름은 띄어 쓴 곳과 n2 가 나눈 곳에서만 줄이 바뀐다
    var at = 0, name = '';
    p.n2.forEach(function (part, i) { var to = p.n.indexOf(part, at); name += (i ? (to > at ? ' ' : '<wbr>') : '') + '<span class="one">' + esc(part) + '</span>'; at = to + part.length; });
    el.innerHTML = '<h3 class="product-name t-14m"><a class="product-link" href="' + D.link(p) + '">' + name + '</a></h3>' +
      '<p class="product-price t-20s">' + D.won(p.p[0]) + '</p><p class="product-change t-12m ' + tint(p.p[1] >= 0) + '">' + D.change(p) + '</p>' +
      '<div class="chip-row">' + chips(p.tags.slice(0, 2)) + (p.risk === 6 ? '<img class="product-warn" src="assets/icons/warn-16.svg" width="16" height="16" alt="매우 높은 위험">' : '') + '</div>' +
      '<img class="product-chart" src="' + D.picture(D.mini(p), 159, 69) + '" width="159" height="69" alt="">' +
      '<button class="fav" type="button" data-fav="' + esc(favName(p)) + '"><img class="fav-on" src="assets/icons/fav-on-32.svg" width="32" height="32" alt=""><img class="fav-off" src="assets/icons/fav-off-32.svg" width="32" height="32" alt=""></button>';
    return el;
  }
  // 정렬한 까닭 한 줄
  function why(el, p, note) {
    var line = one('.product-why', el);
    if (!note || !note.note) { if (line) line.remove(); return; }
    if (!line) {
      line = document.createElement('p');
      line.className = 'product-why t-12m';
      one('.chip-row', el).insertAdjacentElement('afterend', line);
    }
    line.textContent = note.note(p);
  }
  // 배치하지 않은 목록의 높이를 재면 31장을 한꺼번에 배치하느라 멈춘다 → 그때는 재지 않고 한 열에 넣어 두었다가, 화면이 준비되면(js/app.js 의 screen:ready) 다시 놓는다
  var loose = false;
  function deal(items) { // 짧은 열에 이어 놓는다. 한 열에 모두 놓고 높이를 한 번에 읽어 나눈다: 놓을 때마다 물으면 그때마다 다시 배치한다
    items.forEach(function (p) { why(card(p), p, D.note[LIST.sort]); cols[0].appendChild(card(p)); });
    if (loose || !items.length) return;
    var gap = parseFloat(getComputedStyle(cols[0]).rowGap);
    var tall = items.map(function (p) { return card(p).offsetHeight + gap; });
    var h = [tall.reduce(function (left, t) { return left - t; }, cols[0].offsetHeight), cols[1].children.length ? cols[1].offsetHeight : -gap];
    items.forEach(function (p, i) {
      var k = h[1] < h[0] ? 1 : 0;
      h[k] += tall[i];
      if (k) cols[1].appendChild(card(p));
    });
  }

  // 받침이 있으면 앞의 조사
  function josa(word, yes, no) {
    var c = word.charCodeAt(word.length - 1) - 0xAC00;
    return word + (c >= 0 && c < 11172 ? (c % 28 ? yes : no) : /[LMNR013678]$/i.test(word) ? yes : no);
  }
  function drawList() {
    loose = list.matches('.is-hidden:not(.is-ready, .is-seen)');
    var got = LIST.q ? D.search(D.list, LIST.q) : { list: D.list };
    var rest = D.sort(D.filter(got.list, LIST.sel), LIST.sort);
    var found = one('[data-list-found]', list), none = one('[data-list-none]', list);
    var asked = !!LIST.q && got.list.length > 0;

    cols.forEach(function (col) { col.textContent = ''; });
    if (!LIST.q && !LIST.sel.length && !LIST.sort) { // 아무것도 고르지 않았을 때는 원래 놓인 자리 그대로, 나머지는 그 아래로
      plan.forEach(function (col, k) { col.forEach(function (p) { why(card(p), p); cols[k].appendChild(card(p)); }); });
      rest = rest.filter(function (p) { return plan[0].indexOf(p) < 0 && plan[1].indexOf(p) < 0; });
    }
    deal(rest);
    hearts(cols[0].parentNode);

    found.hidden = !asked || !rest.length;
    if (asked) found.textContent = (D.alias[LIST.q] ? '‘' + LIST.q + '’ 관련 상품 ' : got.held ? josa(LIST.q, '이', '가') + ' 담긴 상품 ' : '‘' + LIST.q + '’ 상품 ') + rest.length + '개';
    drawConds(one('[data-list-conds]', list), LIST.sel);
    none.hidden = rest.length > 0;
    if (!rest.length) {
      none.firstElementChild.textContent = got.list.length ? '고른 조건에 맞는 상품이 없어요.' : '‘' + LIST.q + '’ 상품을 찾지 못했어요.';
      none.lastElementChild.textContent = got.list.length ? '조건 모두 지우기' : '모든 상품 보기';
    }
    drawFilterButton(one('.filter-btn', list), LIST.sel);
    one('#q').value = LIST.q;
  }
  function sortBy(key) {
    LIST.sort = key;
    press(all('.sort-chip', list), all('.sort-chip', list).filter(function (b) { return b.textContent === key; })[0]);
  }
  function showList(next) { // 처음 상태에서 next 만 바꿔 보여준다
    LIST.q = next && next.q || '';
    LIST.sel = next && next.sel ? next.sel.slice() : [];
    sortBy('');
    drawList();
    if (!loose) toTop(); // 건드리면 배치부터 한다
  }
  function toTop() {
    one('.list-filters', list).scrollLeft = 0;
    list.scrollTop = 0;
  }
  ENTER.list = function (dir) { if (dir === 'push') showList(); };
  document.addEventListener('find', function (e) { showList({ q: e.detail.q }); });
  ACT['list-all'] = function () {
    if (D.search(D.list, LIST.q || '').list.length) LIST.sel = []; else { LIST.q = ''; LIST.sel = []; }
    drawList();
  };
  // 검색어를 지우면 바로 모두 보인다
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-clear="q"]') && LIST.q) { LIST.q = ''; drawList(); }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.closest('.list-header') && !one('#q').value.trim() && LIST.q) { LIST.q = ''; drawList(); }
  });

  /* ── 관심: 하트 누른 상품을 묶음 칩과 필터로 거른다 ── */
  var WATCH = { topic: '#배당', sel: [] };
  var watch = screen('watch');
  function inWatch(p) { return (!WATCH.topic || D.topic[WATCH.topic].is(p)) && D.filter([p], WATCH.sel).length > 0; }
  function drawWatch() {
    var rows = all('.wt-list > [data-item]', watch), left = 0;
    rows.forEach(function (row) {
      row.hidden = !inWatch(D.byName(row.getAttribute('data-item')));
      if (!row.hidden) left += 1;
    });
    press(all('.wt-topic', watch), all('.wt-topic', watch).filter(function (b) { return b.textContent === WATCH.topic; })[0]);
    drawConds(one('[data-watch-conds]', watch), WATCH.sel);
    drawFilterButton(one('.wt-filter', watch), WATCH.sel);
    var none = one('[data-watch-none]', watch), topic = D.topic[WATCH.topic];
    none.hidden = !rows.length || left > 0;
    if (none.hidden) return;
    none.firstElementChild.textContent = WATCH.sel.length ? '고른 조건에 맞는 상품이 없어요.' : '하트를 누른 ' + topic.t + ' 상품이 없어요.';
    none.lastElementChild.textContent = WATCH.sel.length ? '조건 모두 지우기' : topic.t + ' 상품 보기';
  }
  ACT['watch-none'] = function () {
    if (WATCH.sel.length) { WATCH.sel = []; drawWatch(); return; }
    Nov.go('list');
    showList(D.topic[WATCH.topic].go);
  };
  document.addEventListener('favs', function (e) {
    var p = e.detail.added && D.byName(e.detail.added);
    if (p && !inWatch(p)) { WATCH.topic = ''; WATCH.sel = []; } // 방금 넣은 상품이 걸러져 안 보이는 일이 없게
    drawWatch();
  });

  /* ── 필터 시트: 연 화면의 조건을 보여 주고, '○개 상품 보기' 를 눌러야 적용된다 ── */
  var sheet = document.getElementById('dlg-filter');
  var X = '<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2L8 8M8 2L2 8"/></svg>';
  var picked = [];
  var options = all('.flt-pane > ul').map(function (ul) { return all('.flt-opt', ul); });

  function state() { return Nov.current() === 'watch' ? WATCH : LIST; }
  function pool() { // 거를 상품: 관심은 지금 묶음의 하트 누른 상품, 목록은 찾은 상품
    if (state() === LIST) return LIST.q ? D.search(D.list, LIST.q).list : D.list;
    return Nov.favs().map(D.byName).filter(function (p) { return !WATCH.topic || D.topic[WATCH.topic].is(p); });
  }
  function chip(sel) { return '<button class="pill pill--x" type="button" aria-pressed="true" data-cond="' + sel[0] + '|' + esc(sel[1]) + '" aria-label="' + esc(sel[1]) + ' 지우기">' + esc(sel[1]) + X + '</button>'; }
  function without(sel, key) { return sel.filter(function (s) { return s[0] + '|' + s[1] !== key; }); }
  function drawConds(box, sel) {
    box.hidden = !sel.length;
    box.innerHTML = sel.map(chip).join('');
  }
  function drawFilterButton(button, sel) {
    swap(button, sel.length > 0, 'assets/icons/filter-32-on.svg');
    button.setAttribute('aria-label', sel.length ? '필터, 조건 ' + sel.length + '개' : '필터');
  }
  function drawFilter() {
    options.forEach(function (group, c) {
      var some = false;
      group.forEach(function (o) {
        var on = picked.some(function (s) { return s[0] === c && s[1] === o.textContent.trim(); });
        o.setAttribute('aria-checked', String(on));
        some = some || on;
      });
      one('#flt-t' + (c + 1) + ' i').hidden = !some;
    });
    one('[data-flt-chips]', sheet).innerHTML = picked.map(chip).join('');
    bind('flt-n', D.filter(pool(), picked).length + '개');
  }
  ACT['flt-go'] = function () {
    var at = state();
    at.sel = picked.slice();
    if (at === WATCH) drawWatch(); else { drawList(); list.scrollTop = 0; }
    Nov.close(sheet);
  };
  document.addEventListener('dialog:open', function (e) {
    if (e.detail.id === 'dlg-span') openSpan();
    if (e.detail.id === 'dlg-filter') { picked = state().sel.slice(); drawFilter(); }
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-reset]')) { picked = []; drawFilter(); return; }
    var x = e.target.closest('[data-cond]');
    if (!x) return;
    var key = x.getAttribute('data-cond'), at = state();
    if (x.closest('dialog')) { picked = without(picked, key); drawFilter(); return; }
    at.sel = without(at.sel, key);
    if (at === WATCH) drawWatch(); else drawList();
  });

  /* ── 부품이 알려 주는 일 ── */
  document.addEventListener('pick', function (e) {
    var el = e.detail.el, t = e.target;
    if (t.closest('.dt-period')) drawSpan(el.textContent.trim());
    else if (t.closest('.dt-seg')) drawGain(all('button', t).indexOf(el));
    else if (t.closest('.flt-pane')) {
      var c = options.findIndex(function (group) { return group.indexOf(el) >= 0; }), name = el.textContent.trim();
      picked = without(picked, c + '|' + name);
      if (e.detail.on) picked.push([c, name]);
      drawFilter();
    } else if (t.closest('.sort-chips')) {
      sortBy(LIST.sort === el.textContent ? '' : el.textContent); // 켜진 칩을 다시 누르면 처음 순서로
      drawList();
      show(el, one('.list-filters', list));
    } else if (t.closest('.wt-topics')) {
      WATCH.topic = WATCH.topic === el.textContent ? '' : el.textContent; // 켜진 칩을 다시 누르면 모두 보인다
      drawWatch();
      show(el, one('.wt-topics', watch));
    }
  });
  // 가로로 넘기는 줄에서 고른 칩이 다 보이게
  function show(el, box) {
    var a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    var over = a.right + 16 > b.right ? a.right + 16 - b.right : a.left - 16 < b.left ? a.left - 16 - b.left : 0;
    if (over) box.scrollBy({ left: over, behavior: 'smooth' });
  }

  drawWatch();
  drawList();
  document.addEventListener('screen:ready', function (e) { if (e.target === list && loose) { drawList(); toTop(); } });
  if (ENTER[Nov.current()]) ENTER[Nov.current()](null, '');
  page.style.visibility = '';
})();
