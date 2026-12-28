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
      pin = '<span class="mbt-pin ds-wp' + (tone ? ' is-' + tone : ph ? '' : ' is-plain') + '" data-n="' + num + '" role="img" aria-label="' + (document.body.classList.contains('ver-7-2') || document.body.classList.contains('ver-6-2') ? num + '번' : 'WP-' + (num < 10 ? '0' : '') + num) + '"' + (st ? ' style="' + esc(st) + '"' : '') + '></span>';
    }
    return pin + '<span class="ma-st-place">' + esc(place) + '</span><span class="ma-st-time num">' + esc(time) + '</span>';
  }
  /* [12/09] 감지 이름 → 감지 아이콘(CLAUDE.md 감지 아이콘 세트) — 안전감지·장비착용 cone, 계기인식 gauge, 누출감지 drop, 온도감지 thermometer, 이상음향 sound, 부분방전 bolt */
  var DETECT_IC = [[/안전|장비/, 'cone'], [/계기/, 'gauge'], [/누출/, 'drop'], [/온도/, 'thermometer'], [/음향|소리/, 'sound'], [/방전/, 'bolt']];
  function detectIcon(name, size) {
    var hit = DETECT_IC.filter(function (x) { return x[0].test(String(name || '')); })[0];
    return hit ? '<span class="i i-' + (size || 16) + ' ds-detect-ic" style="--i:var(--ic-' + hit[1] + ')" aria-hidden="true"></span>' : '';
  }
  /*
   * [12/09 디자이너] 구간 막대 .ds-zone(컴포넌트, components-v7.css "구간 막대") — v8 스터디 이상음향 막대 꼴.
   *   한쪽 기준 {v, w, c}: 정상 55%, 주의 30%, 위험 15% 세 칸(칸 시작 글 0, w, c)
   *   양쪽 기준 {v, lo, hi[, cl, ch]}: 위험 12%, 주의 18%, 정상 40%, 주의 18%, 위험 12% 다섯 칸(cl, ch 없으면 정상 폭의 1/4 바깥). 글은 정상 범위 둘만(정상 칸 왼쪽 끝, 오른쪽 끝)
   *   st(판정)를 주면 그 단계 칸을 켬(데이터 판정과 막대가 어긋나지 않게)
   *   칸 너비는 숫자 비율이 아니라 구간 고정, 값은 그 구간 안에서 비례. 값이 든 칸만 켜고 바늘(세모 + 줄) = 값 자리. fmt(숫자) = 칸 글
   */
  function zone(o) {
    var f = o.fmt || function (n) { return String(n); }, Z;
    // 칸: [단계, 너비, 시작, 끝, 칸 시작 글(, 칸 끝 글)]. 기준이 실제로 있는 경계에만 글(양쪽 기준은 정상 범위 둘, 한쪽 기준은 0, 주의, 위험 — 주의가 없으면 그 글은 비움)
    if (o.lo != null) {
      var d = (o.hi - o.lo) * .25 || 1, cl = o.cl != null ? o.cl : o.lo - d, ch = o.ch != null ? o.ch : o.hi + d;
      Z = [['crit', .12, cl - d * 2, cl, ''], ['warn', .18, cl, o.lo, ''], ['ok', .40, o.lo, o.hi, f(o.lo), f(o.hi)], ['warn', .18, o.hi, ch, ''], ['crit', .12, ch, ch + d * 2, '']];   // 정상 범위 둘은 정상 칸 양 끝(12/09)
    } else {
      var w = o.w != null ? o.w : o.c * .9;
      Z = [['ok', .55, 0, w, f(0)], ['warn', .30, w, o.c, o.w != null ? f(o.w) : ''], ['crit', .15, o.c, o.c * 1.5, f(o.c)]];
    }
    var v = +o.v, on = -1;
    Z.forEach(function (z, i) { if (on < 0 && (i === 0 ? v < z[3] : i === Z.length - 1 ? v >= z[2] : v >= z[2] && v < z[3])) { on = i; } });
    // 판정(o.st)이 따로 있으면 그 단계 칸을 켬 — 값과 같은 쪽(양쪽 기준). 바늘은 그 칸 안으로
    if (o.st && Z[on] && Z[on][0] !== o.st) {
      var side = o.lo != null && v < (o.lo + o.hi) / 2 ? [0, 1, 2] : [2, 3, 4];
      var pick = (o.lo != null ? side : [0, 1, 2]).filter(function (i) { return Z[i][0] === o.st; })[0];
      if (pick != null) { on = pick; }
    }
    var at = 0, x = 0;
    Z.forEach(function (z, i) { if (i === on) { x = at + z[1] * Math.max(.1, Math.min(.9, (v - z[2]) / ((z[3] - z[2]) || 1))); } at += z[1]; });
    var seg = Z.map(function (z, i) {
      return '<span class="ds-zone-seg is-' + z[0] + (i === on ? ' is-on' : '') + '" style="flex:' + z[1] + '">' + (z[4] ? '<span class="ds-zone-lab">' + z[4] + '</span>' : '') + '<i class="ds-zone-dots"></i>' + (z[5] ? '<span class="ds-zone-lab">' + z[5] + '</span>' : '') + '</span>';
    }).join('');
    return '<div class="' + cls('ds-zone', o.cls) + '"' + (o.label ? ' role="img" aria-label="' + o.label + '"' : ' aria-hidden="true"') + '>' + seg +
      '<span class="ds-zone-ndl" style="left:calc((100% - ' + (Z.length - 1) + ' * var(--ds-zone-gap)) * ' + x.toFixed(4) + ' + ' + Math.max(0, on) + ' * var(--ds-zone-gap))"></span></div>';   // 칸 사이 틈만큼 바로잡음
  }
  /*
   * [12/09 디자이너] 장비 셋 .ds-equip(컴포넌트, components-v7.css "장비 셋") — 장비착용 감지의 장비마다 미착용 인원.
   *   items = [[이름, 미착용 인원, 그림('helmet'|'vest'|'boot', 없으면 고깔)], …]. 미착용 있는 칸만 켬
   */
  function equip(items, o) {
    o = o || {};
    return '<div class="' + cls('ds-equip', o.cls) + '" role="list"' + (o.label ? ' aria-label="' + o.label + '"' : '') + '>' + items.map(function (t) {
      var n = +t[1] || 0;
      return '<span class="ds-equip-item' + (n > 0 ? ' is-on' : '') + '" role="listitem"><i class="ds-equip-ic" aria-hidden="true"' + (t[2] ? ' style="--eq:var(--ic-' + t[2] + ')"' : '') + '></i><span class="ds-equip-name">' + t[0] + '</span><b class="ds-equip-n">' + n + '명</b></span>';
    }).join('') + '</div>';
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
  /*
   * [12/10 디자이너] 구간 전환 미끄러지는 바탕(.ds-seg > .ds-seg-ind): 고른 칸 바탕 하나가 앞 칸에서 누른 칸으로 미끄러져 감 — 어디서 어디로 바뀌었는지 보이게.
   *   안전진단 v6.1 감지 탭에서 시작해 공통으로 옮김. 최신판만(body.ver-7-1, body.ver-6-1). 가로, 세로(.is-vertical) 둘 다, 칸 폭이 달라도 됨(자리를 재서 놓음)
   *   화면이 구간 전환을 통째로 다시 그려도(innerHTML) 같은 묶음(칸 이름이 같은 것)이면 앞 자리를 기억해 이어 미끄러짐 — 누른 직후(0.8초 안)에만
   *   폭이 바뀌면(창, 스크롤 막대, 패널 접기) ResizeObserver 가 바로 다시 놓음. 움직임 줄이기면 바로 놓음. 값은 --ds-motion-base, --ds-ease-base
   */
  var SEG_ON = ':scope > .ds-tab:is([aria-selected="true"], [aria-pressed="true"], .on, .is-on)';
  var segMem = {}, segPoke = 0;
  document.addEventListener("pointerdown", function () { segPoke = Date.now(); }, true);
  document.addEventListener("keydown", function () { segPoke = Date.now(); }, true);
  function segKey(seg) { return (seg.classList.contains("is-vertical") ? "v|" : "h|") + Array.prototype.map.call(seg.querySelectorAll(":scope > .ds-tab"), function (t) { return (t.getAttribute("data-dk") || t.getAttribute("data-hpp") || t.textContent || "").trim(); }).join("|"); }
  function segPlace(seg, anim) {
    var ind = seg.querySelector(":scope > .ds-seg-ind"), on = seg.querySelector(SEG_ON);
    if (!ind) { ind = document.createElement("span"); ind.className = "ds-seg-ind"; ind.setAttribute("aria-hidden", "true"); seg.insertBefore(ind, seg.firstChild); }
    if (!on || !on.offsetWidth) { if (seg.classList.contains("is-slide")) { seg.classList.remove("is-slide"); } return; }
    var sr = seg.getBoundingClientRect(), or = on.getBoundingClientRect(), to = { x: or.left - sr.left - seg.clientLeft, y: or.top - sr.top - seg.clientTop, w: or.width, h: or.height } /* 소수점 자리까지(offset* 는 정수라 0.3 어긋남) */, key = seg.__segKey || (seg.__segKey = segKey(seg)), was = seg.__segAt || segMem[key];
    var put = function (q, run) { ind.style.transition = run ? "" : "none"; ind.style.transform = "translate(" + q.x + "px, " + q.y + "px)"; ind.style.width = q.w + "px"; ind.style.height = q.h + "px"; };
    var move = anim && was && (was.x !== to.x || was.y !== to.y) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    put(move ? was : to, false);
    if (!seg.classList.contains("is-slide")) { seg.classList.add("is-slide"); }
    if (move) { ind.getBoundingClientRect(); requestAnimationFrame(function () { put(to, true); }); }
    seg.__segAt = segMem[key] = to;
  }
  function segSlide(seg) {
    if (seg.hasAttribute("data-ds-slide")) { return; }
    seg.setAttribute("data-ds-slide", "");
    if (getComputedStyle(seg).position === "static") { seg.style.position = "relative"; }
    segPlace(seg, Date.now() - segPoke < 800);   // 다시 그려진 묶음: 누른 직후면 앞 자리에서 미끄러짐
    new MutationObserver(function (ms) {
      ms = ms.filter(function (m) { return m.target !== seg && !(m.target.classList && m.target.classList.contains("ds-seg-ind")) && !(m.type === "childList" && Array.prototype.every.call(m.addedNodes, function (n) { return n.nodeType === 1 && n.classList.contains("ds-seg-ind"); }) && !m.removedNodes.length); });
      if (!ms.length) { return; }
      if (ms.some(function (m) { return m.type === "childList" && Array.prototype.some.call(m.addedNodes, function (n) { return n.nodeType === 1 && n.classList.contains("ds-tab"); }); })) { seg.__segKey = null; }
      segPlace(seg, true);
    }).observe(seg, { attributes: true, attributeFilter: ["class", "aria-pressed", "aria-selected"], subtree: true, childList: true });
    if (window.ResizeObserver) { var sz = seg.offsetWidth + "x" + seg.offsetHeight; new ResizeObserver(function () { var q = seg.offsetWidth + "x" + seg.offsetHeight; if (q === sz) { return; } sz = q; segPlace(seg, false); }).observe(seg); }   /* 처음 알림과 크기 그대로면 건너뜀(미끄러짐을 끊지 않게) */
  }
  function segAll() {
    var b = document.body; if (!b || !(b.classList.contains("ver-7-1") || b.classList.contains("ver-6-1"))) { return; }
    Array.prototype.forEach.call(document.querySelectorAll(".ds-seg:not([data-ds-slide])"), segSlide);
  }
  function domAll() { scrollAll(); segAll(); }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", domAll); } else { domAll(); }
  var scrollQueued = false;
  if (window.MutationObserver) { new MutationObserver(function () { if (scrollQueued) { return; } scrollQueued = true; requestAnimationFrame(function () { scrollQueued = false; domAll(); }); }).observe(document.documentElement, { childList: true, subtree: true }); }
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
  /*
   * [12/10] 토스트 자리와 나가기 하나로(최신판: 관제 v7.1, 안전진단 v6.1, 보고서 v7, 미션설정과 사전 점검 v7.1)
   *   toastPlace(el, area) 작업 영역(오른쪽 판) 아래 가운데, 판 아래 끝에서 --ds-toast-offset(20) 위. .ds-toast(높이 34 고정)를 붙임
   *   toastHide(el, done)  나가기 움직임(--ds-motion-exit) 뒤 숨김(done 이 있으면 done 이 치움)
   *   시간: 알리기만 3초 TOAST_MS, 되돌리기, 열기가 있으면 5초 TOAST_ACT_MS
   */
  function cssMs(name, dflt) { var v = getComputedStyle(document.body).getPropertyValue(name).trim(), n = parseFloat(v); return isNaN(n) ? dflt : (/ms$/.test(v) ? n : n * 1000); }
  function toastPlace(el, area) {
    if (!el) { return; }
    var r = (area || document.querySelector(".two-col, .sf-main, .rp-detail") || document.body).getBoundingClientRect();
    var off = parseFloat(getComputedStyle(document.body).getPropertyValue("--ds-toast-offset")) || 20;
    el.classList.add("ds-toast", "is-placed");
    el.style.left = Math.round(r.left + r.width / 2) + "px";
    el.style.bottom = Math.round(window.innerHeight - r.bottom + off) + "px";
  }
  function toastHide(el, done) {
    if (!el || el.hidden || !el.isConnected) { if (done) { done(); } return; }
    el.classList.add("is-out");
    setTimeout(function () { el.classList.remove("is-out"); if (done) { done(); } else { el.hidden = true; } }, cssMs("--ds-motion-exit", 300));
  }
  window.ds = {
    toastPlace: toastPlace, toastHide: toastHide, TOAST_MS: 3000, TOAST_ACT_MS: 5000,
    scrollThumb: scrollThumb,
    battery: battery, batteryCls: batteryCls, BAT_CRIT: BAT_CRIT, BAT_WARN: BAT_WARN,
    badge: badge, badgeRow: badgeRow, statusCls: statusCls, act: act, deltaHead: deltaHead, wp: wp, wpStamp: wpStamp, detectIcon: detectIcon, zone: zone, equip: equip, floor: floor, chip: chip,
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
  var NAMES = { 'edge-pulse': 1, 'kd-beat': 1, 'rr-point': 1, 'rr-point-72': 1, 'bld-ring': 1 };   // [12/23] rr-point-72 = v7.2 고른 번호 원(흰 테 없음)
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
  var SEL = ".ah-title > span:not([class]), .ac-c-title[role=\"gridcell\"], .sf .kd .big, .ds-val, .ac-d6-val, .map-alert .ma-reason";   // [12/09] .ds-val — 값 강조 안의 잰 값(안전진단 v6.1 카드)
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

/* [12/10] 가벼운 모드 — v7.1 관제, 안전진단 v6.1, 보고서 v7 은 느린 PC 에서만 저절로 켜짐. 예전 판은 주소 ?lite=1 일 때만(그대로)
 *   지도(map-v6.js), 건물(building.js)이 처음 몇 초 그리는 간격을 재서 초당 50번을 못 그리면 APRISM_LITE_ON() → 그 자리에서 효과를 끄고
 *   이 기기에 기록(localStorage aprism-lite-auto) → 다음 화면부터는 처음부터 가벼운 모드
 *   ?lite=1 강제로 켬, ?lite=0 강제로 끔(이 기기 기록도 지움). 둘 다 이 탭을 닫을 때까지 다른 화면에도 그대로(sessionStorage)
 *   켜지면 html[data-lite]. 화면 쪽은 window.APRISM_LITE 를 읽고, 도중에 켜질 때는 "aprism:lite" 사건을 받음
 *   map-v6.js, building.js 보다 먼저 읽혀야 함(머리의 ds-v7.js) */
(function () {
  "use strict";
  if (!/(-v7-[12][^\/]*|\/(?:mission-setup|mission-precheck|building|main|control|alert-center)-v8|\/safety-v6-[12]|\/report-v7)\.html$/.test(location.pathname)) { return; }
  var LQ = /[?&]lite=([01])(?![\w-])/.exec(location.search), force = null, auto = false;
  try {
    if (LQ) { sessionStorage.setItem("aprism-lite-force", LQ[1]); if (LQ[1] === "0") { localStorage.removeItem("aprism-lite-auto"); } }
    force = sessionStorage.getItem("aprism-lite-force");
    auto = localStorage.getItem("aprism-lite-auto") === "1";
  } catch (e) { force = LQ ? LQ[1] : null; }
  window.APRISM_LITE = force === "1" || (force !== "0" && auto);
  window.APRISM_LITE_AUTO = force == null;   // 강제 값이 없을 때만 저절로 켬
  if (window.APRISM_LITE) { document.documentElement.setAttribute("data-lite", "1"); }
  window.APRISM_LITE_ON = function () {
    if (window.APRISM_LITE || !window.APRISM_LITE_AUTO) { return false; }
    if (document.prerendering) { return false; }   // [12/14] 미리 그리는 중(GNB 미리 불러오기)엔 프레임 측정이 실제와 달라 켜지 않음
    window.APRISM_LITE = true;
    try { localStorage.setItem("aprism-lite-auto", "1"); } catch (e) { /* 기록 못 해도 이 화면은 켬 */ }
    document.documentElement.setAttribute("data-lite", "1");
    window.dispatchEvent(new Event("aprism:lite"));
    return true;
  };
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
  /* [12/28] 읽기는 맡겨 두고 기다리지 않음 — 그 자리에서 읽으면 그래픽카드가 다 그릴 때까지 화면 전체가 멈췄음(초당 10번).
     WebGL2 면 그래픽카드 쪽 버퍼로 복사를 맡기고(ask) 끝난 것만 다음 프레임에 꺼내 씀(poll). WebGL1 이면 예전처럼 바로 읽음 */
  var jobs = [], polling = false;
  function ask(gl, x, y, w, h, H, done) {
    var n = w * h * 4;
    if (!gl.fenceSync) {
      if (!buf || buf.length < n) { buf = new Uint8Array(n); }
      gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      toTmp(w, h); done(); return;
    }
    var b = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, n, gl.STREAM_READ);
    gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    jobs.push({ gl: gl, b: b, f: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), w: w, h: h, done: done });
    gl.flush();
    if (!polling) { polling = true; requestAnimationFrame(poll); }
  }
  function poll() {
    while (jobs.length) {
      var q = jobs[0], gl = q.gl, n = q.w * q.h * 4, lost = gl.isContextLost();
      if (!lost && gl.clientWaitSync(q.f, 0, 0) === gl.TIMEOUT_EXPIRED) { requestAnimationFrame(poll); return; }
      jobs.shift();
      if (lost) { continue; }
      if (!buf || buf.length < n) { buf = new Uint8Array(n); }
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, q.b);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, buf, 0, n);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.deleteBuffer(q.b); gl.deleteSync(q.f);
      toTmp(q.w, q.h); q.done();
    }
    polling = false;
  }
  function toTmp(w, h) {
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
    if (OFF || window.APRISM_LITE || !src || !renderer || !document.body || !document.body.classList.contains("ver-7")) { return; }
    var now = performance.now();
    if (jobs.length || now - last < STEP - 4) { lastDraw = now; return; }   // 지도는 그리고 있음 — 진짜 흐림으로 돌아가지 않게만
    last = now;
    var sr = src.getBoundingClientRect();
    if (!sr.width || !sr.height) { return; }
    var gl = renderer.getContext(), W = src.width, H = src.height, sx = W / sr.width, sy = H / sr.height;
    var bg = getComputedStyle(view || src.parentElement).backgroundColor || "#070c10";
    var blur = blurPx(), list = document.querySelectorAll(SEL), seen = [];
    if (renderer.getRenderTarget && renderer.getRenderTarget()) { renderer.setRenderTarget(null); }
    Array.prototype.forEach.call(list, function (t) {
      var r = t.getBoundingClientRect();
      if (!r.width || !r.height) { return; }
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
      // 판보다 PAD 만큼 넓게(가장자리가 바닥색으로 번지지 않게), 지도 판 밖은 잘라 냄
      var x0 = Math.max(0, Math.floor((r.left - PAD - sr.left) * sx)), y0 = Math.max(0, Math.floor((r.top - PAD - sr.top) * sy));
      var x1 = Math.min(W, Math.ceil((r.right + PAD - sr.left) * sx)), y1 = Math.min(H, Math.ceil((r.bottom + PAD - sr.top) * sy));
      if (x1 - x0 < 1 || y1 - y0 < 1) { return; }
      ask(gl, x0, y0, x1 - x0, y1 - y0, H, function () {
        if (c.width !== w) { c.width = w; }
        if (c.height !== h) { c.height = h; }
        var g = c.getContext("2d"), k = SCALE / sx;
        g.filter = "none"; g.fillStyle = bg; g.fillRect(0, 0, w, h);
        g.filter = "blur(" + (blur * SCALE) + "px)";
        g.drawImage(tmp, 0, 0, x1 - x0, y1 - y0, (x0 / sx + sr.left - r.left) * SCALE, (y0 / sy + sr.top - r.top) * SCALE, (x1 - x0) * k, (y1 - y0) * (SCALE / sy));
        root.classList.add("ds-glass-on");   // 첫 그림이 온 뒤에 진짜 흐림을 끔
      });
    });
    fakes.forEach(function (c) { if (seen.indexOf(c) < 0) { c.style.display = "none"; } });
    lastDraw = now;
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

/* [12/09] 측정 이력 그래프(공통 .ds-history 의 그림) — 예전 안전진단 v8(safety-v8.js histSeries, drawHG)에만 있던 것을 옮김. v8 과 안전진단 v6.1 감지 상세가 같이 씀.
 *   APRISM_HIST.HP           기간(5D, 14D, 1M, 6M) — [제목 보조 글, 점 수]
 *   APRISM_HIST.html(x, per, {compact}) 칸 안: 기간 구간 전환(.ds-seg.ds-history-range, 단추 data-hpp) + 그래프 칸(.ds-history-graph, 점 데이터 data-hg)
 *   APRISM_HIST.draw(root)    root 안 그래프 칸을 SVG 로 그림(단조 보간 꺾은선, 주의, 위험 점선, 허용 범위 띠, 오늘 점, 올리면 값 말풍선)
 *   x = { k 감지 이름, wp 지점, st 오늘 판정, t 오늘 시각, v 오늘 값, w 주의 기준, c 위험 기준, range [허용 아래, 위], g 'count'(인원 수), u 단위, hist 지난 3회 [시각, 값 글, 판정, 조치], todayAct 오늘 조치 상태 }
 *   지난 날들은 시안용 값으로 채움(대표 지점은 지난 기준 초과 샘플 PAST 포함) — 같은 감지 같은 지점이면 두 화면이 같은 숫자 */
window.APRISM_HIST = (function () {
  'use strict';
  const tok = n => getComputedStyle(document.body).getPropertyValue(n).trim();
  const WORD = {crit:'위험', warn:'주의', ok:'정상'};
  const ALIAS = {'안전감지':'장비착용'};
  const REP_WP = {'장비착용':'WP-07', '계기인식':'WP-04', '누출감지':'WP-03', '온도감지':'WP-05', '이상음향':'WP-05', '부분방전':'WP-06'};   // v8 시안 대표 지점
  const HP = {'5D':['최근 5일 하루 최고값', 5], '14D':['최근 14일 하루 최고값', 14], '1M':['최근 30일 하루 최고값', 30], '6M':['최근 6개월 주 최고값', 26]};
  const tx = (x, y, s, f, str, o = {}) => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" font-size="${s}"${o.w ? ` font-weight="${o.w}"` : ''}${o.a ? ` text-anchor="${o.a}"` : ''} fill="${f}" font-family="SUIT Variable, SUIT, sans-serif">${str}</text>`;
  const MW = document.createElement('canvas').getContext('2d'), mw = (t, font) => { MW.font = font; return MW.measureText(t).width; };
  function series(x, per){
    const num = s => { const m = String(s).match(/-?[\d.]+/); return m ? +m[0] : NaN; };   // [12/09] 숫자 없는 기록("정상 범위" 등)은 NaN → 아래에서 정상 평균으로
    const cnt = x.g === 'count', rg = x.range, d = rg ? 2 : cnt ? 0 : (String(x.v).split('.')[1] || '').length;
    const today = cnt ? (x.st === 'ok' ? 0 : 1) : x.v; let hs = x.hist.map(h => num(h[1]));
    const mid = rg ? (rg[0] + rg[1]) / 2 : 0, worse = (a, b) => rg ? (Math.abs(a - mid) >= Math.abs(b - mid) ? a : b) : Math.max(a, b);
    const okH = x.hist.filter(h => h[2] === 'ok').map(h => num(h[1])).filter(isFinite), base = okH.length ? okH.reduce((a, b) => a + b, 0) / okH.length : (cnt ? 0 : rg ? (rg[0] + rg[1]) / 2 : x.w ? x.w * .8 : today * .8);
    hs = hs.map(q => isFinite(q) ? q : cnt ? 0 : base);
    const md = dt => (dt.getMonth() + 1) + '/' + String(dt.getDate()).padStart(2, '0');
    /*
     * 2026-11-19 지난 기준 초과와 그때 조치 샘플(감지 6종, 대표 지점만, 시안용). 값 q = 'w' 주의 구간 가운데, 'c' 위험 기준 조금 위
     *   조치 끝맺음은 로봇 재측정이나 관제사 통화 기록 두 길만(현장 완료 신호 없음)
     */
    const kk = ALIAS[x.k] || x.k, rep = REP_WP[kk] === x.wp;   // 대표 지점만 지난 샘플(v8 시안 데이터와 같은 자리)
    const PAST = !rep ? {} : ({
      '장비착용':{'10/27':['c', '10:18', '10:20 작업자 무전 착용 안내 → 10:26 관제사 통화로 착용 확인']},
      '계기인식':{'10/24':['w', '11:02', '11:05 설비팀 압력 점검 요청 → 14:00 재측정 0.74 MPa 정상'], '10/29':['c', '09:38', '09:40 로봇 정지, 현장 점검 요청 → 밸브 조정 뒤 재측정 0.76 MPa']},
      '누출감지':{'10/26':['w', '13:08', '13:10 구역 출입 통제 → 15:00 재측정 21% 정상']},
      '온도감지':{'10/23':['w', '10:12', '10:15 부하 감소 요청 → 14:00 재측정 37.2 ℃ 정상'], '11/01':['h', '09:00', '09:20 설비 점검 요청 → 관제사 통화로 냉각수 보충 확인']},
      '이상음향':{'10/25':['w', '10:13', '10:20 진동 정밀 측정 요청 → 베어링 그리스 보충, 재측정 15.2']},
      '부분방전':{'10/28':['w', '10:15', '10:18 절연 진단 요청 → 전기팀 통화로 감시 강화 결정']}
    })[kk] || {};
    const pastV = q => cnt ? 1 : rg ? (q === 'c' ? x.c + .02 : (rg[1] + x.c) / 2) : q === 'c' ? x.c * 1.04 : (x.w + x.c) / 2;
    const dayVal = dt => { const lb = md(dt);
      if(PAST[lb] && PAST[lb][0] !== 'h' && dt.getFullYear() === 2026) return +pastV(PAST[lb][0]).toFixed(d);
      if(lb === '10/31' && dt.getFullYear() === 2026) return worse(hs[0], hs[1]);
      if(lb === '11/01' && dt.getFullYear() === 2026) return hs[2];
      if(lb === '11/02' && dt.getFullYear() === 2026) return today;
      if(cnt) return 0;
      let sd = 0; for(const ch of x.k + x.wp + dt.toDateString()) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0;
      for(let i = 0; i < 3; i++) sd = (sd * 1664525 + 1013904223) >>> 0;
      const r = sd / 4294967296;
      if(rg) return +Math.max(rg[0] + .01, Math.min(rg[1] - .01, base + (r - .5) * (rg[1] - rg[0]) * .5)).toFixed(d);
      return +Math.min(x.w * .97, base * (.86 + .16 * r)).toFixed(d); };
    // 조치 기록: 지난 순회 중 주의 · 위험이었던 회차(표에 있던 '조치' 칸)와 오늘. 날짜(월/일)로 찾는다
    const ACT = {};
    x.hist.forEach(hh => { if(hh[2] !== 'ok'){ const dl = hh[0].split(' ')[0]; ACT[dl] = {t:hh[0], a:hh[3] || '조치 없음'}; } });
    Object.entries(PAST).forEach(([dl, [, tm, a]]) => { ACT[dl] = {t:dl + ' ' + tm, a}; });
    if(x.st !== 'ok') ACT['11/02'] = {t:'오늘 ' + x.t, a:x.todayAct || '요청 전', today:1};   // 오늘 조치 상태는 화면이 넘김
    const end = new Date(2026, 10, 2), pts = [], [, N] = HP[per];
    if(per === '6M'){
      for(let k = N - 1; k >= 0; k--){ let v = null, ac = null; const e = new Date(end); e.setDate(e.getDate() - 7 * k); const s = new Date(e); s.setDate(s.getDate() - 6);
        for(let j = 0; j < 7; j++){ const dt = new Date(s); dt.setDate(s.getDate() + j); const q = dayVal(dt); v = v === null ? q : worse(v, q); if(ACT[md(dt)]) ac = ACT[md(dt)]; }
        pts.push([md(e), v, md(s) + '~' + md(e), ac]); }
    } else {
      for(let k = N - 1; k >= 0; k--){ const dt = new Date(end); dt.setDate(dt.getDate() - k); pts.push([md(dt), dayVal(dt), md(dt), ACT[md(dt)] || null]); }
    }
    return {pts, k:x.k, at:x.at, cnt, range:rg || null, w:x.w, c:cnt ? 1 : x.c, d, u:cnt ? '명' : rg ? ' MPa' : (x.u || ''), req:x.req || null};   // [12/10] req = {t 요청 시각, next 다음 측정} 안전진단 v6.1 만 넘김
  }
  function draw(root){
    const COL = {crit:tok('--status-critical-icon-subtle'), warn:tok('--status-warning-icon'), ok:tok('--text-tertiary'), t1:tok('--text-primary'), t2:tok('--text-secondary'), t3:tok('--text-tertiary'), track:tok('--bg-selected'), band:tok('--color-gray-500')};
    (root || document).querySelectorAll('.ds-history-graph[data-hg]').forEach(el => {
      const o = JSON.parse(decodeURIComponent(el.dataset.hg)), W = el.clientWidth, H = el.clientHeight; if(!W || !H) return;
      const L = 44, R = 64, T = 30, B = 24, n = o.pts.length, LINE = o.mono ? (tok('--ds-hist-mono') || tok('--text-secondary')) : tok('--comp-chart-series-1');   /* [12/22 안전진단 v6.2] o.mono: 선은 회색(정상은 회색, 색은 넘은 점에만), 오늘 점은 단계 색 */
      const lims = o.cnt ? [1] : o.range ? [o.range[0], o.range[1], o.c] : [o.w, o.c];
      const vs = o.pts.map(p => p[1]).concat(lims), mn = Math.min(...vs), mx = Math.max(...vs), pd = (mx - mn) * .15 || 1;
      const lo = o.cnt ? 0 : Math.max(0, mn - pd), hi = o.cnt ? 2 : mx + pd;
      const slots = o.req ? n : n - 1;   // [12/10] 요청이 있으면 오른쪽에 다음 측정 한 칸을 비워 둠
      const X = i => L + (W - L - R) * (slots === 0 ? .5 : i / slots), Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
      const f = v => o.cnt ? v + '명' : v.toFixed(o.d) + o.u;
      const stOf = v => o.cnt ? (v >= 1 ? 'crit' : 'ok') : o.range ? (v > o.c || v < o.range[0] - .05 ? 'crit' : v > o.range[1] || v < o.range[0] ? 'warn' : 'ok') : v >= o.c ? 'crit' : v >= o.w ? 'warn' : 'ok';
      // 축(그대로): 세로 눈금 숫자, 옅은 가로줄, 주의 · 위험 점선, 허용 범위 띠, 아래 날짜
      const raw = (hi - lo) / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p10, sp = o.cnt ? 1 : (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p10;
      const tk = []; for(let t = Math.ceil(lo / sp - 1e-9) * sp; t <= hi + 1e-9; t += sp) tk.push(+t.toFixed(6));
      const ft = t => sp < .1 ? t.toFixed(2) : sp < 1 ? t.toFixed(1) : String(Math.round(t));
      let s = tk.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="rgb(238 240 243 / 8%)"/>` + tx(L - 8, Y(t) + 4, 12, COL.t3, ft(t), {a:'end'})).join('');
      const dash = (v, col, lb) => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${col}" stroke-opacity=".75" stroke-width="1.5" stroke-dasharray="4 4"/>` + tx(W - R + 8, Y(v) + 4, 12, COL.t3, lb);
      if(o.range) s += `<rect x="${L}" y="${Y(o.range[1]).toFixed(1)}" width="${W - L - R}" height="${(Y(o.range[0]) - Y(o.range[1])).toFixed(1)}" fill="rgb(255 255 255 / 6%)"/>` + tx(W - R + 8, (Y(o.range[0]) + Y(o.range[1])) / 2 + 4, 12, COL.t3, '허용 범위');
      if(!o.cnt && !o.range) s += dash(o.w, COL.warn, '주의 ' + o.w);
      s += dash(o.c, COL.crit, '위험 ' + (o.cnt ? '1명' : o.c));
      let every = n <= 7 ? 1 : n <= 14 ? 2 : n <= 26 ? 4 : 5;
      while(n > 1 && (W - L - R) / (n - 1) * every < 40) every++;   // [12/09] 좁은 칸(안전진단 v6.1)에서 날짜 글자가 붙지 않게 — 글자 사이 40 이상
      o.pts.forEach((q, i) => { const last = i === n - 1; if(last || (n - 1 - i) % every === 0) s += tx(X(i), H - 6, 12, last ? COL.t1 : COL.t3, q[0], {a:'middle', w:last ? 700 : 0}); });
      // 선: 단조 보간(Fritsch-Carlson) — 점 사이에서 값이 넘치거나 없는 봉우리가 생기지 않는다
      const P = o.pts.map((q, i) => [X(i), Y(q[1])]);
      let path = 'M' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
      if(n > 1){ const dx = [], sl = [], tg = [];
        for(let i = 0; i < n - 1; i++){ dx[i] = P[i + 1][0] - P[i][0]; sl[i] = (P[i + 1][1] - P[i][1]) / dx[i]; }
        tg[0] = sl[0]; tg[n - 1] = sl[n - 2];
        for(let i = 1; i < n - 1; i++) tg[i] = sl[i - 1] * sl[i] <= 0 ? 0 : (sl[i - 1] + sl[i]) / 2;
        for(let i = 0; i < n - 1; i++){ if(sl[i] === 0){ tg[i] = 0; tg[i + 1] = 0; continue; } const a = tg[i] / sl[i], b = tg[i + 1] / sl[i], h2 = a * a + b * b; if(h2 > 9){ const t3 = 3 / Math.sqrt(h2); tg[i] = t3 * a * sl[i]; tg[i + 1] = t3 * b * sl[i]; } }
        for(let i = 0; i < n - 1; i++){ const h3 = dx[i] / 3; path += ` C${(P[i][0] + h3).toFixed(1)} ${(P[i][1] + tg[i] * h3).toFixed(1)} ${(P[i + 1][0] - h3).toFixed(1)} ${(P[i + 1][1] - tg[i + 1] * h3).toFixed(1)} ${P[i + 1][0].toFixed(1)} ${P[i + 1][1].toFixed(1)}`; } }
      s += `<path d="${path}" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
      /* [12/10] 조치 요청 표시(안전진단 v6.1): 오늘 점 위로 가는 줄 + '요청 10:17'(줄 왼쪽에 끝 맞춤), 다음 측정 칸에 점선 세로줄 + '재측정 14:00'(줄 오른쪽).
       *   재측정 값이 들어오면 그 칸에 점이 생겨 조치 뒤 값이 기준 아래로 내려갔는지 한 그림에서 봄(시안은 값 없음) */
      if(o.req){ const xr = X(n - 1), xn = X(n), ly = T - 14, nl = (o.req.nlab || '재측정') + ' ' + o.req.next, nx0 = Math.min(xn + 4, W - 2 - mw(nl, '700 12px "SUIT Variable", SUIT, sans-serif'));   // 오른쪽 끝에서 잘리지 않게 글을 당기고, 요청 글은 그 왼쪽에
        if(o.req.t) s += `<line x1="${xr.toFixed(1)}" x2="${xr.toFixed(1)}" y1="${ly + 4}" y2="${(P[n - 1][1] - 9).toFixed(1)}" stroke="${COL.t2}" stroke-width="1"/>` + tx(Math.min(xr - 4, nx0 - 8), ly, 12, COL.t2, (o.req.lab || '요청') + ' ' + o.req.t, {a:'end'});   // [12/10] 요청 전이면 다음 측정 줄만(nlab '다음 측정')
        s += `<line x1="${xn.toFixed(1)}" x2="${xn.toFixed(1)}" y1="${ly + 4}" y2="${H - B}" stroke="${LINE}" stroke-opacity=".7" stroke-width="1.5" stroke-dasharray="3 3"/>`
          + `<circle cx="${xn.toFixed(1)}" cy="${H - B}" r="4" fill="none" stroke="${LINE}" stroke-width="1.5"/>` + tx(nx0, ly, 12, COL.t1, nl, {w:700}); }
      o.pts.forEach((q, i) => { const k = stOf(q[1]); if(k !== 'ok') s += `<circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="3.5" fill="${COL[k]}" stroke="#2c3443" stroke-width="1.5"/>`; });
      s += `<rect class="hit" x="${L - 8}" y="0" width="${W - L - R + 16}" height="${H}" fill="transparent"/><g class="ov"></g>`;
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="측정값 ${o.pts.map(q => q[2] + ' ' + f(q[1])).join(', ')}">${s}</svg>`;
      const svg = el.firstChild, ov = svg.querySelector('.ov');
      const pick = i => { i = Math.max(0, Math.min(n - 1, i)); el.dataset.sel = i; const [px, py] = P[i], q = o.pts[i], k = stOf(q[1]);
        // 말풍선 폭은 글자 폭을 재서 맞춘다. 1줄 = 날짜와 값, 판정 점과 판정 / 2줄(조치 기록이 있을 때) = 그때 조치, 지난 기록은 '눌러서 그때 영상'
        const ac = q[3], lab = q[2] + '  ' + f(q[1]), jl = k === 'ok' ? '정상' : WORD[k], tw = mw(lab, '600 14px "SUIT Variable", SUIT, sans-serif'), jw = mw(jl, '500 13px "SUIT Variable", SUIT, sans-serif');
        // 조치 기록이 있으면 2줄 = 그때 조치, 지난 기록이면 3줄 = '눌러서 그때 영상'(글자 폭 재기가 글꼴에 따라 어긋나 같은 줄에 두지 않음)
        /* 2026-11-19 '눌러서 그때 영상' 글자 삭제(사용자 지시), 누르면 그때 영상은 그대로 */ const l2 = ac ? ac.a : '', l3 = '', w2 = ac ? mw(l2, '500 13px "SUIT Variable", SUIT, sans-serif') + 16 : 0;
        const w = Math.ceil(Math.max(12 + tw + 12 + 8 + 4 + jw + 12, 12 + w2 + 12)), bh = ac ? (l3 ? 66 : 48) : 28, bx = Math.max(L - 8, Math.min(W - R + 8 - w, px - w / 2)), by = Math.max(2, py - bh - 16), dx0 = bx + 12 + tw + 12;
        ov.innerHTML = TIP2 ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7" fill="${o.mono && k !== 'ok' ? COL[k] : LINE}" stroke="#F7F8FA" stroke-width="2.5"/>` : `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${w}" height="${bh}" rx="4" fill="#F7F8FA"/>` + tx(bx + 12, by + 19, 14, '#3A4150', lab, {w:600})
          + `<circle cx="${(dx0 + 4).toFixed(1)}" cy="${(by + 14).toFixed(1)}" r="4" fill="${k === 'ok' ? '#8F97A5' : COL[k]}"/>` + tx(dx0 + 12, by + 19, 13, '#3A4150', jl, {w:500})
          + (ac ? tx(bx + 12, by + 39, 13, '#5A6376', l2, {w:500}) + (l3 ? tx(bx + 12, by + 57, 13, '#2F6FD0', l3, {w:600}) : '') : '')
          + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7" fill="${o.mono && k !== 'ok' ? COL[k] : LINE}" stroke="#F7F8FA" stroke-width="2.5"/>`;
        svg.style.cursor = 'default';
        if(TIP2) tip2(i, px, py, q, k, ac); };
      /* [12/10] 안전진단 v6.1 말풍선(HTML 판) — 예전 SVG 말풍선은 날짜와 값이 한 덩이, 판정이 끝에 작게, 조치 흐름이 긴 한 줄, 오늘 구분 없음, 기준과의 거리 없음
       *   머리: 판정 배지 + 날짜(오늘, 이번 주, 오른쪽) / 값 줄: 잰 값 크게(Mono, 단계 글자색) + 기준과의 거리 / 조치: → 마디마다 한 줄. 예전 판(v8)은 SVG 그대로 */
      const TIP2 = document.body.classList.contains('ver-6-1');
      const fd = v => (+v).toFixed(o.d) + o.u;
      const gap = (v, k) => {
        if(o.cnt) return v >= 1 ? '미착용' : '미착용 없음';
        if(o.range){ const [a, b] = o.range;
          if(v > o.c) return '위험 기준 +' + fd(v - o.c);
          if(v > b) return '허용 범위 +' + fd(v - b);
          if(v < a) return '허용 범위 −' + fd(a - v);
          return '허용 범위 안'; }
        if(k === 'crit') return '위험 기준 +' + fd(v - o.c);
        if(k === 'warn') return '주의 기준 +' + fd(v - o.w);
        return '주의 기준까지 ' + fd(o.w - v); };
      const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
      let tipEl = null;
      const tip2 = (i, px, py, q, k, ac) => {
        if(!tipEl){ tipEl = document.createElement('div'); tipEl.className = 'ds-history-tip is-light-scope'; tipEl.setAttribute('aria-hidden', 'true'); el.appendChild(tipEl); }
        const last = i === n - 1, when = last ? (per6M ? '이번 주' : '오늘') : '';
        const acts = ac ? String(ac.a).split(/\s*→\s*/).filter(Boolean) : [];
        tipEl.className = 'ds-history-tip is-light-scope is-' + k;
        tipEl.innerHTML = `<div class="ds-history-tip-hd"><span class="ds-badge is-${k === 'ok' ? 'neutral' : k}">${k === 'ok' ? '정상' : WORD[k]}</span><span class="ds-history-tip-dt">${esc(q[2])}${when ? `<b>${when}</b>` : ''}</span></div>`
          + `<div class="ds-history-tip-vl"><span class="ds-history-tip-v">${esc(f(q[1]))}</span><span class="ds-history-tip-gp">${esc(gap(q[1], k))}</span></div>`
          + (acts.length ? `<ol class="ds-history-tip-ac">${acts.map(a => `<li>${esc(a)}</li>`).join('')}</ol>` : '');
        tipEl.hidden = false;
        const tw2 = tipEl.offsetWidth, th2 = tipEl.offsetHeight;
        let tx2 = Math.max(0, Math.min(W - tw2, px - tw2 / 2)), ty2 = py - th2 - 14;
        if(ty2 < 0) ty2 = py + 14;   // 위에 자리가 없으면 점 아래로
        if(ty2 + th2 > H){   // 아래도 없으면(낮은 칸) 점 옆으로 — 오른쪽 점은 왼쪽에, 왼쪽 점은 오른쪽에
          tx2 = px > W / 2 ? px - tw2 - 16 : px + 16; ty2 = Math.max(0, Math.min(H - th2, py - th2 / 2)); }
        tipEl.style.transform = `translate(${Math.round(tx2)}px, ${Math.round(ty2)}px)`; };
      const per6M = o.pts.length && String(o.pts[0][2]).includes('~');
      const near = e => { const r = svg.getBoundingClientRect(), sx = (e.clientX - r.left) * W / r.width; let b = 0; P.forEach((p, i) => { if(Math.abs(p[0] - sx) < Math.abs(P[b][0] - sx)) b = i; }); return b; };
      svg.addEventListener('pointermove', e => pick(near(e)));
      // 2026-11-19 사용자: 그래프는 호버만, 클릭(그때 영상 창)과 포커스(흰 테) 없음. past()는 쓰지 않음
      svg.addEventListener('click', e => e.stopPropagation());
      // 2026-11-19 사용자: 처음엔 말풍선 없이 오늘 점만 조금 크게, 호버 때만 말풍선, 그래프 밖으로 나가면 처음 모습
      const rest = () => { delete el.dataset.sel; if(tipEl) tipEl.hidden = true; const [px, py] = P[n - 1], k = stOf(o.pts[n - 1][1]); ov.innerHTML = `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="${o.mono && k !== 'ok' ? COL[k] : LINE}" stroke="#F7F8FA" stroke-width="2"/>`; };
      svg.addEventListener('pointerleave', rest);
      rest();
    });
  }
  function html(x, per, o){   // o.compact — 좁은 칸(안전진단 v6.1 상세): 기간 고르기를 기본 크기 구간 전환(항목 24)으로, 큰 크기(.is-l, 칸 최소 80)는 넓은 그래프용
    const ser = series(x, per); if(x && x.mono) ser.mono = 1;   // [12/22] 회색 선 꼴(안전진단 v6.2)은 그리기 자료에 실어 보냄
    const bar = `<div class="ds-seg${o && o.compact ? '' : ' is-l'} ds-history-range" role="group" aria-label="기간">${Object.keys(HP).map(p => `<button type="button" data-hpp="${p}" class="ds-tab${per === p ? ' on' : ''}" aria-pressed="${per === p}">${p}</button>`).join('')}</div>`;
    const note = o && o.note ? `<span class="ds-history-note">${o.note}</span>` : '';
    // [12/22] o.head — 그래프 머리 줄: 왼쪽 무엇을 찍었는지(note), 오른쪽 기간(안전진단 v6.2, 기간이 위 목록이 아니라 그래프에 붙어 보이게)
    return `<div class="ds-history${o && o.head ? ' has-head' : ''}">${o && o.head ? `<div class="ds-history-head">${note}${bar}</div>` : bar + note}<div class="ds-history-graph" data-hg="${encodeURIComponent(JSON.stringify(ser))}"></div></div>`;
  }
  // [12/22] 테마를 바꾸면 그래프를 다시 그림(색을 그릴 때 토큰에서 읽어 SVG 에 박기 때문에, 안 그리면 예전 테마 색이 남음)
  if (window.MutationObserver) new MutationObserver(() => { if (document.querySelector('.ds-history-graph[data-hg]')) requestAnimationFrame(() => draw(document)); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return { HP, series, html, draw };
})();

/* [12/14 디자이너] 최신판 GNB 이동 전환 — 상태바, GNB(미션 탭 포함)는 제자리, 본문만 180ms 페이드, GNB 선택 칸은 미끄러짐.
 *   html[data-vt-nav] 가 붙은 최신판 화면만(예전 판은 그대로). 페이지 사이 전환(@view-transition)은 화면 HTML 머리에서 켬.
 *   GNB 를 눌렀을 때만(3초 안, sessionStorage aprism-vt-nav). 가벼운 모드(html[data-lite]), 움직임 줄이기 설정이면 건너뜀.
 *   다른 길은 건너뜀 — morph-v6.js 가 있는 화면은 그쪽이 [진단 상세] 모핑만 남기고 건너뜀(APRISM_MORPH). 관제 껍데기(control-v7-1)는 나갈 때만 */
(function () {
  "use strict";
  var H = document.documentElement, KEY = "aprism-vt-nav";
  if (!H.hasAttribute("data-vt-nav")) { return; }
  function calm() { return H.hasAttribute("data-lite") || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function flag() { try { return Date.now() - (+sessionStorage.getItem(KEY) || 0) < 3000; } catch (x) { return false; } }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".ds-gnb-item[href]");
    if (!a || a.getAttribute("aria-current") === "page" || a.getAttribute("href") === "#" || calm()) { return; }
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (x) { /* 저장 막힘 */ }
  }, true);
  window.addEventListener("pageswap", function (e) {
    if (!e.viewTransition) { return; }
    if (flag()) { if (calm()) { e.viewTransition.skipTransition(); } return; }
    if (!window.APRISM_MORPH) { e.viewTransition.skipTransition(); }
  });
  window.addEventListener("pagereveal", function (e) {
    var on = flag();
    setTimeout(function () { try { sessionStorage.removeItem(KEY); } catch (x) { /* 저장 막힘 */ } }, 0);
    if (!e.viewTransition) { return; }
    if (on && !calm()) {
      H.classList.add("vt-nav-run");
      e.viewTransition.finished.then(function () { H.classList.remove("vt-nav-run"); }, function () { H.classList.remove("vt-nav-run"); });
      return;
    }
    if (on || !window.APRISM_MORPH) { e.viewTransition.skipTransition(); }
  });
  /* [12/14 디자이너 시험] GNB 안전진단, 보고서에 마우스를 올리면(약 0.2초) 그 화면을 뒤에서 미리 그려 둠(Speculation Rules) — 누르면 바로 전환.
     관제(3D, 껍데기)는 무거워 뺌. 관제 껍데기 안쪽 화면(iframe)에서는 브라우저가 하지 않음. 가벼운 모드, 움직임 줄이기면 안 함 */
  if (window.top === window && !calm() && window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
    var sr = document.createElement("script");
    sr.type = "speculationrules";
    sr.textContent = JSON.stringify({ prerender: [{ where: { selector_matches: ".ds-gnb-item:not([aria-current='page']):is([href*='safety-v6-1.html'], [href*='safety-v6-2.html'], [href*='report-v7.html'])" }, eagerness: "moderate" }] });
    document.head.appendChild(sr);
  }
})();
