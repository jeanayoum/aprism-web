window.APRISM_DELTA_HOLO = {
  start: function(el) {
    if (!el || window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return function() {};
    }
    el.classList.add("ds-holo");
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        el.classList.add("is-holo");
      });
    });
    return function stop() {
      el.classList.remove("is-holo");
      setTimeout(function() {
        if (!el.classList.contains("is-holo")) {
          el.classList.remove("ds-holo");
        }
      }, 450);
    };
  }
};

window.APRISM_ROBOT_LABEL = function(x) {
  function n2(k) {
    return window.APRISM_ROBOT_AT ? APRISM_ROBOT_AT(k) : "Robot " + (k < 10 ? "0" : "") + k;
  }
  if (typeof x === "number") {
    return n2(x + 1);
  }
  var m = /robot\s*0*(\d+)/i.exec(String(x || ""));
  return m ? n2(parseInt(m[1], 10)) : String(x || "");
};

(function() {
  function ic(kind, tone) {
    if (!kind) return '';
    return '<i class="ds-ic is-' + kind + (kind === 'tri' && tone === 'warn' ? ' is-warn-ic' : '') + '" aria-hidden="true"></i>';
  }
  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }
  function sp(a) {
    return a ? ' ' + a : '';
  }
  function badge(tone, text, o) {
    o = o || {};
    tone = tone || 'neutral';
    var k = o.icon === undefined ? '' : o.icon === null ? 'ds-i-none' : 'ds-i-' + o.icon;
    var c = cls('ds-badge', 'is-' + tone, o.plain && 'is-plain', o.iconOnly && 'is-icon', o.num && 'is-num', k, o.cls);
    var body = o.iconOnly ? '<span class="ds-sr">' + text + '</span>' : text;
    return '<span class="' + c + '"' + sp(o.attrs) + '>' + body + '</span>';
  }
  var STATUS = {
    run: 'info play',
    inspect: 'info play',
    return: 'info play',
    alert: 'info play',
    avail: 'safe ok',
    done: 'neutral check',
    wait: 'neutral clock',
    idle: 'neutral clock',
    work: 'info play',
    lost: 'crit power',
    off: 'crit power',
    estop: 'crit',
    low: 'warn',
    no: 'crit',
    pause: 'neutral dot',
    online: 'safe dot'
  };
  function statusCls(key, o) {
    if (o && o.face && {
      wait: 1,
      work: 1,
      done: 1
    }[key]) {
      return cls('ds-badge', 'is-progress', 'is-' + key, 'ds-i-progress');
    }
    var v = (STATUS[key] || 'neutral dot').split(' ');
    return cls('ds-badge', !(o && o.face) && 'is-plain', 'is-' + v[0], v[1] && 'ds-i-' + v[1]);
  }
  function act(text, o) {
    o = o || {};
    var lead = o.result ? '<span class="ds-act-ic" aria-hidden="true"><span class="i" style="--i:var(--ic-check)"></span></span>' : '<span class="ds-act-box' + (o.boxCls ? ' ' + o.boxCls : '') + '"><span class="i" style="--i:var(--ic-check)" aria-hidden="true"></span></span>';
    var body = '<span class="' + cls('ds-act-text', o.textCls) + '">' + text + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</span>' + (o.ai ? badge('neutral', 'AI 추천', {
      icon: 'delta',
      cls: 'ma-check-tag'
    }) : '');
    return o.result ? '<div class="' + cls('ds-act', 'is-result', o.cls) + '" role="listitem"' + sp(o.attrs) + '>' + lead + body + '</div>' : '<button type="button" class="' + cls('ds-act', o.cls) + '" role="checkbox" aria-checked="' + (o.on ? 'true' : 'false') + '"' + sp(o.attrs) + '>' + lead + body + '</button>';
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
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function(c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
      }[c];
    });
  }
  function wpStamp(n, place, time, tone) {
    var num = parseInt(String(n == null ? '' : n).replace(/\D+/g, ''), 10), pin = '';
    if (!isNaN(num)) {
      var ph = tone ? null : document.querySelector('.rr-pin-head[data-n="' + num + '"]'), st = ph && ph.getAttribute('style');
      pin = '<span class="mbt-pin ds-wp' + (tone ? ' is-' + tone : ph ? '' : ' is-plain') + '" data-n="' + num + '" role="img" aria-label="' + (document.body.classList.contains('ver-7-2') || document.body.classList.contains('ver-6-2') ? num + '번' : 'WP-' + (num < 10 ? '0' : '') + num) + '"' + (st ? ' style="' + esc(st) + '"' : '') + '></span>';
    }
    return pin + '<span class="ma-st-place">' + esc(place) + '</span><span class="ma-st-time num">' + esc(time) + '</span>';
  }
  var DETECT_IC = [ [ /안전|장비/, 'cone' ], [ /계기/, 'gauge' ], [ /누출/, 'drop' ], [ /온도/, 'thermometer' ], [ /음향|소리/, 'sound' ], [ /방전/, 'bolt' ] ];
  function detectIcon(name, size) {
    var hit = DETECT_IC.filter(function(x) {
      return x[0].test(String(name || ''));
    })[0];
    return hit ? '<span class="i i-' + (size || 16) + ' ds-detect-ic" style="--i:var(--ic-' + hit[1] + ')" aria-hidden="true"></span>' : '';
  }
  function zone(o) {
    var f = o.fmt || function(n) {
      return String(n);
    }, Z;
    if (o.lo != null) {
      var d = (o.hi - o.lo) * .25 || 1, cl = o.cl != null ? o.cl : o.lo - d, ch = o.ch != null ? o.ch : o.hi + d;
      Z = [ [ 'crit', .12, cl - d * 2, cl, '' ], [ 'warn', .18, cl, o.lo, '' ], [ 'ok', .40, o.lo, o.hi, f(o.lo), f(o.hi) ], [ 'warn', .18, o.hi, ch, '' ], [ 'crit', .12, ch, ch + d * 2, '' ] ];
    } else {
      var w = o.w != null ? o.w : o.c * .9;
      Z = [ [ 'ok', .55, 0, w, f(0) ], [ 'warn', .30, w, o.c, o.w != null ? f(o.w) : '' ], [ 'crit', .15, o.c, o.c * 1.5, f(o.c) ] ];
    }
    var v = +o.v, on = -1;
    Z.forEach(function(z, i) {
      if (on < 0 && (i === 0 ? v < z[3] : i === Z.length - 1 ? v >= z[2] : v >= z[2] && v < z[3])) {
        on = i;
      }
    });
    if (o.st && Z[on] && Z[on][0] !== o.st) {
      var side = o.lo != null && v < (o.lo + o.hi) / 2 ? [ 0, 1, 2 ] : [ 2, 3, 4 ];
      var pick = (o.lo != null ? side : [ 0, 1, 2 ]).filter(function(i) {
        return Z[i][0] === o.st;
      })[0];
      if (pick != null) {
        on = pick;
      }
    }
    var at = 0, x = 0;
    Z.forEach(function(z, i) {
      if (i === on) {
        x = at + z[1] * Math.max(.1, Math.min(.9, (v - z[2]) / (z[3] - z[2] || 1)));
      }
      at += z[1];
    });
    var seg = Z.map(function(z, i) {
      return '<span class="ds-zone-seg is-' + z[0] + (i === on ? ' is-on' : '') + '" style="flex:' + z[1] + '">' + (z[4] ? '<span class="ds-zone-lab">' + z[4] + '</span>' : '') + '<i class="ds-zone-dots"></i>' + (z[5] ? '<span class="ds-zone-lab">' + z[5] + '</span>' : '') + '</span>';
    }).join('');
    return '<div class="' + cls('ds-zone', o.cls) + '"' + (o.label ? ' role="img" aria-label="' + o.label + '"' : ' aria-hidden="true"') + '>' + seg + '<span class="ds-zone-ndl" style="left:calc((100% - ' + (Z.length - 1) + ' * var(--ds-zone-gap)) * ' + x.toFixed(4) + ' + ' + Math.max(0, on) + ' * var(--ds-zone-gap))"></span></div>';
  }
  function equip(items, o) {
    o = o || {};
    return '<div class="' + cls('ds-equip', o.cls) + '" role="list"' + (o.label ? ' aria-label="' + o.label + '"' : '') + '>' + items.map(function(t) {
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
    return '<div class="' + c + '" role="tablist"' + (o.label ? ' aria-label="' + o.label + '"' : '') + sp(o.attrs) + '>' + items.map(function(t) {
      return '<button type="button" class="' + cls('ds-tab', t.cls) + '" role="tab" aria-selected="' + (t.sel ? 'true' : 'false') + '" tabindex="' + (t.sel ? '0' : '-1') + '"' + sp(t.attrs) + '>' + (t.before || '') + '<span>' + t.label + '</span>' + (t.count != null ? '<span class="ds-tab-count">' + t.count + '</span>' : '') + (t.after || '') + '</button>';
    }).join('') + '</div>';
  }
  var BAT_CRIT = 20, BAT_WARN = 40;
  function batteryCls(level, charging) {
    return "battery ds-battery" + (level <= BAT_CRIT ? " is-critical" : level <= BAT_WARN ? " is-warning" : "") + (charging ? " is-charging" : "");
  }
  function battery(level, o) {
    o = o || {};
    var v = Math.max(0, Math.min(100, Math.round(level)));
    return '<span class="' + batteryCls(v, o.charging) + '"' + (o.text === false ? ' role="img" aria-label="배터리 ' + v + '%"' : "") + '><span class="battery-body"><span class="battery-fill" style="width:' + v + '%"></span>' + (o.charging ? '<span class="i battery-bolt" style="--i:var(--ic-bolt)" aria-hidden="true"></span>' : "") + '</span><span class="battery-tip"></span>' + (o.text === false ? "" : '<span class="ds-battery-v">' + v + "%</span>") + "</span>";
  }
  function scrollThumb(list) {
    if (!list || list.hasAttribute("data-ds-thumb") || !document.body.classList.contains("ver-7")) {
      return;
    }
    var host = list.parentElement;
    if (!host) {
      return;
    }
    list.setAttribute("data-ds-thumb", "");
    if (getComputedStyle(host).position === "static") {
      host.style.position = "relative";
    }
    var t = document.createElement("span");
    t.className = "ds-scroll-thumb";
    t.setAttribute("aria-hidden", "true");
    t.hidden = true;
    host.appendChild(t);
    var th = 0;
    function update() {
      var h = list.clientHeight, sh = list.scrollHeight;
      if (sh <= h + 1 || !h) {
        t.hidden = true;
        return;
      }
      t.hidden = false;
      th = Math.max(24, Math.round(h * h / sh));
      t.style.height = th + "px";
      t.style.top = Math.round(list.offsetTop + (h - th) * list.scrollTop / (sh - h)) + "px";
      t.style.left = Math.round(list.offsetLeft + list.offsetWidth - 8) + "px";
    }
    list.addEventListener("scroll", update, {
      passive: true
    });
    if (window.ResizeObserver) {
      new ResizeObserver(update).observe(list);
    }
    new MutationObserver(update).observe(list, {
      childList: true,
      subtree: true
    });
    host.addEventListener("mouseenter", function() {
      host.classList.add("is-ds-scroll-on");
    });
    host.addEventListener("mouseleave", function() {
      host.classList.remove("is-ds-scroll-on");
    });
    t.addEventListener("pointerdown", function(e) {
      e.preventDefault();
      var y0 = e.clientY, s0 = list.scrollTop;
      t.classList.add("is-drag");
      t.setPointerCapture(e.pointerId);
      function move(ev) {
        var h = list.clientHeight, sh = list.scrollHeight;
        list.scrollTop = s0 + (ev.clientY - y0) * (sh - h) / Math.max(1, h - th);
      }
      function up() {
        t.classList.remove("is-drag");
        t.removeEventListener("pointermove", move);
        t.removeEventListener("pointerup", up);
        t.removeEventListener("pointercancel", up);
      }
      t.addEventListener("pointermove", move);
      t.addEventListener("pointerup", up);
      t.addEventListener("pointercancel", up);
    });
    update();
  }
  function scrollAll() {
    Array.prototype.forEach.call(document.querySelectorAll(".ds-scroll"), scrollThumb);
  }
  var SEG_ON = ':scope > .ds-tab:is([aria-selected="true"], [aria-pressed="true"], .on, .is-on)';
  var segMem = {}, segPoke = 0;
  document.addEventListener("pointerdown", function() {
    segPoke = Date.now();
  }, true);
  document.addEventListener("keydown", function() {
    segPoke = Date.now();
  }, true);
  function segKey(seg) {
    return (seg.classList.contains("is-vertical") ? "v|" : "h|") + Array.prototype.map.call(seg.querySelectorAll(":scope > .ds-tab"), function(t) {
      return (t.getAttribute("data-dk") || t.getAttribute("data-hpp") || t.textContent || "").trim();
    }).join("|");
  }
  function segPlace(seg, anim) {
    var ind = seg.querySelector(":scope > .ds-seg-ind"), on = seg.querySelector(SEG_ON);
    if (!ind) {
      ind = document.createElement("span");
      ind.className = "ds-seg-ind";
      ind.setAttribute("aria-hidden", "true");
      seg.insertBefore(ind, seg.firstChild);
    }
    if (!on || !on.offsetWidth) {
      if (seg.classList.contains("is-slide")) {
        seg.classList.remove("is-slide");
      }
      return;
    }
    var sr = seg.getBoundingClientRect(), or = on.getBoundingClientRect(), to = {
      x: or.left - sr.left - seg.clientLeft,
      y: or.top - sr.top - seg.clientTop,
      w: or.width,
      h: or.height
    }, key = seg.__segKey || (seg.__segKey = segKey(seg)), was = seg.__segAt || segMem[key];
    var put = function(q, run) {
      ind.style.transition = run ? "" : "none";
      ind.style.transform = "translate(" + q.x + "px, " + q.y + "px)";
      ind.style.width = q.w + "px";
      ind.style.height = q.h + "px";
    };
    var move = anim && was && (was.x !== to.x || was.y !== to.y) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    put(move ? was : to, false);
    if (!seg.classList.contains("is-slide")) {
      seg.classList.add("is-slide");
    }
    if (move) {
      ind.getBoundingClientRect();
      requestAnimationFrame(function() {
        put(to, true);
      });
    }
    seg.__segAt = segMem[key] = to;
  }
  function segSlide(seg) {
    if (seg.hasAttribute("data-ds-slide")) {
      return;
    }
    seg.setAttribute("data-ds-slide", "");
    if (getComputedStyle(seg).position === "static") {
      seg.style.position = "relative";
    }
    segPlace(seg, Date.now() - segPoke < 800);
    new MutationObserver(function(ms) {
      ms = ms.filter(function(m) {
        return m.target !== seg && !(m.target.classList && m.target.classList.contains("ds-seg-ind")) && !(m.type === "childList" && Array.prototype.every.call(m.addedNodes, function(n) {
          return n.nodeType === 1 && n.classList.contains("ds-seg-ind");
        }) && !m.removedNodes.length);
      });
      if (!ms.length) {
        return;
      }
      if (ms.some(function(m) {
        return m.type === "childList" && Array.prototype.some.call(m.addedNodes, function(n) {
          return n.nodeType === 1 && n.classList.contains("ds-tab");
        });
      })) {
        seg.__segKey = null;
      }
      segPlace(seg, true);
    }).observe(seg, {
      attributes: true,
      attributeFilter: [ "class", "aria-pressed", "aria-selected" ],
      subtree: true,
      childList: true
    });
    if (window.ResizeObserver) {
      var sz = seg.offsetWidth + "x" + seg.offsetHeight;
      new ResizeObserver(function() {
        var q = seg.offsetWidth + "x" + seg.offsetHeight;
        if (q === sz) {
          return;
        }
        sz = q;
        segPlace(seg, false);
      }).observe(seg);
    }
  }
  function segAll() {
    var b = document.body;
    if (!b || !(b.classList.contains("ver-7-1") || b.classList.contains("ver-6-1"))) {
      return;
    }
    Array.prototype.forEach.call(document.querySelectorAll(".ds-seg:not([data-ds-slide])"), segSlide);
  }
  function domAll() {
    scrollAll();
    segAll();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", domAll);
  } else {
    domAll();
  }
  var scrollQueued = false;
  if (window.MutationObserver) {
    new MutationObserver(function() {
      if (scrollQueued) {
        return;
      }
      scrollQueued = true;
      requestAnimationFrame(function() {
        scrollQueued = false;
        domAll();
      });
    }).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }
  function chipMenus() {
    Array.prototype.forEach.call(document.querySelectorAll(".field-select.is-chip:not([data-chip-on])"), function(sel) {
      sel.setAttribute("data-chip-on", "");
      var val = sel.querySelector("[data-select-value]"), btn = sel.querySelector(".ds-chip.is-menu"), first = sel.querySelector(".field-option");
      if (!val || !btn) {
        return;
      }
      var fix = function() {
        var opt = sel.querySelector('.field-option[aria-selected="true"]') || first;
        var label = opt ? opt.getAttribute("data-chip") || opt.textContent.trim() : val.textContent.trim();
        if (val.textContent.trim() !== label) {
          val.textContent = label;
        }
        if (!sel.hasAttribute("data-chip-plain")) {
          btn.classList.toggle("is-on", !!opt && opt !== first);
        }
      };
      fix();
      new MutationObserver(fix).observe(sel, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: [ "aria-selected" ]
      });
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", chipMenus);
  } else {
    chipMenus();
  }
  function cssMs(name, dflt) {
    var v = getComputedStyle(document.body).getPropertyValue(name).trim(), n = parseFloat(v);
    return isNaN(n) ? dflt : /ms$/.test(v) ? n : n * 1000;
  }
  function toastPlace(el, area) {
    if (!el) {
      return;
    }
    var r = (area || document.querySelector(".two-col, .sf-main, .rp-detail") || document.body).getBoundingClientRect();
    var off = parseFloat(getComputedStyle(document.body).getPropertyValue("--ds-toast-offset")) || 20;
    el.classList.add("ds-toast", "is-placed");
    el.style.left = Math.round(r.left + r.width / 2) + "px";
    el.style.bottom = Math.round(window.innerHeight - r.bottom + off) + "px";
  }
  function toastHide(el, done) {
    if (!el || el.hidden || !el.isConnected) {
      if (done) {
        done();
      }
      return;
    }
    el.classList.add("is-out");
    setTimeout(function() {
      el.classList.remove("is-out");
      if (done) {
        done();
      } else {
        el.hidden = true;
      }
    }, cssMs("--ds-motion-exit", 300));
  }
  window.ds = {
    toastPlace: toastPlace,
    toastHide: toastHide,
    TOAST_MS: 3000,
    TOAST_ACT_MS: 5000,
    scrollThumb: scrollThumb,
    battery: battery,
    batteryCls: batteryCls,
    BAT_CRIT: BAT_CRIT,
    BAT_WARN: BAT_WARN,
    badge: badge,
    badgeRow: badgeRow,
    statusCls: statusCls,
    act: act,
    deltaHead: deltaHead,
    wp: wp,
    wpStamp: wpStamp,
    detectIcon: detectIcon,
    zone: zone,
    equip: equip,
    floor: floor,
    chip: chip,
    tabsLine: function(items, o) {
      return tabs('ds-tab-line', items, o);
    },
    tabsChip: function(items, o) {
      return tabs('ds-tab-chip', items, o);
    },
    seg: function(items, o) {
      return tabs('ds-seg', items, o);
    }
  };
})();

(function() {
  'use strict';
  if (!document.timeline) {
    return;
  }
  var NAMES = {
    'edge-pulse': 1,
    'kd-beat': 1,
    'rr-point': 1,
    'rr-point-72': 1,
    'bld-ring': 1
  };
  function on() {
    return document.body && document.body.classList.contains('ver-7');
  }
  function beatMs() {
    var v = getComputedStyle(document.body).getPropertyValue('--ds-alert-beat').trim();
    var n = parseFloat(v);
    if (!n) {
      return 2000;
    }
    return /ms$/.test(v) ? n : n * 1000;
  }
  function snapAnim(a, P) {
    if (!a.effect || a.playState === 'idle' || a.startTime == null) {
      return;
    }
    var t = document.timeline.currentTime, d = a.effect.getTiming().delay || 0;
    var want = d < P ? Math.floor(t / P) * P : Math.ceil(a.startTime / P) * P;
    if (Math.abs(a.startTime - want) > 1) {
      a.startTime = want;
    }
  }
  function snapAll() {
    if (!on() || !document.getAnimations) {
      return;
    }
    var P = beatMs();
    document.getAnimations().forEach(function(a) {
      if (NAMES[a.animationName]) {
        snapAnim(a, P);
      }
    });
  }
  var queued = false;
  document.addEventListener('animationstart', function(e) {
    if (!NAMES[e.animationName] || queued) {
      return;
    }
    queued = true;
    requestAnimationFrame(function() {
      queued = false;
      snapAll();
    });
  }, true);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', snapAll);
  } else {
    snapAll();
  }
  window.addEventListener('load', snapAll);
})();

