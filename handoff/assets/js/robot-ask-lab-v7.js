(function() {
  "use strict";
  var SEC = 10, UNDO = 10;
  function KEY(t) {
    return '<b class="ask-key">' + t + "</b>";
  }
  var KIND = {
    battery: {
      what: "배터리 충전 대기",
      wp: null,
      loc: "현재 위치",
      def: "wait",
      say: [ "로봇이 현재 배터리 충전이 " + KEY("60%") + "가 될때 까지 " + KEY("기다리는 중") + "입니다.", "현재 배터리는 " + KEY("46%") + "입니다." ],
      opts: [ {
        id: "ignore",
        name: "무시하기"
      }, {
        id: "wait",
        name: "기다리기"
      } ]
    },
    shot: {
      what: "촬영 실패",
      wp: 8,
      loc: "펌프A-2",
      def: "retry",
      say: [ "장애물로 인해 " + KEY("\"펌프A-2\"") + "를 " + KEY("촬영하지 못했습니다") + "." ],
      opts: [ {
        id: "ignore",
        name: "무시하기"
      }, {
        id: "retry",
        name: "다시 시도"
      }, {
        id: "dock",
        name: "도크로 복귀"
      } ]
    },
    reach: {
      what: "지점 도달 실패",
      wp: 32,
      loc: "waypoint 32 가는 길",
      def: "retry",
      say: [ "방해로 인해 " + KEY("\"waypoint 32\"") + "에 " + KEY("도달하지 못했습니다") + "." ],
      opts: [ {
        id: "stop",
        name: "정지"
      }, {
        id: "retry",
        name: "다시시도"
      }, {
        id: "next",
        name: "다음 waypoint로 이동"
      }, {
        id: "dock",
        name: "도크로 복귀"
      } ]
    }
  };
  var RES = {
    shot: {
      retry: "펌프A-2 다시 촬영 중",
      ignore: "펌프A-2 건너뛰고 다음 지점으로 이동 중",
      dock: "도크로 복귀 중"
    },
    reach: {
      retry: "waypoint 32로 다시 이동 중",
      next: "waypoint 33으로 이동 중",
      stop: "그 자리에 정지",
      dock: "도크로 복귀 중"
    },
    battery: {
      wait: "충전 60%까지 기다리는 중",
      ignore: "충전 대기 건너뛰고 이동 재개"
    }
  };
  function rtext(q, id) {
    var r = q.k && q.k.res || RES[q.kind];
    return r && r[id] || oname(q.kind, id);
  }
  function resHTML(q) {
    return q.reply;
  }
  function oname(k, id) {
    var o = KIND[k].opts.filter(function(x) {
      return x.id === id;
    })[0];
    return o ? o.name : id;
  }
  var PHOTO = "../assets/img/facility-photo-sample.webp";
  var ROBOT = function(id, fb) {
    return window.APRISM_ROBOT ? window.APRISM_ROBOT(id, fb) : fb;
  };
  var LABEL = function(s) {
    return window.APRISM_ROBOT_LABEL ? window.APRISM_ROBOT_LABEL(s) : s;
  };
  function setTxt(el, s) {
    s = s == null ? "" : String(s);
    if (el && el.textContent !== s) {
      el.textContent = s;
    }
  }
  function wpName(n) {
    return n == null ? "" : "WP " + (n < 10 ? "0" : "") + n;
  }
  function clock(d) {
    return [ d.getHours(), d.getMinutes(), d.getSeconds() ].map(function(v) {
      return (v < 10 ? "0" : "") + v;
    }).join(":");
  }
  function mmss(s) {
    s = Math.max(0, Math.ceil(s));
    return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2);
  }
  var qs = [], seq = 0, log = [];
  var botBox = null, host = null, pill = null, logBox = null, lab = null;
  var prism = null, prismKey = "", prismPopId = null;
  document.documentElement.setAttribute("data-ask-mk", "a");
  var soundOn = false, actx = null;
  function playBtn() {
    return document.querySelector(".rsim-play");
  }
  function simStop() {
    var p = playBtn();
    if (p && p.textContent === "멈춤") {
      p.click();
    }
  }
  function simGo() {
    var p = playBtn();
    if (p && p.textContent === "재생") {
      p.click();
    }
  }
  function atPoint(fn) {
    var t0 = Date.now();
    (function wait() {
      var on = document.querySelector('.rsim-chips [data-m="inspect"][aria-pressed="true"]');
      if (on || Date.now() - t0 > 30000) {
        setTimeout(fn, on ? 600 : 0);
        return;
      }
      setTimeout(wait, 150);
    })();
  }
  function simMode(m) {
    var b = document.querySelector('.rsim-chips [data-m="' + m + '"]');
    if (b && b.getAttribute("aria-pressed") !== "true") {
      b.click();
    }
  }
  function beep() {
    if (!soundOn) {
      return;
    }
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext);
      [ 0, 0.18 ].forEach(function(at, i) {
        var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at;
        o.frequency.value = i ? 880 : 660;
        o.type = "sine";
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g);
        g.connect(actx.destination);
        o.start(t);
        o.stop(t + 0.18);
      });
    } catch (e) {}
  }
  function optsHTML(q) {
    var k = q.k || KIND[q.kind];
    return '<ol class="ask-opts" aria-label="로봇에게 보낼 응답">' + k.opts.map(function(o) {
      var d = o.id === k.def;
      return '<li><button type="button" data-ask="' + o.id + '"' + (d ? ' class="is-default"' : "") + "><b>" + o.name + (d ? '<span class="talk-check" aria-label="기본값"></span>' : "") + "</b>" + (d ? '<span class="talk-v"><em data-vleft></em></span><i></i>' : "<span></span>") + "</button></li>";
    }).join("") + "</ol>";
  }
  function cardHTML(q) {
    var k = q.k || KIND[q.kind];
    return '<div class="ask-head"><b>' + q.robot + '</b><button type="button" class="ask-x" data-ask="close" aria-label="닫기"></button></div>' + '<div class="ask-ask">' + '<div class="ask-photo" style="background-image:url(' + PHOTO + ')"><p class="ma-stamp t-caption ma-stamp6">' + (window.ds && window.ds.wpStamp ? window.ds.wpStamp(k.wp, k.loc, clock(q.shown)) : k.loc + " " + clock(q.shown)) + "</p></div>" + '<div class="ask-body"><p class="ask-say">' + k.say.join("<br>") + "</p>" + optsHTML(q) + "</div>" + "</div>" + '<div class="ask-done"><div class="ask-done-line"><span data-done></span><button type="button" class="btn btn-secondary is-xs" data-ask="change">다른 선택하기</button></div><div class="ask-done-bar"><i></i></div></div>';
  }
  function ask(kind, robotId, onMap) {
    var q = {
      id: ++seq,
      kind: kind,
      t0: Date.now(),
      born: Date.now(),
      st: "ask",
      onMap: !!onMap,
      robot: ""
    };
    q.shown = window.APRISM_SHOW_NOW ? window.APRISM_SHOW_NOW() : new Date;
    if (onMap) {
      var cur = document.querySelector('[data-timeline] .timeline-item[data-wp-state="current"]');
      q.wpId = cur ? cur.getAttribute("data-waypoint") : null;
    }
    q.robot = onMap ? mapRobotName() : LABEL(ROBOT(robotId, "Robot 02"));
    if (onMap && kind === "battery") {
      stopCharge();
      setBat(BAT_FROM, false);
    }
    q.k = kindNow(kind, onMap);
    var el = document.createElement("section");
    el.className = "ask";
    el.setAttribute("data-st", "ask");
    el.setAttribute("role", "alertdialog");
    el.setAttribute("aria-label", q.robot + " 판단 요청, " + KIND[kind].what);
    el.innerHTML = cardHTML(q);
    q.el = el;
    el.addEventListener("click", function(e) {
      var b = e.target.closest("[data-ask]");
      if (b) {
        press(q, b.getAttribute("data-ask"));
      }
    });
    if (onMap) {
      qs.filter(function(o) {
        return o.onMap && o.st !== "gone";
      }).forEach(function(o) {
        close(o);
      });
      var wasMeasure = !!document.querySelector('.rsim-chips [data-m="inspect"][aria-pressed="true"]');
      simStop();
      simMode("pause");
      var rr = window.APRISM_RR;
      if (wasMeasure && rr && rr.ready()) {
        rr.set(Math.max(0, rr.get() - rr.total() * 0.0005));
      }
    }
    if (onMap && V72 && window.APRISM_MAP_FOCUS_BOT) {
      window.APRISM_MAP_FOCUS_BOT();
    }
    qs.push(q);
    place();
    beep();
    tick();
    return q;
  }
  function josa(w, a, b) {
    var c = String(w).replace(/[\s")\]]+$/, "").slice(-1), code = c.charCodeAt(0), jong = 0;
    if (code >= 0xAC00 && code <= 0xD7A3) {
      jong = (code - 0xAC00) % 28;
    } else if (/[0-9]/.test(c)) {
      jong = {
        0: 21,
        1: 8,
        3: 16,
        6: 1,
        7: 8,
        8: 8
      }[c] || 0;
    } else if (/[a-z]/i.test(c)) {
      jong = {
        l: 8,
        m: 16,
        n: 4,
        r: 8
      }[c.toLowerCase()] || 0;
    }
    if (!jong) {
      return b;
    }
    return a === "으로" && jong === 8 ? b : a;
  }
  function kindNow(kind, onMap) {
    var K = KIND[kind];
    if (!onMap) {
      return K;
    }
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-timeline] .timeline-item[data-waypoint]"));
    var ci = -1;
    items.some(function(it, i) {
      if (it.getAttribute("data-wp-state") === "current" || it.classList.contains("is-running")) {
        ci = i;
        return true;
      }
      return false;
    });
    if (ci < 0) {
      items.some(function(it, i) {
        if (it.getAttribute("data-wp-state") === "upcoming") {
          ci = i;
          return true;
        }
        return false;
      });
    }
    function at(i) {
      var it = items[i];
      if (!it) {
        return null;
      }
      var t = it.querySelector(".step-title");
      return {
        n: parseInt(it.getAttribute("data-waypoint").replace(/\D+/g, ""), 10),
        name: t ? t.textContent.trim() : ""
      };
    }
    var cur = at(ci), nx = ci >= 0 ? at(ci + 1) : null, k = {};
    Object.keys(K).forEach(function(x) {
      k[x] = K[x];
    });
    if (kind === "shot" && cur && cur.name) {
      k.wp = cur.n;
      k.loc = cur.name;
      k.say = [ "장애물로 인해 " + KEY("\"" + cur.name + "\"") + josa(cur.name, "을", "를") + " " + KEY("촬영하지 못했습니다") + "." ];
      k.res = {
        retry: cur.name + " 다시 촬영 중",
        ignore: cur.name + " 건너뛰고 " + (nx ? nx.n + "번 지점으로" : "다음 지점으로") + " 이동 중",
        dock: "도크로 복귀 중"
      };
    } else if (kind === "reach" && cur) {
      var w = "waypoint " + cur.n;
      k.wp = cur.n;
      k.loc = w + " 가는 길";
      k.say = [ "방해로 인해 " + KEY("\"" + w + "\"") + "에 " + KEY("도달하지 못했습니다") + "." ];
      k.res = {
        retry: w + josa(w, "으로", "로") + " 다시 이동 중",
        next: nx ? "waypoint " + nx.n + josa(String(nx.n), "으로", "로") + " 이동 중" : "도크로 복귀 중",
        stop: "그 자리에 정지",
        dock: "도크로 복귀 중"
      };
      if (!nx) {
        k.opts = K.opts.filter(function(o) {
          return o.id !== "next";
        });
      }
    } else if (kind === "battery") {
      var bt = document.querySelector(".robot-strip .is-active .ds-battery, .robot-card .ds-battery, .ds-battery"), b = bt ? parseInt(bt.textContent, 10) : NaN;
      if (isFinite(b)) {
        var goal = b < 60 ? 60 : Math.min(100, Math.ceil((b + 10) / 10) * 10);
        k.say = [ "로봇이 현재 배터리 충전이 " + KEY(goal + "%") + "가 될때 까지 " + KEY("기다리는 중") + "입니다.", "현재 배터리는 " + KEY(b + "%") + "입니다." ];
        k.res = {
          wait: "충전 " + goal + "%까지 기다리는 중",
          ignore: "충전 대기 건너뛰고 이동 재개"
        };
        k.goal = goal;
      }
      var rr = window.APRISM_RR, atDock = false;
      try {
        atDock = !!(rr && rr.ready() && rr.get() <= rr.total() * 0.002);
      } catch (e) {
        atDock = false;
      }
      if (atDock) {
        k.wp = null;
        k.loc = "충전 스테이션";
      } else if (cur && cur.name) {
        k.wp = cur.n;
        k.loc = cur.name;
      }
    }
    return k;
  }
  function mapRobotName() {
    var t = document.querySelector("[data-map-bot-title]") || document.querySelector("[data-map-bot-name]");
    var s = t && t.textContent.trim();
    return LABEL(s || ROBOT("r05", "Robot 05"));
  }
  function press(q, a) {
    if (a === "chase") {
      var on = !document.documentElement.hasAttribute("data-map-chase"), t0 = Date.now();
      (function go() {
        if (window.APRISM_MAP_CHASE) {
          q.chased = on;
          window.APRISM_MAP_CHASE(on);
          return;
        }
        if (Date.now() - t0 < 20000) {
          setTimeout(go, 300);
        }
      })();
      return;
    }
    if (a === "close") {
      q.closed = true;
      place();
      return;
    }
    if (a === "change") {
      q.st = "change";
      q.cAt = Date.now();
      q.cCtx = sitNow();
      q.el.setAttribute("data-st", "change");
      return;
    }
    var after = q.st === "change" ? q.auto : null;
    act(q, a, 4);
    record(q, after ? "기본값(" + oname(q.kind, after) + ") 뒤 관제사 변경: " + oname(q.kind, a) : "관제사 선택: " + oname(q.kind, a), false);
    if (a === "wait") {
      toWait(q);
      return;
    }
    q.reply = rtext(q, a);
    q.sub = after ? "기본값 뒤 관제사 변경" : "관제사 선택";
    done(q, resHTML(q), 4);
  }
  function act(q, a, sec) {
    if (!q.onMap) {
      return;
    }
    if (q.wpId && (q.kind === "shot" && a === "ignore" || q.kind === "reach" && a === "next")) {
      skips[q.wpId] = q.kind === "shot" ? "측정 못 함" : "건너뜀";
      skipDraw();
    }
    var RS = window.APRISM_RSIM;
    if (q.kind === "shot" && a === "retry" && RS) {
      RS.retake(sec);
      return;
    }
    if (q.kind === "reach" && a === "next" && RS) {
      RS.skipNext();
      return;
    }
    if (q.kind === "shot" && a === "ignore" && RS) {
      RS.skipNext();
      return;
    }
    if (a === "stop") {
      simStop();
      simMode("pause");
      return;
    }
    if (a === "dock") {
      simMode("return");
      simGo();
    } else if (a === "wait") {
      var wb = document.querySelector("[data-map-bot]");
      if (wb && q.onMap) {
        wb.setAttribute("data-ask-wait", "");
      }
      simMode("pause");
    } else if (a === "stop") {
      simStop();
    } else {
      simMode("run");
      simGo();
    }
  }
  var skips = {};
  function skipDraw() {
    Object.keys(skips).forEach(function(id) {
      var it = document.querySelector('[data-timeline] .timeline-item[data-waypoint="' + id + '"]');
      if (!it) {
        return;
      }
      var row = it.querySelector(".step-title-row");
      if (!row) {
        return;
      }
      var n = row.querySelector(".ask-skip");
      if (!n) {
        n = document.createElement("span");
        n.className = "ask-skip t-caption";
        row.appendChild(n);
      }
      setTxt(n, skips[id]);
    });
  }
  function done(q, html, sec, canChange) {
    q.st = canChange ? "auto" : "done";
    q.doneAt = Date.now();
    q.doneSec = sec;
    q.el.setAttribute("data-st", q.st);
    q.el.querySelector("[data-done]").innerHTML = html;
    q.el.querySelector('[data-ask="change"]').hidden = !canChange;
    q.el.classList.remove("is-waiting");
    if (q.chased && window.APRISM_MAP_CHASE) {
      window.APRISM_MAP_CHASE(false);
      q.chased = false;
    }
  }
  function toWait(q) {
    q.st = "wait";
    q.waitAt = Date.now();
    q.waitSec = null;
    q.el.setAttribute("data-st", "wait");
    q.el.classList.add("is-waiting");
    if (q.chased && window.APRISM_MAP_CHASE) {
      window.APRISM_MAP_CHASE(false);
      q.chased = false;
    }
    if (q.onMap && q.kind === "battery") {
      charge(q);
    }
    labSync();
  }
  var BAT_FROM = 46, BAT_STEP = 400, chargeTimer = null;
  function batEl() {
    return document.querySelector(".robot-strip .is-active .ds-battery, .robot-card .ds-battery, .ds-battery");
  }
  function setBat(v, chg) {
    var bt = batEl();
    if (!bt) {
      return;
    }
    if (window.ds && window.ds.batteryCls) {
      bt.className = window.ds.batteryCls(v, chg);
    }
    var f = bt.querySelector(".battery-fill");
    if (f) {
      f.style.width = v + "%";
    }
    setTxt(bt.querySelector(".num"), v + "%");
    var bolt = bt.querySelector(".battery-bolt");
    if (chg && !bolt && f) {
      bolt = document.createElement("span");
      bolt.className = "i battery-bolt";
      bolt.style.setProperty("--i", "var(--ic-bolt)");
      bolt.setAttribute("aria-hidden", "true");
      f.parentNode.appendChild(bolt);
    }
    if (!chg && bolt) {
      bolt.parentNode.removeChild(bolt);
    }
  }
  function stopCharge() {
    if (chargeTimer) {
      clearInterval(chargeTimer);
      chargeTimer = null;
    }
  }
  function charge(q) {
    stopCharge();
    var RS = window.APRISM_RSIM;
    if (RS && RS.dockTrip && !q.docked) {
      q.docked = true;
      RS.dockTrip(function() {
        if (q.st === "wait") {
          charge(q);
        }
      });
      return;
    }
    var goal = q.k && q.k.goal || 60, bt = batEl();
    q.bat = bt ? parseInt(bt.textContent, 10) || BAT_FROM : BAT_FROM;
    setBat(q.bat, true);
    chargeTimer = setInterval(function() {
      if (q.st !== "wait") {
        stopCharge();
        return;
      }
      q.bat = Math.min(goal, q.bat + 1);
      setBat(q.bat, true);
      if (q.bat >= goal) {
        stopCharge();
        clear();
      }
    }, BAT_STEP);
  }
  var RR_NAME = {
    estop: "긴급정지",
    lost: "통신 끊김",
    done: "미션 완료",
    return: "자동복귀",
    pause: "일시정지"
  };
  function sitNow() {
    var it = document.querySelector("[data-timeline] .timeline-item[data-waypoint].is-running") || document.querySelector('[data-timeline] .timeline-item[data-waypoint][data-wp-state="current"]'), wp = it ? it.getAttribute("data-waypoint") : "";
    var b = document.querySelector("[data-map-bot]");
    return {
      wp: wp,
      n: parseInt(wp.replace(/\D+/g, ""), 10) || "",
      rr: b ? b.getAttribute("data-rr") || "" : ""
    };
  }
  function close(q) {
    q.st = "gone";
    if (q.el.parentNode) {
      q.el.parentNode.removeChild(q.el);
    }
    qs = qs.filter(function(o) {
      return o !== q;
    });
    labSync();
  }
  function clear() {
    qs.filter(function(q) {
      return q.onMap && q.st === "wait";
    }).forEach(function(q) {
      var goal = q.k && q.k.goal || 60;
      if (q.kind === "battery") {
        stopCharge();
        setBat(goal, false);
      }
      record(q, "충전 " + goal + "% 도달, " + (q.docked ? "멈췄던 지점으로 다시 이동" : "다시 이동"), false);
      var RS = window.APRISM_RSIM;
      if (q.docked && RS && RS.trip && RS.trip()) {
        RS.dockBack();
      } else {
        simMode("run");
        simGo();
      }
      close(q);
    });
  }
  function record(q, result, auto) {
    log.unshift({
      t: new Date,
      robot: q.robot,
      what: KIND[q.kind].what,
      wp: wpName((q.k || KIND[q.kind]).wp),
      result: result,
      auto: auto
    });
    drawLog();
  }
  function tick() {
    var now = Date.now(), pend = [];
    qs.slice().forEach(function(q) {
      if (q.st === "ask") {
        if (q !== front()) {
          q.t0 = now;
          return;
        }
        var left = SEC - (now - q.t0) / 1000;
        if (left <= 0) {
          var d = (q.k || KIND[q.kind]).def;
          q.auto = d;
          act(q, d, UNDO);
          record(q, "응답 없음, 기본값(" + oname(q.kind, d) + ") 진행", true);
          if (d === "wait") {
            toWait(q);
          } else {
            q.reply = rtext(q, d);
            q.sub = "응답 없음, 기본값 적용";
            done(q, resHTML(q), UNDO, true);
          }
          return;
        }
        pend.push(left);
        setTxt(q.el.querySelector("[data-left]"), Math.ceil(left));
        setTxt(q.el.querySelector("[data-vleft]"), Math.ceil(left) + "초");
        q.el.style.setProperty("--ask-p", (left / SEC).toFixed(3));
      } else if (q.st === "auto" || q.st === "done") {
        var rest = q.doneSec - (now - q.doneAt) / 1000;
        if (rest <= 0) {
          close(q);
          return;
        }
        q.el.querySelector(".ask-done-bar").style.setProperty("--ask-p", (rest / q.doneSec).toFixed(3));
      } else if (q.st === "change") {
        if (q !== front()) {
          q.cAt = now;
          return;
        }
        var cl = SEC - (now - q.cAt) / 1000, sn = q.onMap ? sitNow() : null, why = "";
        if (sn && q.cCtx && sn.wp && q.cCtx.wp && sn.wp !== q.cCtx.wp) {
          why = "로봇이 " + sn.n + "번 지점으로 이동해 선택 닫힘";
        } else if (sn && q.cCtx && sn.rr !== q.cCtx.rr && /^(estop|lost|done|return|pause)$/.test(sn.rr)) {
          why = "로봇이 " + (RR_NAME[sn.rr] || "다른 상태") + "(으)로 바뀌어 선택 닫힘";
        } else if (cl <= 0) {
          why = "선택 시간 지남, 기본값(" + oname(q.kind, q.auto) + ") 유지";
        }
        if (why) {
          record(q, why, true);
          q.reply = why;
          q.sub = "";
          done(q, why, 4);
          return;
        }
        pend.push(cl);
        setTxt(q.el.querySelector("[data-left]"), Math.ceil(cl));
        setTxt(q.el.querySelector("[data-vleft]"), Math.ceil(cl) + "초");
        q.el.style.setProperty("--ask-p", (cl / SEC).toFixed(3));
      } else if (q.st === "wait") {
        if (q.waitSec == null) {
          return;
        }
        var w = q.waitSec - (now - q.waitAt) / 1000;
        if (w <= 0) {
          record(q, "대기 " + (q.waitSec >= 60 ? q.waitSec / 60 + "분" : q.waitSec + "초") + " 지남, 다시 질문", true);
          var k = q.kind, on = q.onMap;
          close(q);
          var nq = ask(k, "r02", on);
          var b = nq.el.querySelector(".ask-say");
          setTxt(b, KIND[k].what + ", 아직 그대로");
          return;
        }
        setTxt(q.el.querySelector("[data-wait]"), mmss(w));
      }
    });
    if (pill) {
      var n = qs.filter(function(q) {
        return q.st === "ask" || q.st === "change";
      }).length;
      pill.classList.toggle("is-on", n > 0);
      if (n) {
        var m = Math.min.apply(null, pend.filter(function(v) {
          return v > 0;
        }).concat([ SEC ]));
        setTxt(pill.querySelector("span"), "로봇 판단 요청 " + n + "건, " + Math.ceil(m) + "초 남음");
      }
    }
    labSync();
  }
  var V72 = !!(document.body && document.body.classList.contains("ver-7-2"));
  var at = (/[?&]at=(pop|panel|bottom|talk|top)/.exec(location.search) || [ 0, V72 ? "top" : "talk" ])[1];
  if (at === "panel") {
    at = "pop";
  }
  document.documentElement.setAttribute("data-ask-at", at);
  var slots = {};
  function slotFor(m) {
    if (slots[m]) {
      return slots[m];
    }
    if (!host) {
      return null;
    }
    var el = document.createElement("div");
    el.className = "ask-slot is-" + m;
    el.innerHTML = '<p class="ask-next"></p>';
    host.appendChild(el);
    return slots[m] = el;
  }
  function place() {
    if (!botBox) {
      botBox = document.querySelector("[data-map-bot]");
      host = botBox && botBox.parentNode;
    }
    if (!host) {
      return;
    }
    skipDraw();
    if (at === "talk") {
      talkDraw();
      tagDraw();
      return;
    }
    var slot = slotFor(at);
    if (!slot) {
      return;
    }
    var q = front(), show = q && q.st !== "wait" && !(at === "pop" && q.closed) ? q : null;
    if (show && show.el.parentNode !== slot) {
      slot.insertBefore(show.el, slot.firstChild);
    }
    var LIFT = V72 && at === "top" && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (show && show.el._lv) {
      show.el._lv = 0;
      show.el.classList.remove("is-leave");
    }
    Array.prototype.forEach.call(slot.querySelectorAll(".ask"), function(e) {
      if (show && e === show.el) {
        return;
      }
      if (!LIFT) {
        slot.removeChild(e);
        return;
      }
      if (e._lv) {
        return;
      }
      var tk = e._lv = Date.now();
      e.classList.add("is-leave");
      var ms = parseFloat(getComputedStyle(document.body).getPropertyValue("--ds-motion-exit")) || 300;
      setTimeout(function() {
        if (e._lv !== tk) {
          return;
        }
        e._lv = 0;
        e.classList.remove("is-leave");
        if (e.parentNode === slot) {
          slot.removeChild(e);
        }
        slot.hidden = !slot.querySelector(".ask");
      }, ms);
    });
    slot.hidden = !show && !slot.querySelector(".ask.is-leave");
    if (at === "bottom" && !LAB) {
      var rsb = document.querySelector(".rsim"), off = "", sx = "";
      if (rsb && !rsb.classList.contains("is-folded")) {
        var rr = rsb.getBoundingClientRect(), hr = host.getBoundingClientRect(), cw = slot.offsetWidth || 600, cl = hr.left + hr.width / 2 - cw / 2;
        if (rr.left < cl + cw && rr.right > cl) {
          var nl = rr.left - 12 - cw;
          if (nl >= hr.left + 8) {
            sx = Math.round(nl - hr.left + cw / 2) + "px";
          } else {
            off = Math.max(16, Math.round(hr.bottom - rr.top + 8)) + "px";
          }
        }
      }
      if (slot.style.left !== sx) {
        slot.style.left = sx;
      }
      if (slot.style.bottom !== off) {
        slot.style.bottom = off;
      }
    }
    var nx = qs.filter(function(o) {
      return o !== show && (o.st === "ask" || o.st === "change");
    }).length;
    setTxt(slot.querySelector(".ask-next"), nx ? "다음 질문 " + nx : "");
    if (show && at === "pop") {
      var onBot = show.onMap && botBox && !botBox.hidden && botBox.style.visibility !== "hidden";
      var hw = host.clientWidth, hh = host.clientHeight, w = slot.offsetWidth || 312, h = slot.offsetHeight, x, top;
      var rsb = document.querySelector(".rsim"), floor = hh - 8;
      if (rsb && !LAB && !rsb.classList.contains("is-folded")) {
        floor = Math.min(hh, rsb.getBoundingClientRect().top - host.getBoundingClientRect().top) - 8;
      }
      var ceil = 8;
      if (LAB && lab) {
        ceil = Math.max(8, Math.round(lab.getBoundingClientRect().bottom - host.getBoundingClientRect().top + 8));
      }
      var bs = onBot ? botBox.style : null, bx = bs ? parseFloat(bs.getPropertyValue("--x")) : NaN, by = bs ? parseFloat(bs.getPropertyValue("--y")) : NaN;
      if (isNaN(bx) || isNaN(by)) {
        x = hw / 2 - w / 2;
        top = Math.max(16, ceil);
        show.side = "";
      } else {
        var bz = parseFloat(bs.getPropertyValue("--bot-zoom")) || 1, rx = parseFloat(bs.getPropertyValue("--bot-rx")) || 0, ry = parseFloat(bs.getPropertyValue("--bot-ry")) || 0, G = 12;
        var ex = {
          l: bx - Math.max(rx, 30 * bz),
          r: bx + Math.max(rx, 30 * bz),
          t: Math.min(by - ry, by - 64 * bz),
          b: by + Math.max(ry, 16 * bz)
        };
        var cx = function(v) {
          return Math.max(8, Math.min(hw - 8 - w, v));
        }, cy = function(v) {
          return Math.max(ceil, Math.min(floor - h, v));
        };
        var C = {
          up: {
            d: [ 0, -1 ],
            x: cx(bx - w / 2),
            y: ex.t - G - h
          },
          right: {
            d: [ 1, 0 ],
            x: ex.r + G,
            y: cy(by - h / 2)
          },
          left: {
            d: [ -1, 0 ],
            x: ex.l - G - w,
            y: cy(by - h / 2)
          },
          down: {
            d: [ 0, 1 ],
            x: cx(bx - w / 2),
            y: ex.b + G
          }
        };
        var fits = function(k) {
          var c = C[k];
          return c.x >= 8 && c.x + w <= hw - 8 && c.y >= ceil && c.y + h <= floor;
        };
        var ang = parseFloat(bs.getPropertyValue("--bot-ang")), order = [ "up", "right", "left", "down" ];
        if (!isNaN(ang)) {
          var hx = Math.cos(ang * Math.PI / 180), hy = Math.sin(ang * Math.PI / 180);
          order = order.filter(function(k) {
            return C[k].d[0] * hx + C[k].d[1] * hy <= 0.5;
          }).concat(order.filter(function(k) {
            return C[k].d[0] * hx + C[k].d[1] * hy > 0.5;
          }));
        }
        var side = show.side && C[show.side] && fits(show.side) ? show.side : order.filter(fits)[0];
        if (!side && !show.panned && window.APRISM_MAP_CENTER_BOT) {
          show.panned = true;
          window.APRISM_MAP_CENTER_BOT();
        }
        if (!side) {
          var best = null, bestA = Infinity;
          order.forEach(function(k) {
            var c = C[k], px = cx(c.x), py = cy(c.y);
            var a = Math.max(0, Math.min(px + w, ex.r) - Math.max(px, ex.l)) * Math.max(0, Math.min(py + h, ex.b) - Math.max(py, ex.t));
            if (a < bestA) {
              bestA = a;
              best = k;
            }
          });
          side = best;
          C[side].x = cx(C[side].x);
          C[side].y = cy(C[side].y);
        }
        show.side = side;
        x = C[side].x;
        top = C[side].y;
        if (slot.getAttribute("data-side") !== side) {
          slot.setAttribute("data-side", side);
        }
      }
      x += w / 2;
      var ox = isNaN(bx) ? w / 2 : bx - x + w / 2, oy = isNaN(by) ? 0 : by - (parseFloat(bs.getPropertyValue("--bot-head")) || 30) / 2 - top;
      slot.style.setProperty("--ox", Math.round(ox) + "px");
      slot.style.setProperty("--oy", Math.round(oy) + "px");
      var sx = Math.round(x) + "px", sy = Math.round(top) + "px";
      if (slot.style.getPropertyValue("--x") !== sx) {
        slot.style.setProperty("--x", sx);
      }
      if (slot.style.getPropertyValue("--y") !== sy) {
        slot.style.setProperty("--y", sy);
      }
    }
    tagDraw();
  }
  function tagDraw() {
    var mq = qs.filter(function(q) {
      return q.onMap;
    })[0];
    var botOn = botBox && !botBox.hidden && botBox.style.visibility !== "hidden";
    if (!botBox) {
      return;
    }
    var waiting = !!(mq && mq.st === "wait"), askNow = !!(mq && mq.st === "ask");
    if (waiting || askNow) {
      if (!botBox.hasAttribute("data-ask-wait")) {
        botBox.setAttribute("data-ask-wait", "");
      }
    } else if (botBox.hasAttribute("data-ask-wait")) {
      botBox.removeAttribute("data-ask-wait");
    }
    var asking = !!(mq && botOn && (mq.st === "ask" || mq.st === "change")) && !(at === "pop" && front() === mq && !mq.closed);
    prismDraw(asking ? "ask" : waiting ? "wait" : botOn && botBox.getAttribute("data-rr") === "pause" ? "pause" : "", asking ? mq : null);
    if (prism) {
      if (prism.hasAttribute("data-bob") !== asking) {
        prism.toggleAttribute("data-bob", asking);
      }
    }
    var ban = document.querySelector(".rr-banner.is-pause"), b = ban && ban.querySelector(".rr-state b");
    if (ban) {
      ban.classList.toggle("is-ask-wait", waiting || askNow);
    }
    if (b) {
      setTxt(b, askNow ? "관제사 응답 기다리는 중" : waiting ? rtext(mq, "wait") : "일시정지");
    }
  }
  var PRISM = '<svg viewBox="0 0 18.0234 14.1689" aria-hidden="true"><defs><linearGradient id="askGlassR" x1="0" y1="0" x2="1" y2="1"><stop class="ge-a" offset="0" stop-color="#fff" stop-opacity=".8"/><stop class="ge-b" offset=".5" stop-color="#fff" stop-opacity=".08"/><stop class="ge-c" offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>' + '<clipPath id="askGlassC"><path d="M1.500 0.000 L16.523 0.000 Q18.023 0.000 17.218 1.266 L9.817 12.903 Q9.012 14.169 8.207 12.903 L0.805 1.266 Q0.000 0.000 1.500 0.000 Z"/></clipPath><filter id="askPmSh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation=".6" flood-color="#000" flood-opacity=".25"/></filter></defs>' + '<path class="pr-bg" d="M1.500 0.000 L16.523 0.000 Q18.023 0.000 17.218 1.266 L9.817 12.903 Q9.012 14.169 8.207 12.903 L0.805 1.266 Q0.000 0.000 1.500 0.000 Z"/><path class="pr-edge" clip-path="url(#askGlassC)" d="M1.500 0.000 L16.523 0.000 Q18.023 0.000 17.218 1.266 L9.817 12.903 Q9.012 14.169 8.207 12.903 L0.805 1.266 Q0.000 0.000 1.500 0.000 Z"/><g filter="url(#askPmSh)"><path class="pm" fill-rule="evenodd" d="M1.500 0.000 L16.523 0.000 Q18.023 0.000 17.218 1.266 L9.817 12.903 Q9.012 14.169 8.207 12.903 L0.805 1.266 Q0.000 0.000 1.500 0.000 Z M4.542 2.066 L13.480 2.066 Q14.038 2.066 13.739 2.537 L9.311 9.499 Q9.012 9.970 8.713 9.499 L4.283 2.537 Q3.984 2.066 4.542 2.066 Z"/>';
  var RUN_D = "M9.0117 1.0332 L16.0308 1.0332 L9.0117 12.0693 L1.9922 1.0332 Z";
  var MASK_RUN = '<defs><mask id="askMkRun" maskUnits="userSpaceOnUse" x="-2" y="-2" width="22.03" height="18.17"><path fill="none" stroke="#4d4d4d" stroke-width="4" stroke-linejoin="miter" d="' + RUN_D + '"/><path class="pr-run" pathLength="100" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="miter" d="' + RUN_D + '"/></mask></defs>';
  function prismDraw(st, q) {
    if (!botBox) {
      return;
    }
    if (!prism) {
      prism = document.createElement("span");
      prism.className = "ask-prism";
      prism.addEventListener("click", function(e) {
        if (prism.getAttribute("data-st") === "ask") {
          reopen(e);
        }
      });
    }
    if (prism.parentNode !== botBox) {
      botBox.appendChild(prism);
    }
    var key = st + ":" + (q ? q.id + q.st : "");
    if (key !== prismKey) {
      prismKey = key;
      prism.setAttribute("data-v", "a");
      prism.setAttribute("data-st", st);
      var svg = st ? PRISM + "</g></svg>" : "";
      if (st === "wait") {
        svg = svg.replace('<path class="pm"', MASK_RUN + '<path class="pm" mask="url(#askMkRun)"');
      }
      prism.innerHTML = svg;
      if (st === "ask" && q && q.id !== prismPopId) {
        prismPopId = q.id;
        var ps = prism.querySelector("svg");
        if (ps) {
          ps.classList.add("is-pop");
        }
      }
    }
    if (prism.hidden === !!st) {
      prism.hidden = !st;
    }
  }
  function reopen(e) {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    var mq = qs.filter(function(q) {
      return q.onMap && (q.st === "ask" || q.st === "change");
    })[0];
    if (!mq) {
      return;
    }
    mq.closed = false;
    mq.front = Date.now();
    place();
  }
  setInterval(function() {
    if (!botBox) {
      botBox = document.querySelector("[data-map-bot]");
      host = botBox && botBox.parentNode;
    }
    tagDraw();
  }, 200);
  function setAt(m) {
    at = m;
    document.documentElement.setAttribute("data-ask-at", m);
    Object.keys(slots).forEach(function(k) {
      slots[k].hidden = k !== m;
    });
    if (talk) {
      talk.hidden = m !== "talk";
    }
    place();
  }
  var talk = null, talkKey = "", talkId = null;
  function front() {
    return qs.filter(function(q) {
      return q.st !== "gone" && !(q.st === "wait");
    }).sort(function(a, b) {
      return (b.front || 0) - (a.front || 0) || a.t0 - b.t0;
    })[0] || null;
  }
  function talkDraw() {
    if (!host) {
      return;
    }
    if (!talk) {
      talk = document.createElement("div");
      talk.className = "talk";
      talk.innerHTML = '<div class="talk-blur" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="talk-row"></div><p class="talk-next"></p>';
      host.insertBefore(talk, host.firstChild);
      talk.addEventListener("click", function(e) {
        var c = e.target.closest("[data-front]");
        if (c) {
          var t = qs.filter(function(q) {
            return q.id === +c.getAttribute("data-front");
          })[0];
          if (t) {
            t.front = Date.now();
          }
          return;
        }
        var ph = e.target.closest(".talk-photo");
        if (ph) {
          ph.classList.toggle("is-big");
          return;
        }
        var b = e.target.closest("[data-ask]"), q = front();
        if (b && q) {
          press(q, b.getAttribute("data-ask"));
        }
      });
    }
    talk.hidden = false;
    var q = front();
    var nx = qs.filter(function(o) {
      return o !== q && (o.st === "ask" || o.st === "change");
    }).length;
    setTxt(talk.querySelector(".talk-next"), nx ? "다음 질문 " + nx : "");
    var row = talk.querySelector(".talk-row");
    var key = q ? q.id + ":" + q.st : "";
    if (key !== talkKey) {
      talkKey = key;
      row.innerHTML = q ? talkHTML(q) : "";
      talk.classList.toggle("is-empty", !q);
      if (q && q.id !== talkId) {
        row.classList.remove("is-enter");
        void row.offsetWidth;
        row.classList.add("is-enter");
      }
      talkId = q ? q.id : null;
    }
    if (!q) {
      return;
    }
    var left = Math.max(0, SEC - (Date.now() - (q.st === "change" ? q.cAt : q.t0)) / 1000);
    talk.querySelectorAll("[data-vleft]").forEach(function(e) {
      setTxt(e, Math.ceil(left) + "초");
    });
    if (q.st === "ask" || q.st === "change") {
      row.style.setProperty("--ask-p", (left / SEC).toFixed(3));
    }
    if (q.st === "auto") {
      talk.querySelectorAll("[data-dleft]").forEach(function(e) {
        setTxt(e, Math.max(0, Math.ceil(q.doneSec - (Date.now() - q.doneAt) / 1000)) + "초");
      });
    }
    if (q.st === "auto" || q.st === "done") {
      row.style.setProperty("--ask-p", Math.max(0, (q.doneSec - (Date.now() - q.doneAt) / 1000) / q.doneSec).toFixed(3));
    }
  }
  function talkHTML(q) {
    var k = q.k || KIND[q.kind], st = q.st;
    var who = "";
    if (st !== "ask" && st !== "change" && q.onMap) {
      who = "";
    }
    var body = st === "ask" || st === "change" ? '<p class="talk-say is-q">' + k.say.join("<br>") + "</p>" : '<p class="talk-say">' + (q.reply || "") + "</p>";
    var acts = "";
    if (st === "ask" || st === "change") {
      acts = '<ol class="talk-acts" aria-label="로봇에게 보낼 응답">' + k.opts.map(function(o) {
        var d = (st === "ask" || st === "change") && o.id === k.def;
        return '<li><button type="button" data-ask="' + o.id + '"' + (d ? ' class="is-default"' : "") + "><b>" + o.name + (d ? '<span class="talk-check" aria-label="기본값"></span>' : "") + "</b>" + (d ? '<span class="talk-v"><em data-vleft></em></span><i></i>' : "<span></span>") + "</button></li>";
      }).join("") + "</ol>";
    } else if (st === "auto") {
      acts = '<button type="button" class="btn btn-secondary is-xs talk-again" data-ask="change">다른 선택하기</button>';
    }
    return '<div class="talk-main">' + who + body + (st === "ask" && q.onMap ? '<button type="button" class="talk-link" data-ask="chase">로봇 시점으로 보기</button>' : "") + "</div>" + (st === "ask" || st === "change" ? '<button type="button" class="talk-photo" style="background-image:url(' + PHOTO + ')" aria-label="로봇 카메라 사진 크게 보기"><span>로봇 카메라</span></button>' : "") + acts;
  }
  setInterval(skipDraw, 500);
  (function loop() {
    if (qs.length || botBox && botBox.hasAttribute("data-ask-wait") || talk && !talk.classList.contains("is-empty")) {
      place();
    }
    requestAnimationFrame(loop);
  })();
  setInterval(function() {
    if (qs.length) {
      tick();
    }
  }, 250);
  function drawLog() {
    if (!logBox) {
      return;
    }
    var ol = logBox.querySelector("ol");
    ol.innerHTML = log.map(function(r) {
      return "<li><time>" + clock(r.t) + "</time><div><b>" + r.robot + "</b> " + r.wp + " " + r.what + "<br>" + (r.auto ? "<em>" + r.result + "</em>" : r.result) + "</div></li>";
    }).join("");
    logBox.querySelector("p").hidden = log.length > 0;
    labSync();
  }
  function labSync() {
    if (!lab) {
      return;
    }
    lab.querySelector('[data-lab="clear"]').hidden = !qs.some(function(q) {
      return q.onMap && q.st === "wait";
    });
    setTxt(lab.querySelector('[data-lab="log"]'), "조치 이력 " + log.length);
  }
  var LAB = /lab-robot-ask/.test(location.pathname);
  if (LAB) {
    document.documentElement.setAttribute("data-ask-lab", "");
  }
  function setLite(on) {
    try {
      sessionStorage.setItem("aprism-lite-force", on ? "1" : "0");
      if (!on) {
        localStorage.removeItem("aprism-lite-auto");
      }
    } catch (e) {
      return;
    }
    var qs2 = location.search.slice(1).split("&").filter(function(p) {
      return p && !/^lite(=|$)/.test(p);
    }).join("&");
    history.replaceState(history.state, "", location.pathname + (qs2 ? "?" + qs2 : "") + location.hash);
    location.reload();
  }
  window.addEventListener("aprism:lite", function() {
    var b = lab && lab.querySelector('[data-lab="lite"]');
    if (b) {
      b.setAttribute("aria-pressed", "true");
    }
  });
  function build() {
    var rs = LAB ? null : document.querySelector(".rsim");
    if (!LAB && !rs) {
      setTimeout(build, 300);
      return;
    }
    lab = document.createElement("div");
    lab.className = LAB ? "ask-lab" : "rsim-ask";
    lab.setAttribute("role", "group");
    lab.setAttribute("aria-label", LAB ? "질의 응답 실험" : "로봇 질문 시뮬레이션");
    lab.innerHTML = (LAB ? '<span>지도 로봇 질문</span>' : "<span>로봇 질문</span>") + Object.keys(KIND).map(function(k) {
      return '<button type="button" data-kind="' + k + '">' + KIND[k].what + "</button>";
    }).join("") + '<span class="ask-lab-gap"></span>' + '<button type="button" data-lab="clear" hidden>충전 60% 도달</button>' + '<span class="ask-lab-gap"></span><span>카드 자리</span><button type="button" data-at="talk">상단 중앙</button><button type="button" data-at="bottom">중앙 하단</button><button type="button" data-at="pop">팝오버</button>' + '<span class="ask-lab-gap"></span><button type="button" data-lab="sound" aria-pressed="false">소리</button><button type="button" data-lab="log">조치 이력 0</button>';
    if (!LAB) {
      var K = Object.keys(KIND).map(function(k) {
        return '<button type="button" data-kind="' + k + '">' + KIND[k].what + "</button>";
      }).join("");
      lab.className = "rsim-rows";
      lab.innerHTML = '<div class="rsim-row" data-row="state"><span class="rsim-lbl">로봇 상태</span></div>' + '<div class="rsim-row" data-row="sim"><span class="rsim-lbl">알림</span></div>' + '<div class="rsim-row"><span class="rsim-lbl">로봇 질문</span><span class="rsim-grp">' + K + '<button type="button" data-lab="clear" hidden>충전 60% 도달</button></span>' + '<span class="rsim-grp is-end"><button type="button" data-lab="sound" aria-pressed="false">소리</button><button type="button" data-lab="log">조치 이력 0</button></span></div>' + (V72 ? '<div class="rsim-row"><span class="rsim-lbl">화면</span><span class="rsim-grp"><button type="button" data-lab="lite" aria-pressed="' + !!window.APRISM_LITE + '" title="누르면 화면을 다시 불러옴">가벼운 모드</button></span></div>' : '') + (V72 ? '' : '<div class="rsim-row"><span class="rsim-lbl">질문 표시</span><span class="rsim-grp"><span class="rsim-sub">카드 자리</span><button type="button" data-at="talk">상단 중앙</button><button type="button" data-at="bottom">중앙 하단</button><button type="button" data-at="pop">팝오버</button></span></div>');
      var chips = rs.querySelector(".rsim-chips"), simRow = lab.querySelector('[data-row="sim"]');
      Array.prototype.forEach.call(chips.querySelectorAll(".rsim-dsim"), function(g) {
        simRow.appendChild(g);
      });
      lab.querySelector('[data-row="state"]').appendChild(chips);
      rs.insertBefore(lab, rs.querySelector(".rsim-bar"));
      rs.classList.add("has-rows");
      var fb = rs.querySelector(".rsim-fold");
      if (fb && !rs.querySelector(".rsim-fold-lbl")) {
        var fl = document.createElement("button");
        fl.type = "button";
        fl.className = "rsim-fold-lbl";
        fl.textContent = "로봇 상태 설정";
        fl.addEventListener("click", function() {
          fb.click();
        });
        rs.insertBefore(fl, fb);
      }
    }
    if (LAB) {
      document.body.appendChild(lab);
    }
    lab.querySelectorAll("[data-at]").forEach(function(x) {
      x.setAttribute("aria-pressed", String(x.dataset.at === at));
    });
    var others = [ "r02", "r07", "r09" ], oi = 0, kinds = [ "shot", "reach", "battery" ];
    lab.addEventListener("click", function(e) {
      var b = e.target.closest("button");
      if (!b) {
        return;
      }
      if (b.dataset.kind === "shot") {
        simGo();
        atPoint(function() {
          ask("shot", null, true);
        });
        return;
      }
      if (b.dataset.kind) {
        simGo();
        setTimeout(function() {
          ask(b.dataset.kind, null, true);
        }, 600);
        return;
      }
      if (b.dataset.at) {
        setAt(b.dataset.at);
        lab.querySelectorAll("[data-at]").forEach(function(x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        return;
      }
      var l = b.dataset.lab;
      if (l === "other") {
        ask(kinds[oi % 3], others[oi % 3], false);
        oi += 1;
      } else if (l === "clear") {
        clear();
      } else if (l === "lite") {
        setLite(!window.APRISM_LITE);
      } else if (l === "sound") {
        soundOn = !soundOn;
        b.setAttribute("aria-pressed", String(soundOn));
      } else if (l === "log") {
        logBox.hidden = !logBox.hidden;
      }
    });
    logBox = document.createElement("section");
    logBox.className = "ask-log";
    logBox.hidden = true;
    logBox.innerHTML = "<h2>조치 이력 (" + (LAB ? "실험실" : "시연") + " 기록)</h2><p>아직 기록 없음</p><ol></ol>";
    document.body.appendChild(logBox);
    window.APRISM_ASK = {
      ask: ask,
      list: function() {
        return qs;
      },
      log: log,
      KIND: KIND
    };
    window.APRISM_PAUSE_NOTE = function() {
      var cq = qs.filter(function(q) {
        return q.onMap && q.st === "wait" && q.kind === "battery" && q.bat != null;
      })[0];
      if (cq) {
        return "배터리 " + cq.bat + "% 충전 중, " + (cq.k && cq.k.goal || 60) + "%가 되면 다시 이동";
      }
      var mq = qs.filter(function(q) {
        return q.onMap && q.st === "ask";
      })[0];
      if (!mq) {
        return null;
      }
      var left = Math.max(0, Math.ceil(SEC - (Date.now() - mq.t0) / 1000)), d = (mq.k || KIND[mq.kind]).def;
      return "응답 없으면 " + left + "초 뒤 " + oname(mq.kind, d);
    };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", build);
  } else {
    build();
  }
})();
