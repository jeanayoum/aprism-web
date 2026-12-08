/*
 * v8 GUI 스터디(11/30) — 안전진단 미션별 화면의 감지 카드 6장을 버전별 그림(A · B · C)으로 바꿔 끼움. screens/safety-v8-study.html 만 씀
 *   카드 그림 코드는 실험실 screens/lab-detect-graphs-v8.html 의 것을 그대로 옮김(그림을 고치면 tools/build-safety-v8-study.py 로 다시 뽑기 — 손으로 고치지 말 것)
 */
  (function () {
    var cs = getComputedStyle(document.body);
    function v(n) { return cs.getPropertyValue(n).trim(); }
    var C = { b1: v('--color-blue-100'), b3: v('--color-blue-300'), b4: v('--color-blue-400'), b5: v('--color-blue-500'), b65: v('--color-blue-650'), b8: v('--color-blue-800'), b95: v('--color-blue-950'),
      warn: v('--status-warning-icon'), crit: v('--status-critical-icon'), ok: v('--status-safe-icon'), t2: v('--text-secondary'), t3: v('--text-tertiary'), grid: v('--border-divider') || '#3A4450', bg: v('--bg-cell') };
    var NS = 'http://www.w3.org/2000/svg';
    function el(svg, tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) { e.setAttribute(k, a[k]); } svg.appendChild(e); return e; }
    function txt(svg, x, y, s, a) { var t = el(svg, 'text', Object.assign({ x: x, y: y, fill: C.t3, 'font-size': 10 }, a || {})); t.textContent = s; return t; }
    var ICON = { temp: 'var(--ic-thermometer, var(--ic-warning))', drop: 'var(--ic-drop, var(--ic-warning))', sound: 'var(--ic-sound, var(--ic-warning))', bolt: 'var(--ic-bolt, var(--ic-warning))' };

    // ---------- v8 카드(디자이너 안) 틀: 머리 · 값 · 그래프 자리 · 위치 줄 ----------
    function shell(id, o) {
      var host = document.getElementById(id); host.className = 'card';
      var st = o.st;   // ok · warn · crit
      host.innerHTML = '<div class="v8h"><span class="lab"><span class="i" style="--m:' + o.icon + '"></span>' + o.k + '</span><span class="std">' + o.std + '</span></div>' +
        '<div class="v8r"><div class="v8v is-' + st + '"><span class="num">' + o.big + '</span>' + (o.unit ? '<span class="u">' + o.unit + '</span>' : '') + (o.gap ? '<span class="gap">' + o.gap + '</span>' : '') + '</div></div>' +
        '<div class="v8f"><span class="wpn is-' + st + '-c">' + o.wp + '</span><span class="eq">' + o.eq + '</span><span class="cnt">' + o.n + '</span></div>';
      var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 381 88'); svg.setAttribute('width', 381); svg.setAttribute('height', 88);
      host.querySelector('.v8r').appendChild(svg);
      return svg;
    }
    var GRID = '#4E5C6A';   // 기준선(디자이너 안, gray-600)
    function stCol(st) { return st === 'crit' ? C.crit : st === 'warn' ? C.warn : C.b3; }
    function stText(st) { return st === 'crit' ? v('--status-critical-text') : st === 'warn' ? v('--status-warning-text') : C.t3; }
    function grad(svg, id, a, b, radial) {
      var defs = svg.querySelector('defs') || el(svg, 'defs', {});
      var g = document.createElementNS(NS, radial ? 'radialGradient' : 'linearGradient'); g.setAttribute('id', id);
      if (!radial) { g.setAttribute('x1', '0'); g.setAttribute('x2', '1'); g.setAttribute('y1', '0'); g.setAttribute('y2', '0'); }
      [[0, a[0], a[1]], [1, b[0], b[1]]].forEach(function (t) { var s0 = document.createElementNS(NS, 'stop'); s0.setAttribute('offset', t[0]); s0.setAttribute('stop-color', t[1]); s0.setAttribute('stop-opacity', t[2]); g.appendChild(s0); });
      defs.appendChild(g); return 'url(#' + id + ')';
    }
    // 기준선 두 줄: 이름표(Mono 13) + 2px 선. y 는 그래프 눈금에서
    function rules(svg, Y, o) {
      [[o.crit, v('--status-critical-text')], [o.warn, v('--status-warning-text')]].forEach(function (t) {
        var y = Y(t[0]); el(svg, 'line', { x1: 24, x2: 381, y1: y, y2: y, stroke: GRID, 'stroke-width': 2 });
        txt(svg, 0, y + 4.5, t[0], { fill: t[1], 'font-size': 13 }); });
    }
    // 카드 A — 최근 측정 지점의 값 1건(v8 방식): 가로 기준 막대. 0 ~ 끝 눈금 위에 정상 · 주의 · 위험 구간, 기준 눈금(이름표 Mono 13), 값까지 4px 막대(회색 → 판정 색) + 끝 점 빛
    function cardA(id, o) {
      var svg = shell(id, o), y = 50, x0 = 4, x1 = 377;
      var X = function (val) { return x0 + (x1 - x0) * Math.max(0, Math.min(1, val / o.max)); };
      // 구간(옅게) — 주의 ~ 위험, 위험 ~ 끝
      el(svg, 'rect', { x: x0, y: y - 3, width: x1 - x0, height: 6, rx: 3, fill: GRID, opacity: .55 });
      el(svg, 'rect', { x: X(o.warn), y: y - 3, width: X(Math.min(o.crit, o.max)) - X(o.warn), height: 6, fill: C.warn, opacity: .22 });
      if (o.crit < o.max) { el(svg, 'rect', { x: X(o.crit), y: y - 3, width: x1 - X(o.crit), height: 6, rx: 3, fill: C.crit, opacity: .22 }); }
      // 기준 눈금 + 이름표
      [[o.warn, v('--status-warning-text')], [o.crit, v('--status-critical-text')]].forEach(function (t) { if (t[0] > o.max) { return; }
        el(svg, 'line', { x1: X(t[0]), x2: X(t[0]), y1: y - 11, y2: y + 11, stroke: t[1], 'stroke-width': 2, 'stroke-linecap': 'round' });
        txt(svg, X(t[0]), y - 18, t[0], { 'text-anchor': 'middle', fill: t[1], 'font-size': 13 }); });
      // 값까지 막대 + 끝 점 빛
      var g = grad(svg, id + 'ln', ['#667685', 1], [stCol(o.st), 1]);
      el(svg, 'line', { x1: x0 + 2, x2: X(o.v), y1: y, y2: y, stroke: g, 'stroke-width': 4, 'stroke-linecap': 'round' });
      var rg = grad(svg, id + 'rg', [stCol(o.st), 0], [stCol(o.st), .5], true);
      el(svg, 'circle', { cx: X(o.v), cy: y, r: 15.5, fill: rg });
      el(svg, 'circle', { cx: X(o.v), cy: y, r: 9.5, fill: 'none', stroke: stCol(o.st), 'stroke-opacity': .35, 'stroke-width': 4 });
      el(svg, 'circle', { cx: X(o.v), cy: y, r: 3.5, fill: stCol(o.st) });
      // 축 끝
      txt(svg, x0, 84, '0', { 'font-size': 12, 'font-weight': 500 });
      txt(svg, x1, 84, o.max + (o.ax || ''), { 'text-anchor': 'end', 'font-size': 12, 'font-weight': 500 });
      txt(svg, (x0 + x1) / 2, 84, o.when, { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 500 });
    }
    // ---------- 카드 B 공통(위젯형, 11/26): 지점마다 한 칸 · 안 잰 지점 = 어두운 칸 · 빛은 지금 문제 지점 하나에만 ----------
    var BLUE = ['--color-blue-800', '--color-blue-700', '--color-blue-600', '--color-blue-500', '--color-blue-400'].map(v);   // 정상 칸: 아래 어둡게 → 위 밝게(파랑 명도만)
    var DARK = '#3A4654';
    var MAXW = 8;   // 한 카드 지점 칸 수(고정)
    function slots() { var slot = 357 / MAXW; return function (i) { return 24 + slot * (i + .5); }; }
    // 8곳 넘으면: 문제 지점(주의 · 위험) · 지금 지점 먼저, 나머지 순회 순서로 7칸까지, 마지막 칸 = +N
    function isBad(w) { if (w.plan) { return false; } if (w.bad !== undefined) { return w.bad > 0; } if (w.ok) { return w.v < w.ok[0] || w.v > w.ok[1]; } return w.v >= (w.warn !== undefined ? w.warn : w.ow); }
    function fitB(fn) {
      return function (id, o) {
        var all = o.wps, more = 0;
        all.forEach(function (w) { w.ow = o.warn; if (o.ok) { w.ok = o.ok; } });
        if (all.length > MAXW) {
          var keep = all.filter(function (w) { return isBad(w) || w.cur; });
          all.forEach(function (w) { if (keep.length < MAXW - 1 && keep.indexOf(w) < 0) { keep.push(w); } });
          o.wps = all.filter(function (w) { return keep.indexOf(w) >= 0; }); more = all.length - o.wps.length;
        }
        fn(id, o);
        if (more) { var svg = document.getElementById(id).querySelector('.v8r svg'), x = slots()(MAXW - 1);
          txt(svg, x, 40, '+' + more, { 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 600, fill: C.t3 });
          txt(svg, x, 84, '지점', { 'text-anchor': 'middle', 'font-size': 12, fill: C.t3, opacity: .7 }); }
      };
    }
    function glow(svg, id) {   // 문제 지점 칸 뒤 번짐
      var defs = svg.querySelector('defs') || el(svg, 'defs', {});
      var f = document.createElementNS(NS, 'filter'); f.setAttribute('id', id); f.setAttribute('x', '-100%'); f.setAttribute('y', '-100%'); f.setAttribute('width', '300%'); f.setAttribute('height', '300%');
      var b = document.createElementNS(NS, 'feGaussianBlur'); b.setAttribute('stdDeviation', '5'); f.appendChild(b); defs.appendChild(f); return 'url(#' + id + ')';
    }
    function wpLab(svg, x, w) { txt(svg, x, 84, w.wp.replace('WP-', ''), { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': w.cur ? 700 : 500, fill: w.plan ? C.t3 : w.cur ? C.t2 : C.t3, opacity: w.plan ? .5 : 1 }); }
    // 기준이 하나인 값(누출 · 이상음향 · 부분방전) — 지점마다 세그먼트 기둥 8칸: 0 ~ 주의 5칸(파랑 명도), 주의 ~ 위험 2칸(노랑), 위험 1칸(빨강). 값까지 켜고 나머지는 어둡게
    function cardB(id, o) {
      var svg = shell(id, o), SEG = 8, sh = 5.85, gap = 1.5, bot = 64, X = slots(), bw = 30;
      var segY = function (k) { return bot - (k + 1) * sh - k * gap; };
      var segCol = function (k) { return k < 5 ? BLUE[k] : k < 7 ? C.warn : C.crit; };
      var lit = function (x) { return x >= o.crit ? 8 : x >= o.warn ? 5 + Math.min(2, Math.ceil(2 * (x - o.warn) / (o.crit - o.warn)) || 1) : Math.max(1, Math.ceil(5 * x / o.warn)); };
      // 기준 이름표: 주의 = 5번째 칸 위, 위험 = 8번째 칸 아래 경계
      var gf = glow(svg, id + 'gl');
      o.wps.forEach(function (w, i) {
        var x = X(i), n = w.plan ? 0 : lit(w.v), bad = !w.plan && w.v >= o.warn;
        if (w.cur && bad) { var g = el(svg, 'g', { filter: gf, opacity: .9 });
          for (var k = 0; k < n; k++) { el(g, 'rect', { x: x - bw / 2, y: segY(k), width: bw, height: sh, rx: 1.5, fill: segCol(k) }); } }
        for (var k2 = 0; k2 < SEG; k2++) {
          var on = k2 < n;
          el(svg, 'rect', { x: x - bw / 2, y: segY(k2), width: bw, height: sh, rx: 1.5, fill: on ? segCol(k2) : DARK, opacity: on ? (w.cur || bad ? 1 : .7) : w.plan ? .4 : .8 });
        }
        wpLab(svg, x, w);
      });
      warnLine(svg, o.warn);
    }
    // 공통 기준선(11/26): 주의 = 노란 점선 한 줄, 세 카드(누출 · 이상음향 · 부분방전) 모두 y 28 — 위험은 칸 · 점 색(빨강)으로
    var WARN_Y = 28;
    function warnLine(svg, val) {
      el(svg, 'line', { x1: 24, x2: 381, y1: WARN_Y, y2: WARN_Y, stroke: C.warn, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', opacity: .85 });
      txt(svg, 0, WARN_Y + 4.5, val, { fill: v('--status-warning-text'), 'font-size': 13 });
    }
    // 0 ~ 주의 = 0 ~ .6, 주의 ~ 위험 = .6 ~ .9, 위험 넘음 = 1 (지점마다 기준이 달라도 같은 자리)
    function ratio(x, wv, cv) { return x <= wv ? .6 * x / wv : x < cv ? .6 + .3 * (x - wv) / (cv - wv) : 1; }
    function judge(x, wv, cv) { return x >= cv ? 'crit' : x >= wv ? 'warn' : 'ok'; }
    function fillGrad(svg, gid, st) {   // 세로: 위 밝게 → 아래 짙게
      var col = st === 'crit' ? C.crit : st === 'warn' ? C.warn : null, g = grad(svg, gid, [col || BLUE[4], 1], [col || BLUE[1], 1]);
      var n = svg.querySelector('#' + gid); n.setAttribute('x2', '0'); n.setAttribute('y2', '1'); return g;
    }
    // 누출 — 물방울이 아래부터 차오름. 문제 지점은 바닥에 물결
    function dropB(id, o) {
      var svg = shell(id, o), X = slots(), gf = glow(svg, id + 'gl'), top = 4, bot = 64, H = bot - top;
      var dp = function (x) { return 'M' + x + ' ' + top + ' C' + (x + 3) + ' ' + (top + 11) + ' ' + (x + 15) + ' ' + (top + 23) + ' ' + (x + 15) + ' ' + (bot - 15) +
        ' A15 15 0 0 1 ' + (x - 15) + ' ' + (bot - 15) + ' C' + (x - 15) + ' ' + (top + 23) + ' ' + (x - 3) + ' ' + (top + 11) + ' ' + x + ' ' + top + 'Z'; };
      o.wps.forEach(function (w, i) {
        var x = X(i), cid = id + 'c' + i;
        if (w.plan) { el(svg, 'path', { d: dp(x), fill: DARK, opacity: .45 }); wpLab(svg, x, w); return; }
        var st = judge(w.v, o.warn, o.crit), y = bot - ratio(w.v, o.warn, o.crit) * H, col = stCol(st);
        if (w.cur && st !== 'ok') {   // 바닥 물결
          [[16, .55], [24, .3], [32, .14]].forEach(function (rr) { el(svg, 'ellipse', { cx: x, cy: bot + 1, rx: rr[0], ry: rr[0] / 5, fill: 'none', stroke: col, 'stroke-width': 1.5, opacity: rr[1] }); });
          el(svg, 'path', { d: dp(x), fill: col, opacity: .6, filter: gf });
        }
        el(svg, 'path', { d: dp(x), fill: DARK, opacity: .9 });
        var cp = el(svg.querySelector('defs'), 'clipPath', { id: cid }); el(cp, 'path', { d: dp(x) });
        var g = el(svg, 'g', { 'clip-path': 'url(#' + cid + ')' });
        el(g, 'rect', { x: x - 16, y: y, width: 32, height: bot - y + 1, fill: fillGrad(svg, id + 'f' + i, st), opacity: w.cur || st !== 'ok' ? 1 : .75 });
        el(g, 'path', { d: 'M' + (x - 16) + ' ' + y + ' Q' + (x - 8) + ' ' + (y - 2.5) + ' ' + x + ' ' + y + ' T' + (x + 16) + ' ' + y, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 1.2, opacity: .45 });   // 물 표면
        el(g, 'ellipse', { cx: x - 6, cy: bot - 16, rx: 2.2, ry: 6, fill: '#FFFFFF', opacity: .22 });   // 윤기
        wpLab(svg, x, w);
      });
      warnLine(svg, o.warn);
    }
    // 온도 — 지점마다 열 덩어리: 기준에 가까울수록 크고 진함, 점선 고리 = 주의 크기(지점마다 자기 기준)
    function heatB(id, o) {
      var svg = shell(id, o), X = slots(), cy = 34, rMin = 5, rMax = 22, rW = rMin + (rMax - rMin) * .6;
      el(svg, 'circle', { cx: 9, cy: 14, r: 6, fill: 'none', stroke: v('--status-warning-text'), 'stroke-width': 1.2, 'stroke-dasharray': '2 2' });
      txt(svg, 0, 34, '주의', { fill: v('--status-warning-text'), 'font-size': 11 });
      o.wps.forEach(function (w, i) {
        var x = X(i);
        el(svg, 'circle', { cx: x, cy: cy, r: rW, fill: 'none', stroke: GRID, 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: w.plan ? .5 : .9 });
        if (w.plan) { el(svg, 'circle', { cx: x, cy: cy, r: 4, fill: DARK }); wpLab(svg, x, w); return; }
        var st = judge(w.v, w.warn, w.crit), r = rMin + (rMax - rMin) * ratio(w.v, w.warn, w.crit), col = st === 'ok' ? BLUE[4] : stCol(st);
        var rg = grad(svg, id + 'h' + i, [col, st === 'ok' ? .9 : 1], [col, 0], true);
        el(svg, 'circle', { cx: x, cy: cy, r: r * (st === 'ok' ? 1 : 1.35), fill: rg, opacity: w.cur || st !== 'ok' ? 1 : .75 });
        el(svg, 'circle', { cx: x, cy: cy, r: st === 'ok' ? 3 : 4.5, fill: st === 'ok' ? BLUE[4] : '#FFFFFF', opacity: st === 'ok' ? 1 : .85 });
        wpLab(svg, x, w);
      });
    }
    // 부분방전 — 지점마다 방전 점이 흩어짐: 클수록 위로 높이 · 촘촘하게(PRPD 를 줄인 꼴), 점 색 = 그 높이 구간
    function dotB(id, o) {
      var svg = shell(id, o), X = slots(), top = 4, bot = 64, R0 = rnd(7);
      var Y = function (x) { return bot - (bot - top) * ratio(x, o.warn, o.crit); };
      o.wps.forEach(function (w, i) {
        var x = X(i);
        if (w.plan) { for (var k = 0; k < 6; k++) { el(svg, 'circle', { cx: x - 10 + (k % 3) * 10, cy: bot - 3 - Math.floor(k / 3) * 7, r: 1.6, fill: DARK }); } wpLab(svg, x, w); return; }
        var yv = Y(w.v), n = Math.round(22 + 60 * ratio(w.v, o.warn, o.crit));
        for (var k2 = 0; k2 < n; k2++) {
          var yy = bot - (bot - yv) * Math.pow(R0(), 1.7), xx = x + (R0() - .5) * 30, h = (bot - yy) / (bot - top);
          var col = h >= .9 ? C.crit : h >= .6 ? C.warn : BLUE[Math.min(4, 1 + Math.floor(h / .6 * 4))];
          el(svg, 'circle', { cx: xx.toFixed(1), cy: yy.toFixed(1), r: 2, fill: col, opacity: w.cur ? 1 : .75 });
        }
        el(svg, 'line', { x1: x - 14, x2: x + 14, y1: yv, y2: yv, stroke: C.t2, 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .8 });   // 최대 크기
        wpLab(svg, x, w);
      });
      warnLine(svg, o.warn);
    }

    // ---------- 장비착용 · 계기인식(디자이너 안) ----------
    var EQ_ICON = {
      helmet: '<svg viewBox="0 0 58 42"><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F9FA"/><stop offset="1" stop-color="#FFA69A"/></linearGradient></defs><path fill="currentColor" d="M31.3333 6.33333C41.7104 7.47289 49.9994 16.6894 50 27.3698V33H52.6667C54.1394 33 55.3333 34.1939 55.3333 35.6667C55.3333 37.1394 54.1394 38.3333 52.6667 38.3333H4.66667C3.19391 38.3333 2 37.1394 2 35.6667C2 34.2862 3.04888 33.1499 4.39323 33.013L7.33333 33V27.3698C7.33392 16.6898 15.6235 7.47341 26 6.33333V3.66667C26 2.19391 27.1939 1 28.6667 1C30.1394 1 31.3333 2.19391 31.3333 3.66667V6.33333ZM28.6667 9C27.1939 9 26 10.1939 26 11.6667V30.3333C26 31.8061 27.1939 33 28.6667 33C30.1394 33 31.3333 31.8061 31.3333 30.3333V11.6667C31.3333 10.1939 30.1394 9 28.6667 9Z"/></svg>',
      vest: '<svg viewBox="0 0 48 46"><path fill="currentColor" d="M20 32C20.7364 32 21.3333 32.597 21.3333 33.3333V42.6667C21.2453 44.1813 20.1813 45.2453 18.6667 45.3333H2.66667C1.19391 45.3333 0 44.1394 0 42.6667V33.3333C0 32.597 0.596954 32 1.33333 32H20ZM46.6667 32C47.403 32 48 32.597 48 33.3333V42.6667C48 44.1394 46.8061 45.3333 45.3333 45.3333H29.3333C27.8187 45.2453 26.7547 44.1813 26.6667 42.6667V33.3333C26.6667 32.597 27.2636 32 28 32H46.6667ZM35.5417 0.0703125C37.7281 0.425158 39.4833 2.17393 39.974 4.3151C40.1871 5.24263 40.1922 6.20753 40.3333 7.15104C40.9114 10.9936 42.234 14.6874 44.2266 18.0234C45.9786 20.9781 47.88 22.4857 48 26.2083V28C48 28.7364 47.403 29.3333 46.6667 29.3333H28C27.2636 29.3333 26.6667 28.7364 26.6667 28V22.0937C26.704 21.3365 26.757 20.9254 27.0182 20.2109C27.7462 18.2057 29.373 16.9252 30.6823 15.3333C32.0316 13.6907 32.9609 11.7189 33.6302 9.71094L34.0599 8.25781C34.3746 7.08191 34.8794 5.48262 33.112 5.33333H14.888L14.4974 5.39323C13.1585 5.81238 13.6841 7.3008 13.9401 8.25781L14.3698 9.71094C15.0391 11.7189 15.9684 13.6907 17.3177 15.3333C18.627 16.9252 20.2538 18.2057 20.9818 20.2109C21.243 20.9254 21.296 21.3365 21.3333 22.0937V28C21.3333 28.7364 20.7364 29.3333 20 29.3333H1.33333C0.596954 29.3333 0 28.7364 0 28L0 26.2083C0.12 22.4857 2.02144 20.9781 3.77344 18.0234C5.76599 14.6874 7.08856 10.9936 7.66667 7.15104C7.80784 6.20753 7.8129 5.24263 8.02604 4.3151C8.20752 3.52654 8.55723 2.78546 9.04948 2.14323C9.54169 1.50116 10.166 0.971235 10.8802 0.591146C11.6587 0.188676 12.4642 0.0346591 13.3333 0H34.6667L35.5417 0.0703125Z"/></svg>',
      boot: '<svg viewBox="0 0 51 38"><path fill="currentColor" d="M49.3333 32C50.0697 32 50.6667 32.597 50.6667 33.3333V36C50.6667 36.7364 50.0697 37.3333 49.3333 37.3333H43.2969C42.8831 37.3333 42.4743 37.237 42.1042 37.0521L40.5625 36.2812C40.1924 36.0963 39.7836 36 39.3698 36H32.6276C32.2139 36.0002 31.8049 36.0962 31.4349 36.2812L29.8958 37.0521C29.5257 37.2371 29.117 37.3333 28.7031 37.3333H21.9635C21.5498 37.3333 21.141 37.237 20.7708 37.0521L19.2292 36.2812C18.859 36.0963 18.4502 36 18.0365 36H11.2969C10.8831 36 10.4743 36.0963 10.1042 36.2812L8.5625 37.0521C8.19237 37.237 7.78357 37.3333 7.36979 37.3333H1.33333C0.596954 37.3333 0 36.7364 0 36V33.3333C0 32.597 0.596954 32 1.33333 32H49.3333ZM30.6667 0C31.4026 0.000530247 32 0.597288 32 1.33333V4C32 4.73605 31.4026 5.3328 30.6667 5.33333H20C19.2636 5.33333 18.6667 5.93029 18.6667 6.66667C18.6667 7.40305 19.2636 8 20 8H30.6667C31.403 8 32 8.59695 32 9.33333V12C32 12.7364 31.403 13.3333 30.6667 13.3333H20C19.264 13.3336 18.6669 13.9306 18.6667 14.6667C18.6667 15.4028 19.2638 15.9997 20 16H36.0859C38.6773 16 41.2526 16.4176 43.7109 17.237C46.411 18.1369 48.5296 20.2557 49.4297 22.9557L49.9479 24.5078C50.4244 25.9378 50.6666 27.4354 50.6667 28.9427C50.6667 29.158 50.4913 29.3333 50.276 29.3333H1.33333C0.596954 29.3333 2.57887e-07 28.7364 0 28V2.66667C7.51907e-07 1.19391 1.19391 -7.31527e-07 2.66667 0H30.6667Z"/></svg>'
    };
    function frame(id, o, body) {
      var host = document.getElementById(id); host.className = 'card';
      host.innerHTML = '<div class="v8h"><span class="lab"><span class="i" style="--m:' + o.icon + '"></span>' + o.k + '</span><span class="std">' + o.std + '</span></div>' + body +
        '<div class="v8f"><span class="wpn is-' + o.st + '-c">' + o.wp + '</span><span class="eq">' + o.eq + '</span><span class="cnt">' + o.n + '</span></div>';
      return host;
    }
    // 장비착용 A — 최근 측정 지점의 장비 셋(미착용 있으면 빨간 타일)
    function equipA(id, o) {
      frame(id, o, '<div class="eqt">' + o.items.map(function (t) {
        var on = t[1] > 0; return '<div class="tile' + (on ? ' is-on' : '') + '"><b>' + t[1] + '명</b>' + EQ_ICON[t[2]].replace('fill="currentColor"', on && t[2] === 'helmet' ? 'fill="url(#hg)"' : 'fill="currentColor"') + '<span>' + t[0] + '</span></div>';
      }).join('') + '</div>');
    }
    // 장비착용 B — 날씨 위젯 꼴: 왼쪽 = 최근 지점 타일(미착용 있으면 빨강), 오른쪽 = 지나온 지점 목록(최근 순 4줄, 미착용 줄은 빨강 글자, 넘치면 +N)
    function equipB(id, o) {
      var done = o.wps.filter(function (w) { return !w.plan; }), now = done[done.length - 1], past = done.slice(0, -1).reverse();
      var bad = now.miss.length > 0, ROWS = 4;
      var tile = '<div class="now' + (bad ? ' is-on' : '') + '"><span class="t">최근 · WP-' + now.wp.replace('WP-', '') + '</span>' +
        '<div class="m"><b>' + (bad ? now.miss[0][1] : 0) + '<small>명</small></b>' + (bad ? EQ_ICON[now.miss[0][2]] : '') + '</div>' +
        '<span class="s">' + (bad ? now.miss[0][0] + ' 미착용' : '모두 착용 · ' + now.total + '명') + '</span></div>';
      var rows = past.slice(0, ROWS).map(function (w) { var b = w.miss.length > 0;
        return '<div class="row' + (b ? ' is-bad' : '') + '"><span class="w">' + w.wp.replace('WP-', '') + '</span><span class="l">' + w.at + '</span><span class="r">' +
          (b ? w.miss.map(function (m) { return m[0] + ' ' + m[1]; }).join(' · ') : '착용 ' + w.total + '명') + '</span></div>'; }).join('');
      var more = past.length > ROWS ? '<div class="more">+' + (past.length - ROWS) + ' 지점</div>' : '';
      frame(id, o, '<div class="eqb">' + tile + '<div class="list">' + (rows || '<div class="more">지나온 지점 없음</div>') + more + '</div></div>');
    }
    // 계기인식 A — 디자이너 안: 위 넓은 다이얼(구간 색 · 눈금 · 경계 흰 표 · 값 점과 바늘), 아래 큰 값
    function gaugeA(id, o) {
      var host = frame(id, o, '<div class="v8r" style="gap:0"><svg viewBox="0 0 381 84" width="381" height="84"></svg><div class="gv" style="color:' + (o.st === 'crit' ? v('--status-critical-text') : o.st === 'warn' ? v('--status-warning-text') : 'var(--text-primary)') + '"><span class="num">' + o.big + '</span><span class="u">' + o.unit + '</span></div></div>');
      var svg = host.querySelector('svg');
      // 원: 왼쪽 끝 (16, 52) · 가운데 꼭대기 (190.5, 20) · 오른쪽 끝 (365, 52)
      var cx = 190.5, R = (Math.pow(174.5, 2) + Math.pow(32, 2)) / (2 * 32), cy = 20 + R, a0 = Math.asin(174.5 / R);
      var A = function (val) { return -a0 + 2 * a0 * (val - o.lo) / (o.hi - o.lo); }, P = function (ang, r) { return [cx + r * Math.sin(ang), cy - r * Math.cos(ang)]; };
      function arc(v1, v2, col) { var p1 = P(A(v1), R), p2 = P(A(v2), R); el(svg, 'path', { d: 'M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' A' + R.toFixed(1) + ' ' + R.toFixed(1) + ' 0 0 1 ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1), fill: 'none', stroke: col, 'stroke-width': 4, 'stroke-linecap': 'butt' }); }
      for (var t = o.lo; t <= o.hi + 1e-9; t += (o.hi - o.lo) / 40) { var q1 = P(A(t), R + 6), q2 = P(A(t), R + 10); el(svg, 'line', { x1: q1[0], y1: q1[1], x2: q2[0], y2: q2[1], stroke: '#5E687C', 'stroke-width': 1 }); }
      o.zones.forEach(function (z) { arc(z[0], z[1], z[2]); });
      o.marks.forEach(function (m) { var q1 = P(A(m), R - 9), q2 = P(A(m), R + 9); el(svg, 'line', { x1: q1[0], y1: q1[1], x2: q2[0], y2: q2[1], stroke: '#FFFFFF', 'stroke-width': 1.5 }); });
      var pv = P(A(o.v), R), pn = P(A(o.v), R + 14); el(svg, 'line', { x1: pv[0], y1: pv[1] - 5, x2: pn[0], y2: pn[1], stroke: C.crit, 'stroke-width': 1.5 });
      el(svg, 'circle', { cx: pv[0], cy: pv[1], r: 4.5, fill: '#FFFFFF', stroke: o.st === 'crit' ? C.crit : o.st === 'warn' ? C.warn : C.b3, 'stroke-width': 2 });
      txt(svg, 8, 76, o.lo + ' ' + o.ax, { 'font-size': 11 }); txt(svg, 373, 76, o.hi + ' ' + o.ax, { 'font-size': 11, 'text-anchor': 'end' });
    }
    // 계기인식 B — 정상 범위 가운데를 기준선으로, 벗어난 만큼 위(높음) · 아래(낮음)로 갈라지는 막대. 정상 범위 = 옅은 파랑 띠, 위험 넘으면 빨강
    function gaugeB(id, o) {
      var svg = shell(id, o), X = slots(), mid = (o.ok[0] + o.ok[1]) / 2, cy = 40, k = 28 / (o.crit - mid), bw = 24, gf = glow(svg, id + 'gl');
      var Y = function (val) { return Math.max(4, Math.min(64, cy - (val - mid) * k)); };   // 정상 범위 · 위험 근처를 크게(끝은 자름)
      el(svg, 'rect', { x: 24, y: Y(o.ok[1]), width: 357, height: Y(o.ok[0]) - Y(o.ok[1]), fill: BLUE[3], opacity: .12 });
      el(svg, 'line', { x1: 24, x2: 381, y1: Y(o.crit), y2: Y(o.crit), stroke: C.crit, 'stroke-width': 1, 'stroke-dasharray': '2 3', opacity: .6 });
      el(svg, 'line', { x1: 24, x2: 381, y1: cy, y2: cy, stroke: C.t3, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', opacity: .8 });
      txt(svg, 0, Y(o.ok[1]) + 4, o.ok[1].toFixed(1), { fill: C.b3, 'font-size': 12 }); txt(svg, 0, Y(o.ok[0]) + 4, o.ok[0].toFixed(1), { fill: C.b3, 'font-size': 12 });
      o.wps.forEach(function (w, i) {
        var x = X(i);
        if (w.plan) { el(svg, 'rect', { x: x - bw / 2, y: cy - 1.5, width: bw, height: 3, rx: 1.5, fill: DARK, opacity: .6 }); wpLab(svg, x, w); return; }
        var s2 = w.v >= o.crit ? 'crit' : (w.v < o.ok[0] || w.v > o.ok[1]) ? 'warn' : 'ok', col = s2 === 'ok' ? BLUE[4] : stCol(s2);
        var y = Y(w.v), y0 = Math.min(cy, y), h = Math.max(3, Math.abs(cy - y)); if (Math.abs(cy - y) < 3) { y0 = cy - 1.5; }
        if (w.cur && s2 !== 'ok') { el(svg, 'rect', { x: x - bw / 2, y: y0, width: bw, height: h, rx: 3, fill: col, opacity: .7, filter: gf }); }
        el(svg, 'rect', { x: x - bw / 2, y: y0, width: bw, height: h, rx: 3, fill: col, opacity: w.cur || s2 !== 'ok' ? 1 : .75 });
        var up = w.v >= mid, side = up && y0 < 16;   // 위 끝에 닿으면 값은 막대 오른쪽
        txt(svg, side ? x + bw / 2 + 3 : x, side ? y0 + 10 : up ? y0 - 4 : y0 + h + 11, w.v.toFixed(2), { 'text-anchor': side ? 'start' : 'middle', 'font-size': 11, fill: s2 === 'ok' ? C.t3 : v(s2 === 'crit' ? '--status-critical-text' : '--status-warning-text') });
        wpLab(svg, x, w);
      });
    }

    cardB = fitB(cardB); dropB = fitB(dropB); heatB = fitB(heatB); dotB = fitB(dotB); gaugeB = fitB(gaugeB);

    // ---------- A · 11/30 Figma 안(2194:3967) — 정상 · 주의 두 벌. 구간 비율 = 주의 55% · 위험 85%(B 와 같은 규칙), 계기만 0.4 ~ 1.0 직선 눈금 ----------
    var A8C = { blue0: '#5DA6FF', blue1: '#A6CEFF', yel0: '#FFCC00', yel1: '#FFE680', red0: '#FF383C', red1: '#FFA69A', track: '#37434E', neutral: '#667685', lat: 'rgba(158,173,187,.22)' };
    function a8z(v, w, c) { return v <= w ? .55 * v / w : v < c ? .55 + .30 * (v - w) / (c - w) : Math.min(1, .85 + .15 * (v - c) / (c * .5)); }   // 값 → 0~1 자리
    function a8st(v, w, c) { return v >= c ? 'crit' : v >= w ? 'warn' : 'ok'; }
    // [시작 색, 끝 색, 안쪽 빛, 주 색, 밝은 색] — 디자이너 안: 정상 #5DA6FF → #A6CEFF, 주의 #A6CEFF → #FFCC00(위험은 같은 꼴로 빨강)
    function a8pal(st) { return st === 'crit' ? ['#FFA69A', A8C.red0, 'rgba(255,56,60,.5)', A8C.red0, A8C.red1] : st === 'warn' ? [A8C.blue1, A8C.yel0, 'rgba(255,204,0,.5)', A8C.yel0, A8C.yel1] : [A8C.blue0, A8C.blue1, 'rgba(118,180,255,.5)', A8C.blue0, A8C.blue1]; }
    var A8L = { ok: '#D6E8FF', warn: '#FFF6C4', crit: '#FFD6D1' };   // 12/01 세밀한 하이라이트: 판정 색 위에 얹는 밝은 심
    function a8card(id, o, body) {
      var host = document.getElementById(id); host.className = 'card a8 x is-' + o.st;   // x = 12/01 얇은 점 · 선 · 재질   // 12/01 Figma 2278:3729: 주의 · 위험은 카드 바탕이 아래로 판정 색에 물듦
      host.innerHTML = '<div class="v8h"><span class="lab"><span class="i" style="--m:' + o.icon + '"></span>' + o.k + '</span><span class="std">' + o.std + '</span></div>' +
        '<div class="a8r">' + body + '</div>' +
        '<div class="v8f a8f"><span class="a8wp is-' + o.st + '">' + o.wp + '</span><span class="eq">' + o.eq + '</span><span class="cnt">' + o.n + '</span></div>';
      return host;
    }
    function a8val(o, col) {   // 큰 값(판정 색) + 단위 + 기준과 차이
      return '<div class="a8v' + (col ? ' a8col' : '') + '"><p class="num is-' + o.st + '">' + o.big + (o.unit ? '<span class="u' + (o.ub ? ' b' : '') + '">' + o.unit + '</span>' : '') + '</p><span class="gap">' + a8dc(o) + '</span></div>';
    }
    // 12/01 기준과 차이 = 화살표 캡슐(무채색, 기준을 넘어 올라간 값만 판정 색)
    function a8dc(o) {
      var up = /^\+/.test(o.gap), n = String(o.gap).replace(/^[+-]/, '');
      return '<span class="a8dc' + (up && o.st !== 'ok' ? ' is-' + o.st : '') + '"><svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="' + (up ? 'M5 8.5V1.8M2 4.6L5 1.6L8 4.6' : 'M5 1.5V8.2M2 5.4L5 8.4L8 5.4') +
        '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' + n + '</span>';
    }
    function a8rec(o) { return '<span class="a8rec"><span>최근 측정:</span><b>' + o.t + '</b></span>'; }
    function a8svg(w, h) { var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.setAttribute('width', w); s.setAttribute('height', h); return s; }
    function a8glow(svg, id, sd) { var defs = svg.querySelector('defs') || el(svg, 'defs', {}); var f = el(defs, 'filter', { id: id, x: '-50%', y: '-50%', width: '200%', height: '200%' }); el(f, 'feGaussianBlur', { stdDeviation: sd || 4 }); return 'url(#' + id + ')'; }

    // ---------- A 11/30 정리 안(Figma 2194:3969 정상 · 2232:3458 주의) ----------
    // 공통 꼴: 유리 칸 = bg/glass(#2C3843 55%) + 위 안쪽 밝은 테(흰 14%) + 아래 그림자(#070C10 55%, 0 4 4). 켜진 칸 = 판정 색. 최근 측정은 그래프 아래 가운데
    var A8S = { ok: '#5DA6FF', warn: '#FFCC00', crit: '#FF383C' };   // 11/30 주의 · 위험은 진한 톤(장비 · 계기와 같게)            // 테 · 물 · 별 안쪽(판정 글자 색 계열)
    var A8F = { ok: '#5DA6FF', warn: '#FFCC00', crit: '#FF383C' };            // 켜진 칸(계기)
    function a8fill(st) {   // 막대 채움: 정상 = 파랑 → 하늘 → 연두(디자이너 안), 주의 · 위험 = 하늘 → 판정 색
      return st === 'ok' ? 'linear-gradient(90deg, #4D8FE0 0%, #5DA6FF 55%, #EEDA6B 100%)' : st === 'warn' ? 'linear-gradient(90deg, #FFDD4D 0%, #FFCC00 55%, #E6A800 100%)' : 'linear-gradient(90deg, #FF6B72 0%, #FF383C 55%, #B92B18 100%)'; }
    // 웅웅(11/30): 감지 모티브 예외 — 주의 = 느리고 작게(6초), 위험 = 화면 공통 2초 박자로 크게. 정상은 멈춤, 움직임 줄이기면 멈춤
    function a8tex(defs, id, hum) {   // Figma TEXTURE(4) + 흐림(2) 비슷하게: 잡음으로 테를 살짝 일그러뜨리고 흐림
      var f = el(defs, 'filter', { id: id, x: '-25%', y: '-25%', width: '150%', height: '150%' });
      el(f, 'feTurbulence', { type: 'fractalNoise', baseFrequency: hum ? .05 : .8, numOctaves: 2, seed: 3, result: 'n', 'class': hum ? 'a8humt' : '' });
      el(f, 'feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 4, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd', 'class': hum === 'crit' ? 'a8hum' : hum === 'warn' ? 'a8humw' : '' });
      el(f, 'feGaussianBlur', { in: 'd', stdDeviation: .9 }); return 'url(#' + id + ')'; }
    function a8edge(defs, id) {   // 유리 테: 위 밝게 → 아래 사라짐
      var g = el(defs, 'linearGradient', { id: id, x1: 0, y1: 0, x2: 0, y2: 1 });
      el(g, 'stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': .32 }); el(g, 'stop', { offset: .5, 'stop-color': '#fff', 'stop-opacity': .06 }); el(g, 'stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': .14 });
      return 'url(#' + id + ')'; }
    (function humLoop() {
      var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
      function tick(now) {
        var ns = document.querySelectorAll('.a8hum'), nw = document.querySelectorAll('.a8humw');   // (물결 .a8rip 은 아래에서 따로)
        if ((ns.length || nw.length) && !(rm && rm.matches)) {
          var ph = (now % 2000) / 2000, k = Math.pow(Math.sin(Math.PI * ph), 2);   // 위험 2초 박자: 박자 머리에서 크게 일렁이고 사이에선 잦아듦
          var kw = .5 + .5 * Math.sin(now / 6000 * 2 * Math.PI);                    // 주의 6초: 작게 천천히
          [].forEach.call(ns, function (n) { n.setAttribute('scale', (4 + 10 * k).toFixed(2)); });
          [].forEach.call(nw, function (n) { n.setAttribute('scale', (3 + 4 * kw).toFixed(2)); });
        }
        var rp = document.querySelectorAll('.a8rip');
        if (rp.length && !(rm && rm.matches)) {   // 물결: 구슬 가장자리(66)에서 바깥(100)으로, 퍼질수록 가늘고 옅게
          [].forEach.call(rp, function (n) { var P = +n.getAttribute('data-p'), f = ((now % P) / P + +n.getAttribute('data-k')) % 1;
            n.setAttribute('r', (66 + 34 * f).toFixed(2)); n.setAttribute('stroke-width', ((4.5 - 3.5 * f) * (n.getAttribute('data-core') ? .26 : 1)).toFixed(2)); n.setAttribute('opacity', (Math.min(1, f * 6) * (1 - f)).toFixed(3)); });
          [].forEach.call(document.querySelectorAll('.a8humt'), function (n) { var b = .045 + .02 * Math.sin(now / 320); n.setAttribute('baseFrequency', b.toFixed(4)); });
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    })();
    // 12/01 얇은 점: 막대(이상음향 칸 · 온도 길) 속 점 눈금 8px 마다 — 숫자 글자 · 바늘 둘레는 비움
    function a8thin(bar, W, nx, fill) {   // fill = 채워진 구간 [[x0, x1]] — 그 위 점은 어둡게(색 반전)
      var H = bar.clientHeight, bx = bar.getBoundingClientRect(), skip = [].map.call(bar.querySelectorAll('.lab, .z0, .zw, .zc'), function (t) { var r = t.getBoundingClientRect(); return [r.left - bx.left - 4, r.right - bx.left + 5]; });
      skip.push([nx - 7, nx + 7]);
      var sv = document.createElementNS(NS, 'svg'); sv.setAttribute('class', 'a8dots'); sv.setAttribute('width', W); sv.setAttribute('height', H); sv.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      for (var x = 6; x < W - 3; x += 8) { if (skip.some(function (k) { return x > k[0] && x < k[1]; })) continue;
        var on = (fill || []).some(function (f) { return x > f[0] + 2 && x < f[1] - 2; });
        el(sv, 'circle', { cx: x, cy: H / 2, r: on ? .95 : .85, fill: on ? '#0A1015' : '#E0EDFA', 'fill-opacity': on ? .38 : .32 }); }
      bar.appendChild(sv);
    }
    function a8rows(o, body) { return body + '<div class="a8x a8xc">' + a8rec(o) + '</div>'; }

    // 누출 · 부분방전 공통(11/30 3차): 가운데 유리 구슬(값) + 둘레 고리 두 줄 — 고리는 왼쪽 · 오른쪽에서만 보이고 위 · 아래로 사라짐(판정 색)
    //   누출 = 매끈한 고리(흐림만), 부분방전 = 거친 고리(Figma TEXTURE). 주의 · 위험은 둘 다 웅웅
    function a8ring(id, o, rough) {
      var host = a8card(id, o, a8rows(o, '<div class="a8g a8leak2"></div>'));
      var box = host.querySelector('.a8leak2'), W = 381, H = box.clientHeight || 122, cx = W / 2, R = 63, cy = H + 2 - R, svg = a8svg(W, H), sc = A8S[o.st];
      var defs = el(svg, 'defs', {}), lg = el(defs, 'linearGradient', { id: id + 'rg', x1: 0, y1: 0, x2: 1, y2: 0 });
      [[0, 1], [.25, 0], [.75, 0], [1, 1]].forEach(function (t) { el(lg, 'stop', { offset: t[0], 'stop-color': sc, 'stop-opacity': t[1] }); });
      var lh = el(defs, 'linearGradient', { id: id + 'rh', x1: 0, y1: 0, x2: 1, y2: 0 });   // 밝은 심: 가로 끝에서 가장 밝고 테보다 일찍 사라짐
      [[0, .95], [.16, 0], [.84, 0], [1, .95]].forEach(function (t) { el(lh, 'stop', { offset: t[0], 'stop-color': A8L[o.st], 'stop-opacity': t[1] }); });
      var core = function (r, extra) { return el(svg, 'circle', Object.assign({ cx: cx, cy: cy, r: r, fill: 'none', stroke: 'url(#' + id + 'rh)', 'stroke-width': 1.1 }, extra || {})); };
      var fl;
      if (rough) fl = a8tex(defs, id + 'tx', o.st !== 'ok' && o.st);
      else { var bl = el(defs, 'filter', { id: id + 'rb', x: '-10%', y: '-10%', width: '120%', height: '120%' }); el(bl, 'feGaussianBlur', { stdDeviation: 1 }); fl = 'url(#' + id + 'rb)'; }
      if (!rough && o.st !== 'ok') {   // 누출 주의 · 위험 = 물결(ripple): 구슬 가장자리에서 고리 셋이 차례로 퍼지며 옅어짐(위험 2초 박자 · 주의 4초)
        var bl2 = el(defs, 'filter', { id: id + 'rb', x: '-10%', y: '-10%', width: '120%', height: '120%' }); el(bl2, 'feGaussianBlur', { stdDeviation: 1 });
        for (var q = 0; q < 3; q++) el(svg, 'circle', { cx: cx, cy: cy, r: 72 + q * 9, fill: 'none', stroke: 'url(#' + id + 'rg)', 'stroke-width': q ? 1.5 : 4, filter: 'url(#' + id + 'rb)',
          'class': 'a8rip', 'data-k': q / 3, 'data-p': o.st === 'crit' ? 2000 : 4000 });
        core(72, { 'class': 'a8rip', 'data-k': 0, 'data-p': o.st === 'crit' ? 2000 : 4000, 'data-core': 1 });   // 첫 물결에 밝은 심
      } else {
        if (o.st === 'ok') el(svg, 'circle', { cx: cx, cy: cy, r: rough ? 64 : 63, fill: 'none', stroke: 'url(#' + id + 'rg)', 'stroke-width': 4, filter: fl });   // 정상 = 구슬 가장자리에 겹친 테 하나(Figma 12/01: 누출 126 · 부분방전 128)
        if (o.st === 'ok') core(rough ? 64 : 63, rough ? { filter: fl } : {});
        else {
        el(svg, 'circle', { cx: cx, cy: cy, r: 74, fill: 'none', stroke: 'url(#' + id + 'rg)', 'stroke-width': 4, filter: fl }); core(74, { filter: fl });
        el(svg, 'circle', { cx: cx, cy: cy, r: 81, fill: 'none', stroke: 'url(#' + id + 'rg)', 'stroke-width': 1, filter: fl }); }
      }
      {   // 12/01 얇은 선: 구슬 양옆 다이얼 눈금: 왼 · 오른쪽 ±40° 안에서 5° 마다(20° 마다 길게), 가로 쪽이 진하고 위아래로 옅어짐 — 무채색
        var dgr = el(defs, 'radialGradient', { id: id + 'dg', gradientUnits: 'userSpaceOnUse', cx: cx, cy: cy, r: 101 });   // 12/01 흐려지는 끝: 90 에서 또렷 → 101 에서 사라짐
        el(dgr, 'stop', { offset: 90 / 101, 'stop-color': '#E0EDFA', 'stop-opacity': 1 }); el(dgr, 'stop', { offset: 1, 'stop-color': '#E0EDFA', 'stop-opacity': 0 });
        [0, 180].forEach(function (base) { for (var dd = -40; dd <= 40; dd += 5) { var big = dd % 20 === 0, r1 = 90, r2 = big ? 100 : 95, t2 = (base + dd) * Math.PI / 180;
          el(svg, 'line', { x1: (cx + r1 * Math.cos(t2)).toFixed(2), y1: (cy + r1 * Math.sin(t2)).toFixed(2), x2: (cx + r2 * Math.cos(t2)).toFixed(2), y2: (cy + r2 * Math.sin(t2)).toFixed(2),
            stroke: 'url(#' + id + 'dg)', 'stroke-opacity': ((big ? .5 : .32) * (1 - Math.abs(dd) / 52)).toFixed(3), 'stroke-width': 1 }); } });
      }
      box.appendChild(svg);
      box.insertAdjacentHTML('beforeend', '<div class="a8bub" style="left:' + (cx - R) + 'px;top:' + (cy - R) + 'px">' + a8val(o, true) + '</div>');
    }
    function a8leak(id, o) { a8ring(id, o, false); }

    // 이상음향 — 왼쪽 위 값, 아래 가로 구간 칸 셋(정상 55% · 주의 30% · 위험 15%): 지금 구간만 켜고, 흰 바늘 = 값 자리
    function a8sound(id, o) {
      var Z = [['ok', .55, '0'], ['warn', .30, o.w.toFixed(o.w % 1 ? 1 : 0)], ['crit', .15, o.c.toFixed(1)]];
      // 12/01 Figma: 주의 · 위험 켜진 칸 = 연한 빛 → 판정 색(주의 #BCE6D0 → #F0EE55 30% → #FFDE12), 지금 값은 유리 막대 대신 바늘
      var hot = { warn: 'linear-gradient(90deg, #BCE6D0 0%, #F0EE55 30%, #FFDE12 100%)', crit: 'linear-gradient(90deg, #FFD3CC 0%, #FF6B72 30%, #FF383C 100%)' };
      var seg = Z.map(function (z) { var lit = z[0] === o.st;
        return '<div class="a8sb' + (lit ? ' is-lit' + (z[0] !== 'ok' ? ' is-hot' : '') : '') + '" style="flex:' + z[1] + ';' + (lit ? 'background:' + (hot[z[0]] || a8fill(z[0])) : '') + '"><span class="lab is-' + z[0] + '">' + z[2] + '</span>' + (lit && z[0] === 'ok' ? '<i class="lt"></i>' : '') + '</div>'; }).join('');
      var host = a8card(id, o, a8val(o) + '<div class="a8tg">' + '<div class="a8st">' + seg + '<span class="a8ndl"></span></div>' + '<div class="a8x a8xc">' + a8rec(o) + '</div></div>');
      var tt = host.querySelector('.a8st'), W = tt.clientWidth - 4, y = a8z(o.v, o.w, o.c);
      var px = y <= .55 ? y * W : y <= .85 ? .55 * W + 2 + (y - .55) * W : .85 * W + 4 + (y - .85) * W;
      host.querySelector('.a8ndl').style.left = (px - 4) + 'px';
      var lit = tt.querySelector('.a8sb.is-lit'); a8thin(tt, tt.clientWidth, px, lit ? [[lit.offsetLeft, lit.offsetLeft + lit.offsetWidth]] : []);
    }

    // 온도 — 알약 길 하나(유리), 0 에서 값까지 채움(정상 파랑 → 연두, 주의 · 위험은 판정 색), 끝에 흰 바늘. 기준 숫자는 구간 시작 자리에
    function a8temp(id, o) {
      var host = a8card(id, o, a8val(o) + '<div class="a8tg"><div class="a8pill"><span class="fill"></span><span class="z0">0℃</span><span class="zw">' + o.w + '</span><span class="zc">' + o.c + '</span><span class="a8ndl"></span></div><div class="a8x a8xc">' + a8rec(o) + '</div></div>');
      var pl = host.querySelector('.a8pill'), W = pl.clientWidth, x = W * a8z(o.v, o.w, o.c);
      // 12/01 Figma: 채움 = 길 전체 눈금 색(왼쪽 파랑 → 46% 노랑 #EEDA6B → 끝 #FF6B72)을 값까지만 — 정상은 왼쪽이 옅은 파랑 #8DB8EE, 주의 · 위험은 #4C8FE0
      var fl = pl.querySelector('.fill'); fl.style.width = x + 'px';
      fl.style.background = 'linear-gradient(90deg, ' + (o.st === 'ok' ? '#8DB8EE' : '#4C8FE0') + ' 0%, #EEDA6B 46%, #FF6B72 100%) 0 0 / ' + W + 'px 100% no-repeat';
      pl.querySelector('.zw').style.left = (W * .55 + 8) + 'px'; pl.querySelector('.zc').style.left = (W * .85 + 8) + 'px';
      pl.querySelector('.a8ndl').style.left = (x - 4) + 'px';   // 12/01 지금 값 표시 = 세모 + 줄로 통일(이상음향 · 온도 · 계기)
      a8thin(pl, W, x, [[0, x]]);
      ['zw', 'zc'].forEach(function (k, i) { if (x > W * (i ? .85 : .55) + 8) pl.querySelector('.' + k).style.color = '#4E5C6A'; });   // 채움 위 숫자는 짙게(0℃ 와 같게)
    }

    // 계기 — 넓은 호 네 칸(0.4 ~ 0.6 · 정상 0.6 ~ 0.8 · 0.8 ~ 0.85 · 0.85 ~ 1.0), 칸 = 유리, 지금 칸만 판정 색. 호 위 점선 눈금, 바깥 ▼ = 값. 양 끝은 흐려짐
    function a8gauge(id, o) {
      var host = a8card(id, o, '<div class="a8gg"></div><div class="a8x a8x3"><span>0.4MPa</span>' + a8rec(o) + '<span class="r">1.0MPa</span></div>');
      var box = host.querySelector('.a8gg'), W = 384, H = 126, cx = 192, cy = 216, R = 196, TW = 24, A0 = 150, A1 = 30;
      var svg = a8svg(W, H), ang = function (val) { return (A0 - (val - .4) / .6 * (A0 - A1)) * Math.PI / 180; };
      var pt = function (a, rr) { return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; };
      // 칸 = 호 띠, 네 모서리 둥글게 4(다른 그래프 칸과 같은 모서리)
      var band = function (v1, v2) { var a = ang(v1), b = ang(v2), ro = R + TW / 2, ri = R - TW / 2, rr = 2, f = function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); };
        var dao = rr / ro, dai = rr / ri;
        return 'M' + f(pt(a - dao, ro)) + ' A' + ro + ' ' + ro + ' 0 0 1 ' + f(pt(b + dao, ro)) + ' Q' + f(pt(b, ro)) + ' ' + f(pt(b, ro - rr)) +
          ' L' + f(pt(b, ri + rr)) + ' Q' + f(pt(b, ri)) + ' ' + f(pt(b + dai, ri)) + ' A' + ri + ' ' + ri + ' 0 0 0 ' + f(pt(a - dai, ri)) +
          ' Q' + f(pt(a, ri)) + ' ' + f(pt(a, ri + rr)) + ' L' + f(pt(a, ro - rr)) + ' Q' + f(pt(a, ro)) + ' ' + f(pt(a - dao, ro)) + 'Z'; };
      // 12/01 끝 모양: 호의 양 끝(0.4 · 1.0 쪽)은 비스듬한 반지름 방향 대신 바닥과 나란한 수평으로 자름, 나머지 칸 끝은 모서리 2
      var yb = H - 4, hx = function (r, sd) { return cx + sd * Math.sqrt(r * r - (cy - yb) * (cy - yb)); };
      var bandF = function (v1, v2, f1, f2) { var a = ang(v1), b = ang(v2), ro = R + TW / 2, ri = R - TW / 2, rr = 2, dao = rr / ro, dai = rr / ri, f = function (q) { return q[0].toFixed(2) + ' ' + q[1].toFixed(2); };
        var so = f1 ? [hx(ro, -1), yb] : pt(a - dao, ro), eo = f2 ? [hx(ro, 1), yb] : pt(b + dao, ro), si = f1 ? [hx(ri, -1), yb] : pt(a - dai, ri);
        var d = 'M' + f(so) + ' A' + ro + ' ' + ro + ' 0 0 1 ' + f(eo);
        d += f2 ? ' L' + f([hx(ri, 1), yb]) : ' Q' + f(pt(b, ro)) + ' ' + f(pt(b, ro - rr)) + ' L' + f(pt(b, ri + rr)) + ' Q' + f(pt(b, ri)) + ' ' + f(pt(b + dai, ri));
        d += ' A' + ri + ' ' + ri + ' 0 0 0 ' + f(si);
        d += f1 ? ' Z' : ' Q' + f(pt(a, ri)) + ' ' + f(pt(a, ri + rr)) + ' L' + f(pt(a, ro - rr)) + ' Q' + f(pt(a, ro)) + ' ' + f(so) + ' Z';
        return d; };
      var defs = el(svg, 'defs', {});
      var mg = el(defs, 'linearGradient', { id: id + 'mg', x1: 0, x2: 1, y1: 0, y2: 0 }); [[0, 1], [1, 1]].forEach(function (t) { el(mg, 'stop', { offset: t[0], 'stop-color': '#fff', 'stop-opacity': t[1] }); });
      var mk = el(defs, 'mask', { id: id + 'mk' }); el(mk, 'rect', { x: 0, y: -14, width: W, height: H + 14, fill:'url(#' + id + 'mg)' });
      var sh = el(defs, 'filter', { id: id + 'gs', x: '-10%', y: '-10%', width: '120%', height: '140%' });
      el(sh, 'feDropShadow', { dx: 0, dy: 3.7, stdDeviation: 1.8, 'flood-color': '#070C10', 'flood-opacity': .55 });
      var hl = el(defs, 'linearGradient', { id: id + 'hl', x1: 0, y1: 0, x2: 0, y2: 1 }); el(hl, 'stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': .16 }); el(hl, 'stop', { offset: .45, 'stop-color': '#fff', 'stop-opacity': 0 });
      var g = el(svg, 'g', { mask: 'url(#' + id + 'mk)' }), gap = .0015;   // 12/01 칸 사이 ≈ 2px(이상음향 칸 사이와 같게)
      var isf = el(defs, 'filter', { id: id + 'is', x: '-10%', y: '-10%', width: '120%', height: '120%' }); el(isf, 'feOffset', { dy: 2, result: 'o' }); el(isf, 'feGaussianBlur', { in: 'o', stdDeviation: 2 });   // 홈 안쪽 그림자(다른 트랙과 같게)
      var Z = [[.4, .6, 'warn'], [.6, .8, 'ok'], [.8, .85, 'warn'], [.85, 1.0, 'crit']];
      var cur = Z.filter(function (z) { return o.v >= z[0] && (o.v < z[1] || z[1] === 1.0); })[0];
      // 12/01 Figma: 빈 칸 = #0A1015 50%, 정상일 때만 지금 칸을 #4C8FE0 로 켬(주의 · 위험은 칸을 켜지 않고 바탕 · 세모 · 값 색으로 알림)
      Z.forEach(function (z, i) { var d = bandF(z[0] + (i ? gap : 0), z[1] - (i < 3 ? gap : 0), i === 0, i === 3), lit = z === cur;   // 12/01 사용자: 주의 · 위험도 지금 칸을 판정 색(진한 톤)으로 채움
        if (lit) { el(g, 'path', { d: d, fill: o.st === 'ok' ? '#4C8FE0' : A8F[o.st] });
          var e0 = pt(ang(z[0] + (i ? gap : 0)) - .012, R + TW / 2 - 1.5), e1 = pt(ang(z[1] - (i < 3 ? gap : 0)) + .012, R + TW / 2 - 1.5);   // 12/01 켜진 칸 바깥 가장자리 밝은 심
          var eg = el(defs, 'linearGradient', { id: id + 'eg', gradientUnits: 'userSpaceOnUse', x1: e0[0].toFixed(2), y1: 0, x2: e1[0].toFixed(2), y2: 0 });
          [[0, 0], [.2, .85], [.8, .85], [1, 0]].forEach(function (t) { el(eg, 'stop', { offset: t[0], 'stop-color': A8L[o.st], 'stop-opacity': t[1] }); });
          el(g, 'path', { d: 'M' + e0[0].toFixed(2) + ' ' + e0[1].toFixed(2) + ' A' + (R + TW / 2 - 1.5) + ' ' + (R + TW / 2 - 1.5) + ' 0 0 1 ' + e1[0].toFixed(2) + ' ' + e1[1].toFixed(2), fill: 'none', stroke: 'url(#' + id + 'eg)', 'stroke-width': 1, 'stroke-linecap': 'round' }); el(g, 'path', { d: d, fill: 'url(#' + id + 'hl)' }); }
        else el(g, 'path', { d: d, fill: '#0A1015', 'fill-opacity': .5 }); });
      // 눈금 점: 0.02 MPa 마다(전 0.05 쯤 → 더 촘촘), 칸 경계(0.6 · 0.8 · 0.85)와 양 끝에서 6px 안쪽 점은 뺌
      var edges = [.4, .6, .8, .85, 1.0];
      for (var t = .41; t < 1.0; t += .02) { var a2 = ang(t);
        if (edges.some(function (e) { return Math.abs(ang(e) - a2) * R < 7; })) continue;
        var q = pt(a2, R), onL = cur && t > cur[0] && t < cur[1];   // 채워진 칸 위 점은 어둡게(막대와 같은 색 반전)
        el(g, 'circle', { cx: q[0].toFixed(2), cy: q[1].toFixed(2), r: .95, fill: onL ? '#0A1015' : '#E0EDFA', 'fill-opacity': onL ? .4 : 1 }); }
      // 12/01 얇은 선: 계기 칸 바깥(위) 가는 호(양 끝 흐림 = 같은 가림) + 0.05 마다 바깥쪽 짧은 눈금, 구간 경계는 길게 — 지금 값 세모는 칸과 이 호 사이
      var ro2 = R + TW / 2 + 4, p0 = pt(ang(.4), ro2), p1 = pt(ang(1.0), ro2);   // 12/01 칸과 가는 호 사이 4
      var vx = pt(ang(Math.max(.4, Math.min(1, o.v))), ro2)[0] / W, hg = el(defs, 'linearGradient', { id: id + 'hg', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: W, y2: 0 });   // 12/01 흐려지는 끝: 값 자리 가장 밝음
      [[0, 0], [vx * .5, .1], [vx, .42], [vx + (1 - vx) * .5, .1], [1, 0]].forEach(function (t) { el(hg, 'stop', { offset: t[0].toFixed(3), 'stop-color': '#E0EDFA', 'stop-opacity': t[1] }); });
      var fall = function (x) { return Math.max(0, 1 - Math.abs(x / W - vx) / .55); };
      el(g, 'path', { d: 'M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + ' A' + ro2 + ' ' + ro2 + ' 0 0 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2), fill: 'none', stroke: 'url(#' + id + 'hg)', 'stroke-width': 1 });
      for (var tq = .4; tq < 1.001; tq += .05) { var big2 = [.6, .8, .85].some(function (e) { return Math.abs(e - tq) < .001; }), m1 = pt(ang(tq), ro2), m2 = pt(ang(tq), ro2 + (big2 ? 4 : 2.5));
        el(g, 'line', { x1: m1[0].toFixed(2), y1: m1[1].toFixed(2), x2: m2[0].toFixed(2), y2: m2[1].toFixed(2), stroke: '#E0EDFA', 'stroke-opacity': ((big2 ? .42 : .24) * (.2 + .8 * fall(m1[0]))).toFixed(3), 'stroke-width': 1 }); }
      // 지금 값 = 호 바깥의 작은 흰 세모(12/01 Figma: 8 x 7, 테 #37434E 2, 그림자) — 호를 가리키도록 바깥에서 안쪽으로
      var a = ang(o.v), deg = 90 - a * 180 / Math.PI, m = pt(a, R + TW / 2 + 10);   // 세모는 가는 호 바로 바깥, 끝이 호에 닿게
      var ds = el(defs, 'filter', { id: id + 'gd', x: '-100%', y: '-100%', width: '300%', height: '300%' });
      el(ds, 'feDropShadow', { dx: 0, dy: 4, stdDeviation: 2, 'flood-color': '#000', 'flood-opacity': .25 });
      var n1 = pt(a, R + TW / 2 + 5), n2 = pt(a, R - TW / 2);   // 12/01 세모 + 줄 통일: 칸을 가로지르는 가는 줄(테 #37434E)
      var ng = el(defs, 'filter', { id: id + 'ng', x: '-200%', y: '-50%', width: '500%', height: '200%' }); el(ng, 'feGaussianBlur', { stdDeviation: 1.8 });   // 12/01 바늘 줄 은은한 빛
      el(svg, 'line', { x1: n1[0].toFixed(2), y1: n1[1].toFixed(2), x2: n2[0].toFixed(2), y2: n2[1].toFixed(2), stroke: '#fff', 'stroke-opacity': .55, 'stroke-width': 3, filter: 'url(#' + id + 'ng)' });
      el(svg, 'line', { x1: n1[0].toFixed(2), y1: n1[1].toFixed(2), x2: n2[0].toFixed(2), y2: n2[1].toFixed(2), stroke: '#37434E', 'stroke-width': 3, 'stroke-linecap': 'round' });
      el(svg, 'line', { x1: n1[0].toFixed(2), y1: n1[1].toFixed(2), x2: n2[0].toFixed(2), y2: n2[1].toFixed(2), stroke: '#F7F9FA', 'stroke-width': 1, 'stroke-linecap': 'round' });
      var tri = el(svg, 'g', { transform: 'translate(' + m[0].toFixed(2) + ' ' + m[1].toFixed(2) + ') rotate(' + deg.toFixed(2) + ')', filter: 'url(#' + id + 'gd)' });
      el(tri, 'path', { d: 'M-4 -3.5 L4 -3.5 L0 3.5 Z', fill: '#F7F9FA', stroke: '#37434E', 'stroke-width': 2, 'stroke-linejoin': 'round', 'paint-order': 'stroke' });
      box.appendChild(svg);
      box.insertAdjacentHTML('beforeend', '<div class="a8gv">' + a8val(o, true) + '</div>');
    }

    function a8pd(id, o) { a8ring(id, o, true); }

    // 장비착용 — 장비 셋(인원 · 아이콘 · 이름). 미착용 있는 장비만 빨강 타일(판정은 위험 하나)
    function a8eq(id, o) {
      a8card(id, o, '<div class="a8eq">' + o.items.map(function (t) {
        var on = t[1] > 0;
        return '<div class="tl' + (on ? ' is-on' : '') + '"><b>' + t[1] + '명</b><img src="../assets/img/detect/eq-' + t[2] + (on && t[2] === 'helmet' ? '-on' : '') + '.svg" width="48" height="48" alt=""><span>' + t[0] + '</span></div>';
      }).join('') + '</div><div class="a8x a8xc">' + a8rec(o) + '</div>');
    }

    var A8 = {
      eq: { k: '장비착용', icon: 'var(--ic-cone)', std: '미착용 1명 이상', wp: 7, eq: '고소 작업 발판', n: '3/6', t: '20:13' },
      leak: { k: '누출감지', icon: ICON.drop, std: '55% 미만', unit: '%', wp: 3, eq: '냉각수 배관 밸브', n: '3/6', t: '20:13', w: 55, c: 70 },
      sound: { k: '이상음향', icon: ICON.sound, std: '19.0 미만', wp: 5, eq: '냉각 펌프 P-2', n: '2/6', t: '20:13', w: 19, c: 22.8 },
      temp: { k: '온도감지', icon: ICON.temp, std: '45 ℃ 미만', unit: '℃', wp: 6, eq: '수배전반 MCC-1', n: '4/7', t: '20:13', w: 45, c: 60 },
      gauge: { k: '계기인식', icon: 'var(--ic-gauge)', std: '0.60 ~ 0.80 MPa', unit: 'MPa', wp: 4, eq: 'N₂ 배관 압력계', n: '2/5', t: '20:13' },
      pd: { k: '부분방전', icon: ICON.bolt, std: '300pC 미만', unit: 'pC', ub: 1, wp: 6, eq: '수배전반 MCC-1', n: '1/4', t: '20:13', w: 300, c: 600 }
    };
    function a8o(k, add) { return Object.assign({}, A8[k], add); }


    // =====================================================================================================
    // v8 GUI 스터디(11/30) — safety-v8.js 가 그린 미션별 화면의 감지 카드 6장 안을 버전별 그림으로 바꿔 끼움
    //   A = 실험실 A(11/30 Figma 안, 최근 지점 1건) · B = Figma B(2194:4110, 지점별 막대 · 지금 지점 오른쪽 고정) · C = 실험실 B(위젯형)
    //   값 = safety-v8.js 의 이번 미션 값(D 배열)을 옮겨 씀 — 상세 화면과 숫자가 같게
    // =====================================================================================================
    // 실험실에서는 그림 코드 뒤쪽(상세 그림 칸)에 있어 함께 옮겨 오지 않는 보조 함수 — C 부분방전(dotB)이 씀
    function rnd(seed) { var x = seed; return function () { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }
    var PG = {
      '장비착용': { st: 'crit', wp: 'WP-07', at: '고소 작업 발판', t: '10:16', std: '미착용 1명 이상', icon: 'var(--ic-cone)',
        sp: [['WP-01', 0, 2, '자재 하역장'], ['WP-03', 0, 1, '냉각수 배관 밸브'], ['WP-07', 1, 2, '고소 작업 발판']], plan: ['WP-12', 'WP-15', 'WP-18'] },
      '계기인식': { st: 'crit', wp: 'WP-04', at: 'N₂ 배관 압력계', t: '10:12', std: '0.60 ~ 0.80 MPa', icon: 'var(--ic-gauge)', unit: 'MPa', v: .86, big: '0.86', gap: '+0.06',
        sp: [['WP-02', .71], ['WP-04', .86]], plan: ['WP-11', 'WP-15', 'WP-19'] },
      '누출감지': { st: 'warn', wp: 'WP-03', at: '냉각수 배관 밸브', t: '10:11', std: '55% 미만', icon: ICON.drop, unit: '%', v: 62, big: '62', gap: '+7', w: 55, c: 70,
        sp: [['WP-01', 8], ['WP-03', 62], ['WP-05', 21]], plan: ['WP-10', 'WP-14', 'WP-17'] },
      '온도감지': { st: 'warn', wp: 'WP-05', at: '냉각 펌프 P-2', t: '10:14', std: '40 ℃ 미만', icon: ICON.temp, unit: '℃', v: 48.6, big: '48.6', gap: '+8.6', w: 40, c: 70,
        sp: [['WP-02', 27.4], ['WP-05', 48.6], ['WP-06', 35.1]], plan: ['WP-08', 'WP-13', 'WP-16', 'WP-20'] },
      '이상음향': { st: 'ok', wp: 'WP-05', at: '냉각 펌프 P-2', t: '10:13', std: '19.0 미만', icon: ICON.sound, unit: '', v: 14.2, big: '14.2', gap: '-4.8', w: 19, c: 22.8,
        sp: [['WP-02', 9.8], ['WP-05', 14.2]], plan: ['WP-08', 'WP-12', 'WP-16', 'WP-19'] },
      '부분방전': { st: 'ok', wp: 'WP-06', at: '수배전반 MCC-1', t: '10:15', std: '8.60 미만', icon: ICON.bolt, unit: '', v: 6.42, big: '6.42', gap: '-2.18', w: 8.6, c: 9.6,
        sp: [['WP-06', 6.42]], plan: ['WP-11', 'WP-15', 'WP-18'] }
    };
    function pgAll(x) { return x.sp.map(function (s) { return s[0]; }).concat(x.plan).sort(); }
    function pgN(x) { var a = pgAll(x); return (a.indexOf(x.wp) + 1) + '/' + a.length; }
    function pgBase(k) { var x = PG[k]; return { k: k, icon: x.icon, std: x.std, st: x.st, wp: +x.wp.slice(3), eq: x.at, n: pgN(x), t: x.t, unit: x.unit, big: x.big, gap: x.gap, v: x.v, w: x.w, c: x.c }; }
    function pgWps(x) { return pgAll(x).map(function (w) { var s = x.sp.filter(function (q) { return q[0] === w; })[0]; return s ? { wp: w, v: s[1], cur: w === x.wp ? 1 : 0 } : { wp: w, plan: 1 }; }); }
    function eqWps(x) { return pgAll(x).map(function (w) { var s = x.sp.filter(function (q) { return q[0] === w; })[0];
      return s ? { wp: w, at: s[3], total: s[2], miss: s[1] ? [['안전조끼', s[1], 'vest']] : [] } : { wp: w, plan: 1 }; }); }

    // B — Figma B(2194:4110): 7칸 고정, 지금 지점 맨 오른쪽, 왼쪽으로 지나온 지점. 높이 = 주의 55% · 위험 85%(계기는 0.55 · 0.60 · 0.80 · 0.85 → 54 · 42 · 18 · 6)
    function figB(id, o, x) {
      var svg = shell(id, o); svg.setAttribute('viewBox', '0 0 381 84'); svg.setAttribute('height', 84);
      var N = 7, X0 = 45, X1 = 381 - 40 - 24, step = (X1 - X0) / (N - 1), TH = 60, gauge = o.k === '계기인식';
      var upto = x.sp.filter(function (s) { return s[0] <= x.wp; }), off = N - upto.length;
      var pw = function (v) { return 60 * (v <= o.w ? .55 * v / o.w : v < o.c ? .55 + .30 * (v - o.w) / (o.c - o.w) : Math.min(1, .85 + .15 * (v - o.c) / (o.c * .5))); };
      var gy = function (v) { return v >= .85 ? Math.max(0, 6 - (v - .85) / .05 * 6) : v >= .80 ? 18 - (v - .80) / .05 * 12 : v >= .60 ? 42 - (v - .60) / .20 * 24 : v >= .55 ? 54 - (v - .55) / .05 * 12 : Math.min(60, 54 + (.55 - v) / .05 * 6); };
      var H = function (v) { return gauge ? 60 - gy(v) : pw(v); };
      var stOf = function (v) { return gauge ? ((v >= .85 || v <= .55) ? 'crit' : (v > .80 || v < .60) ? 'warn' : 'ok') : v >= o.c ? 'crit' : v >= o.w ? 'warn' : 'ok'; };
      txt(svg, 0, 78, '지점', { fill: C.t3, 'font-size': 12, 'font-family': 'SUIT Variable, SUIT, sans-serif' });
      for (var i = 0; i < N; i++) {
        var px = X0 + i * step, s = upto[i - off], cur = i === N - 1;
        el(svg, 'rect', { x: px, y: 0, width: 24, height: TH, rx: 6, fill: '#D1D8DE', opacity: s ? .14 : .05 });
        if (!s) continue;
        var sv = stOf(s[1]), h = Math.max(2, H(s[1]));
        el(svg, 'rect', { x: px, y: TH - h, width: 24, height: h, rx: 6, fill: sv === 'crit' ? C.crit : sv === 'warn' ? C.warn : cur ? C.b4 : C.b5, opacity: cur || sv !== 'ok' ? 1 : .6 });
        txt(svg, px + 12, 78, s[0].slice(3), { 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: cur ? v('--text-primary') : C.t3 });
      }
      var lines = gauge ? [[.85, 'crit', 6], [.80, 'warn', 18], [.60, 'warn', 42], [.55, 'crit', 54]] : [[o.c, 'crit', 60 - 51], [o.w, 'warn', 60 - 33]];
      lines.forEach(function (l) {
        var col = l[1] === 'crit' ? C.crit : C.warn, tcol = l[1] === 'crit' ? v('--status-critical-text') : v('--status-warning-text');
        el(svg, 'line', { x1: 0, x2: gauge ? 346 : 356, y1: l[2], y2: l[2], stroke: col, 'stroke-width': 1, 'stroke-dasharray': '4 3', opacity: .9 });
        txt(svg, gauge ? 381 : 381, l[2] + (gauge ? 3.5 : 4), gauge ? l[0].toFixed(2) : String(l[0]), { 'text-anchor': 'end', 'font-size': gauge ? 10 : 12, 'font-weight': 700, fill: tcol });
      });
    }

    // ---------- C(11/30 Figma 2259:4546): 지점 7칸(맨 오른쪽 = 지금), 감지마다 다른 칸 꼴, 지나온 지점은 그 지점 판정 색 ----------
    var C8 = { ok: '#667685', warn: '#EEDA6B', crit: '#FF6B72', cur: '#F7F9FA', well: '#202C38', dim: '#37434E' };
    function c8st(k, v) { var x = PG[k];
      if (k === '계기인식') return (v >= .85 || v <= .55) ? 'crit' : (v > .8 || v < .6) ? 'warn' : 'ok';
      if (k === '장비착용') return v > 0 ? 'crit' : 'ok';
      return v >= x.c ? 'crit' : v >= x.w ? 'warn' : 'ok'; }
    function c8col(st, cur) { return cur && st === 'ok' ? C8.cur : C8[st]; }
    var BOLT = 'M13.2 0 L0 15 H8.6 L6.9 26 L20.8 10.4 H12 Z';
    function c8glyph(k, v, st, cur) {   // 24 x 60 칸 안 그림(빈 지점은 v == null)
      var on = v != null, col = on ? c8col(st, cur) : null, lv = st === 'crit' ? 3 : st === 'warn' ? 2 : 1;
      if (k === '누출감지') { var h = on ? Math.max(6, Math.min(56, 60 * v / 100)) : 0;
        return '<span class="c8pill' + (cur ? ' is-cur' : '') + '">' + (on ? '<i style="height:' + h + 'px;background:' + (cur && st === 'ok' ? '#AFBCC8' : col) + '"><b></b></i>' : '') + '</span>'; }
      if (k === '이상음향') return '<span class="c8ring">' + [3, 2, 1].map(function (n) { var lit = on && n === lv; return '<i class="r' + n + (lit ? ' is-on' : '') + '"' + (lit ? ' style="background:' + col + '"' : '') + '></i>'; }).join('') + '</span>';
      if (k === '온도감지') return '<span class="c8stack">' + [3, 2, 1].map(function (n) { var lit = on && n <= lv; return '<i' + (lit ? ' style="background:' + col + '"' : '') + (n === 3 && !lit ? ' class="t"' : '') + '></i>'; }).join('') + '</span>';
      if (k === '계기인식') return '<span class="c8bar"' + (on ? ' style="background:' + col + ';box-shadow:none"' : '') + '></span>';
      return '<span class="c8bolt' + (on && cur ? ' is-cur' : '') + '"><svg viewBox="-1.5 -1 24 28" width="21" height="26"><path d="' + BOLT + '" fill="' + (on ? col : C8.well) + '"' + (on ? '' : ' class="w"') + '/></svg></span>';
    }
    function c8(id, k) {
      var x = PG[k], host = document.getElementById(id), done = x.sp.filter(function (q) { return q[0] <= x.wp; }), N = 7, off = N - done.length;
      var unit = { '누출감지': '%', '온도감지': '℃', '계기인식': 'MPa', '부분방전': '', '이상음향': '' }[k];
      host.className = 'card c8';
      var head = '<div class="v8h"><span class="lab">' + k + '</span><span class="std">' + x.std + '</span></div>';
      var foot = '<div class="v8f a8f"><span class="a8wp is-' + x.st + '">' + (+x.wp.slice(3)) + '</span><span class="eq">' + x.at + '</span><span class="cnt">' + pgN(x) + '</span></div>';
      if (k === '장비착용') {
        var now = done[done.length - 1], bad = now[1] > 0, past = done.slice(0, -1).reverse();
        var items = [['안전모', 'helmet', 0], ['안전조끼', 'vest', now[1]], ['안전화', 'boot', 0]];
        host.innerHTML = head + '<div class="c8r c8eq"><div class="now' + (bad ? ' is-bad' : '') + '"><b>' + now[1] + '명</b>' +
          items.map(function (t) { return '<span class="row"><img src="../assets/img/detect/eq-' + t[1] + '.svg" alt=""><span>' + t[0] + '</span><em>' + t[2] + '명</em></span>'; }).join('') + '</div>' +
          '<div class="list">' + past.map(function (q) { return '<span class="row"><i>' + (+q[0].slice(3)) + '</i><span>' + (q[3] || '') + '</span><em' + (q[1] ? ' class="is-bad"' : '') + '>미착용 ' + q[1] + '명</em></span>'; }).join('') + '</div></div>' + foot;
        return;
      }
      var slots = '';
      for (var i = 0; i < N; i++) { var q = done[i - off], cur = i === N - 1, st = q ? c8st(k, q[1]) : 'ok';
        slots += '<span class="c8s"><span class="g">' + c8glyph(k, q ? q[1] : null, st, cur && !!q) + '</span><span class="n' + (cur ? ' is-cur' : '') + '">' + (q ? q[0].slice(3) : '') + '</span></span>'; }
      host.innerHTML = head + '<div class="c8r"><div class="a8v"><p class="num is-' + x.st + '">' + x.big + (unit ? '<span class="u b">' + unit + '</span>' : '') + '</p><span class="gap">' + x.gap + '</span></div>' +
        '<div class="c8wp"><span class="lb">지점</span>' + slots + '</div></div>' + foot;
    }

    var REND = {
      A: function (id, k) {
        var x = PG[k], o = pgBase(k);
        if (k === '장비착용') { var mi = x.sp.filter(function (q) { return q[0] === x.wp; })[0][1]; return a8eq(id, Object.assign(o, { items: [['안전모', 0, 'helmet'], ['안전조끼', mi, 'vest'], ['안전화', 0, 'boot']] })); }
        return ({ '누출감지': a8leak, '이상음향': a8sound, '온도감지': a8temp, '계기인식': a8gauge, '부분방전': a8pd })[k](id, o);
      },
      B: function (id, k) {
        var x = PG[k], o = pgBase(k);
        if (k === '장비착용') return equipB(id, Object.assign(o, { std: '미착용 0명', wps: eqWps(x) }));
        return figB(id, o, x);
      },
      C: function (id, k) { return c8(id, k); }
    };

    var VER = 'A'; try { VER = localStorage.getItem('aprism.sv8study') || 'A'; } catch (e) {}
    if (!REND[VER]) VER = 'A';
    var seq = 0;
    function apply() {
      var st = document.getElementById('st'); if (!st) return;
      [].forEach.call(st.querySelectorAll('button.det.lc[data-k]'), function (b) {
        b.dataset.pst = (PG[b.dataset.k] || {}).st || '';   // 위계 후: 정상 카드 회색(css)
        if (b.dataset.study === VER) return;
        var k = b.dataset.k; if (!PG[k]) return;
        var id = 'svs' + (++seq);
        b.classList.add('is-study'); b.dataset.study = VER;
        b.innerHTML = '<span class="sv8s"><span class="card" id="' + id + '"></span></span>';
        try { REND[VER](id, k); } catch (e) { console.error('스터디 카드', VER, k, e); }
      });
    }
    // 버전 고르기 — 상단바 오른쪽(공통 .ds-seg)
    var right = document.querySelector('.status-bar-right');
    if (right) {   // 레이아웃 고르기(11/30) — 바꾸면 다시 불러옴(safety-v8.js 가 처음에 한 번 읽음)
      var lb = document.createElement('div'); lb.className = 'sv8s-ver';
      lb.innerHTML = '<span class="t-label-2">레이아웃</span><div class="ds-seg" role="tablist" aria-label="레이아웃">' +
        [['a', 'v8-a', '위 지도, 아래 감지 6종과 로봇(safety-v8-a)'], ['b', 'v8-b', '왼쪽 목록, 오른쪽 본문(safety-v8-b)'], ['c', 'v8-c', '왼쪽 접기 패널(로봇) | 위 지도, 아래 감지 6종']].map(function (t) {
          var cur = document.body.classList.contains('sv8s-l' + t[0]);
          return '<button type="button" class="ds-tab" role="tab" data-lay="' + t[0] + '" title="' + t[2] + '" aria-selected="' + cur + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>';
      right.insertBefore(lb, right.firstChild);
      lb.addEventListener('click', function (e) { var b = e.target.closest('[data-lay]'); if (!b) return; try { localStorage.setItem('aprism.sv8study.layout', b.dataset.lay); } catch (er) {} location.reload(); });
    }
    if (right) {
      var box = document.createElement('div'); box.className = 'sv8s-ver';
      box.innerHTML = '<span class="t-label-2">카드</span><div class="ds-seg" role="tablist" aria-label="카드 버전">' +
        [['A', 'A', '실험실 A — 11/30 Figma 안, 최근 지점 1건'], ['B', 'B', 'Figma B — 지점별 막대, 지금 지점 오른쪽'], ['C', 'C', 'Figma C(11/30) — 지점 7칸, 감지마다 다른 칸 꼴']].map(function (t) {
          return '<button type="button" class="ds-tab" role="tab" data-ver="' + t[0] + '" title="' + t[2] + '" aria-selected="' + (t[0] === VER) + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>';
      right.insertBefore(box, right.firstChild);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ver]'); if (!b) return;
        VER = b.dataset.ver; try { localStorage.setItem('aprism.sv8study', VER); } catch (er) {}
        [].forEach.call(box.querySelectorAll('[data-ver]'), function (q) { q.setAttribute('aria-selected', q === b ? 'true' : 'false'); });
        apply();
      });
    }
    // [v8 반영 때 옮길 것] 왼쪽 접기 패널(로봇 카드) + 오른쪽 본문 다시 놓기(미션별: 위 지도, 아래 카드 6장 3 x 2)
    var LAY = document.body.classList.contains('sv8s-lb') ? 'b' : document.body.classList.contains('sv8s-la') ? 'a' : 'c';
    var side = document.createElement('aside'); side.className = 'sv8s-side'; side.setAttribute('aria-label', '로봇');
    // v7 관제 왼쪽 패널과 같은 짜임(11/30): 머리 = 이름 왼쪽 + 접기 단추 오른쪽(panel-head ds-phead), 몸 = 340 고정(ah-body), 칸 제목 Title/2 + 칸
    side.className = 'sv8s-side context-panel';
    side.innerHTML = '<div class="panel-head ds-phead"><p class="t-overline section-label ds-phead-t">안전진단</p><button type="button" class="sv8s-ptog" data-panel-toggle aria-expanded="true" aria-label="안전진단 패널 접기">' +
      '<span class="i i-20" style="--i:var(--ic-panel-left)" aria-hidden="true"></span></button></div>' +
      '<div class="sv8s-body"><div class="sv8s-head"><h2 class="t-title-2">로봇 현황</h2></div><div class="sv8s-sbody"></div></div>';
    var stHost = document.getElementById('st'); if (stHost && LAY === 'c') stHost.parentNode.insertBefore(side, stHost);
    try { if (localStorage.getItem('aprism.sv8study.fold') === '1') side.classList.add('is-fold', 'is-collapsed'); } catch (e) {}
    side.querySelector('[data-panel-toggle]').addEventListener('click', function (e) {
      var f = side.classList.toggle('is-fold'); side.classList.toggle('is-collapsed', f); e.currentTarget.setAttribute('aria-expanded', f ? 'false' : 'true'); e.currentTarget.setAttribute('aria-label', f ? '안전진단 패널 펼치기' : '안전진단 패널 접기');
      try { localStorage.setItem('aprism.sv8study.fold', f ? '1' : '0'); } catch (er) {}
      setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 180);   // safety-v8.js 가 창 크기 바뀜에 다시 그림
    });
    // [12/01 시안] 위계 후(상단바 '위계' 칸, 브라우저에 기억): 정상 카드 회색, 위험/주의 카드 앞으로, 지도 핀 바닥에 지점 번호(카드 아래 줄 번호와 같음). 지도 위 먼저 볼 곳 줄은 사용자 요청으로 삭제
    var HIER = true; try { HIER = localStorage.getItem('aprism.sv8study.hier') !== '0'; } catch (e) {}
    document.body.classList.toggle('sv8s-h', HIER);
    if (right) {
      var hh = document.createElement('div'); hh.className = 'sv8s-ver';
      hh.innerHTML = '<span class="t-label-2">위계</span><div class="ds-seg" role="tablist" aria-label="위계 시안">' +
        [['0', '전'], ['1', '후']].map(function (t) { return '<button type="button" class="ds-tab" role="tab" data-hier="' + t[0] + '" aria-selected="' + ((t[0] === '1') === HIER) + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>';
      right.insertBefore(hh, right.firstChild);
      hh.addEventListener('click', function (e) { var b = e.target.closest('[data-hier]'); if (!b) return; try { localStorage.setItem('aprism.sv8study.hier', b.dataset.hier); } catch (er) {} location.reload(); });
    }
    var RANK = { crit: 0, warn: 1, info: 1, ok: 2 };
    function rankOf(c) { var x = PG[c.dataset.k]; return x && x.st in RANK ? RANK[x.st] : 2; }
    function ord(cs) { var a = [].slice.call(cs); if (!HIER) return a;
      return a.map(function (c, i) { return [c, i]; }).sort(function (p, q) { return rankOf(p[0]) - rankOf(q[0]) || p[1] - q[1]; }).map(function (p) { return p[0]; }); }
    function hier() {
      if (!HIER) return;
      var b = document.querySelector('#st main.body'); if (!b) return;
      var map = b.querySelector(':scope > .amap'); if (!map || !b.querySelector(':scope > button.det.lc')) return;   // 미션별 화면만
      [].forEach.call(map.querySelectorAll(':scope > .ds-detect-pin[data-pw]'), function (p) {
        var nx = p.nextElementSibling; if (nx && nx.classList.contains('sv8s-no')) return;
        var st = p.querySelector('.ds-detect-mark.is-crit') ? ' is-crit' : p.querySelector('.ds-detect-mark.is-warn') ? ' is-warn' : '', n = p.dataset.pw;   // 정상만 있는 핀은 기본 번호 원
        p.insertAdjacentHTML('afterend', '<span class="ds-wp is-map is-s' + st + ' sv8s-no" data-pw="' + n + '" style="left:' + p.style.left + ';top:' + p.style.top + '" aria-hidden="true">' + n + '</span>');
      });
    }
    function put(el, l, t, w, h) { var s = el.style, v = [l, t, w, h].map(function (n) { return n.toFixed(1) + 'px'; });
      if (s.left !== v[0]) s.left = v[0]; if (s.top !== v[1]) s.top = v[1]; if (s.width !== v[2]) s.width = v[2]; if (s.height !== v[3]) s.height = v[3]; }
    // v8-a(11/30): 카드 405 x 242 를 지키고(폭이 모자라면 로봇 칸이 먼저 줄어 300 까지) 남는 높이를 지도에 — 창이 낮으면 지도가 줄어듦(원래는 지도 472 고정이라 카드가 눌림)
    function layoutA() {
      var b = document.querySelector('#st main.body'); if (!b) return;
      var map = b.querySelector(':scope > .amap'), cards = b.querySelectorAll(':scope > button.det.lc'), rc = b.querySelector(':scope > .ds-robot-card');
      if (!map || cards.length !== 6) return;
      var P = 12, W = b.clientWidth - 24, H = b.clientHeight - 24, ch = 242, g = 12, rw = Math.max(300, Math.min(560, W - 3 * 405 - 2 * g - 24)), cw = (W - rw - g - 24) / 3, cy = H - (2 * ch + g), mh = cy - 24;   // 12/01 카드 높이 242 고정(창이 커져도 키우지 않음 = 밀도 유지), 남는 높이는 지도 판(지도 그림도 1920 배율보다 키우지 않음, safety-v8.js fitA)
      put(map, P, P, W, mh);
      var redo = false;
      ord(cards).forEach(function (c, i) { put(c, P + (i % 3) * (cw + g), P + cy + Math.floor(i / 3) * (ch + g), cw, ch);
        var w = Math.round(cw) + 'x' + ch; if (c.dataset.sw !== w) { c.dataset.sw = w; delete c.dataset.study; redo = true; } });   // 크기가 바뀌면 카드 그림 다시(구슬 자리 등은 칸 높이를 재서 그림)
      if (redo) apply();
      if (rc) put(rc, P + W - rw, P + cy, rw, 2 * ch + g);
    }
    function layout() {
      var bk = document.querySelector('#st [data-back].btn-secondary'); if (bk) bk.classList.replace('btn-secondary', 'btn-ghost');   // 돌아가기 = 고스트 버튼(12/01)
      hier();
      if (LAY === 'a') return layoutA();
      if (LAY !== 'c') return;
      var b = document.querySelector('#st main.body'); if (!b) return;
      var rc = b.querySelector(':scope > .ds-robot-card'), map = b.querySelector(':scope > .amap'), cards = b.querySelectorAll(':scope > button.det.lc');
      if (rc) {
        var sb = side.querySelector('.sv8s-sbody');
        if (!sb.firstChild) { var c = rc.cloneNode(true); c.className = 'ds-robot-card sv8s-robot'; c.removeAttribute('style'); sb.appendChild(c); }
        if (rc.style.display !== 'none') rc.style.display = 'none';
      }
      if (rc && map && cards.length === 6) {
        var P = 12, W = b.clientWidth - 24, H = b.clientHeight - 24, ch = 242, g = 12, cw = (W - 2 * g) / 3, cy = H - (2 * ch + g), mh = cy - 24;   // 12/01 카드 높이 242 고정(창이 커져도 키우지 않음 = 밀도 유지), 남는 높이는 지도 판(지도 그림도 1920 배율보다 키우지 않음, safety-v8.js fitA)
        put(map, P, P, W, mh);
        var redo = false;
        ord(cards).forEach(function (c, i) { put(c, P + (i % 3) * (cw + g), P + cy + Math.floor(i / 3) * (ch + g), cw, ch);
          var w = Math.round(cw) + 'x' + Math.round(ch); if (c.dataset.sw !== w) { c.dataset.sw = w; delete c.dataset.study; redo = true; } });   // 폭이 바뀌면 카드 그림을 다시(온도 바늘 등은 폭을 재서 그림)
        if (redo) apply();
        // 지도 그림은 판 크기를 따라 safety-v8.js(fitA)가 다시 그림(12/01, 예전 scale 맞춤 삭제)
      }
    }
    // 시험 단추(11/30): 카드 6장의 단계를 [혼합(데이터 그대로) · 정상 · 주의 · 위험]으로 바꿔 봄(스터디 전용, v8 반영 때는 옮기지 않음)
    //   장비착용은 주의 단계가 없어(미착용 1명 이상 = 위험) 주의에서는 정상으로 둠
    var BASE = JSON.parse(JSON.stringify(PG));
    var LV = {
      '누출감지': { ok: [46, '46', '-9'], warn: [62, '62', '+7'], crit: [76, '76', '+21'] },
      '이상음향': { ok: [14.2, '14.2', '-4.8'], warn: [20.4, '20.4', '+1.4'], crit: [24.1, '24.1', '+5.1'] },
      '온도감지': { ok: [35.1, '35.1', '-4.9'], warn: [48.6, '48.6', '+8.6'], crit: [74.2, '74.2', '+34.2'] },
      '계기인식': { ok: [.71, '0.71', '-0.09'], warn: [.82, '0.82', '+0.02'], crit: [.86, '0.86', '+0.06'] },
      '부분방전': { ok: [6.42, '6.42', '-2.18'], warn: [9.05, '9.05', '+0.45'], crit: [9.9, '9.90', '+1.30'] }
    };
    function setLevel(lv) {
      Object.keys(BASE).forEach(function (k) {
        var x = JSON.parse(JSON.stringify(BASE[k]));
        if (lv !== 'mix') {
          if (k === '장비착용') { var miss = lv === 'crit' ? 1 : 0; x.st = miss ? 'crit' : 'ok'; x.sp.forEach(function (q) { if (q[0] === x.wp) q[1] = miss; }); }
          else { var t = LV[k][lv]; x.st = lv; x.v = t[0]; x.big = t[1]; x.gap = t[2]; x.sp.forEach(function (q) { if (q[0] === x.wp) q[1] = t[0]; }); }
        }
        PG[k] = x;
      });
      [].forEach.call(document.querySelectorAll('#st .det.lc[data-k]'), function (c) { delete c.dataset.study; }); apply();
    }
    var hb = document.createElement('div'); hb.className = 'sv8s-ver';
    hb.innerHTML = '<span class="t-label-2">단계</span><div class="ds-seg" role="tablist" aria-label="카드 단계 시험">' +
      [['mix', '혼합'], ['ok', '정상'], ['warn', '주의'], ['crit', '위험']].map(function (t, n) { return '<button type="button" class="ds-tab" role="tab" data-lv="' + t[0] + '" aria-selected="' + (n === 0) + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>';
    if (right) right.insertBefore(hb, right.firstChild.nextSibling);
    hb.addEventListener('click', function (e) { var b = e.target.closest('[data-lv]'); if (!b) return;
      [].forEach.call(hb.querySelectorAll('[data-lv]'), function (q) { q.setAttribute('aria-selected', q === b ? 'true' : 'false'); }); setLevel(b.dataset.lv); });
    var pend = 0, stEl = document.getElementById('st');
    if (stEl) new MutationObserver(function (recs) { if (pend) return;   // 본문 바로 아래 칸의 자리 바뀜만 봄(로봇 그림 움직임 같은 안쪽 style 변화는 무시)
      if (!recs.some(function (r) { return r.type === 'childList' || (r.target.parentElement && r.target.parentElement.matches('main.body')) || r.target.classList.contains('amap-in'); })) return; pend = requestAnimationFrame(function () { pend = 0; apply(); layout(); setTimeout(layout, 480); }); }).observe(stEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    apply(); layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(layout, 60); });
  })();
