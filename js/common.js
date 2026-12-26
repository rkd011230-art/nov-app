// Nov · 공통 동작
(function () {
  'use strict';

  document.addEventListener('click', function (e) {
    // 관심 등록 토글 (그림 교체는 CSS 가 aria-pressed 로 처리)
    var fav = e.target.closest('[data-fav]');
    if (fav) {
      e.preventDefault();
      e.stopPropagation();
      var on = fav.getAttribute('aria-pressed') !== 'true';
      fav.setAttribute('aria-pressed', String(on));
      fav.setAttribute('aria-label', on ? '관심 해제' : '관심 등록');
      return;
    }

    // 새로고침 버튼: 한 바퀴 돌기
    var refresh = e.target.closest('[data-refresh]');
    if (refresh) {
      var icon = refresh.querySelector('img');
      if (icon && icon.animate) {
        icon.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 600, easing: 'ease-in-out' });
      }
      return;
    }

    // 하나만 고르는 칩 묶음 (예: 목록 정렬)
    var opt = e.target.closest('[data-single] > [aria-pressed]');
    if (opt) {
      opt.parentNode.querySelectorAll('[aria-pressed]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === opt));
      });
      opt.parentNode.dispatchEvent(new CustomEvent('pick', { bubbles: true, detail: { el: opt, on: true } }));
      return;
    }

    // 목록 더보기 ↔ 접기 (예: 상세 분배금 내역). 숨은 줄은 CSS 가 .is-open 으로 보인다
    var more = e.target.closest('[data-toggle-rows]');
    if (more) {
      var rows = document.getElementById(more.getAttribute('data-toggle-rows'));
      if (rows) {
        var open = !rows.classList.contains('is-open');
        var was = more.getBoundingClientRect().top;
        rows.classList.toggle('is-open', open);
        // 접으면 줄어든 만큼 화면도 올려, 누른 버튼이 손가락 밑에 그대로 있게 한다
        var pane = more.closest('.screen');
        if (!open && pane) pane.scrollTop += more.getBoundingClientRect().top - was;
        more.setAttribute('aria-expanded', String(open));
        var label = more.querySelector('span');
        if (label) label.textContent = open ? '접기' : '더보기';
      }
      return;
    }

    // 홈 투자 개요 접기 ↔ 펼치기 (홈 A ↔ 홈 B)
    var fold = e.target.closest('[data-fold-home]');
    if (fold) {
      var home = fold.closest('.home');
      if (home) {
        var folded = home.classList.toggle('is-folded');
        var sc = home.closest('.screen'); if (sc) sc.scrollTop = 0;
        var other = home.querySelector(folded ? '.ovm-open' : '.ov-handle');
        if (other) { try { other.focus({ preventScroll: true }); } catch (err) {} }
      }
      return;
    }

    // 카드 펼치기 ↔ 접기 (예: 내부자 거래 카드). 펼친 내용은 CSS 가 .is-open 으로 보인다
    var cardBtn = e.target.closest('[data-toggle-card]');
    if (cardBtn) {
      var card = cardBtn.closest('.ins-card, [data-card]');
      if (card) {
        var opened = !card.classList.contains('is-open');
        card.classList.toggle('is-open', opened);
        cardBtn.setAttribute('aria-expanded', String(opened));
        cardBtn.setAttribute('aria-label', opened ? '접기' : '펼치기');
      }
      return;
    }

    // 검색어 지우기
    var clear = e.target.closest('[data-clear]');
    if (clear) {
      var input = document.getElementById(clear.getAttribute('data-clear'));
      if (input) { input.value = ''; input.focus(); }
    }
    // 화면 이동·뒤로가기는 js/app.js 가 맡는다
  });
})();

