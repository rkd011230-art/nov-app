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
      return;
    }

    // 목록 더보기 ↔ 접기 (예: 상세 분배금 내역). 숨은 줄은 CSS 가 .is-open 으로 보인다
    var more = e.target.closest('[data-toggle-rows]');
    if (more) {
      var rows = document.getElementById(more.getAttribute('data-toggle-rows'));
      if (rows) {
        var open = !rows.classList.contains('is-open');
        rows.classList.toggle('is-open', open);
        more.setAttribute('aria-expanded', String(open));
        var label = more.querySelector('span');
        if (label) label.textContent = open ? '접기' : '더보기';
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