(function() {
  var SEL = ".ah-title > span:not([class]), .ac-c-title[role=\"gridcell\"], .sf .kd .big, .ds-val, .ac-d6-val, .map-alert .ma-reason";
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
  var MARK = ".ds-delta-mark, .ac-handover-mark";
  function wordmark(el) {
    if (el.querySelector(".ds-delta-wm")) return;
    var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while (n = tw.nextNode()) {
      if (!/^\s*DELTA\s+\S/.test(n.nodeValue)) continue;
      n.nodeValue = n.nodeValue.replace(/^\s*DELTA\s+/, "");
      var host = n.parentElement;
      if (host && host.id) host.setAttribute("aria-label", "DELTA " + n.nodeValue.trim());
      var w = document.createElement("span");
      w.className = "ds-delta-wm";
      w.setAttribute("role", "img");
      w.setAttribute("aria-label", "DELTA");
      var ic = el.querySelector(":scope > .i, :scope > .dlogo, :scope > svg");
      if (ic) {
        ic.replaceWith(w);
      } else {
        el.insertBefore(w, el.firstChild);
      }
      return;
    }
  }
  function queue() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(scan);
    }
  }
  new MutationObserver(queue).observe(document.documentElement, {
    childList: true,
    subtree: true
  });
  document.addEventListener("DOMContentLoaded", queue);
})();

