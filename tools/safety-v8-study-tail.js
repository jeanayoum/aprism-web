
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

    var REND = {
      A: function (id, k) {
        var x = PG[k], o = pgBase(k);
        if (k === '장비착용') return a8eq(id, Object.assign(o, { items: [['안전모', 0, 'helmet'], ['안전벨트', 1, 'vest'], ['안전화', 0, 'boot']] }));
        return ({ '누출감지': a8leak, '이상음향': a8sound, '온도감지': a8temp, '계기인식': a8gauge, '부분방전': a8pd })[k](id, o);
      },
      B: function (id, k) {
        var x = PG[k], o = pgBase(k);
        if (k === '장비착용') return equipB(id, Object.assign(o, { std: '미착용 0명', wps: eqWps(x) }));
        return figB(id, o, x);
      },
      C: function (id, k) {
        var x = PG[k], o = pgBase(k), wps = pgWps(x);
        if (k === '장비착용') return equipB(id, Object.assign(o, { std: '미착용 0명', wps: eqWps(x) }));
        if (k === '누출감지') return dropB(id, Object.assign(o, { gap: o.gap + '%p', warn: 55, crit: 70, max: 80, wps: wps }));
        if (k === '이상음향') return cardB(id, Object.assign(o, { warn: 19, crit: 22.8, max: 26, wps: wps }));
        if (k === '온도감지') return heatB(id, Object.assign(o, { wps: wps.map(function (w) { return w.plan ? w : Object.assign(w, { warn: 40, crit: 70 }); }), max: 75 }));
        if (k === '계기인식') return gaugeB(id, Object.assign(o, { lo: 0.4, hi: 1.0, ok: [0.6, 0.8], crit: 0.85, wps: wps }));
        return dotB(id, Object.assign(o, { warn: 8.6, crit: 9.6, max: 11, wps: wps }));
      }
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
    if (right) {
      var box = document.createElement('div'); box.className = 'sv8s-ver';
      box.innerHTML = '<span class="t-label-2">카드</span><div class="ds-seg" role="tablist" aria-label="카드 버전">' +
        [['A', 'A 실험실', '실험실 A — 11/30 Figma 안, 최근 지점 1건'], ['B', 'B Figma', 'Figma B — 지점별 막대, 지금 지점 오른쪽'], ['C', 'C 위젯형', '실험실 B(위젯형) — 감지마다 다른 표시']].map(function (t) {
          return '<button type="button" class="ds-tab" role="tab" data-ver="' + t[0] + '" title="' + t[2] + '" aria-selected="' + (t[0] === VER) + '"><span>' + t[1] + '</span></button>'; }).join('') + '</div>';
      right.insertBefore(box, right.firstChild);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ver]'); if (!b) return;
        VER = b.dataset.ver; try { localStorage.setItem('aprism.sv8study', VER); } catch (er) {}
        [].forEach.call(box.querySelectorAll('[data-ver]'), function (q) { q.setAttribute('aria-selected', q === b ? 'true' : 'false'); });
        apply();
      });
    }
    // 판 색 나눔 높이: 지도 칸(.amap) 아래 + 12. 지도가 줄고 느는 동안(morph 420ms)에도 따라가게 한 번 더
    function split() {
      var b = document.querySelector('#st main.body'), m = b && b.querySelector('.amap'); if (!b) return;
      if (m) b.style.setProperty('--sv8s-split', (m.offsetTop + m.offsetHeight + 12) + 'px'); else b.style.removeProperty('--sv8s-split');
    }
    var pend = 0, stEl = document.getElementById('st');
    if (stEl) new MutationObserver(function () { if (pend) return; pend = requestAnimationFrame(function () { pend = 0; apply(); split(); setTimeout(split, 480); }); }).observe(stEl, { childList: true, subtree: true });
    apply(); split();
    window.addEventListener('resize', split);
  })();