// 새 화면이 함께 쓰는 부품: 탭 · 고르기 · 접는 줄 · 거르기 · 빼고 더하기 · 숫자판 · 늘어나는 글자 칸
// 고르거나 누르면 화면을 바꾸고 나서 이벤트로 알린다 → 값이 필요한 일은 js/flows.js 가 듣고 처리한다
//   pick { el, on }   칩·동그라미·네모·토글을 고름 (묶음에서 일어나며, 네모·토글은 그 자신에서)
//   step { key, by }  빼기 · 더하기 (data-stepper 의 이름, -1 또는 1)
//   key  { who, key } 숫자판 (data-keypad 의 이름, 0~9 · 00 · del)
(function () {
  'use strict';

  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function tell(el, type, detail) { el.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: detail || {} })); }

  function selectTab(tab) {
    all('[role="tab"]', tab.closest('[role="tablist"]')).forEach(function (t) {
      var on = t === tab;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', String(on));
      if (on) t.removeAttribute('tabindex'); else t.setAttribute('tabindex', '-1');
      if (panel) panel.hidden = !on;
    });
    tell(tab, 'pick', { el: tab, on: true });
  }

  function selectRadio(radio) {
    var group = radio.closest('[role="radiogroup"]');
    all('[role="radio"]', group).forEach(function (r) { r.setAttribute('aria-checked', String(r === radio)); });
    tell(group, 'pick', { el: radio, on: true });
  }

  // 거르기: 칩의 data-v 와 같은 data-kind 줄만 남긴다. 빈 묶음(data-group)은 숨기고 건수(data-count)를 다시 센다
  function filter(group) {
    var list = document.getElementById(group.getAttribute('data-filter'));
    var chip = group.querySelector('[aria-pressed="true"]');
    if (!list || !chip) return;
    var want = chip.getAttribute('data-v');
    var left = 0;
    all('[data-kind]', list).forEach(function (row) {
      var ok = want === 'all' ? !row.hasAttribute('data-only') : row.getAttribute('data-kind') === want;
      row.hidden = !ok || row.hasAttribute('data-gone'); // data-gone: 연결을 끊어 없어진 곳
      if (!row.hidden) left += 1;
    });
    all('[data-group]', list).forEach(function (g) {
      var rows = all('[data-kind]', g).filter(function (row) { return !row.hidden; });
      var count = g.querySelector('[data-count]');
      g.hidden = !rows.length;
      if (!count) return;
      if (count.getAttribute('data-count') === '+') {
        count.textContent = '+' + rows.reduce(function (n, row) { return n + Number(row.getAttribute('data-n')); }, 0).toLocaleString('ko-KR');
      } else {
        count.textContent = rows.length + count.getAttribute('data-count');
      }
    });
    var none = list.parentNode.querySelector('[data-none]');
    if (none) none.hidden = left > 0;
  }
  document.addEventListener('pick', function (e) {
    var group = e.target.closest('[data-filter]');
    if (group) filter(group);
  });

  document.addEventListener('click', function (e) {
    var tab = e.target.closest('[role="tab"][aria-controls]');
    if (tab) { if (tab.getAttribute('aria-selected') !== 'true') selectTab(tab); return; }

    // 여러 줄에 걸친 묶음에서 하나만 고르기
    var one = e.target.closest('[data-one] [aria-pressed]');
    if (one) {
      var group = one.closest('[data-one]');
      all('[aria-pressed]', group).forEach(function (b) { b.setAttribute('aria-pressed', String(b === one)); });
      tell(group, 'pick', { el: one, on: true });
      return;
    }

    var radio = e.target.closest('[role="radio"]');
    if (radio) { selectRadio(radio); return; }

    var box = e.target.closest('[role="checkbox"], [role="switch"]');
    if (box) {
      var on = box.getAttribute('aria-checked') !== 'true';
      box.setAttribute('aria-checked', String(on));
      tell(box, 'pick', { el: box, on: on });
      return;
    }

    var fold = e.target.closest('[data-fold]');
    if (fold) {
      var open = fold.getAttribute('aria-expanded') !== 'true';
      var body = document.getElementById(fold.getAttribute('aria-controls'));
      fold.setAttribute('aria-expanded', String(open));
      if (body) body.hidden = !open;
      return;
    }

    var key = e.target.closest('[data-key]');
    if (key) tell(key, 'key', { who: key.closest('[data-keypad]').getAttribute('data-keypad'), key: key.getAttribute('data-key') });
  });

  // 빼기 · 더하기: 꾹 누르고 있으면 이어서 바뀐다
  var hold = null;
  function step(b) {
    if (b.disabled) return false;
    tell(b, 'step', { key: b.closest('[data-stepper]').getAttribute('data-stepper'), by: Number(b.getAttribute('data-step')) });
    return true;
  }
  function release() { if (hold) { clearTimeout(hold.timer); hold = hold.count ? { done: true } : null; } }
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('[data-step]');
    hold = null;
    if (!b || e.button) return;
    hold = { count: 0 };
    hold.timer = setTimeout(function again() {
      if (!hold || hold.done || !step(b)) return;
      hold.count += 1;
      hold.timer = setTimeout(again, 90);
    }, 420);
  });
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]');
    if (!b) return;
    if (hold && hold.done) { hold = null; return; } // 꾹 눌러 이미 바뀌었다
    step(b);
  });

  // 키보드: 탭·동그라미는 화살표로 옮기고, 숫자판이 있는 화면에서는 숫자 키가 먹는다
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    var from = e.target.closest && e.target.closest('[role="tab"][aria-controls], [role="radio"]');
    if (by && from) {
      var isTab = from.getAttribute('role') === 'tab';
      var row = all(isTab ? '[role="tab"]' : '[role="radio"]', from.closest(isTab ? '[role="tablist"]' : '[role="radiogroup"]'));
      var to = row[(row.indexOf(from) + by + row.length) % row.length];
      e.preventDefault();
      if (isTab) selectTab(to); else selectRadio(to);
      to.focus();
      return;
    }
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    var digit = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : null;
    var pad = digit && document.querySelector('.screen:not(.is-hidden) [data-keypad]');
    if (pad) { e.preventDefault(); tell(pad, 'key', { who: pad.getAttribute('data-keypad'), key: digit }); }
  });

  // 쓴 만큼 늘어나는 글자 칸
  document.addEventListener('input', function (e) {
    var box = e.target.parentNode;
    if (box && box.classList && box.classList.contains('grow')) box.setAttribute('data-v', e.target.value);
  });
})();