(function() {
  "use strict";
  function offMenus() {
    var off = document.querySelectorAll('.gnb-item[href="#"]:not([aria-current]), .account-menu a.menu-item[href="#"]');
    for (var i = 0; i < off.length; i++) {
      off[i].removeAttribute("href");
      off[i].setAttribute("aria-disabled", "true");
      off[i].setAttribute("title", "개발 전");
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", offMenus);
  } else {
    offMenus();
  }
})();

(function() {
  "use strict";
  if (!/(-v7-[12][^\/]*|\/(?:mission-setup|mission-precheck|building|main|control|alert-center)-v8|\/safety-v6-[12]|\/report-v7)\.html$/.test(location.pathname)) {
    return;
  }
  var LQ = /[?&]lite=([01])(?![\w-])/.exec(location.search), force = null, auto = false;
  try {
    if (LQ) {
      sessionStorage.setItem("aprism-lite-force", LQ[1]);
      if (LQ[1] === "0") {
        localStorage.removeItem("aprism-lite-auto");
      }
    }
    force = sessionStorage.getItem("aprism-lite-force");
    auto = localStorage.getItem("aprism-lite-auto") === "1";
  } catch (e) {
    force = LQ ? LQ[1] : null;
  }
  window.APRISM_LITE = force === "1" || force !== "0" && auto;
  window.APRISM_LITE_AUTO = force == null;
  if (window.APRISM_LITE) {
    document.documentElement.setAttribute("data-lite", "1");
  }
  window.APRISM_LITE_ON = function() {
    if (window.APRISM_LITE || !window.APRISM_LITE_AUTO) {
      return false;
    }
    if (document.prerendering) {
      return false;
    }
    window.APRISM_LITE = true;
    try {
      localStorage.setItem("aprism-lite-auto", "1");
    } catch (e) {}
    document.documentElement.setAttribute("data-lite", "1");
    window.dispatchEvent(new Event("aprism:lite"));
    return true;
  };
})();

(function() {
  "use strict";
  if (/[?&]opaque=1/.test(window.location.search)) {
    window.APRISM_PERF = window.APRISM_PERF || {};
    window.APRISM_PERF.opaque = true;
  }
  var m = /[?&]off=([\w,]+)/.exec(window.location.search);
  if (!m) {
    return;
  }
  var off = m[1].split(","), all = off.indexOf("all") >= 0, on = function(k) {
    return all || off.indexOf(k) >= 0;
  };
  window.APRISM_OFF = {
    map: on("map"),
    orb: on("orb")
  };
  var X = ":not(#\\9):not(#\\9)", ALL = "*" + X + ",*" + X + "::before,*" + X + "::after";
  var css = "";
  if (on("blur")) {
    css += ALL + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";
  }
  if (on("glow") || on("edge")) {
    css += ".edge-light" + X + ",.edge-corner" + X + "{display:none!important}";
  }
  if (on("glow") || on("surge")) {
    css += ".two-col" + X + "::before{display:none!important}";
  }
  if (on("glow") || on("filter")) {
    css += ALL + "{filter:none!important}";
  }
  if (on("blurpanel")) {
    css += ".right-panel" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";
  }
  if (on("blurtools")) {
    css += ".ds-maptools" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";
  }
  if (on("blurdelta")) {
    css += ".delta3-card" + X + ",.delta3" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";
  }
  if (on("blurbtn")) {
    css += ".delta3-plus" + X + ",.delta3-talk" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";
  }
  if (on("blursmall")) {
    css += ".ds-maptools" + X + ",.delta3-card" + X + ",.delta3" + X + ",.delta3-plus" + X + ",.delta3-talk" + X + "{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";
  }
  if (on("pins")) {
    css += ".map-canvas" + X + " > :is(.rr-chev,.rr-dock,.rr-pins,.rr-labels,.map-bot,.tr-pill,.rr-alert-pulse){visibility:hidden!important}";
  }
  if (on("ring")) {
    css += ".two-col" + X + "::after{display:none!important}";
  }
  if (on("r2")) {
    css += ".robot-2d" + X + " *{animation:none!important}";
  }
  if (on("shimmer")) {
    css += ".delta3-clue-txt" + X + ",.rail-flow" + X + "::before{animation:none!important}";
  }
  if (on("anim")) {
    css += ALL + "{animation-play-state:paused!important;transition:none!important}";
  }
  if (on("map")) {
    css += ".map-view canvas{visibility:hidden!important}";
  }
  if (css) {
    var s = document.createElement("style");
    s.setAttribute("data-perf-off", off.join(","));
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }
})();

(function() {
  "use strict";
  if (!document.timeline || !document.getAnimations) {
    return;
  }
  var m = /[?&]decorfps=(\d+)/.exec(window.location.search), FPS = m ? +m[1] : 20;
  if (!FPS) {
    return;
  }
  var STEP = 1000 / FPS, held = typeof WeakMap === "function" ? new WeakMap : null;
  if (!held) {
    return;
  }
  function on() {
    return document.body && document.body.classList.contains("ver-7") && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function grab(a) {
    if (held.has(a) || a.playState !== "running" || a.startTime == null || !a.effect) {
      return;
    }
    var tm = a.effect.getTiming();
    if (tm.iterations !== Infinity) {
      return;
    }
    held.set(a, a.startTime);
    a.pause();
  }
  var cache = null, scanAt = 0, dirty = true;
  document.addEventListener("animationstart", function() {
    dirty = true;
  }, true);
  document.addEventListener("animationcancel", function() {
    dirty = true;
  }, true);
  function tick() {
    var busy = false;
    if (on()) {
      var t = document.timeline.currentTime, now = performance.now(), go = [];
      if (!cache || dirty || now - scanAt > 1000) {
        cache = document.getAnimations();
        scanAt = now;
        dirty = false;
      }
      var list = cache;
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        if (a.playState === "idle" || !a.effect || !a.effect.target || !a.effect.target.isConnected) {
          continue;
        }
        if (!held.has(a)) {
          grab(a);
        } else if (a.playState === "running" && a.startTime != null) {
          held.set(a, a.startTime);
          a.pause();
        }
        if (held.has(a) && a.playState === "paused") {
          go.push(a);
        }
      }
      for (var j = 0; j < go.length; j++) {
        go[j].currentTime = t - held.get(go[j]);
      }
      busy = go.length > 0;
    }
    setTimeout(function() {
      requestAnimationFrame(tick);
    }, busy ? STEP - 8 : 500);
  }
  requestAnimationFrame(tick);
})();

window.APRISM_GLASS = function() {
  "use strict";
  var OFF = /[?&]realblur=1/.test(window.location.search);
  var mf = /[?&]glassfps=(\d+)/.exec(window.location.search);
  var SEL = ".ds-maptools:not(.is-floors), .delta3:not(.is-open) .delta3-card, .delta3.is-open";
  var STEP = 1000 / (mf ? Math.max(1, +mf[1]) : 10), SCALE = 0.5, PAD = 24, last = 0, lastDraw = 0, fakes = [];
  var root = document.documentElement, tmp = document.createElement("canvas"), tg = null, buf = null;
  function blurPx() {
    var cs = getComputedStyle(document.body);
    return parseFloat(cs.getPropertyValue("--ds-glass-blur-map")) || parseFloat(cs.getPropertyValue("--ds-glass-blur")) || 12;
  }
  function fakeFor(t) {
    var c = t.previousElementSibling;
    if (c && c.classList.contains("ds-glass-fake")) {
      return c;
    }
    c = document.createElement("canvas");
    c.className = "ds-glass-fake";
    c.setAttribute("aria-hidden", "true");
    t.parentNode.insertBefore(c, t);
    fakes.push(c);
    return c;
  }
  var jobs = [], polling = false;
  function ask(gl, x, y, w, h, H, done) {
    var n = w * h * 4;
    if (!gl.fenceSync) {
      if (!buf || buf.length < n) {
        buf = new Uint8Array(n);
      }
      gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      toTmp(w, h);
      done();
      return;
    }
    var b = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, n, gl.STREAM_READ);
    gl.readPixels(x, H - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    jobs.push({
      gl: gl,
      b: b,
      f: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0),
      w: w,
      h: h,
      done: done
    });
    gl.flush();
    if (!polling) {
      polling = true;
      requestAnimationFrame(poll);
    }
  }
  function poll() {
    while (jobs.length) {
      var q = jobs[0], gl = q.gl, n = q.w * q.h * 4, lost = gl.isContextLost();
      if (!lost && gl.clientWaitSync(q.f, 0, 0) === gl.TIMEOUT_EXPIRED) {
        requestAnimationFrame(poll);
        return;
      }
      jobs.shift();
      if (lost) {
        continue;
      }
      if (!buf || buf.length < n) {
        buf = new Uint8Array(n);
      }
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, q.b);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, buf, 0, n);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.deleteBuffer(q.b);
      gl.deleteSync(q.f);
      toTmp(q.w, q.h);
      q.done();
    }
    polling = false;
  }
  function toTmp(w, h) {
    if (tmp.width !== w) {
      tmp.width = w;
    }
    if (tmp.height !== h) {
      tmp.height = h;
    }
    tg = tg || tmp.getContext("2d");
    var img = tg.createImageData(w, h), o = img.data, row = w * 4;
    for (var r = 0; r < h; r++) {
      var s = (h - 1 - r) * row, e = r * row;
      for (var k = 0; k < row; k += 4) {
        var a = buf[s + k + 3];
        if (a === 0) {
          o[e + k + 3] = 0;
          continue;
        }
        if (a === 255) {
          o[e + k] = buf[s + k];
          o[e + k + 1] = buf[s + k + 1];
          o[e + k + 2] = buf[s + k + 2];
        } else {
          var f = 255 / a;
          o[e + k] = buf[s + k] * f;
          o[e + k + 1] = buf[s + k + 1] * f;
          o[e + k + 2] = buf[s + k + 2] * f;
        }
        o[e + k + 3] = a;
      }
    }
    tg.putImageData(img, 0, 0);
  }
  function tick(src, view, renderer) {
    if (OFF || window.APRISM_LITE || !src || !renderer || !document.body || !document.body.classList.contains("ver-7")) {
      return;
    }
    var now = performance.now();
    if (jobs.length || now - last < STEP - 4) {
      lastDraw = now;
      return;
    }
    last = now;
    var sr = src.getBoundingClientRect();
    if (!sr.width || !sr.height) {
      return;
    }
    var gl = renderer.getContext(), W = src.width, H = src.height, sx = W / sr.width, sy = H / sr.height;
    var bg = getComputedStyle(view || src.parentElement).backgroundColor || "#070c10";
    var blur = blurPx(), list = document.querySelectorAll(SEL), seen = [];
    if (renderer.getRenderTarget && renderer.getRenderTarget()) {
      renderer.setRenderTarget(null);
    }
    Array.prototype.forEach.call(list, function(t) {
      var r = t.getBoundingClientRect();
      if (!r.width || !r.height) {
        return;
      }
      var c = fakeFor(t), cs = getComputedStyle(t);
      seen.push(c);
      c.style.zIndex = /^-?\d+$/.test(cs.zIndex) ? cs.zIndex : "-1";
      c.style.borderRadius = cs.borderRadius;
      c.style.display = "block";
      var cb = c.offsetParent || t.parentNode, cr = cb.getBoundingClientRect();
      c.style.left = r.left - cr.left - cb.clientLeft + "px";
      c.style.top = r.top - cr.top - cb.clientTop + "px";
      c.style.width = r.width + "px";
      c.style.height = r.height + "px";
      var w = Math.max(1, Math.round(r.width * SCALE)), h = Math.max(1, Math.round(r.height * SCALE));
      var x0 = Math.max(0, Math.floor((r.left - PAD - sr.left) * sx)), y0 = Math.max(0, Math.floor((r.top - PAD - sr.top) * sy));
      var x1 = Math.min(W, Math.ceil((r.right + PAD - sr.left) * sx)), y1 = Math.min(H, Math.ceil((r.bottom + PAD - sr.top) * sy));
      if (x1 - x0 < 1 || y1 - y0 < 1) {
        return;
      }
      ask(gl, x0, y0, x1 - x0, y1 - y0, H, function() {
        if (c.width !== w) {
          c.width = w;
        }
        if (c.height !== h) {
          c.height = h;
        }
        var g = c.getContext("2d"), k = SCALE / sx;
        g.filter = "none";
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        g.filter = "blur(" + blur * SCALE + "px)";
        g.drawImage(tmp, 0, 0, x1 - x0, y1 - y0, (x0 / sx + sr.left - r.left) * SCALE, (y0 / sy + sr.top - r.top) * SCALE, (x1 - x0) * k, (y1 - y0) * (SCALE / sy));
        root.classList.add("ds-glass-on");
      });
    });
    fakes.forEach(function(c) {
      if (seen.indexOf(c) < 0) {
        c.style.display = "none";
      }
    });
    lastDraw = now;
  }
  setInterval(function() {
    if (!root.classList.contains("ds-glass-on")) {
      return;
    }
    if (performance.now() - lastDraw > 1200) {
      root.classList.remove("ds-glass-on");
      fakes.forEach(function(c) {
        c.style.display = "none";
      });
    }
  }, 500);
  return {
    tick: tick
  };
}();

