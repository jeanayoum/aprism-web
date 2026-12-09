/* ==========================================================================
 * v7 배지, 칩, 탭 만드는 함수 (모양은 assets/css/components-v7.css 한 곳)
 * 화면 JS는 배지, 칩, 탭 HTML을 직접 쓰지 않고 이 함수를 부른다. 글자에 HTML을 넣어도 됨(<b> 등)
 *
 *   ds.badge('crit', '위험')                          판정. crit, warn 은 삼각형이 저절로 붙음
 *   ds.badge('ok', '정상')                             판정 정상은 회색 + 큰 점이 저절로
 *   ds.badge('crit', '위험', { iconOnly: true })        아이콘만 (글자는 읽어 주기만)
 *   ds.badge('info', '수행중', { icon: 'play', plain: true })  태그 (면 없음). 아이콘: dot, big, play, ok, power, check, clock, delta, null(없음)
 *   ds.badge('neutral', 'AI 추천', { icon: 'delta' })   출처
 *   ds.badge('neutral', '01', { num: true })            로봇 번호
 *   ds.wp(7)  ds.wp(7, { small: true })  ds.wp(4, { tone: 'crit' })  ds.wp(3, { current: true })  ds.wp('', { skip: true })  ds.wp(2, { map: true })   WP 번호 원 (20, 작은 것 16)
 *   ds.floor('B4')                                      층 (지금 층 꼬리표 값 그대로)
 *   ds.badgeRow(ds.badge('warn', '주의', { plain: true }), '09:58')   표 칸 안 태그 + 글자
 *   ds.chip('위험 2', { on: false, attrs: 'data-f="crit"' })
 *   ds.tabsLine([{ label: '조치 필요 알림', count: '12건', sel: true, attrs: '...' }, ...])
 *   ds.tabsChip([{ label: '안전감지', sel: true }, ...])
 *   ds.seg([{ label: '카드', sel: true }, { label: '표' }], { vertical: false })
 *
 * 공통 옵션: cls (덧붙일 클래스), attrs (덧붙일 속성 문자열)
 * ========================================================================== */
/* [11/24 디자이너] 로봇 이름 표기 = "Robot 01" 하나(대문자 ROBOT 쓰지 않음). 모든 v7 화면이 읽는 이 파일 한 곳에 둔다.
 * 순번(0부터) 또는 이름 글("ROBOT 5", "robot 05")을 받아 "Robot 05" 로. 지도(map-v6.js) · 알림 자료(alert-data-v7.js)가 이것을 쓴다 */
/* [11/25 디자이너] Delta 홀로그램 켜기 · 끄기(우리 구현, CSS 는 components-v7.css .ds-holo). Delta 가 만드는 동안에만 쓴다.
 * var stop = window.APRISM_DELTA_HOLO.start(iconEl); … stop();  — 켤 때 · 끌 때 0.4초, 움직임 줄이기면 아무것도 안 함 */
