/*
 * [12/02] 로봇 질의 응답 실험실 — lab-robot-ask-v7.html(tools/build-lab-robot-ask.py)만 싣는다. 운영 화면 아님
 *   12월 INX 할 일 "로봇 질의 응답 UI 설계(대기 / 스킵 / 도킹, 30초 타임아웃)"의 흐름 시험. 참고 = 테슬라 FSD 도착 카드
 *   흐름: 로봇이 스스로 못 정하는 상황 → 그 자리에 멈춤 → 소리 + 질문 카드(어디, 무엇, 왜, 사진, 기본값 먼저 알림)
 *         → 관제사가 고름 또는 30초 무응답이면 기본값 → 조치 이력(관제사 선택 / 응답 없음, 기본값 진행)
 *   12/02 디자이너와 정한 추천안
 *     - 30초는 질문이 생긴 순간부터 셈, 상태 줄 가운데에 남은 초(.ask-pill)
 *     - 기본값(가안, 에이프로 로봇 상태 목록 오면 확정): 통로 막힘, 측정 실패 = 스킵 / 배터리 부족 = 도킹 / 계단 위험 = 대기
 *     - [대기]: 상황이 풀리면 스스로 다시 감, 2분 지나도 그대로면 다시 질문
 *     - 확인 창 없음(도킹도 다시 시작할 수 있어 한 번 누름)
 *     - [12/02 오후] 기본 = 대화형(.talk): 상자 없이 요소만(이름, 남은 초, 로봇 1인칭 말, 사진, 세로 선택지), 지도 중앙 하단. 로봇 말투는 시험(규칙은 시험 뒤)
 *     - 카드 자리는 지도 중앙 하단과 오른쪽 패널을 비교(12/02, 로봇 옆 카드는 지도를 가려 뺌), 지도 로봇 위엔 꼬리표만. 여럿이면 먼저 생긴 질문이 앞, 나머지는 작게
 *     - 로봇 시점으로 저절로 바꾸지 않음 — 카드 안 [로봇 시점으로 보기]
 *     - 기본값 진행 뒤 10초 동안 [다른 선택]
 *   지도와 이어지는 곳: .map-bot 의 --x, --y(로봇 화면 자리), .rsim-play(멈춤, 재생), [data-m=return](자동복귀), window.APRISM_MAP_CHASE(트윈 구역 로봇 시점)
 */