window.APRISM_HIST = function() {
  'use strict';
  const tok = n => getComputedStyle(document.body).getPropertyValue(n).trim();
  const WORD = {
    crit: '위험',
    warn: '주의',
    ok: '정상'
  };
  const ALIAS = {
    '안전감지': '장비착용'
  };
  const REP_WP = {
    '장비착용': 'WP-07',
    '계기인식': 'WP-04',
    '누출감지': 'WP-03',
    '온도감지': 'WP-05',
    '이상음향': 'WP-05',
    '부분방전': 'WP-06'
  };
  const HP = {
    '5D': [ '최근 5일 하루 최고값', 5 ],
    '14D': [ '최근 14일 하루 최고값', 14 ],
    '1M': [ '최근 30일 하루 최고값', 30 ],
    '6M': [ '최근 6개월 주 최고값', 26 ]
  };
  const tx = (x, y, s, f, str, o = {}) => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" font-size="${s}"${o.w ? ` font-weight="${o.w}"` : ''}${o.a ? ` text-anchor="${o.a}"` : ''} fill="${f}" font-family="SUIT Variable, SUIT, sans-serif">${str}</text>`;
  const MW = document.createElement('canvas').getContext('2d'), mw = (t, font) => {
    MW.font = font;
    return MW.measureText(t).width;
  };
  function series(x, per) {
    const num = s => {
      const m = String(s).match(/-?[\d.]+/);
      return m ? +m[0] : NaN;
    };
    const cnt = x.g === 'count', rg = x.range, d = rg ? 2 : cnt ? 0 : (String(x.v).split('.')[1] || '').length;
    const today = cnt ? x.st === 'ok' ? 0 : 1 : x.v;
    let hs = x.hist.map(h => num(h[1]));
    const mid = rg ? (rg[0] + rg[1]) / 2 : 0, worse = (a, b) => rg ? Math.abs(a - mid) >= Math.abs(b - mid) ? a : b : Math.max(a, b);
    const okH = x.hist.filter(h => h[2] === 'ok').map(h => num(h[1])).filter(isFinite), base = okH.length ? okH.reduce((a, b) => a + b, 0) / okH.length : cnt ? 0 : rg ? (rg[0] + rg[1]) / 2 : x.w ? x.w * .8 : today * .8;
    hs = hs.map(q => isFinite(q) ? q : cnt ? 0 : base);
    const md = dt => dt.getMonth() + 1 + '/' + String(dt.getDate()).padStart(2, '0');
    const kk = ALIAS[x.k] || x.k, rep = REP_WP[kk] === x.wp;
    const PAST = !rep ? {} : {
      '장비착용': {
        '10/27': [ 'c', '10:18', '10:20 작업자 무전 착용 안내 → 10:26 관제사 통화로 착용 확인' ]
      },
      '계기인식': {
        '10/24': [ 'w', '11:02', '11:05 설비팀 압력 점검 요청 → 14:00 재측정 0.74 MPa 정상' ],
        '10/29': [ 'c', '09:38', '09:40 로봇 정지, 현장 점검 요청 → 밸브 조정 뒤 재측정 0.76 MPa' ]
      },
      '누출감지': {
        '10/26': [ 'w', '13:08', '13:10 구역 출입 통제 → 15:00 재측정 21% 정상' ]
      },
      '온도감지': {
        '10/23': [ 'w', '10:12', '10:15 부하 감소 요청 → 14:00 재측정 37.2 ℃ 정상' ],
        '11/01': [ 'h', '09:00', '09:20 설비 점검 요청 → 관제사 통화로 냉각수 보충 확인' ]
      },
      '이상음향': {
        '10/25': [ 'w', '10:13', '10:20 진동 정밀 측정 요청 → 베어링 그리스 보충, 재측정 15.2' ]
      },
      '부분방전': {
        '10/28': [ 'w', '10:15', '10:18 절연 진단 요청 → 전기팀 통화로 감시 강화 결정' ]
      }
    }[kk] || {};
    const pastV = q => cnt ? 1 : rg ? q === 'c' ? x.c + .02 : (rg[1] + x.c) / 2 : q === 'c' ? x.c * 1.04 : (x.w + x.c) / 2;
    const dayVal = dt => {
      const lb = md(dt);
      if (PAST[lb] && PAST[lb][0] !== 'h' && dt.getFullYear() === 2026) return +pastV(PAST[lb][0]).toFixed(d);
      if (lb === '10/31' && dt.getFullYear() === 2026) return worse(hs[0], hs[1]);
      if (lb === '11/01' && dt.getFullYear() === 2026) return hs[2];
      if (lb === '11/02' && dt.getFullYear() === 2026) return today;
      if (cnt) return 0;
      let sd = 0;
      for (const ch of x.k + x.wp + dt.toDateString()) sd = sd * 31 + ch.charCodeAt(0) >>> 0;
      for (let i = 0; i < 3; i++) sd = sd * 1664525 + 1013904223 >>> 0;
      const r = sd / 4294967296;
      if (rg) return +Math.max(rg[0] + .01, Math.min(rg[1] - .01, base + (r - .5) * (rg[1] - rg[0]) * .5)).toFixed(d);
      return +Math.min(x.w * .97, base * (.86 + .16 * r)).toFixed(d);
    };
    const ACT = {};
    x.hist.forEach(hh => {
      if (hh[2] !== 'ok') {
        const dl = hh[0].split(' ')[0];
        ACT[dl] = {
          t: hh[0],
          a: hh[3] || '조치 없음'
        };
      }
    });
    Object.entries(PAST).forEach(([dl, [, tm, a]]) => {
      ACT[dl] = {
        t: dl + ' ' + tm,
        a: a
      };
    });
    if (x.st !== 'ok') ACT['11/02'] = {
      t: '오늘 ' + x.t,
      a: x.todayAct || '요청 전',
      today: 1
    };
    const end = new Date(2026, 10, 2), pts = [], [, N] = HP[per];
    if (per === '6M') {
      for (let k = N - 1; k >= 0; k--) {
        let v = null, ac = null;
        const e = new Date(end);
        e.setDate(e.getDate() - 7 * k);
        const s = new Date(e);
        s.setDate(s.getDate() - 6);
        for (let j = 0; j < 7; j++) {
          const dt = new Date(s);
          dt.setDate(s.getDate() + j);
          const q = dayVal(dt);
          v = v === null ? q : worse(v, q);
          if (ACT[md(dt)]) ac = ACT[md(dt)];
        }
        pts.push([ md(e), v, md(s) + '~' + md(e), ac ]);
      }
    } else {
      for (let k = N - 1; k >= 0; k--) {
        const dt = new Date(end);
        dt.setDate(dt.getDate() - k);
        pts.push([ md(dt), dayVal(dt), md(dt), ACT[md(dt)] || null ]);
      }
    }
    return {
      pts: pts,
      k: x.k,
      at: x.at,
      cnt: cnt,
      range: rg || null,
      w: x.w,
      c: cnt ? 1 : x.c,
      d: d,
      u: cnt ? '명' : rg ? ' MPa' : x.u || '',
      req: x.req || null
    };
  }
  function draw(root) {
    const COL = {
      crit: tok('--status-critical-icon-subtle'),
      warn: tok('--status-warning-icon'),
      ok: tok('--text-tertiary'),
      t1: tok('--text-primary'),
      t2: tok('--text-secondary'),
      t3: tok('--text-tertiary'),
      track: tok('--bg-selected'),
      band: tok('--color-gray-500')
    };
    (root || document).querySelectorAll('.ds-history-graph[data-hg]').forEach(el => {
      const o = JSON.parse(decodeURIComponent(el.dataset.hg)), W = el.clientWidth, H = el.clientHeight;
      if (!W || !H) return;
      const L = 44, R = 64, T = 30, B = 24, n = o.pts.length, LINE = o.mono ? tok('--ds-hist-mono') || tok('--text-secondary') : tok('--comp-chart-series-1');
      const lims = o.cnt ? [ 1 ] : o.range ? [ o.range[0], o.range[1], o.c ] : [ o.w, o.c ];
      const vs = o.pts.map(p => p[1]).concat(lims), mn = Math.min(...vs), mx = Math.max(...vs), pd = (mx - mn) * .15 || 1;
      const lo = o.cnt ? 0 : Math.max(0, mn - pd), hi = o.cnt ? 2 : mx + pd;
      const slots = o.req ? n : n - 1;
      const X = i => L + (W - L - R) * (slots === 0 ? .5 : i / slots), Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
      const f = v => o.cnt ? v + '명' : v.toFixed(o.d) + o.u;
      const stOf = v => o.cnt ? v >= 1 ? 'crit' : 'ok' : o.range ? v > o.c || v < o.range[0] - .05 ? 'crit' : v > o.range[1] || v < o.range[0] ? 'warn' : 'ok' : v >= o.c ? 'crit' : v >= o.w ? 'warn' : 'ok';
      const raw = (hi - lo) / 4, p10 = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p10, sp = o.cnt ? 1 : (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p10;
      const tk = [];
      for (let t = Math.ceil(lo / sp - 1e-9) * sp; t <= hi + 1e-9; t += sp) tk.push(+t.toFixed(6));
      const ft = t => sp < .1 ? t.toFixed(2) : sp < 1 ? t.toFixed(1) : String(Math.round(t));
      let s = tk.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="rgb(238 240 243 / 8%)"/>` + tx(L - 8, Y(t) + 4, 12, COL.t3, ft(t), {
        a: 'end'
      })).join('');
      const dash = (v, col, lb) => `<line x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${col}" stroke-opacity=".75" stroke-width="1.5" stroke-dasharray="4 4"/>` + tx(W - R + 8, Y(v) + 4, 12, COL.t3, lb);
      if (o.range) s += `<rect x="${L}" y="${Y(o.range[1]).toFixed(1)}" width="${W - L - R}" height="${(Y(o.range[0]) - Y(o.range[1])).toFixed(1)}" fill="rgb(255 255 255 / 6%)"/>` + tx(W - R + 8, (Y(o.range[0]) + Y(o.range[1])) / 2 + 4, 12, COL.t3, '허용 범위');
      if (!o.cnt && !o.range) s += dash(o.w, COL.warn, '주의 ' + o.w);
      s += dash(o.c, COL.crit, '위험 ' + (o.cnt ? '1명' : o.c));
      let every = n <= 7 ? 1 : n <= 14 ? 2 : n <= 26 ? 4 : 5;
      while (n > 1 && (W - L - R) / (n - 1) * every < 40) every++;
      o.pts.forEach((q, i) => {
        const last = i === n - 1;
        if (last || (n - 1 - i) % every === 0) s += tx(X(i), H - 6, 12, last ? COL.t1 : COL.t3, q[0], {
          a: 'middle',
          w: last ? 700 : 0
        });
      });
      const P = o.pts.map((q, i) => [ X(i), Y(q[1]) ]);
      let path = 'M' + P[0][0].toFixed(1) + ' ' + P[0][1].toFixed(1);
      if (n > 1) {
        const dx = [], sl = [], tg = [];
        for (let i = 0; i < n - 1; i++) {
          dx[i] = P[i + 1][0] - P[i][0];
          sl[i] = (P[i + 1][1] - P[i][1]) / dx[i];
        }
        tg[0] = sl[0];
        tg[n - 1] = sl[n - 2];
        for (let i = 1; i < n - 1; i++) tg[i] = sl[i - 1] * sl[i] <= 0 ? 0 : (sl[i - 1] + sl[i]) / 2;
        for (let i = 0; i < n - 1; i++) {
          if (sl[i] === 0) {
            tg[i] = 0;
            tg[i + 1] = 0;
            continue;
          }
          const a = tg[i] / sl[i], b = tg[i + 1] / sl[i], h2 = a * a + b * b;
          if (h2 > 9) {
            const t3 = 3 / Math.sqrt(h2);
            tg[i] = t3 * a * sl[i];
            tg[i + 1] = t3 * b * sl[i];
          }
        }
        for (let i = 0; i < n - 1; i++) {
          const h3 = dx[i] / 3;
          path += ` C${(P[i][0] + h3).toFixed(1)} ${(P[i][1] + tg[i] * h3).toFixed(1)} ${(P[i + 1][0] - h3).toFixed(1)} ${(P[i + 1][1] - tg[i + 1] * h3).toFixed(1)} ${P[i + 1][0].toFixed(1)} ${P[i + 1][1].toFixed(1)}`;
        }
      }
      s += `<path d="${path}" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (o.req) {
        const xr = X(n - 1), xn = X(n), ly = T - 14, nl = (o.req.nlab || '재측정') + ' ' + o.req.next, nx0 = Math.min(xn + 4, W - 2 - mw(nl, '700 12px "SUIT Variable", SUIT, sans-serif'));
        if (o.req.t) s += `<line x1="${xr.toFixed(1)}" x2="${xr.toFixed(1)}" y1="${ly + 4}" y2="${(P[n - 1][1] - 9).toFixed(1)}" stroke="${COL.t2}" stroke-width="1"/>` + tx(Math.min(xr - 4, nx0 - 8), ly, 12, COL.t2, (o.req.lab || '요청') + ' ' + o.req.t, {
          a: 'end'
        });
        s += `<line x1="${xn.toFixed(1)}" x2="${xn.toFixed(1)}" y1="${ly + 4}" y2="${H - B}" stroke="${LINE}" stroke-opacity=".7" stroke-width="1.5" stroke-dasharray="3 3"/>` + `<circle cx="${xn.toFixed(1)}" cy="${H - B}" r="4" fill="none" stroke="${LINE}" stroke-width="1.5"/>` + tx(nx0, ly, 12, COL.t1, nl, {
          w: 700
        });
      }
      o.pts.forEach((q, i) => {
        const k = stOf(q[1]);
        if (k !== 'ok') s += `<circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="3.5" fill="${COL[k]}" stroke="#2c3443" stroke-width="1.5"/>`;
      });
      s += `<rect class="hit" x="${L - 8}" y="0" width="${W - L - R + 16}" height="${H}" fill="transparent"/><g class="ov"></g>`;
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="측정값 ${o.pts.map(q => q[2] + ' ' + f(q[1])).join(', ')}">${s}</svg>`;
      const svg = el.firstChild, ov = svg.querySelector('.ov');
      const pick = i => {
        i = Math.max(0, Math.min(n - 1, i));
        el.dataset.sel = i;
        const [px, py] = P[i], q = o.pts[i], k = stOf(q[1]);
        const ac = q[3], lab = q[2] + '  ' + f(q[1]), jl = k === 'ok' ? '정상' : WORD[k], tw = mw(lab, '600 14px "SUIT Variable", SUIT, sans-serif'), jw = mw(jl, '500 13px "SUIT Variable", SUIT, sans-serif');
        const l2 = ac ? ac.a : '', l3 = '', w2 = ac ? mw(l2, '500 13px "SUIT Variable", SUIT, sans-serif') + 16 : 0;
        const w = Math.ceil(Math.max(12 + tw + 12 + 8 + 4 + jw + 12, 12 + w2 + 12)), bh = ac ? l3 ? 66 : 48 : 28, bx = Math.max(L - 8, Math.min(W - R + 8 - w, px - w / 2)), by = Math.max(2, py - bh - 16), dx0 = bx + 12 + tw + 12;
        ov.innerHTML = TIP2 ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7" fill="${o.mono && k !== 'ok' ? COL[k] : LINE}" stroke="#F7F8FA" stroke-width="2.5"/>` : `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${w}" height="${bh}" rx="4" fill="#F7F8FA"/>` + tx(bx + 12, by + 19, 14, '#3A4150', lab, {
          w: 600
        }) + `<circle cx="${(dx0 + 4).toFixed(1)}" cy="${(by + 14).toFixed(1)}" r="4" fill="${k === 'ok' ? '#8F97A5' : COL[k]}"/>` + tx(dx0 + 12, by + 19, 13, '#3A4150', jl, {
          w: 500
        }) + (ac ? tx(bx + 12, by + 39, 13, '#5A6376', l2, {
          w: 500
        }) + (l3 ? tx(bx + 12, by + 57, 13, '#2F6FD0', l3, {
          w: 600
        }) : '') : '') + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7" fill="${o.mono && k !== 'ok' ? COL[k] : LINE}" stroke="#F7F8FA" stroke-width="2.5"/>`;
        svg.style.cursor = 'default';
        if (TIP2) tip2(i, px, py, q, k, ac);
      };
      const TIP2 = document.body.classList.contains('ver-6-1');
      const fd = v => (+v).toFixed(o.d) + o.u;
      const gap = (v, k) => {
        if (o.cnt) return v >= 1 ? '미착용' : '미착용 없음';
        if (o.range) {
          const [a, b] = o.range;
          if (v > o.c) return '위험 기준 +' + fd(v - o.c);
          if (v > b) return '허용 범위 +' + fd(v - b);
          if (v < a) return '허용 범위 −' + fd(a - v);
          return '허용 범위 안';
        }
        if (k === 'crit') return '위험 기준 +' + fd(v - o.c);
        if (k === 'warn') return '주의 기준 +' + fd(v - o.w);
        return '주의 기준까지 ' + fd(o.w - v);
      };
      const esc = t => String(t).replace(/[&<>"]/g, c => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
      }[c]));
      let tipEl = null;
      const tip2 = (i, px, py, q, k, ac) => {
        if (!tipEl) {
          tipEl = document.createElement('div');
          tipEl.className = 'ds-history-tip is-light-scope';
          tipEl.setAttribute('aria-hidden', 'true');
          el.appendChild(tipEl);
        }
        const last = i === n - 1, when = last ? per6M ? '이번 주' : '오늘' : '';
        const acts = ac ? String(ac.a).split(/\s*→\s*/).filter(Boolean) : [];
        tipEl.className = 'ds-history-tip is-light-scope is-' + k;
        tipEl.innerHTML = `<div class="ds-history-tip-hd"><span class="ds-badge is-${k === 'ok' ? 'neutral' : k}">${k === 'ok' ? '정상' : WORD[k]}</span><span class="ds-history-tip-dt">${esc(q[2])}${when ? `<b>${when}</b>` : ''}</span></div>` + `<div class="ds-history-tip-vl"><span class="ds-history-tip-v">${esc(f(q[1]))}</span><span class="ds-history-tip-gp">${esc(gap(q[1], k))}</span></div>` + (acts.length ? `<ol class="ds-history-tip-ac">${acts.map(a => `<li>${esc(a)}</li>`).join('')}</ol>` : '');
        tipEl.hidden = false;
        const tw2 = tipEl.offsetWidth, th2 = tipEl.offsetHeight;
        let tx2 = Math.max(0, Math.min(W - tw2, px - tw2 / 2)), ty2 = py - th2 - 14;
        if (ty2 < 0) ty2 = py + 14;
        if (ty2 + th2 > H) {
          tx2 = px > W / 2 ? px - tw2 - 16 : px + 16;
          ty2 = Math.max(0, Math.min(H - th2, py - th2 / 2));
        }
        tipEl.style.transform = `translate(${Math.round(tx2)}px, ${Math.round(ty2)}px)`;
      };
      const per6M = o.pts.length && String(o.pts[0][2]).includes('~');
      const near = e => {
        const r = svg.getBoundingClientRect(), sx = (e.clientX - r.left) * W / r.width;
        let b = 0;
        P.forEach((p, i) => {
          if (Math.abs(p[0] - sx) < Math.abs(P[b][0] - sx)) b = i;
        });
        return b;
      };
      svg.addEventListener('pointermove', e => pick(near(e)));
      svg.addEventListener('click', e => e.stopPropagation());
      const rest = () => {
        delete el.dataset.sel;
        if (tipEl) tipEl.hidden = true;
        const [px, py] = P[n - 1], k = stOf(o.pts[n - 1][1]);
        ov.innerHTML = `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="${o.mono && k !== 'ok' ? COL[k] : LINE}" stroke="#F7F8FA" stroke-width="2"/>`;
      };
      svg.addEventListener('pointerleave', rest);
      rest();
    });
  }
  function html(x, per, o) {
    const ser = series(x, per);
    if (x && x.mono) ser.mono = 1;
    const bar = `<div class="ds-seg${o && o.compact ? '' : ' is-l'} ds-history-range" role="group" aria-label="기간">${Object.keys(HP).map(p => `<button type="button" data-hpp="${p}" class="ds-tab${per === p ? ' on' : ''}" aria-pressed="${per === p}">${p}</button>`).join('')}</div>`;
    const note = o && o.note ? `<span class="ds-history-note">${o.note}</span>` : '';
    return `<div class="ds-history${o && o.head ? ' has-head' : ''}">${o && o.head ? `<div class="ds-history-head">${note}${bar}</div>` : bar + note}<div class="ds-history-graph" data-hg="${encodeURIComponent(JSON.stringify(ser))}"></div></div>`;
  }
  if (window.MutationObserver) new MutationObserver(() => {
    if (document.querySelector('.ds-history-graph[data-hg]')) requestAnimationFrame(() => draw(document));
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: [ 'data-theme' ]
  });
  return {
    HP: HP,
    series: series,
    html: html,
    draw: draw
  };
}();