window.APRISM_DELTA_HOLO = {
  start: function (el) {
    if (!el || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) { return function () {}; }
    el.classList.add("ds-holo");
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("is-holo"); }); });
    return function stop() { el.classList.remove("is-holo"); setTimeout(function () { if (!el.classList.contains("is-holo")) { el.classList.remove("ds-holo"); } }, 450); };
  }
};
window.APRISM_ROBOT_LABEL = function (x) {
  function n2(k) { return window.APRISM_ROBOT_AT ? APRISM_ROBOT_AT(k) : "Robot " + (k < 10 ? "0" : "") + k; }   // [11/26] 이름은 기준 목록
  if (typeof x === "number") { return n2(x + 1); }
  var m = /robot\s*0*(\d+)/i.exec(String(x || ""));
  return m ? n2(parseInt(m[1], 10)) : String(x || "");
};
(function () {
  // 칩 안 아이콘 (배지 아이콘은 아래 badge() 주석)
  function ic(kind, tone) {
    if (!kind) return '';
    return '<i class="ds-ic is-' + kind + (kind === 'tri' && tone === 'warn' ? ' is-warn-ic' : '') + '" aria-hidden="true"></i>';
  }
  function cls() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function sp(a) { return a ? ' ' + a : ''; }

  // 배지 아이콘은 배지 자신의 ::before (공통 CSS .ds-i-*). icon 을 안 주면 위험, 주의는 삼각형, 정상(ok)은 큰 점이 저절로, null 은 아이콘 없음
  function badge(tone, text, o) {
    o = o || {}; tone = tone || 'neutral';
    var k = o.icon === undefined ? '' : (o.icon === null ? 'ds-i-none' : 'ds-i-' + o.icon);
    var c = cls('ds-badge', 'is-' + tone, o.plain && 'is-plain', o.iconOnly && 'is-icon', o.num && 'is-num', k, o.cls);
    var body = o.iconOnly ? '<span class="ds-sr">' + text + '</span>' : text;
    return '<span class="' + c + '"' + sp(o.attrs) + '>' + body + '</span>';
  }
  /*
   * 운영 상태 태그 (11/19 B안: 점 → 상태 모양 아이콘). 예전 클래스(.badge-info 등) 옆에 붙일 클래스를 한 곳에서 정함
   *   ds.statusCls('run') → 'ds-badge is-plain is-info ds-i-play'   면 있는 배지는 ds.statusCls('wait', { face: true })
   *   정하지 않은 아이콘(일시정지, 통신 Online)은 작은 점 그대로. 긴급정지는 위험 삼각형
   */
  var STATUS = {
    run: 'info play', inspect: 'info play', 'return': 'info play', alert: 'info play',
    avail: 'safe ok', done: 'neutral check', wait: 'neutral clock', idle: 'neutral clock',
    work: 'info play', lost: 'crit power', off: 'crit power', estop: 'crit', low: 'warn', no: 'crit',
    pause: 'neutral dot', online: 'safe dot'
  };
  // o.face: 면 있는 배지로 (처리 상태처럼 사진, 표 위에서 묻히는 자리, 11/20)
  function statusCls(key, o) {
    // 조치 진행(응답 대기, 현장 조치 중, 조치 완료)의 면 있는 배지는 테 있는 꼴(.is-progress, 11/23 Figma 1882:9168)
    if (o && o.face && { wait: 1, work: 1, done: 1 }[key]) { return cls('ds-badge', 'is-progress', 'is-' + key, 'ds-i-progress'); }
    var v = (STATUS[key] || 'neutral dot').split(' ');
    return cls('ds-badge', !(o && o.face) && 'is-plain', 'is-' + v[0], v[1] && 'ds-i-' + v[1]);
  }
  /*
   * 조치 목록 한 줄 (DELTA 조치 제안, 11/20). 목록은 '<div class="ds-acts" role="group">' 로 감쌈
   *   ds.act('작업 중지 요청', { on: true, ai: true })          고르기: 체크 상자, 줄 전체가 체크(role=checkbox)
   *   ds.act('작업 중지 요청', { result: true, sub: '현장 작업자' })   결과: 체크 아이콘, 누르지 않음
   *   o.cls, o.attrs 덧붙임. o.sub 는 받는 사람 같은 보조 줄
   */
  function act(text, o) {
    o = o || {};
    var lead = o.result ? '<span class="ds-act-ic" aria-hidden="true"><span class="i" style="--i:var(--ic-check)"></span></span>'
      : '<span class="ds-act-box' + (o.boxCls ? ' ' + o.boxCls : '') + '"><span class="i" style="--i:var(--ic-check)" aria-hidden="true"></span></span>';
    var body = '<span class="' + cls('ds-act-text', o.textCls) + '">' + text + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</span>' +
      (o.ai ? badge('neutral', 'AI 추천', { icon: 'delta', cls: 'ma-check-tag' }) : '');
    return o.result
      ? '<div class="' + cls('ds-act', 'is-result', o.cls) + '" role="listitem"' + sp(o.attrs) + '>' + lead + body + '</div>'
      : '<button type="button" class="' + cls('ds-act', o.cls) + '" role="checkbox" aria-checked="' + (o.on ? 'true' : 'false') + '"' + sp(o.attrs) + '>' + lead + body + '</button>';
  }
  function deltaHead(id) {
    return '<div class="ds-delta-head"><span class="ds-delta-mark"><span class="i" style="--i:var(--ic-delta)" aria-hidden="true"></span><span' + (id ? ' id="' + id + '"' : '') + '>DELTA 조치 제안</span></span></div>';
  }
  function badgeRow(badgeHtml, text, o) {
    o = o || {};
    return '<span class="' + cls('ds-badge-row', o.cls) + '"' + sp(o.attrs) + '>' + badgeHtml + (text ? '<span>' + text + '</span>' : '') + '</span>';
  }
  function wp(n, o) {
    o = o || {};
    var c = cls('ds-wp', o.small && 'is-s', o.tone && 'is-' + o.tone, o.current && 'is-current', o.skip && 'is-skip', o.map && 'is-map', o.cls);
    var tag = o.button ? 'button' : 'span';
    return '<' + tag + (o.button ? ' type="button"' : '') + ' class="' + c + '"' + sp(o.attrs) + '>' + (n == null ? '' : n) + '</' + tag + '>';
  }
  /* [12/09] 사진 위 위치 알약 안쪽(p.ma-stamp.ma-stamp6 에 넣음) — 지점 번호 원 + 지점 이름 + 시각. 관제 알림 팝업(monitor.js)과 로봇 질문(robot-ask-lab-v7.js)이 같이 씀.
   *   번호 원은 지도 핀 색 그대로(위험 빨강, 주의 노랑 — .rr-pin-head 의 칠), 핀이 없으면(알림 없는 지점, 다른 층) 회색 테 .is-plain. 번호가 없으면 원 없이 */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function wpStamp(n, place, time, tone) {   // tone: 'crit' | 'warn' — 지도 핀 대신 단계 색(3D 지도 없는 화면, 안전진단 v6.1 감지 카드)
    var num = parseInt(String(n == null ? '' : n).replace(/\D+/g, ''), 10), pin = '';
    if (!isNaN(num)) {
      var ph = tone ? null : document.querySelector('.rr-pin-head[data-n="' + num + '"]'), st = ph && ph.getAttribute('style');
      pin = '<span class="mbt-pin ds-wp' + (tone ? ' is-' + tone : ph ? '' : ' is-plain') + '" data-n="' + num + '" role="img" aria-label="WP-' + (num < 10 ? '0' : '') + num + '"' + (st ? ' style="' + esc(st) + '"' : '') + '></span>';
    }
    return pin + '<span class="ma-st-place">' + esc(place) + '</span><span class="ma-st-time num">' + esc(time) + '</span>';
  }
  /* [12/09] 감지 이름 → 감지 아이콘(CLAUDE.md 감지 아이콘 세트) — 안전감지·장비착용 cone, 계기인식 gauge, 누출감지 drop, 온도감지 thermometer, 이상음향 sound, 부분방전 bolt */
  var DETECT_IC = [[/안전|장비/, 'cone'], [/계기/, 'gauge'], [/누출/, 'drop'], [/온도/, 'thermometer'], [/음향|소리/, 'sound'], [/방전/, 'bolt']];
  function detectIcon(name, size) {
    var hit = DETECT_IC.filter(function (x) { return x[0].test(String(name || '')); })[0];
    return hit ? '<span class="i i-' + (size || 16) + ' ds-detect-ic" style="--i:var(--ic-' + hit[1] + ')" aria-hidden="true"></span>' : '';
  }
  function floor(text, o) {
    o = o || {};
    return '<span class="' + cls('ds-floor', o.cls) + '"' + sp(o.attrs) + '>' + text + '</span>';
  }
  function chip(text, o) {
    o = o || {};
    var c = cls('ds-chip', o.check && 'is-check', o.cls);
    return '<button type="button" class="' + c + '" aria-pressed="' + (o.on ? 'true' : 'false') + '"' + (o.disabled ? ' disabled' : '') + sp(o.attrs) + '>' + (o.before || '') + ic(o.icon, o.tone) + text + '</button>';
  }
  function tabs(kind, items, o) {
    o = o || {};
    var c = cls(kind, o.vertical && 'is-vertical', o.cls);
    return '<div class="' + c + '" role="tablist"' + (o.label ? ' aria-label="' + o.label + '"' : '') + sp(o.attrs) + '>' + items.map(function (t) {
      return '<button type="button" class="' + cls('ds-tab', t.cls) + '" role="tab" aria-selected="' + (t.sel ? 'true' : 'false') + '" tabindex="' + (t.sel ? '0' : '-1') + '"' + sp(t.attrs) + '>' +
        (t.before || '') + '<span>' + t.label + '</span>' + (t.count != null ? '<span class="ds-tab-count">' + t.count + '</span>' : '') + (t.after || '') + '</button>';
    }).join('') + '</div>';
  }
  /*
   * [11/20] 배터리 표시(.ds-battery) 단계 한 곳: 20 이하 위험, 40 이하 주의, 그 위 보통(회색). 충전 중이면 번개
   *   batteryCls(잔량, 충전) → 클래스 글, battery(잔량, {charging, text}) → 표시 마크업(아이콘 + 숫자)
   */
  var BAT_CRIT = 20, BAT_WARN = 40;
  function batteryCls(level, charging) { return "battery ds-battery" + (level <= BAT_CRIT ? " is-critical" : level <= BAT_WARN ? " is-warning" : "") + (charging ? " is-charging" : ""); }
  function battery(level, o) {
    o = o || {}; var v = Math.max(0, Math.min(100, Math.round(level)));
    return '<span class="' + batteryCls(v, o.charging) + '"' + (o.text === false ? ' role="img" aria-label="배터리 ' + v + '%"' : "") + '><span class="battery-body"><span class="battery-fill" style="width:' + v + '%"></span>' + (o.charging ? '<span class="i battery-bolt" style="--i:var(--ic-bolt)" aria-hidden="true"></span>' : "") + '</span><span class="battery-tip"></span>' + (o.text === false ? "" : '<span class="ds-battery-v">' + v + "%</span>") + "</span>";
  }
  /*
   * [11/23] 떠 있는 스크롤 막대(.ds-scroll): 브라우저 막대는 공통 CSS 가 숨기고(줄 너비가 막대 유무로 바뀌지 않게),
   *   상자 안 오른쪽에 4 막대(.ds-scroll-thumb)를 띄움. 끌어서 넘김. 관제 알림 목록(.ah-list, ah-sort.js)과 같은 꼴
   *   .ds-scroll 이 붙은 상자는 열릴 때와 나중에 생길 때 저절로 붙음
   */
  function scrollThumb(list) {
    if (!list || list.hasAttribute("data-ds-thumb") || !document.body.classList.contains("ver-7")) { return; }
    var host = list.parentElement; if (!host) { return; }
    list.setAttribute("data-ds-thumb", "");
    if (getComputedStyle(host).position === "static") { host.style.position = "relative"; }
    var t = document.createElement("span"); t.className = "ds-scroll-thumb"; t.setAttribute("aria-hidden", "true"); t.hidden = true; host.appendChild(t);
    var th = 0;
    function update() {
      var h = list.clientHeight, sh = list.scrollHeight;
      if (sh <= h + 1 || !h) { t.hidden = true; return; }
      t.hidden = false; th = Math.max(24, Math.round(h * h / sh));
      t.style.height = th + "px";
      t.style.top = Math.round(list.offsetTop + (h - th) * list.scrollTop / (sh - h)) + "px";
      t.style.left = Math.round(list.offsetLeft + list.offsetWidth - 8) + "px";   /* 상자 오른쪽 끝에서 4 안쪽, 막대 4 */
    }
    list.addEventListener("scroll", update, { passive: true });
    if (window.ResizeObserver) { new ResizeObserver(update).observe(list); }
    new MutationObserver(update).observe(list, { childList: true, subtree: true });
    host.addEventListener("mouseenter", function () { host.classList.add("is-ds-scroll-on"); });
    host.addEventListener("mouseleave", function () { host.classList.remove("is-ds-scroll-on"); });
    t.addEventListener("pointerdown", function (e) {
      e.preventDefault(); var y0 = e.clientY, s0 = list.scrollTop; t.classList.add("is-drag"); t.setPointerCapture(e.pointerId);
      function move(ev) { var h = list.clientHeight, sh = list.scrollHeight; list.scrollTop = s0 + (ev.clientY - y0) * (sh - h) / Math.max(1, h - th); }
      function up() { t.classList.remove("is-drag"); t.removeEventListener("pointermove", move); t.removeEventListener("pointerup", up); t.removeEventListener("pointercancel", up); }
      t.addEventListener("pointermove", move); t.addEventListener("pointerup", up); t.addEventListener("pointercancel", up);
    });
    update();
  }
  function scrollAll() { Array.prototype.forEach.call(document.querySelectorAll(".ds-scroll"), scrollThumb); }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", scrollAll); } else { scrollAll(); }
  var scrollQueued = false;
  if (window.MutationObserver) { new MutationObserver(function () { if (scrollQueued) { return; } scrollQueued = true; requestAnimationFrame(function () { scrollQueued = false; scrollAll(); }); }).observe(document.documentElement, { childList: true, subtree: true }); }
  // [11/23 디자이너] 드롭다운 칩(.field-select.is-chip) — 고른 항목의 짧은 값(data-chip)을 칩에 보이고, 첫 항목이 아니면 켜짐(.is-on). [data-chip-plain] 은 켜지지 않음
  function chipMenus() {
    Array.prototype.forEach.call(document.querySelectorAll(".field-select.is-chip:not([data-chip-on])"), function (sel) {
      sel.setAttribute("data-chip-on", "");
      var val = sel.querySelector("[data-select-value]"), btn = sel.querySelector(".ds-chip.is-menu"), first = sel.querySelector(".field-option");
      if (!val || !btn) { return; }
      var fix = function () {
        var opt = sel.querySelector('.field-option[aria-selected="true"]') || first;
        var label = opt ? (opt.getAttribute("data-chip") || opt.textContent.trim()) : val.textContent.trim();
        if (val.textContent.trim() !== label) { val.textContent = label; }
        if (!sel.hasAttribute("data-chip-plain")) { btn.classList.toggle("is-on", !!opt && opt !== first); }
      };
      fix();
      new MutationObserver(fix).observe(sel, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
    });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", chipMenus); } else { chipMenus(); }
  window.ds = {
    scrollThumb: scrollThumb,
    battery: battery, batteryCls: batteryCls, BAT_CRIT: BAT_CRIT, BAT_WARN: BAT_WARN,
    badge: badge, badgeRow: badgeRow, statusCls: statusCls, act: act, deltaHead: deltaHead, wp: wp, wpStamp: wpStamp, detectIcon: detectIcon, floor: floor, chip: chip,
    tabsLine: function (items, o) { return tabs('ds-tab-line', items, o); },
    tabsChip: function (items, o) { return tabs('ds-tab-chip', items, o); },
    seg: function (items, o) { return tabs('ds-seg', items, o); },
  };
})();


/* [11/24 브랜딩] 경보 맥박 위상 맞추기 — 위험 표시가 언제 생겼든 2s 경계에 맞춰 함께 뛴다(components-v7.css "경보 맥박 하나로").
 * CSS 애니메이션이 시작될 때 startTime 을 문서 시간의 박자 경계로 옮긴다.
 *   바로 도는 것(지연 < 한 박): 지난 경계로 → 박이 이어서 맞음.
 *   새 위험의 빠른 3박 뒤에 이어지는 것(지연 4s): 그 지연이 끝날 때 다음 경계에서 합류.
 * 맥박 모양 · 박자 값은 CSS(--ds-alert-beat)가 정하고, 여기서는 위상만 맞춘다. */
(function () {
  'use strict';
  if (!document.timeline) { return; }
  // 이 파일은 <head> 에서 읽힌다 — body 가 아직 없으니 판정은 일이 생길 때 한다.
  var NAMES = { 'edge-pulse': 1, 'kd-beat': 1, 'rr-point': 1, 'bld-ring': 1 };
  function on() { return document.body && document.body.classList.contains('ver-7'); }
  function beatMs() {
    var v = getComputedStyle(document.body).getPropertyValue('--ds-alert-beat').trim();
    var n = parseFloat(v); if (!n) { return 2000; }
    return /ms$/.test(v) ? n : n * 1000;
  }
  function snapAnim(a, P) {
    if (!a.effect || a.playState === 'idle' || a.startTime == null) { return; }
    var t = document.timeline.currentTime, d = a.effect.getTiming().delay || 0;
    var want = d < P ? Math.floor(t / P) * P : Math.ceil((a.startTime) / P) * P;
    if (Math.abs(a.startTime - want) > 1) { a.startTime = want; }
  }
  function snapAll() {
    if (!on() || !document.getAnimations) { return; }
    var P = beatMs();
    document.getAnimations().forEach(function (a) { if (NAMES[a.animationName]) { snapAnim(a, P); } });
  }
  var queued = false;
  document.addEventListener('animationstart', function (e) {
    if (!NAMES[e.animationName] || queued) { return; }
    queued = true;
    requestAnimationFrame(function () { queued = false; snapAll(); });
  }, true);
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', snapAll); } else { snapAll(); }
  window.addEventListener('load', snapAll);
})();

/* [11/24 브랜딩] 숫자 글꼴 — 알림 제목 · 안전진단 큰 값 끝의 "숫자 + 단위"(잰 값)를 .ds-meas 로 감싸 Mono 로(components-v7.css 끝).
 * 건수("1명")는 단위 목록에 없어 그대로 SUIT. 목록을 다시 그리면 다음 프레임에 다시 감싼다. */
(function () {
  var SEL = ".ah-title > span:not([class]), .ac-c-title[role=\"gridcell\"], .sf .kd .big, .ac-d6-val, .map-alert .ma-reason";
  var RE = /[+\-−]?\d+(?:[.,]\d+)?\s?(?:MPa|kPa|Pa|bar|℃|°C|%|ppm|dB|mm|kg\/cm²|m³\/h)?\s*$/;
  function wrap(el) {
    if (el.querySelector(".ds-meas")) return;
    var t = el.lastChild;
    if (!t || t.nodeType !== 3) return;
    var m = RE.exec(t.nodeValue);
    if (!m || !m[0].trim()) return;
    var v = t.splitText(m.index), s = document.createElement("span");
    s.className = "ds-meas";
    el.insertBefore(s, v);
    s.appendChild(v);
  }
  var queued = false;
  function scan() {
    queued = false;
    var b = document.body;
    if (!b || !b.classList.contains("ver-7")) return;
    b.querySelectorAll(SEL).forEach(wrap);
    b.querySelectorAll(MARK).forEach(wordmark);
  }
  /* [11/24 브랜딩] Delta 판 머리 "DELTA 조치 제안" · "DELTA 인수인계 요약" — 육각 + DELTA 글자를 DELTA 워드마크(이름과 서명)로. 육각은 작은 자리(버튼 · 배지 · 처리 정보)에만
   * 머리를 만드는 곳이 여럿(ds.deltaHead, alert-center.js, safety.js, safety-v8.js)이라 여기 한 곳에서 바꿈 */
  var MARK = ".ds-delta-mark, .ac-handover-mark";
  function wordmark(el) {
    if (el.querySelector(".ds-delta-wm")) return;
    var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) {
      if (!/^\s*DELTA\s+\S/.test(n.nodeValue)) continue;
      n.nodeValue = n.nodeValue.replace(/^\s*DELTA\s+/, "");
      var host = n.parentElement;
      if (host && host.id) host.setAttribute("aria-label", "DELTA " + n.nodeValue.trim());   // aria-labelledby 로 읽는 이름엔 DELTA 를 남김
      var w = document.createElement("span");
      w.className = "ds-delta-wm";
      w.setAttribute("role", "img");
      w.setAttribute("aria-label", "DELTA");
      var ic = el.querySelector(":scope > .i, :scope > .dlogo, :scope > svg");
      if (ic) { ic.replaceWith(w); } else { el.insertBefore(w, el.firstChild); }
      return;
    }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(scan); } }
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", queue);
})();

