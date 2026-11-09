// Nov · 화면 전환 (한 페이지 앱)
// 주소: #/ 홈, #/list 상품 목록, #/detail 상품 상세 … (index.html 의 data-screen). 없는 화면으로 가는 링크는 아무 일도 하지 않는다.
// 앞으로 가기는 새 화면이 오른쪽에서 밀려 들어오고, 뒤로(버튼·브라우저·안드로이드 뒤로)는 반대로 나간다.
// 탭바(data-tab: 홈·뉴스·관심·AI)는 밀지 않고 바로 바꾸고, 기록을 [홈, 탭] 으로 정리한다 → 뒤로 = 탭에서 홈, 홈에서 앱 나가기.
(function () {
  'use strict';

  var screens = {};
  document.querySelectorAll('.screen[data-screen]').forEach(function (el) {
    screens[el.getAttribute('data-screen')] = el;
  });

  var DURATION = 320;
  var EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var current = null;
  var index = 0;        // 앱 안에서 쌓인 기록 깊이 (history.state.i)
  var busy = null;      // 진행 중인 전환 정리 함수

  function nameFromHash(hash) {
    var name = String(hash || '').replace(/^#\/?/, '').split(/[?#]/)[0];
    return name === '' ? 'home' : name;
  }

  function hashFor(name) {
    return name === 'home' ? '#/' : '#/' + name;
  }

  function activate(el) {
    el.classList.remove('is-hidden');
    el.removeAttribute('inert');
    el.removeAttribute('aria-hidden');
  }

  function deactivate(el) {
    el.classList.add('is-hidden');
    el.setAttribute('inert', '');
    el.setAttribute('aria-hidden', 'true');
    el.style.zIndex = '';
  }

  // dir: 'push'(앞으로) | 'pop'(뒤로) | null(애니메이션 없이)
  function show(name, dir) {
    var next = screens[name];
    if (!next || next === current) return;
    if (busy) busy();

    var prev = current;
    current = next;
    activate(next);
    // iPhone 은 누르는 그 순간에 포커스해야 키보드가 올라오므로 전환 애니메이션 전에 미리 준다
    var autofocus = dir && next.querySelector('[data-autofocus]');
    if (autofocus) { try { autofocus.focus({ preventScroll: true }); } catch (e) {} }
    document.title = name === 'home' ? 'Nov' : 'Nov · ' + (next.getAttribute('aria-label') || name);

    if (!prev || !dir || reduceMotion || !next.animate) {
      if (prev) deactivate(prev);
      if (prev) focusScreen(next); // 첫 진입은 포커스를 옮기지 않는다
      return;
    }

    var timing = { duration: DURATION, easing: EASE, fill: 'both' };
    var anims;
    if (dir === 'push') {
      prev.style.zIndex = '1';
      next.style.zIndex = '2';
      anims = [
        next.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], timing),
        prev.animate([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-25%)', filter: 'brightness(0.94)' }], timing)
      ];
    } else {
      prev.style.zIndex = '2';
      next.style.zIndex = '1';
      anims = [
        prev.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], timing),
        next.animate([{ transform: 'translateX(-25%)', filter: 'brightness(0.94)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], timing)
      ];
    }

    var done = false;
    busy = function () {
      if (done) return;
      done = true;
      busy = null;
      anims.forEach(function (a) { a.cancel(); });
      deactivate(prev);
      next.style.zIndex = '';
      focusScreen(next);
    };
    anims[0].onfinish = busy;
  }

  function focusScreen(el) {
    // 입력 화면(AI 대화)은 입력창에 포커스 → 폰 키보드가 올라온다
    var target = el.querySelector('[data-autofocus]') || el.querySelector('h1, h2') || el;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
  }

  // 앱 안 링크(#/...) 가로채기
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();

    if (a.hasAttribute('data-back')) {
      goBack();
      return;
    }
    var name = nameFromHash(a.getAttribute('href'));
    if (a.hasAttribute('data-tab')) {
      goTab(name);
      return;
    }
    if (!screens[name] || screens[name] === current) return;
    index += 1;
    history.pushState({ i: index }, '', hashFor(name));
    show(name, 'push');
  });

  // 탭 이동: 지금 탭을 또 누르면 맨 위로. 앱 안 기록이 쌓여 있으면 맨 처음으로 되감은 뒤(popstate 에서) 정리한다
  var pendingTab = null;
  function goTab(name) {
    if (!screens[name]) return;
    if (screens[name] === current) {
      current.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      return;
    }
    if (index > 0) {
      pendingTab = name;
      history.go(-index);
      return;
    }
    settleTab(name);
  }
  function settleTab(name) {
    history.replaceState({ i: 0 }, '', hashFor('home'));
    index = 0;
    if (name !== 'home') {
      index = 1;
      history.pushState({ i: 1 }, '', hashFor(name));
    }
    show(name, null);
  }

  function goBack() {
    if (index > 0) {
      history.back();
    } else {
      // 앱 안 기록이 없으면(목록 주소로 바로 들어온 경우) 홈으로 바꿔 끼운다
      history.replaceState({ i: 0 }, '', hashFor('home'));
      show('home', 'pop');
    }
  }

  window.addEventListener('popstate', function (e) {
    if (pendingTab) {
      var tab = pendingTab;
      pendingTab = null;
      settleTab(tab);
      return;
    }
    var name = nameFromHash(location.hash);
    if (!screens[name]) name = 'home';
    var i = e.state && typeof e.state.i === 'number' ? e.state.i : 0;
    var dir = i < index ? 'pop' : 'push';
    index = i;
    show(name, dir);
  });

  // 첫 화면
  var start = nameFromHash(location.hash);
  if (!screens[start]) start = 'home';
  history.replaceState({ i: 0 }, '', hashFor(start));
  Object.keys(screens).forEach(function (k) { if (k !== start) deactivate(screens[k]); });
  show(start, null);
})();
