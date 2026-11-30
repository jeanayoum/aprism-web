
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
      return s ? { wp: w, at: s[3], total: s[2], miss: s[1] ? [['안전벨트', s[1], 'vest']] : [] } : { wp: w, plan: 1 }; }); }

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

    // [12/01] v8-c 왼쪽 패널 로봇 데이터(safety-v8.js 로봇 카드 값: 상태 WP-08 온도감지 측정 중 · 다음 이상음향 · 배터리 82% · 7/20곳). 지점 이름은 관제 v7 과 같은 예시 기준
    var SV8S_RB = { name: 'Robot 01', bat: 82, done: 7, total: 20,
      now: { wp: 8, place: '냉각수 열교환기 HX-1', what: '온도감지' }, next: { wp: 8, place: '냉각수 열교환기 HX-1', what: '이상음향' } };
    var REND = {
      A: function (id, k) {
        var x = PG[k], o = pgBase(k);
        if (k === '장비착용') { var mi = x.sp.filter(function (q) { return q[0] === x.wp; })[0][1]; return a8eq(id, Object.assign(o, { items: [['안전모', 0, 'helmet'], ['안전벨트', mi, 'vest'], ['안전화', 0, 'boot']] })); }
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
    function put(el, l, t, w, h) { var s = el.style, v = [l, t, w, h].map(function (n) { return n.toFixed(1) + 'px'; });
      if (s.left !== v[0]) s.left = v[0]; if (s.top !== v[1]) s.top = v[1]; if (s.width !== v[2]) s.width = v[2]; if (s.height !== v[3]) s.height = v[3]; }
    // v8-a(11/30): 카드 405 x 242 를 지키고(폭이 모자라면 로봇 칸이 먼저 줄어 300 까지) 남는 높이를 지도에 — 창이 낮으면 지도가 줄어듦(원래는 지도 472 고정이라 카드가 눌림)
    function layoutA() {
      var b = document.querySelector('#st main.body'); if (!b) return;
      var map = b.querySelector(':scope > .amap'), cards = b.querySelectorAll(':scope > button.det.lc'), rc = b.querySelector(':scope > .ds-robot-card');
      if (!map || cards.length !== 6) return;
      var P = 12, W = b.clientWidth - 24, H = b.clientHeight - 24, ch = 242, g = 12, rw = Math.max(300, Math.min(560, W - 3 * 405 - 2 * g - 24)), cw = (W - rw - g - 24) / 3, cy = H - (2 * ch + g), mh = cy - 24;
      put(map, P, P, W, mh);
      var redo = false;
      [].forEach.call(cards, function (c, i) { put(c, P + (i % 3) * (cw + g), P + cy + Math.floor(i / 3) * (ch + g), cw, ch);
        var w = Math.round(cw) + 'x' + ch; if (c.dataset.sw !== w) { c.dataset.sw = w; delete c.dataset.study; redo = true; } });   // 크기가 바뀌면 카드 그림 다시(구슬 자리 등은 칸 높이를 재서 그림)
      if (redo) apply();
      if (rc) put(rc, P + W - rw, P + cy, rw, 2 * ch + g);
      var inn = map.querySelector('.amap-in'), sc = Math.min(W / 1788, mh / 476), tf = 'translateX(' + (W / 2 - 906 * sc).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
      if (inn && inn.style.transform !== tf) inn.style.transform = tf;
    }
    function layout() {
      if (LAY === 'a') return layoutA();
      if (LAY !== 'c') return;
      var b = document.querySelector('#st main.body'); if (!b) return;
      var rc = b.querySelector(':scope > .ds-robot-card'), map = b.querySelector(':scope > .amap'), cards = b.querySelectorAll(':scope > button.det.lc');
      if (rc && !side.querySelector('.sv8s-rp')) {   // [12/01] 안전진단 로봇 데이터를 v7 관제 로봇 패널 부품(로봇 줄 · 로봇 카드 · 진행 막대 · 웨이포인트 줄)으로 다시 그림
        var fig = rc.querySelector('.robot-thumb'), live = rc.querySelector('.ds-robot-card-live'), R = SV8S_RB;
        var step = function (no, title, tone, label, meta) {
          return '<article class="timeline-item ' + (tone === 'blue' ? 'is-running is-active' : 'is-pending') + '" tabindex="0"><span class="rail-capsule"><span class="rail-stub"></span><span class="rail-mark"><span class="rail-dot"></span></span><span class="rail-line"></span></span>' +
            '<div class="step-wrap"><div class="step-card ds-card is-step"><div class="step-head"><div class="step-title-row"><span class="step-no t-label-1 ds-wp">' + no + '</span><span class="t-label-1 step-title">' + title + '</span></div></div>' +
            '<div class="rr-notes"><div class="rr-st' + (tone === 'blue' ? ' is-blue' : '') + '"><span class="rr-st-l">' + label + '</span><span class="rr-st-m num">' + meta + '</span></div></div></div></div></article>'; };
        var bd = side.querySelector('.sv8s-body'); bd.classList.add('is-rp');
        bd.innerHTML = '<div class="sv8s-rp v2 v3"><section class="right-panel" aria-label="로봇"><div class="panel-card"><div class="robot-list">' +
          '<div class="robot-bar"><p class="robot-counts t-caption"><span class="i i-16" style="--i:var(--ic-bot)" aria-hidden="true"></span><span class="robot-head-name t-label-1">' + R.name + '</span></p><button type="button" class="btn btn-ghost ds-bleed">전체 로봇 보기</button></div>' +
          '<div class="rc-box ds-card is-robot"><div class="robot-carousel"><div class="robot-strip is-carousel" role="group">' +
            '<button type="button" class="robot-card" aria-pressed="true"><span class="label"><span class="t-label-1 robot-id">' + R.name + '</span></span>' +
            '<span class="robot-thumb" aria-hidden="true" data-r2="walk">' + (fig ? fig.innerHTML : '') + '</span>' +
            '<span class="robot-lists">' +
              '<span class="robot-row"><span class="t-caption">미션</span><span class="badge badge-info t-caption ds-badge is-plain is-info ds-i-play"><span class="badge-dot"></span>수행 중</span></span>' +
              '<span class="robot-row"><span class="t-caption">배터리</span><span class="battery ds-battery"><span class="battery-body"><span class="battery-fill" style="width:' + R.bat + '%"></span></span><span class="battery-tip"></span><span class="t-caption num">' + R.bat + '%</span></span></span>' +
              '<span class="robot-row"><span class="t-caption">신호</span><span class="battery ds-battery"><span class="signal-bars" data-level="4"><i></i><i></i><i></i><i></i></span><span class="t-caption">강함</span></span></span>' +
            '</span></button></div>' +
            '<div class="rc-side"><div class="rc-actions"><button type="button" class="btn is-xs btn-secondary">자동복귀</button><button type="button" class="btn is-xs btn-danger">E-STOP</button></div></div></div>' +
            '<div class="mission-header"><div class="progress-bar"><div class="progress-track ds-progress is-card" role="img" aria-label="' + R.total + '곳 중 ' + R.done + '곳 측정" style="--progress:' + Math.round(R.done / R.total * 100) + '%">' +
              '<span class="progress-fill ds-progress-fill"></span><span class="progress-knob ds-progress-cursor is-glass"><span class="i i-16 ds-progress-icon" style="--i:var(--ic-way)"></span></span></div>' +
              '<div class="progress-meta"><div class="progress-titles"><span class="progress-title"><span class="pt-head"><span class="pt-nm">' + R.now.what + '</span></span> <span class="pt-act">측정 중</span></span>' +
              '<span class="progress-left">' + R.now.place + ' · ' + R.done + '/' + R.total + '곳 측정</span></div><span class="progress-percent num">' + Math.round(R.done / R.total * 100) + '<span class="pp-unit">%</span></span></div></div></div>' +
          '</div>' + (live ? '<div class="sv8s-live">' + live.outerHTML + '</div>' : '') + '</div></div>' +
          '<div class="panel-card is-fill"><div class="rr-wp-head"><button type="button" class="rr-wp-toggle ds-bleed ds-title-row" aria-expanded="true">웨이포인트 <span class="rr-wp-n num">' + R.done + '/' + R.total + '</span></button></div>' +
          '<div class="timeline sv8s-tl">' + step(R.now.wp, R.now.place, 'blue', '상태 · ' + R.now.what + ' 측정 중', '') + step(R.next.wp, R.next.place, 'gray', '다음 · ' + R.next.what + ' 측정', '') + '</div></div>' +
          '</section></div>';
      }
      if (rc) {
        var sb = side.querySelector('.sv8s-sbody');
        if (sb && !sb.firstChild) { var c = rc.cloneNode(true); c.className = 'ds-robot-card sv8s-robot'; c.removeAttribute('style'); sb.appendChild(c); }
        if (rc.style.display !== 'none') rc.style.display = 'none';
      }
      if (rc && map && cards.length === 6) {
        var P = 12, W = b.clientWidth - 24, H = b.clientHeight - 24, ch = 242, g = 12, cw = (W - 2 * g) / 3, cy = H - (2 * ch + g), mh = cy - 24;
        put(map, P, P, W, mh);
        var redo = false;
        [].forEach.call(cards, function (c, i) { put(c, P + (i % 3) * (cw + g), P + cy + Math.floor(i / 3) * (ch + g), cw, ch);
          var w = String(Math.round(cw)); if (c.dataset.sw !== w) { c.dataset.sw = w; delete c.dataset.study; redo = true; } });   // 폭이 바뀌면 카드 그림을 다시(온도 바늘 등은 폭을 재서 그림)
        if (redo) apply();
        // 지도 = 높이에 맞춤(원래 화면과 같은 크기), 가로는 건물 가운데(그림 x 906)를 판 가운데에. 양옆 바깥 격자만 잘림
        var inn = map.querySelector('.amap-in'), sc = mh / 466, tf = 'translateX(' + (W / 2 - 906 * sc).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
        if (inn && inn.style.transform !== tf) inn.style.transform = tf;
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