/* [11/20 디자이너 · 정의서 공통-00 Q4, 12/08 v7.js 에서 옮김] 화면이 없는 메뉴는 비활성(개발 전) — GNB 로봇, AI, 스케줄러, Delta, 계정관리, 환경설정,
 * 계정 메뉴 안 계정 정보, 비밀번호 변경. 흐림(0.38)은 components-v7.css GNB 절. v7.js 를 싣지 않는 안전진단 v6.1 도 관제와 같은 GNB 가 되게 이 공통 파일에 둠 */
(function () {
  "use strict";
  function offMenus() {
    var off = document.querySelectorAll('.gnb-item[href="#"]:not([aria-current]), .account-menu a.menu-item[href="#"]');
    for (var i = 0; i < off.length; i++) {
      off[i].removeAttribute("href");
      off[i].setAttribute("aria-disabled", "true");
      off[i].setAttribute("title", "개발 전");
    }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", offMenus); } else { offMenus(); }
})();

/* [12/08] 발열 진단 스위치 ?off=blur,glow,anim,map,orb — 주소에 붙였을 때만 켜짐(평소 화면과 상관없음). 맥북에서 하나씩 꺼 보며 활성 상태 보기의 GPU % 를 견줌.
 *   blur 판 흐림(backdrop-filter) · glow = edge + surge + filter · edge 테두리 경보 빛 · surge 지도 틀 파동 층 · filter 모든 filter · r2 걷는 로봇 그림 · shimmer 문구 반짝임, 경로 흐름 · pins 지도 위 HTML 표식 층 · ring 지도 틀 테두리 링 · blurpanel 로봇 패널 흐림만 · blursmall 지도 도구, Delta 흐림만 · blurtools · blurdelta · blurbtn 은 그 셋을 하나씩
 *   anim CSS 애니메이션, 바뀜 멈춤 · map 3D 지도 그리기 멈춤(map-v6.js) · orb Delta 오브 멈춤(prism-orb.js) · all 전부 */
(function () {
  "use strict";
  // ?opaque=1 — 3D 지도 캔버스를 불투명하게(map-v6.js 의 성능 실험실 설정 APRISM_PERF.opaque). 지도 위 흐림이 캔버스를 아래층과 섞은 뒤 흐리는 일을 덜어 주는지 재기 위함
  if (/[?&]opaque=1/.test(window.location.search)) { window.APRISM_PERF = window.APRISM_PERF || {}; window.APRISM_PERF.opaque = true; }
  var m = /[?&]off=([\w,]+)/.exec(window.location.search);
  if (!m) { return; }
  var off = m[1].split(","), all = off.indexOf("all") >= 0, on = function (k) { return all || off.indexOf(k) >= 0; };
  window.APRISM_OFF = { map: on("map"), orb: on("orb") };
  var X = ":not(#\\9):not(#\\9)", ALL = "*" + X + ",*" + X + "::before,*" + X + "::after";   // 화면 규칙의 !important 보다 앞서게(아이디 둘 몫의 우선순위)
  var css = "";
  if (on("blur")) { css += ALL + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}"; }
  if (on("glow") || on("edge")) { css += ".edge-light" + X + ",.edge-corner" + X + "{display:none!important}"; }   // 지도 테두리 경보 빛
  if (on("glow") || on("surge")) { css += ".two-col" + X + "::before{display:none!important}"; }   // 지도 틀 전체 새 위험 파동 층(drop-shadow 두 겹)
  if (on("glow") || on("filter")) { css += ALL + "{filter:none!important}"; }   // 모든 filter(진행 막대 빛 등)
  if (on("blurpanel")) { css += ".right-panel" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}"; }   // 오른쪽 로봇 패널 흐림만(뒤에 건물이 그려지지 않는 큰 판)
  if (on("blurtools")) { css += ".ds-maptools" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}"; }   // 지도 도구 흐림만
  if (on("blurdelta")) { css += ".delta3-card" + X + ",.delta3" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}"; }   // Delta 카드(접힘, 펼침) 흐림만
  if (on("blurbtn")) { css += ".delta3-plus" + X + ",.delta3-talk" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}"; }   // Delta 카드 안 버튼 흐림만(흐림 판 안의 흐림)
  if (on("blursmall")) { css += ".ds-maptools" + X + ",.delta3-card" + X + ",.delta3" + X + ",.delta3-plus" + X + ",.delta3-talk" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}"; }   // 지도 도구, Delta 카드와 버튼 흐림만
  if (on("pins")) { css += ".map-canvas" + X + " > :is(.rr-chev,.rr-dock,.rr-pins,.rr-labels,.map-bot,.tr-pill,.rr-alert-pulse){visibility:hidden!important}"; }   // 지도를 따라 움직이는 HTML 층(지점 핀, 이름표, 로봇 표식, 도크, 꺾쇠, 층 이동 알약)
  if (on("ring")) { css += ".two-col" + X + "::after{display:none!important}"; }   // 지도 틀 1px 색 테두리(마스크로 도려낸 링)
  if (on("r2")) { css += ".robot-2d" + X + " *{animation:none!important}"; }   // 로봇 카드의 걷는 로봇 그림
  if (on("shimmer")) { css += ".delta3-clue-txt" + X + ",.rail-flow" + X + "::before{animation:none!important}"; }   // Delta 문구 반짝임, 경로 흐름
  if (on("anim")) { css += ALL + "{animation-play-state:paused!important;transition:none!important}"; }
  if (on("map")) { css += ".map-view canvas{visibility:hidden!important}"; }
  if (css) { var s = document.createElement("style"); s.setAttribute("data-perf-off", off.join(",")); s.textContent = css; (document.head || document.documentElement).appendChild(s); }
})();

/* [12/08 발열] 장식 움직임 박자기 — 끝없이 반복되는 CSS 애니메이션(걷는 로봇 그림, Delta 문구 반짝임, 경로 흐름, 경보 맥박, 지도 핀 맥박 등)을
 * 멈춰 두고 초당 20번 한꺼번에 시간을 밀어 줌. 맥북(120Hz)에서 이 움직임들이 매 갱신 화면 전체를 다시 합성하게 해 GPU 가 꽉 찼음
 * (실측 GPU 전력: 그대로 9.8W, 흐림·빛과 이 움직임들을 끄면 1.9W). 모두 같은 순간에 바뀌어 다시 그리기가 초당 20번으로 묶임.
 * 시간은 원래 시작 시각 기준이라 경보 맥박 위상(위 박자 맞춤)은 그대로. 움직임 줄이기면 손대지 않음. ?decorfps=0 이면 예전처럼(비교용), ?decorfps=30 처럼 값 바꿈 */
(function () {
  "use strict";
  if (!document.timeline || !document.getAnimations) { return; }
  var m = /[?&]decorfps=(\d+)/.exec(window.location.search), FPS = m ? +m[1] : 20;
  if (!FPS) { return; }
  var STEP = 1000 / FPS, held = typeof WeakMap === "function" ? new WeakMap() : null;
  if (!held) { return; }
  function on() { return document.body && document.body.classList.contains("ver-7") && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function grab(a) {
    if (held.has(a) || a.playState !== "running" || a.startTime == null || !a.effect) { return; }
    var tm = a.effect.getTiming();
    if (tm.iterations !== Infinity) { return; }   // 한 번 도는 들어오기, 나가기 같은 것은 그대로
    held.set(a, a.startTime);
    a.pause();
  }
  /* [12/09] 갱신할 때만 깨어남 — 예전엔 매 프레임(120Hz 면 초당 120번) 깨어 할 일이 없어도 스타일 계산이 한 바퀴씩 돌았음(안전진단 실측 초당 60번).
   *   STEP 마다 한 번 다음 프레임에 갱신하고, 반복 애니메이션이 하나도 없으면 0.5초 뒤에 다시 둘러봄 */
  /* [12/09] 읽기를 먼저 다 하고 쓰기를 나중에 한꺼번에 — 예전엔 애니메이션마다 상태 읽기(playState)와 시간 쓰기(currentTime)를 번갈아 해,
   *   쓰기 뒤 읽기마다 크롬이 스타일 계산을 처음부터 다시 했음(애니메이션 수 x 초당 20번: 미션 관제 실측 초당 550번, 메인 스레드 초당 350ms) */
  var cache = null, scanAt = 0, dirty = true;
  document.addEventListener("animationstart", function () { dirty = true; }, true);
  document.addEventListener("animationcancel", function () { dirty = true; }, true);
  function tick() {
    var busy = false;
    if (on()) {
      var t = document.timeline.currentTime, now = performance.now(), go = [];
      // [12/09] 애니메이션 목록은 새 애니메이션이 시작될 때나 1초에 한 번만 다시 훑음 — 초당 20번 문서 전체를 훑는 게 CPU 를 꽤 썼음(측정 초당 38ms)
      if (!cache || dirty || now - scanAt > 1000) { cache = document.getAnimations(); scanAt = now; dirty = false; }
      var list = cache;
      for (var i = 0; i < list.length; i++) {   // 읽기(그리고 붙잡기 — pause 는 스타일을 더럽히지 않음)
        var a = list[i];
        if (a.playState === "idle" || !a.effect || !a.effect.target || !a.effect.target.isConnected) { continue; }   // 끝났거나 떨어져 나간 것(다음 훑기 때 빠짐)
        if (!held.has(a)) { grab(a); }
        else if (a.playState === "running" && a.startTime != null) { held.set(a, a.startTime); a.pause(); }   // 위 박자 맞춤이 시작 시각을 새로 넣어 다시 돌기 시작한 것 — 새 시작 시각으로 다시 붙잡음
        if (held.has(a) && a.playState === "paused") { go.push(a); }
      }
      for (var j = 0; j < go.length; j++) { go[j].currentTime = t - held.get(go[j]); }   // 쓰기
      busy = go.length > 0;
    }
    setTimeout(function () { requestAnimationFrame(tick); }, busy ? STEP - 8 : 500);   // 8ms 는 다음 프레임을 기다리는 몫
  }
  requestAnimationFrame(tick);
})();

/* [12/09 발열] 가짜 유리 — 움직이는 3D 지도 위에 늘 떠 있는 판(지도 도구, 접힌 Delta 카드, 펼친 Delta)의 흐림을 크롬 흐림(backdrop-filter) 대신 직접 그림.
 * 크롬은 3D 지도 위에 흐림이 하나라도 겹치면 지도가 그려질 때마다 화면 전체를 비싸게 다시 합성해 맥북 GPU 가 9W 넘게 씀(세 판 흐림을 다 끄면 3.8W).
 * 지도가 한 장 그린 직후(map-v6.js frameBody) 판 뒤 영역만 읽어(readPixels) 흐려 판 바로 아래 그림판(canvas.ds-glass-fake)에 옮김. 초당 10번(?glassfps=), 판 크기의 절반 해상도(흐린 그림이라 티 안 남).
 * 그림판은 먼저 지도 바닥색으로 칠해 아래 선명한 지도를 가림. 판의 반투명 면은 그 위에 그대로 → 보기엔 같은 유리. 지도 위 HTML 표식(핀, 이름표)은 흐린 그림에 들어가지 않음.
 * 지도가 1.2초 넘게 안 그려지면(멈춤, 2D, 숨은 탭) 가짜를 걷고 진짜 흐림으로(지도가 멈춰 있으면 진짜 흐림도 다시 계산할 일이 없어 쌈). 알림 팝업, 로봇 질문은 진짜 흐림 그대로.
 * ?realblur=1 이면 끔(비교용) */
window.APRISM_GLASS = (function () {
  "use strict";
  var OFF = /[?&]realblur=1/.test(window.location.search);
  var mf = /[?&]glassfps=(\d+)/.exec(window.location.search);   // 갱신 빈도(비교용, 기본 10)
  var SEL = ".ds-maptools:not(.is-floors), .delta3:not(.is-open) .delta3-card, .delta3.is-open";
  var STEP = 1000 / (mf ? Math.max(1, +mf[1]) : 10), SCALE = 0.5, PAD = 24, last = 0, lastDraw = 0, fakes = [];
  var root = document.documentElement, tmp = document.createElement("canvas"), tg = null, buf = null;
  function blurPx() { var cs = getComputedStyle(document.body); return parseFloat(cs.getPropertyValue("--ds-glass-blur-map")) || parseFloat(cs.getPropertyValue("--ds-glass-blur")) || 12; }
  function fakeFor(t) {
    var c = t.previousElementSibling;
    if (c && c.classList.contains("ds-glass-fake")) { return c; }
    c = document.createElement("canvas");
    c.className = "ds-glass-fake"; c.setAttribute("aria-hidden", "true");
    t.parentNode.insertBefore(c, t);
    fakes.push(c);
    return c;
  }
  /* 지도 판에서 필요한 영역만 읽어 옴(readPixels). 예전 drawImage(지도 캔버스)는 크롬이 지도 그림 전체를 꺼내 와 무거웠음.
     읽은 값은 아래에서 위로, 알파가 곱해진 값이라 뒤집고 알파를 풀어 둠 */
  function grab(gl, x, y, w, h, H) {
    var n = w * h * 4;
    if (!buf || buf.length < n) { buf = new Uint8Array(n); }
    gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    if (tmp.width !== w) { tmp.width = w; }
    if (tmp.height !== h) { tmp.height = h; }
    tg = tg || tmp.getContext("2d");
    var img = tg.createImageData(w, h), o = img.data, row = w * 4;
    for (var r = 0; r < h; r++) {
      var s = (h - 1 - r) * row, e = r * row;
      for (var k = 0; k < row; k += 4) {
        var a = buf[s + k + 3];
        if (a === 0) { o[e + k + 3] = 0; continue; }
        if (a === 255) { o[e + k] = buf[s + k]; o[e + k + 1] = buf[s + k + 1]; o[e + k + 2] = buf[s + k + 2]; }
        else { var f = 255 / a; o[e + k] = buf[s + k] * f; o[e + k + 1] = buf[s + k + 1] * f; o[e + k + 2] = buf[s + k + 2] * f; }
        o[e + k + 3] = a;
      }
    }
    tg.putImageData(img, 0, 0);
  }
  function tick(src, view, renderer) {
    if (OFF || !src || !renderer || !document.body || !document.body.classList.contains("ver-7")) { return; }
    var now = performance.now();
    if (now - last < STEP - 4) { lastDraw = now; return; }   // 지도는 그리고 있음 — 진짜 흐림으로 돌아가지 않게만
    last = now;
    var sr = src.getBoundingClientRect();
    if (!sr.width || !sr.height) { return; }
    var gl = renderer.getContext(), W = src.width, H = src.height, sx = W / sr.width, sy = H / sr.height;
    var bg = getComputedStyle(view || src.parentElement).backgroundColor || "#070c10";
    var blur = blurPx(), list = document.querySelectorAll(SEL), seen = [];
    if (renderer.getRenderTarget && renderer.getRenderTarget()) { renderer.setRenderTarget(null); }
    for (var i = 0; i < list.length; i++) {
      var t = list[i], r = t.getBoundingClientRect();
      if (!r.width || !r.height) { continue; }
      var c = fakeFor(t), cs = getComputedStyle(t);
      seen.push(c);
      c.style.zIndex = /^-?\d+$/.test(cs.zIndex) ? cs.zIndex : "-1";
      c.style.borderRadius = cs.borderRadius;
      c.style.display = "block";
      var cb = c.offsetParent || t.parentNode, cr = cb.getBoundingClientRect();
      c.style.left = (r.left - cr.left - cb.clientLeft) + "px";
      c.style.top = (r.top - cr.top - cb.clientTop) + "px";
      c.style.width = r.width + "px"; c.style.height = r.height + "px";
      var w = Math.max(1, Math.round(r.width * SCALE)), h = Math.max(1, Math.round(r.height * SCALE));
      if (c.width !== w) { c.width = w; }
      if (c.height !== h) { c.height = h; }
      var g = c.getContext("2d");
      g.filter = "none"; g.fillStyle = bg; g.fillRect(0, 0, w, h);
      // 판보다 PAD 만큼 넓게(가장자리가 바닥색으로 번지지 않게), 지도 판 밖은 잘라 냄
      var x0 = Math.max(0, Math.floor((r.left - PAD - sr.left) * sx)), y0 = Math.max(0, Math.floor((r.top - PAD - sr.top) * sy));
      var x1 = Math.min(W, Math.ceil((r.right + PAD - sr.left) * sx)), y1 = Math.min(H, Math.ceil((r.bottom + PAD - sr.top) * sy));
      if (x1 - x0 < 1 || y1 - y0 < 1) { continue; }
      grab(gl, x0, y0, x1 - x0, y1 - y0, H);
      g.filter = "blur(" + (blur * SCALE) + "px)";
      var k = SCALE / sx;
      g.drawImage(tmp, 0, 0, x1 - x0, y1 - y0, (x0 / sx + sr.left - r.left) * SCALE, (y0 / sy + sr.top - r.top) * SCALE, (x1 - x0) * k, (y1 - y0) * (SCALE / sy));
    }
    fakes.forEach(function (c) { if (seen.indexOf(c) < 0) { c.style.display = "none"; } });
    lastDraw = now;
    root.classList.add("ds-glass-on");
  }
  setInterval(function () {
    if (!root.classList.contains("ds-glass-on")) { return; }
    if (performance.now() - lastDraw > 1200) {
      root.classList.remove("ds-glass-on");
      fakes.forEach(function (c) { c.style.display = "none"; });
    }
  }, 500);
  return { tick: tick };
})();