(function () {
  "use strict";
  var SEC = 30, UNDO = 10, AGAIN = { long: 120, short: 10 };
  var againKey = "long";
  var ACT = {
    wait: { name: "대기", desc: "그 자리에서 기다림, 풀리면 다시 이동, 2분 지나면 다시 질문" },
    skip: { name: "스킵", desc: "이 지점 건너뛰고 다음 지점으로 이동" },
    dock: { name: "도킹", desc: "미션 멈추고 도킹 스테이션으로 복귀" }
  };
  var KIND = {
    block: { what: "통로 막힘", why: "앞 1.2m 물체, 우회 길 없음", wp: 8, def: "skip",
      say: ["WP 08 앞 통로가 막혀서 멈췄어요.", "1.2m 앞에 물체가 있고, 돌아갈 길이 없어요."], skip: "이 지점은 건너뛰고 WP 09로 갈게요" },
    measure: { what: "측정 실패", why: "계기판 빛 반사, 3번 읽기 실패", wp: 5, def: "skip",
      say: ["WP 05 계기판을 못 읽었어요.", "빛이 반사돼서 세 번 다 실패했어요."], skip: "이 지점은 건너뛰고 WP 06으로 갈게요" },
    battery: { what: "배터리 부족", why: "남은 지점까지 배터리 모자람(도착 예상 12%)", wp: 11, def: "dock",
      say: ["배터리가 모자랄 것 같아요.", "남은 지점을 다 돌면 12%만 남아요."], skip: "이 지점은 건너뛰고 WP 12로 갈게요" },
    stairs: { what: "계단 진입 실패", why: "계단 입구 바닥 젖음, 미끄럼 위험", wp: 3, def: "wait",
      say: ["계단 앞에서 멈췄어요.", "입구가 젖어 있어서 미끄러질 수 있어요."], skip: "계단은 건너뛰고 WP 04로 갈게요" },
    // [12/02 신호 점검 B1] 다른 미션 긴급정지 — 관제사가 할 일(현장 복구)이 있어 응답 자리로. 시간 제한, 기본값 없음
    estop: { what: "긴급정지", why: "현장 복구 필요", wp: 4, def: null,
      say: ["긴급정지로 멈췄어요.", "현장에서 복구해 주셔야 다시 움직일 수 있어요."] }
  };
  /* [12/02] 로봇 1인칭 말(디자이너: 로봇을 심즈 캐릭터처럼 인격 있게) — 실험실 시험만, 규칙(~요체 금지)은 시험 뒤 디자이너가 정함
   *   로봇 = 자기 눈앞의 일만 해요체 두 문장까지, 판단과 추천은 Delta 몫, 조치 이력은 명사형 기록 */
  function says(k, a) { return a === "wait" ? "여기서 기다릴게요" : a === "dock" ? "도킹 스테이션으로 돌아갈게요" : KIND[k].skip; }
  /* [12/02] 신호 점검(디자이너 "다 해봐도 좋을 거 같아") — 사건 하나에 신호 세 가지까지: 주의 끌기(소리 + 다른 미션이면 탭 점), 위치(지도), 할 일(하단 응답 자리 한 곳)
   *   A1 위험 빨강 한 겹: 엣지 글로우는 새 위험 순간만 한 번 / A2 Delta 첫 줄 건수 뺌(필터 칩 건수만) / A3 오른쪽 패널 상태 글은 진행 카드 한 곳
   *   B1 다른 미션 긴급정지 → 응답 자리, 통신 끊김 → 탭 점만 / B2 소리 두 가지(새 위험, 질문과 긴급정지) / C1 질문 신호: 알약, 칩 뺌, +N건
   *   ?sig=off 또는 실험 판 [신호 정리] 로 정리 전과 비교 */
  var sig = !/[?&]sig=off/.test(location.search);
  document.documentElement.setAttribute("data-sig", sig ? "on" : "off");
  var OTHER = [{ no: "M2", id: "m2", robot: "r02", place: "B3 발전기실" }, { no: "M3", id: "m3", robot: "r07", place: "B3 전기실" }, { no: "M4", id: "m4", robot: "r09", place: "B4 소방 설비실" }];
  function misName(m) { return window.APRISM_MISSION ? window.APRISM_MISSION(m.id, m.no) : m.no; }
  var PHOTO = "../assets/img/facility-photo-sample.webp";
  var ROBOT = function (id, fb) { return window.APRISM_ROBOT ? window.APRISM_ROBOT(id, fb) : fb; };
  var LABEL = function (s) { return window.APRISM_ROBOT_LABEL ? window.APRISM_ROBOT_LABEL(s) : s; };

  function setTxt(el, s) { s = s == null ? "" : String(s); if (el && el.textContent !== s) { el.textContent = s; } }
  function wpName(n) { return "WP " + (n < 10 ? "0" : "") + n; }
  function clock(d) { return [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (v) { return (v < 10 ? "0" : "") + v; }).join(":"); }
  function mmss(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }

  var qs = [], seq = 0, log = [];
  var botBox = null, host = null, pill = null, logBox = null, lab = null;
  var soundOn = true, actx = null;

  /* ---------- 지도 시뮬레이션 — 멈춤, 재생, 자동복귀 ---------- */
  function playBtn() { return document.querySelector(".rsim-play"); }
  function simStop() { var p = playBtn(); if (p && p.textContent === "멈춤") { p.click(); } }
  function simGo() { var p = playBtn(); if (p && p.textContent === "재생") { p.click(); } }
  function simMode(m) { var b = document.querySelector('.rsim-chips [data-m="' + m + '"]'); if (b && b.getAttribute("aria-pressed") !== "true") { b.click(); } }

  /* ---------- 소리 — 두 음 짧게(경보 피로를 피해 질문이 생길 때 한 번) ---------- */
  // B2 소리 두 가지 — 질문, 긴급정지 = 오르는 두 음(사인) / 새 위험 = 낮은 두 번(세모파, 정리 켰을 때만)
  function beep(kind) {
    if (!soundOn) { return; }
    var crit = kind === "crit";
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      [0, crit ? 0.22 : 0.18].forEach(function (at, i) {
        var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at;
        o.frequency.value = crit ? 440 : (i ? 880 : 660); o.type = crit ? "triangle" : "sine";
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.18);
      });
    } catch (e) { }
  }

  /* ---------- 카드 ---------- */
  function cardHTML(q) {
    var k = KIND[q.kind];
    if (!k.def) { return '<div class="ask-head"><span class="ask-robot"></span></div><div class="ask-done"><div class="ask-done-line"><span data-done></span><button type="button" data-ask="change" hidden></button></div><div class="ask-done-bar"><i></i></div></div><div class="ask-wait"><b data-wbot></b></div>'; }
    var acts = ["wait", "skip", "dock"].map(function (a) {
      var d = a === k.def;
      return '<button type="button" class="btn ' + (d ? "btn-primary is-default" : "btn-secondary") + '" data-ask="' + a + '">' + ACT[a].name + "</button>";
    }).join("");
    return '<div class="ask-head"><span class="ask-robot"></span><span class="ds-badge is-warn">판단 요청</span><span class="ask-left"><b data-left></b><small>초</small></span></div>' +
      '<div class="ask-ask">' +
      '<div class="ask-what"><b>' + k.what + '</b><span>' + wpName(k.wp) + " 앞, " + k.why + "</span></div>" +
      '<div class="ask-photo" style="background-image:url(' + PHOTO + ')"><span>로봇 카메라</span></div>' +
      '<div class="ask-def">응답이 없으면 <b><span data-left2></span>초 뒤 ' + ACT[k.def].name + "</b></div>" +
      '<div class="ask-acts" role="group" aria-label="로봇에게 보낼 응답">' + acts + "</div>" +
      '<div class="ask-hint" data-hint>' + ACT[k.def].desc + "</div>" +
      '<div class="ask-foot"><button type="button" class="btn btn-ghost" data-ask="chase">로봇 시점으로 보기</button></div>' +
      "</div>" +
      '<div class="ask-done"><div class="ask-done-line"><span data-done></span><button type="button" class="btn btn-secondary is-xs" data-ask="change">다른 선택</button></div><div class="ask-done-bar"><i></i></div></div>' +
      '<div class="ask-wait"><b data-wbot></b><span class="ds-badge is-neutral">대기 중</span><span>다시 질문까지 <b data-wait></b></span></div>';
  }

  function ask(kind, robotId, onMap, mis) {
    var q = { id: ++seq, kind: kind, t0: Date.now(), st: kind === "estop" ? "hold" : "ask", onMap: !!onMap, robot: "", mis: mis || null };
    q.robot = onMap ? mapRobotName() : LABEL(ROBOT(mis ? mis.robot : robotId, "Robot 02"));
    var el = document.createElement("section");
    el.className = "ask";
    el.setAttribute("data-st", "ask");
    el.setAttribute("role", "alertdialog");
    el.setAttribute("aria-label", q.robot + " 판단 요청, " + KIND[kind].what);
    el.innerHTML = cardHTML(q);
    setTxt(el.querySelector(".ask-robot"), q.robot);
    setTxt(el.querySelector("[data-wbot]"), q.robot);
    q.el = el;
    el.addEventListener("click", function (e) { var b = e.target.closest("[data-ask]"); if (b) { press(q, b.getAttribute("data-ask")); } });
    el.addEventListener("mouseover", function (e) { var b = e.target.closest(".ask-acts [data-ask]"); if (b) { setTxt(el.querySelector("[data-hint]"), ACT[b.getAttribute("data-ask")].desc); } });
    el.addEventListener("mouseleave", function () { if (KIND[q.kind].def) { setTxt(el.querySelector("[data-hint]"), ACT[KIND[q.kind].def].desc); } });
    if (!onMap && el.querySelector('[data-ask="chase"]')) { el.querySelector('[data-ask="chase"]').hidden = true; }
    // 지도 로봇에 이미 열린 질문이 있으면 새 질문이 그 자리를 이어받음
    if (onMap) { qs.filter(function (o) { return o.onMap && o.st !== "gone"; }).forEach(function (o) { close(o); }); simStop(); }
    qs.push(q);
    place();
    beep();
    tick();
    return q;
  }

  function mapRobotName() {
    var t = document.querySelector("[data-map-bot-title]") || document.querySelector("[data-map-bot-name]");
    var s = t && t.textContent.trim();
    return LABEL(s || ROBOT("r05", "Robot 05"));
  }

  /* 고르기 — 관제사 선택. 기본값이 이미 진행됐으면 "기본값 뒤 관제사 변경" */
  function press(q, a) {
    if (a === "chase") { if (window.APRISM_MAP_CHASE) { q.chased = true; window.APRISM_MAP_CHASE(!document.documentElement.hasAttribute("data-map-chase")); } return; }
    if (a === "change") { q.st = "change"; q.el.setAttribute("data-st", "change"); return; }
    if (a === "goto" && q.st !== "hold") { var gl = talk && talk.querySelector('[data-ask="goto"]'); setTxt(gl, q.mis.no + " 화면으로 넘어감 (실험실은 그대로)"); return; }
    if (a === "goto") { q.reply = q.mis.no + " 화면으로 넘어감(실험실은 넘어가지 않음)"; q.sys = true; done(q, q.reply, 3); return; }
    if (a === "notify") { record(q, "관제사: 현장 복구 요청", false); q.reply = "현장 담당에게 조치 요청 보냄"; q.sys = true; done(q, q.reply, 4); return; }
    var after = q.st === "change" ? q.auto : null;
    act(q, a);
    record(q, after ? "기본값(" + ACT[after].name + ") 뒤 관제사 변경: " + ACT[a].name : "관제사 선택: " + ACT[a].name, false);
    if (a === "wait") { toWait(q); return; }
    q.reply = "알겠어요, " + says(q.kind, a) + ".";
    done(q, "관제사 선택 <b>" + ACT[a].name + "</b>", 4);
  }

  /* 로봇이 하는 일 — 실험실은 지도 시뮬레이션 단추로 대신 */
  function act(q, a) {
    if (!q.onMap) { return; }
    if (a === "skip") { simMode("run"); simGo(); }
    else if (a === "dock") { simMode("return"); simGo(); }
    else { simStop(); }
  }

  function done(q, html, sec, canChange) {
    q.st = canChange ? "auto" : "done";
    q.doneAt = Date.now(); q.doneSec = sec;
    q.el.setAttribute("data-st", q.st);
    q.el.querySelector("[data-done]").innerHTML = html;
    q.el.querySelector('[data-ask="change"]').hidden = !canChange;
    q.el.classList.remove("is-waiting");
    if (q.chased && window.APRISM_MAP_CHASE) { window.APRISM_MAP_CHASE(false); q.chased = false; }
  }

  function toWait(q) {
    q.st = "wait"; q.waitAt = Date.now(); q.waitSec = AGAIN[againKey];
    q.el.setAttribute("data-st", "wait");
    q.el.classList.add("is-waiting");
    if (q.chased && window.APRISM_MAP_CHASE) { window.APRISM_MAP_CHASE(false); q.chased = false; }
    labSync();
  }

  function close(q) {
    q.st = "gone";
    if (q.el.parentNode) { q.el.parentNode.removeChild(q.el); }
    qs = qs.filter(function (o) { return o !== q; });
    labSync();
  }

  /* 대기 중인 지도 로봇의 상황이 풀림(실험실 단추) — 스스로 다시 이동 */
  function clear() {
    qs.filter(function (q) { return q.onMap && q.st === "wait"; }).forEach(function (q) {
      record(q, "상황 풀림, 다시 이동", false);
      simMode("run"); simGo();
      close(q);
    });
  }

  function record(q, result, auto) {
    log.unshift({ t: new Date(), robot: (q.mis ? q.mis.no + " " : "") + q.robot, what: KIND[q.kind].what, wp: wpName(KIND[q.kind].wp), result: result, auto: auto });
    drawLog();
  }

  /* ---------- 시간 — 질문이 생긴 순간부터 셈 ---------- */
  function tick() {
    var now = Date.now(), pend = [];
    qs.slice().forEach(function (q) {
      if (q.st === "ask") {
        var left = SEC - (now - q.t0) / 1000;
        if (left <= 0) {
          var d = KIND[q.kind].def;
          q.auto = d;
          act(q, d);
          record(q, "응답 없음, 기본값(" + ACT[d].name + ") 진행", true);
          if (d === "wait") { toWait(q); }
          else { q.reply = "답이 없어서 " + says(q.kind, d) + "."; done(q, "응답 없음, 기본값 <b>" + ACT[d].name + "</b> 진행", UNDO, true); }
          return;
        }
        pend.push(left);
        setTxt(q.el.querySelector("[data-left]"), Math.ceil(left));
        setTxt(q.el.querySelector("[data-left2]"), Math.ceil(left));
        q.el.style.setProperty("--ask-p", (left / SEC).toFixed(3));
      } else if (q.st === "auto" || q.st === "done") {
        var rest = q.doneSec - (now - q.doneAt) / 1000;
        if (rest <= 0) { close(q); return; }
        q.el.querySelector(".ask-done-bar").style.setProperty("--ask-p", (rest / q.doneSec).toFixed(3));
      } else if (q.st === "change" || q.st === "hold") {
        pend.push(0);
      } else if (q.st === "wait") {
        var w = q.waitSec - (now - q.waitAt) / 1000;
        if (w <= 0) {
          record(q, "대기 " + (q.waitSec >= 60 ? q.waitSec / 60 + "분" : q.waitSec + "초") + " 지남, 다시 질문", true);
          var k = q.kind, on = q.onMap;
          close(q);
          var nq = ask(k, "r02", on, q.mis);
          var b = nq.el.querySelector(".ask-what b");
          setTxt(b, KIND[k].what + ", 아직 그대로");
          return;
        }
        setTxt(q.el.querySelector("[data-wait]"), mmss(w));
      }
    });
    // 상태 줄 알약
    if (pill) {
      var n = qs.filter(function (q) { return q.st === "ask" || q.st === "change"; }).length;
      pill.classList.toggle("is-on", n > 0 && !sig);   // C1 정리 켜면 알약 없음
      if (n) { var m = Math.min.apply(null, pend.filter(function (v) { return v > 0; }).concat([SEC])); setTxt(pill.querySelector("span"), "로봇 판단 요청 " + n + "건, " + Math.ceil(m) + "초 남음"); }
    }
    labSync();
  }

  /* ---------- 자리 — 카드는 지도 중앙 하단(bottom) 또는 오른쪽 패널(panel), 지도 로봇 옆에는 꼬리표만 ----------
   *   12/02 디자이너: 로봇 옆 카드는 지도를 너무 가림 → 두 자리 비교(?at=panel 로 오른쪽 패널부터)
   *   카드가 여럿이면 먼저 생긴(남은 시간 짧은) 질문이 맨 앞, 나머지는 사진 없이 작게 */
  var at = (/[?&]at=(panel|bottom|talk)/.exec(location.search) || [0, "talk"])[1];
  var slots = {}, tag = null;
  function slotFor(m) {
    if (slots[m]) { return slots[m]; }
    var el = document.createElement("div");
    el.className = "ask-slot is-" + m;
    if (m === "bottom") { if (!host) { return null; } host.appendChild(el); }
    else {
      var fill = document.querySelector(".right-panel > .panel-card.is-fill");
      if (!fill) { return null; }
      fill.parentNode.insertBefore(el, fill);
    }
    return (slots[m] = el);
  }
  function place() {
    if (!botBox) { botBox = document.querySelector("[data-map-bot]"); host = botBox && botBox.parentNode; }
    if (!host) { return; }
    if (at === "talk") { talkDraw(); tagDraw(); return; }
    var slot = slotFor(at); if (!slot) { return; }
    var order = qs.slice().sort(function (a, b) { return a.t0 - b.t0; }), first = true;
    // 차례가 바뀔 때만 다시 붙임(매 프레임 붙이면 나타남 움직임이 처음부터 다시 돎)
    var same = slot.children.length === order.length && order.every(function (q, i) { return slot.children[i] === q.el; });
    if (!same) { order.forEach(function (q) { slot.appendChild(q.el); }); }
    order.forEach(function (q) {
      var hide = q.onMap && q.st === "wait";      // 지도 로봇의 대기는 꼬리표가 말함
      q.el.hidden = hide;
      if (!hide && q.st !== "wait") { q.el.classList.toggle("is-compact", !first); first = false; }
    });
    tagDraw();
  }
  // 지도 꼬리표 — 로봇 화면 자리(--x, --y)를 그대로 받음
  function tagDraw() {
    var mq = qs.filter(function (q) { return q.onMap; })[0];
    var botOn = botBox && !botBox.hidden && botBox.style.visibility !== "hidden";
    if (!tag) { tag = document.createElement("div"); tag.className = "ask-tag"; tag.innerHTML = "<i></i><span></span>"; host.appendChild(tag); }
    tag.hidden = !(mq && botOn && mq.st !== "done" && mq.st !== "auto");
    if (!tag.hidden) {
      var x = botBox.style.getPropertyValue("--x"), y = botBox.style.getPropertyValue("--y");
      if (tag.style.getPropertyValue("--x") !== x) { tag.style.setProperty("--x", x); }
      if (tag.style.getPropertyValue("--y") !== y) { tag.style.setProperty("--y", y); }
      tag.classList.toggle("is-wait", mq.st === "wait");
      setTxt(tag.querySelector("span"), mq.st === "wait" ? "기다리는 중 " + mmss(mq.waitSec - (Date.now() - mq.waitAt) / 1000) : "판단 요청 " + Math.max(0, Math.ceil(SEC - (Date.now() - mq.t0) / 1000)));
    }
  }
  function setAt(m) {
    at = m;
    Object.keys(slots).forEach(function (k) { slots[k].hidden = k !== m; });
    if (talk) { talk.hidden = m !== "talk"; }
    place();
  }

  /* ---------- 대화형(12/02 기본) — 상자 없이 요소만: 얼굴, 이름, 남은 초, 로봇 말, 사진, 선택지 목록. 지도 중앙 하단
   *   디자이너 레퍼런스: 동물의 숲(이름 탭 + 말 + 오른쪽 선택지), 중국 전기차 HUD(판 없이 글과 아이콘만 장면 위에)
   *   맨 앞 질문 하나만 크게, 나머지는 위쪽 한 줄 칩(누르면 맨 앞으로) */
  var talk = null, talkKey = "";
  function front() {
    return qs.filter(function (q) { return q.st !== "gone" && !(q.st === "wait"); })
      .sort(function (a, b) { return (b.front || 0) - (a.front || 0) || a.t0 - b.t0; })[0] || null;
  }
  function talkDraw() {
    if (!host) { return; }
    if (!talk) {
      talk = document.createElement("div");
      talk.className = "talk";
      talk.innerHTML = '<div class="talk-chips"></div><div class="talk-row"></div>';
      host.appendChild(talk);
      talk.addEventListener("click", function (e) {
        var c = e.target.closest("[data-front]");
        if (c) { var t = qs.filter(function (q) { return q.id === +c.getAttribute("data-front"); })[0]; if (t) { t.front = Date.now(); } return; }
        if (e.target.closest("[data-next]")) { var cur = front(), nx = qs.filter(function (o) { return o !== cur && o.st !== "gone" && o.st !== "done" && !(o.onMap && o.st === "wait"); }).sort(function (a, b) { return a.t0 - b.t0; })[0]; if (nx) { nx.front = Date.now(); } return; }
        var ph = e.target.closest(".talk-photo"); if (ph) { ph.classList.toggle("is-big"); return; }
        var b = e.target.closest("[data-ask]"), q = front();
        if (b && q) { press(q, b.getAttribute("data-ask")); }
      });
    }
    talk.hidden = false;
    var q = front();
    // 칩 — 맨 앞이 아닌 질문, 다른 로봇의 대기
    var rest = qs.filter(function (o) { return o !== q && o.st !== "gone" && !(o.onMap && o.st === "wait") && o.st !== "done"; });
    var chips = sig ? [] : rest;   // C1 정리 켜면 칩 줄 없음, 이름 줄의 +N건 으로
    var ch = talk.querySelector(".talk-chips"), ck = chips.map(function (o) { return o.id + o.st; }).join();
    if (ch.getAttribute("data-k") !== ck) {
      ch.setAttribute("data-k", ck);
      ch.innerHTML = chips.map(function (o) { return '<button type="button" class="talk-chip' + (o.st === "wait" ? " is-wait" : "") + '" data-front="' + o.id + '"><i></i><b>' + o.robot + "</b><span>" + (o.st === "wait" ? "기다리는 중" : KIND[o.kind].what) + "</span><em data-chip=\"" + o.id + "\"></em></button>"; }).join("");
    }
    chips.forEach(function (o) {
      var em = ch.querySelector('[data-chip="' + o.id + '"]');
      setTxt(em, o.st === "wait" ? mmss(o.waitSec - (Date.now() - o.waitAt) / 1000) : o.st === "ask" ? Math.max(0, Math.ceil(SEC - (Date.now() - o.t0) / 1000)) + "초" : "");
    });
    var row = talk.querySelector(".talk-row");
    var key = q ? q.id + ":" + q.st + ":" + (sig ? rest.length : "c") : "";
    if (key !== talkKey) {
      talkKey = key;
      row.innerHTML = q ? talkHTML(q, sig ? rest.length : 0) : "";
      talk.classList.toggle("is-empty", !q);
    }
    if (!q) { return; }
    var left = Math.max(0, SEC - (Date.now() - q.t0) / 1000);
    talk.querySelectorAll("[data-tleft]").forEach(function (e) { setTxt(e, Math.ceil(left)); });
    if (q.st === "ask") { row.style.setProperty("--ask-p", (left / SEC).toFixed(3)); }
    if (q.st === "auto" || q.st === "done") { row.style.setProperty("--ask-p", Math.max(0, (q.doneSec - (Date.now() - q.doneAt) / 1000) / q.doneSec).toFixed(3)); }
  }
  function talkHTML(q, more) {
    var k = KIND[q.kind], st = q.st, where = q.mis ? q.mis.place : "";
    var who = '<div class="talk-who">' + (q.mis ? '<span class="talk-mis">' + q.mis.no + " " + misName(q.mis) + "</span>" : "") + "<b>" + q.robot + "</b>" +
      (st === "ask" ? '<span class="talk-left"><b data-tleft></b>초</span>' : "") +
      (more ? '<button type="button" class="talk-more" data-next>+' + more + "건</button>" : "") + "</div>";
    var body;
    if (st === "hold") {
      body = '<p class="talk-say">' + (where ? where + " " : "") + wpName(k.wp) + "에서 " + k.say.join(" ") + "</p>";
    } else if (st === "ask" || st === "change") {
      body = '<p class="talk-say">' + (where ? where + "에서, " : "") + k.say.join(" ") + "</p>" +
        (st === "ask" ? '<p class="talk-def"><b data-tleft></b>초 안에 답이 없으면 ' + says(q.kind, k.def) + ".</p>" : '<p class="talk-def">지금은 ' + says(q.kind, q.auto) + " 중이에요. 다른 걸 고르면 바꿀게요.</p>");
    } else {
      body = '<p class="talk-say' + (q.sys ? " is-sys" : "") + '">' + (q.reply || "") + "</p>";
    }
    var acts = "";
    if (st === "ask" || st === "change") {
      acts = '<ol class="talk-acts" aria-label="로봇에게 보낼 응답">' + ["wait", "skip", "dock"].map(function (a) {
        var d = st === "ask" && a === k.def;
        return '<li><button type="button" data-ask="' + a + '"' + (d ? ' class="is-default"' : "") + "><b>" + ACT[a].name + "</b><span>" + says(q.kind, a) + "</span>" + (d ? "<i></i>" : "") + "</button></li>";
      }).join("") + "</ol>";
    } else if (st === "hold") {
      acts = '<ol class="talk-acts" aria-label="관제사 할 일"><li><button type="button" data-ask="notify" class="is-default"><b>요청</b><span>현장 담당에게 복구 요청 보내기</span></button></li>' +
        '<li><button type="button" data-ask="goto"><b>보기</b><span>' + q.mis.no + " 화면으로 넘어가기</span></button></li></ol>";
    } else if (st === "auto") {
      acts = '<div class="talk-acts is-after"><button type="button" class="talk-link" data-ask="change">다른 선택</button><i class="talk-undo"></i></div>';
    }
    var link = st === "ask" ? (q.onMap ? '<button type="button" class="talk-link" data-ask="chase">로봇 시점으로 보기</button>' : q.mis ? '<button type="button" class="talk-link" data-ask="goto">' + q.mis.no + "에서 보기</button>" : "") : "";
    return '<div class="talk-main">' + who + body + link + "</div>" +
      (st === "ask" || st === "change" || st === "hold" ? '<button type="button" class="talk-photo" style="background-image:url(' + PHOTO + ')" aria-label="로봇 카메라 사진 크게 보기"><span>로봇 카메라</span></button>' : "") +
      acts;
  }
  (function loop() { if (qs.length || (tag && !tag.hidden) || (talk && !talk.classList.contains("is-empty"))) { place(); } requestAnimationFrame(loop); })();
  setInterval(function () { if (qs.length) { tick(); } }, 250);

  /* ---------- 이력 판 ---------- */
  function drawLog() {
    if (!logBox) { return; }
    var ol = logBox.querySelector("ol");
    ol.innerHTML = log.map(function (r) {
      return "<li><time>" + clock(r.t) + "</time><div><b>" + r.robot + "</b> " + r.wp + " " + r.what + "<br>" + (r.auto ? "<em>" + r.result + "</em>" : r.result) + "</div></li>";
    }).join("");
    logBox.querySelector("p").hidden = log.length > 0;
    labSync();
  }

  /* ---------- 실험 판 ---------- */
  function labSync() {
    if (!lab) { return; }
    lab.querySelector('[data-lab="clear"]').hidden = !qs.some(function (q) { return q.onMap && q.st === "wait"; });
    setTxt(lab.querySelector('[data-lab="log"]'), "조치 이력 " + log.length);
  }
  function build() {
    lab = document.createElement("div");
    lab.className = "ask-lab";
    lab.setAttribute("aria-label", "질의 응답 실험");
    lab.innerHTML = '<span>지도 로봇 질문</span>' +
      Object.keys(KIND).filter(function (k) { return k !== "estop"; }).map(function (k) { return '<button type="button" data-kind="' + k + '">' + KIND[k].what + "</button>"; }).join("") +
      '<span class="ask-lab-gap"></span><span>다른 미션</span><button type="button" data-lab="other">질문</button><button type="button" data-lab="estop">긴급정지</button><button type="button" data-lab="lost">통신 끊김</button>' +
      '<span class="ask-lab-gap"></span><button type="button" data-lab="crit">새 위험 감지</button>' +
      '<button type="button" data-lab="clear" hidden>상황 풀림</button>' +
      '<span class="ask-lab-gap"></span><span>대기 뒤 다시 질문</span><button type="button" data-again="long" aria-pressed="true">2분</button><button type="button" data-again="short" aria-pressed="false">10초(시연)</button>' +
      '<span class="ask-lab-gap"></span><span>카드 자리</span><button type="button" data-at="talk">대화형</button><button type="button" data-at="bottom">중앙 하단 카드</button><button type="button" data-at="panel">오른쪽 패널</button>' +
      '<span class="ask-lab-gap"></span><button type="button" data-lab="sig" aria-pressed="' + sig + '">신호 정리</button><button type="button" data-lab="sound" aria-pressed="true">소리</button><button type="button" data-lab="log">조치 이력 0</button>';
    document.body.appendChild(lab);
    lab.querySelectorAll("[data-at]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.at === at)); });
    var others = ["r02", "r07", "r09"], oi = 0, kinds = ["measure", "block", "battery"];
    lab.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      if (b.dataset.kind) { simGo(); setTimeout(function () { ask(b.dataset.kind, null, true); }, 600); return; }
      if (b.dataset.at) { setAt(b.dataset.at); lab.querySelectorAll("[data-at]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); return; }
      if (b.dataset.again) { againKey = b.dataset.again; lab.querySelectorAll("[data-again]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); return; }
      var l = b.dataset.lab;
      if (l === "other") { ask(kinds[oi % 3], others[oi % 3], false, OTHER[oi % 3]); oi += 1; }
      else if (l === "estop") { ask("estop", null, false, OTHER[(oi + 1) % 3]); oi += 1; }
      else if (l === "lost") { var lm = OTHER[2]; lm.lostUntil = Date.now() + 30000; log.unshift({ t: new Date(), robot: lm.no + " " + LABEL(ROBOT(lm.robot, "Robot")), what: "통신 끊김", wp: "", result: "그 자리 30초 대기, 다시 안 붙으면 자동 복귀(로봇 단독)", auto: true }); drawLog(); marks(); }
      else if (l === "crit") { document.dispatchEvent(new CustomEvent("aprism:delta-sim", { detail: { from: "normal", after: 400 } })); }
      else if (l === "sig") { sig = !sig; b.setAttribute("aria-pressed", String(sig)); document.documentElement.setAttribute("data-sig", sig ? "on" : "off"); talkKey = ""; marks(); tick(); }
      else if (l === "clear") { clear(); }
      else if (l === "sound") { soundOn = !soundOn; b.setAttribute("aria-pressed", String(soundOn)); }
      else if (l === "log") { logBox.hidden = !logBox.hidden; }
    });
    logBox = document.createElement("section");
    logBox.className = "ask-log"; logBox.hidden = true;
    logBox.innerHTML = "<h2>조치 이력 (실험실 기록)</h2><p>아직 기록 없음</p><ol></ol>";
    document.body.appendChild(logBox);
    pill = document.createElement("button");
    pill.type = "button"; pill.className = "ask-pill";
    pill.innerHTML = "<i></i><span></span>";
    pill.addEventListener("click", function () { var q = qs.filter(function (o) { return o.st === "ask"; })[0]; if (q) { q.el.querySelector(".btn.is-default").focus(); } });
    document.body.appendChild(pill);
    window.APRISM_ASK = { ask: ask, list: function () { return qs; }, log: log, KIND: KIND };
  }
  /* B1 탭 점 — 다른 미션에 관제사가 할 일(질문, 긴급정지)이 있으면 파랑 점, 통신 끊김은 회색 점. 정리 켰을 때만 */
  function marks() {
    var now = Date.now();
    document.querySelectorAll(".sb-tab").forEach(function (t) {
      var no = t.querySelector(".sb-tab-no"), m = no && OTHER.filter(function (o) { return o.no === no.textContent.trim(); })[0];
      var want = "";
      if (m && sig) {
        if (qs.some(function (q) { return q.mis === m && (q.st === "ask" || q.st === "change" || q.st === "hold"); })) { want = "act"; }
        else if (m.lostUntil > now) { want = "lost"; }
      }
      var dot = t.querySelector(".sig-tab-dot");
      if (!want) { if (dot) { dot.remove(); } return; }
      if (!dot) { dot = document.createElement("i"); dot.setAttribute("aria-hidden", "true"); no.after(dot); }
      dot.className = "sig-tab-dot is-" + want;
    });
    OTHER.forEach(function (m) { if (m.lostUntil && m.lostUntil <= now) { m.lostUntil = 0; log.unshift({ t: new Date(), robot: m.no + " " + LABEL(ROBOT(m.robot, "Robot")), what: "통신 끊김", wp: "", result: "다시 안 붙어 자동 복귀 시작(로봇 단독)", auto: true }); drawLog(); } });
    // A3 오른쪽 패널 — 로봇 카드 "미션" 줄에 표식(상태는 진행 카드 제목 한 곳만)
    document.querySelectorAll(".robot-row").forEach(function (r) { if (!r.classList.contains("sig-mrow") && /^\s*미션/.test(r.textContent)) { r.classList.add("sig-mrow"); } });
  }
  setInterval(marks, 500);
  /* A1, B2 — 새 위험이 들어오는 순간: 낮은 소리 한 번 + 엣지 글로우 한 번(2.6초), 평소엔 꺼 둠 */
  document.addEventListener("aprism:delta-sim-alert", function () {
    if (!sig) { return; }
    beep("crit");
    var tc = document.querySelector(".two-col");
    if (tc) { tc.classList.remove("sig-flash"); void tc.offsetWidth; tc.classList.add("sig-flash"); setTimeout(function () { tc.classList.remove("sig-flash"); }, 2600); }
  });
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", build); } else { build(); }
})();