(function() {
  "use strict";
  var H = document.documentElement, KEY = "aprism-vt-nav";
  if (!H.hasAttribute("data-vt-nav")) {
    return;
  }
  function calm() {
    return H.hasAttribute("data-lite") || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function flag() {
    try {
      return Date.now() - (+sessionStorage.getItem(KEY) || 0) < 3000;
    } catch (x) {
      return false;
    }
  }
  document.addEventListener("click", function(e) {
    var a = e.target.closest && e.target.closest(".ds-gnb-item[href]");
    if (!a || a.getAttribute("aria-current") === "page" || a.getAttribute("href") === "#" || calm()) {
      return;
    }
    try {
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch (x) {}
  }, true);
  window.addEventListener("pageswap", function(e) {
    if (!e.viewTransition) {
      return;
    }
    if (flag()) {
      if (calm()) {
        e.viewTransition.skipTransition();
      }
      return;
    }
    if (!window.APRISM_MORPH) {
      e.viewTransition.skipTransition();
    }
  });
  window.addEventListener("pagereveal", function(e) {
    var on = flag();
    setTimeout(function() {
      try {
        sessionStorage.removeItem(KEY);
      } catch (x) {}
    }, 0);
    if (!e.viewTransition) {
      return;
    }
    if (on && !calm()) {
      H.classList.add("vt-nav-run");
      e.viewTransition.finished.then(function() {
        H.classList.remove("vt-nav-run");
      }, function() {
        H.classList.remove("vt-nav-run");
      });
      return;
    }
    if (on || !window.APRISM_MORPH) {
      e.viewTransition.skipTransition();
    }
  });
  if (window.top === window && !calm() && window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
    var sr = document.createElement("script");
    sr.type = "speculationrules";
    sr.textContent = JSON.stringify({
      prerender: [ {
        where: {
          selector_matches: ".ds-gnb-item:not([aria-current='page']):is([href*='safety-v6-1.html'], [href*='safety-v6-2.html'], [href*='report-v7.html'])"
        },
        eagerness: "moderate"
      } ]
    });
    document.head.appendChild(sr);
  }
})();
