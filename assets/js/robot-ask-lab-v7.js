/*
 * [12/02] 로봇 질의 응답 실험실 — lab-robot-ask-v7.html(tools/build-lab-robot-ask.py)만 싣는다. 운영 화면 아님
 *   12월 INX 할 일 "로봇 질의 응답 UI 설계(대기 / 스킵 / 도킹, 30초 타임아웃)"의 흐름 시험. 참고 = 테슬라 FSD 도착 카드
 *   흐름: 로봇이 스스로 못 정하는 상황 → 그 자리에 멈춤 → 소리 + 질문 카드(어디, 무엇, 왜, 사진, 기본값 먼저 알림)
 *         → 관제사가 고름 또는 30초 무응답이면 기본값 → 조치 이력(관제사 선택 / 응답 없음, 기본값 진행)
 *   [12/07] 질문, 선택지, 기본값(V), 시간(10초)은 에이프로 자료 그대로로 바뀜 — 아래 12/02 추천안 중 시간, 기본값, 대기 2분 뒤 다시 질문은 대체됨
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
  /* [12/07] 에이프로 자료 그대로(디자이너 "내가 준 자료 그대로 반영") — 로봇 이슈가 생기면 로봇이 관제에 묻고, 관제가 답하지 않으면
   *   일정 시간 뒤 V 표시 응답으로 진행. V 에 남은 시간 카운트(10초 > 9초 … 0초). 질문, 선택지 글은 원문 그대로(띄어쓰기 포함)
   *   우리 제안(30초, 선택지 이름, 말투, 정지의 뜻 등)은 퍼블리싱 인덱스 "확인이 필요한 것"에 따로 */
  var SEC = 10, UNDO = 10;
  /* [12/08 디자이너] 질문 글 위계 = Delta 글처럼 — 문장은 회색, 핵심 낱말(대상 이름, 숫자, 결과)만 흰색 굵게. 모양은 CSS(.talk-say.is-q .ask-key, 상단 중앙만) */
  function KEY(t) { return '<b class="ask-key">' + t + "</b>"; }
  var KIND = {
    battery: { what: "배터리 충전 대기", wp: null, loc: "현재 위치", def: "wait",
      say: ["로봇이 현재 배터리 충전이 " + KEY("60%") + "가 될때 까지 " + KEY("기다리는 중") + "입니다.", "현재 배터리는 " + KEY("46%") + "입니다."],
      opts: [{ id: "ignore", name: "무시하기" }, { id: "wait", name: "기다리기" }] },
    shot: { what: "촬영 실패", wp: 8, loc: "펌프A-2", def: "retry",
      say: ["장애물로 인해 " + KEY("\"펌프A-2\"") + "를 " + KEY("촬영하지 못했습니다") + "."],
      opts: [{ id: "ignore", name: "무시하기" }, { id: "retry", name: "다시 시도" }, { id: "dock", name: "도크로 복귀" }] },
    reach: { what: "지점 도달 실패", wp: 32, loc: "waypoint 32 가는 길", def: "retry",
      say: ["방해로 인해 " + KEY("\"waypoint 32\"") + "에 " + KEY("도달하지 못했습니다") + "."],
      opts: [{ id: "stop", name: "정지" }, { id: "retry", name: "다시시도" }, { id: "next", name: "다음 waypoint로 이동" }, { id: "dock", name: "도크로 복귀" }] }
  };
  /* [12/08] 결과 줄 = 로봇이 하는 일 + 대상(선택지 이름 "다시 시도"만으로는 응답을 다시 하는지, 로봇이 다시 하는지 헷갈림). 둘째 줄이 누가 정했는지 */
var RES = {
  shot: { retry: "펌프A-2 다시 촬영 중", ignore: "펌프A-2 건너뛰고 다음 지점으로 이동 중", dock: "도크로 복귀 중" },
  reach: { retry: "waypoint 32로 다시 이동 중", next: "waypoint 33으로 이동 중", stop: "그 자리에 정지", dock: "도크로 복귀 중" },
  battery: { wait: "충전 60%까지 기다리는 중", ignore: "충전 대기 건너뛰고 이동 재개" }
};
function rtext(q, id) { var r = (q.k && q.k.res) || RES[q.kind]; return (r && r[id]) || oname(q.kind, id); }
function resHTML(q) { return q.reply; }   // [12/08] 카드도 결과 한 줄(Figma)
function oname(k, id) { var o = KIND[k].opts.filter(function (x) { return x.id === id; })[0]; return o ? o.name : id; }
  var PHOTO = "../assets/img/facility-photo-sample.webp";
  var ROBOT = function (id, fb) { return window.APRISM_ROBOT ? window.APRISM_ROBOT(id, fb) : fb; };
  var LABEL = function (s) { return window.APRISM_ROBOT_LABEL ? window.APRISM_ROBOT_LABEL(s) : s; };

  function setTxt(el, s) { s = s == null ? "" : String(s); if (el && el.textContent !== s) { el.textContent = s; } }
  function wpName(n) { return n == null ? "" : "WP " + (n < 10 ? "0" : "") + n; }
  function clock(d) { return [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (v) { return (v < 10 ? "0" : "") + v; }).join(":"); }
  function mmss(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }

  var qs = [], seq = 0, log = [];
  var botBox = null, host = null, pill = null, logBox = null, lab = null;
  // [12/08] 로봇 머리 위 상태 표식 = 프리즘 면(역삼각, Figma 2354:3421, 디자이너 결정). 예전 시안(배지 셋, 프리즘 테)은 지움
  var prism = null, prismKey = "", prismPopId = null;
  document.documentElement.setAttribute("data-ask-mk", "a");   // CSS: 지도 일시정지 배지(.rr-pause-go)를 숨기고 표식이 맡음
  var soundOn = false, actx = null;   // [12/08] 질문은 꼭 대응할 알림이 아님(기본값으로 진행) — 소리는 기본 끔, 판에서 켤 수 있음

  /* ---------- 지도 시뮬레이션 — 멈춤, 재생, 자동복귀 ---------- */
  function playBtn() { return document.querySelector(".rsim-play"); }
  function simStop() { var p = playBtn(); if (p && p.textContent === "멈춤") { p.click(); } }
  function simGo() { var p = playBtn(); if (p && p.textContent === "재생") { p.click(); } }
  function atPoint(fn) {   // 로봇이 다음 지점에 닿아 측정을 시작하면 fn(최대 30초)
    var t0 = Date.now();
    (function wait() {
      var on = document.querySelector('.rsim-chips [data-m="inspect"][aria-pressed="true"]');
      if (on || Date.now() - t0 > 30000) { setTimeout(fn, on ? 600 : 0); return; }
      setTimeout(wait, 150);
    })();
  }
  function simMode(m) { var b = document.querySelector('.rsim-chips [data-m="' + m + '"]'); if (b && b.getAttribute("aria-pressed") !== "true") { b.click(); } }

  /* ---------- 소리 — 두 음 짧게(경보 피로를 피해 질문이 생길 때 한 번) ---------- */
  function beep() {
    if (!soundOn) { return; }
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.18].forEach(function (at, i) {
        var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at;
        o.frequency.value = i ? 880 : 660; o.type = "sine";
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.18);
      });
    } catch (e) { }
  }

  /* ---------- 카드 ---------- */
  // [12/08] Figma UI_00 2338:2942(중앙 하단 카드), 2339:2907(팝오버) — 머리(로봇, 판단 요청, 남은 초)와 [로봇 시점으로 보기] 뺌
  //   사진(아래 위치 줄: 지점 번호, 설비, 시각) + 말 + 선택지 목록(대화형과 같은 줄: 기본값 체크, 남은 초, 시간 선). 자리만 다름(아래 slotFor)
  function optsHTML(q) {
    var k = q.k || KIND[q.kind];
    return '<ol class="ask-opts" aria-label="로봇에게 보낼 응답">' + k.opts.map(function (o) {
      var d = o.id === k.def;
      return '<li><button type="button" data-ask="' + o.id + '"' + (d ? ' class="is-default"' : "") + "><b>" + o.name + (d ? '<span class="talk-check" aria-label="기본값"></span>' : "") + "</b>" + (d ? '<span class="talk-v"><em data-vleft></em></span><i></i>' : "<span></span>") + "</button></li>";
    }).join("") + "</ol>";
  }
  function cardHTML(q) {
    var k = q.k || KIND[q.kind];
    // [12/08 팝오버 2차] Figma 2339:2907 — 팝오버만 머리(로봇 이름 16/24 굵게 + 닫기 24). 닫으면 카드만 내려가고 질문은 그대로 흐름(지도 로봇 표식이 남음)
    return '<div class="ask-head"><b>' + q.robot + '</b><button type="button" class="ask-x" data-ask="close" aria-label="닫기"></button></div>' +
      '<div class="ask-ask">' +
      '<div class="ask-photo" style="background-image:url(' + PHOTO + ')"><p class="ma-stamp t-caption ma-stamp6">' + (window.ds && window.ds.wpStamp ? window.ds.wpStamp(k.wp, k.loc, clock(q.shown)) : k.loc + " " + clock(q.shown)) + "</p></div>" +   // [12/09] 위치 알약 = 관제 알림 팝업과 같은 요소(ds.wpStamp)
      '<div class="ask-body"><p class="ask-say">' + k.say.join("<br>") + "</p>" + optsHTML(q) + "</div>" +
      "</div>" +
      '<div class="ask-done"><div class="ask-done-line"><span data-done></span><button type="button" class="btn btn-secondary is-xs" data-ask="change">다른 선택하기</button></div><div class="ask-done-bar"><i></i></div></div>';
  }

  function ask(kind, robotId, onMap) {
    var q = { id: ++seq, kind: kind, t0: Date.now(), born: Date.now(), st: "ask", onMap: !!onMap, robot: "" };
    q.shown = window.APRISM_SHOW_NOW ? window.APRISM_SHOW_NOW() : new Date();   // [12/09] 알약 시각 = 화면 시각(상단 시계, 알림과 같은 시계)
    if (onMap) { var cur = document.querySelector('[data-timeline] .timeline-item[data-wp-state="current"]'); q.wpId = cur ? cur.getAttribute("data-waypoint") : null; }
    q.robot = onMap ? mapRobotName() : LABEL(ROBOT(robotId, "Robot 02"));
    if (onMap && kind === "battery") { stopCharge(); setBat(BAT_FROM, false); }   // [12/09 디자이너] 원문 값 그대로 — 질문 순간 로봇 카드 배터리를 46%로(kindNow 가 이 값을 읽어 목표 60%)
    q.k = kindNow(kind, onMap);
    var el = document.createElement("section");
    el.className = "ask";
    el.setAttribute("data-st", "ask");
    el.setAttribute("role", "alertdialog");
    el.setAttribute("aria-label", q.robot + " 판단 요청, " + KIND[kind].what);
    el.innerHTML = cardHTML(q);
    q.el = el;
    el.addEventListener("click", function (e) { var b = e.target.closest("[data-ask]"); if (b) { press(q, b.getAttribute("data-ask")); } });
    // 지도 로봇에 이미 열린 질문이 있으면 새 질문이 그 자리를 이어받음
    if (onMap) { qs.filter(function (o) { return o.onMap && o.st !== "gone"; }).forEach(function (o) { close(o); }); var wasMeasure = !!document.querySelector('.rsim-chips [data-m="inspect"][aria-pressed="true"]'); simStop(); simMode("pause");
      // 지점에서 재던 중이면 지점 바로 앞(보이지 않는 거리)에 세움 — 일시정지는 "지점 위 = 지나감"으로 세어, 재지도 못한 지점이 완료로 바뀌고 진행률이 뛰었음(7/20 → 8/20)
      var rr = window.APRISM_RR; if (wasMeasure && rr && rr.ready()) { rr.set(Math.max(0, rr.get() - rr.total() * 0.0005)); }
    }   // [12/09] 답을 기다리는 동안 로봇은 멈춤 — 상태도 일시정지로(예전엔 멈춘 채 "이동 중", "측정 중"으로 남음). 답을 고르면 act 가 그 답의 상태로
    if (onMap && V72 && window.APRISM_MAP_FOCUS_BOT) { window.APRISM_MAP_FOCUS_BOT(); }   // [12/21 v7.2 디자이너] 질문한 로봇을 지도 가운데로(다른 곳을 보고 있었어도)
    qs.push(q);
    place();
    beep();
    tick();
    return q;
  }

  /*
   * [12/08 디자이너] 질문 글을 지금 상황에 맞춤 — 지도 로봇 질문이면 생긴 순간의 경로(오른쪽 지점 목록)와 배터리(로봇 카드)를 읽어 지점 번호, 이름, 남은 배터리를 바꿔 넣음.
   *   에이프로 원문 틀(문장, 선택지 이름, "waypoint N" 표기)은 그대로 두고 값만 바꿈. 읽지 못하면 KIND 원문 그대로(실험실 다른 로봇 질문도 원문)
   */
  function josa(w, a, b) {   // 받침 있으면 a(을, 으로), 없으면 b(를, 로). 숫자, 영문 끝은 읽는 소리로. 으로는 ㄹ 받침이면 로
    var c = String(w).replace(/[\s")\]]+$/, "").slice(-1), code = c.charCodeAt(0), jong = 0;
    if (code >= 0xAC00 && code <= 0xD7A3) { jong = (code - 0xAC00) % 28; }
    else if (/[0-9]/.test(c)) { jong = { "0": 21, "1": 8, "3": 16, "6": 1, "7": 8, "8": 8 }[c] || 0; }
    else if (/[a-z]/i.test(c)) { jong = { l: 8, m: 16, n: 4, r: 8 }[c.toLowerCase()] || 0; }
    if (!jong) { return b; }
    return (a === "으로" && jong === 8) ? b : a;
  }
  function kindNow(kind, onMap) {
    var K = KIND[kind];
    if (!onMap) { return K; }
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-timeline] .timeline-item[data-waypoint]"));
    var ci = -1;
    items.some(function (it, i) { if (it.getAttribute("data-wp-state") === "current" || it.classList.contains("is-running")) { ci = i; return true; } return false; });
    if (ci < 0) { items.some(function (it, i) { if (it.getAttribute("data-wp-state") === "upcoming") { ci = i; return true; } return false; }); }
    function at(i) { var it = items[i]; if (!it) { return null; } var t = it.querySelector(".step-title"); return { n: parseInt(it.getAttribute("data-waypoint").replace(/\D+/g, ""), 10), name: t ? t.textContent.trim() : "" }; }
    var cur = at(ci), nx = ci >= 0 ? at(ci + 1) : null, k = {};
    Object.keys(K).forEach(function (x) { k[x] = K[x]; });
    if (kind === "shot" && cur && cur.name) {
      k.wp = cur.n; k.loc = cur.name;
      k.say = ["장애물로 인해 " + KEY("\"" + cur.name + "\"") + josa(cur.name, "을", "를") + " " + KEY("촬영하지 못했습니다") + "."];
      k.res = { retry: cur.name + " 다시 촬영 중", ignore: cur.name + " 건너뛰고 " + (nx ? nx.n + "번 지점으로" : "다음 지점으로") + " 이동 중", dock: "도크로 복귀 중" };
    } else if (kind === "reach" && cur) {
      var w = "waypoint " + cur.n;
      k.wp = cur.n; k.loc = w + " 가는 길";
      k.say = ["방해로 인해 " + KEY("\"" + w + "\"") + "에 " + KEY("도달하지 못했습니다") + "."];
      k.res = { retry: w + josa(w, "으로", "로") + " 다시 이동 중", next: nx ? "waypoint " + nx.n + josa(String(nx.n), "으로", "로") + " 이동 중" : "도크로 복귀 중", stop: "그 자리에 정지", dock: "도크로 복귀 중" };
      if (!nx) { k.opts = K.opts.filter(function (o) { return o.id !== "next"; }); }   // 마지막 지점이면 "다음 waypoint" 가 없음
    } else if (kind === "battery") {
      var bt = document.querySelector(".robot-strip .is-active .ds-battery, .robot-card .ds-battery, .ds-battery"), b = bt ? parseInt(bt.textContent, 10) : NaN;
      if (isFinite(b)) {
        var goal = b < 60 ? 60 : Math.min(100, Math.ceil((b + 10) / 10) * 10);   // 원문 60%. 이미 넘었으면 다음 10% 단위
        k.say = ["로봇이 현재 배터리 충전이 " + KEY(goal + "%") + "가 될때 까지 " + KEY("기다리는 중") + "입니다.", "현재 배터리는 " + KEY(b + "%") + "입니다."];
        k.res = { wait: "충전 " + goal + "%까지 기다리는 중", ignore: "충전 대기 건너뛰고 이동 재개" };
        k.goal = goal;
      }
      // [12/09 디자이너] 위치 알약 = 지금 지점(오른쪽 목록의 "지금") — "현재 위치"는 어디인지 말해 주지 않음. 도크(경로 맨 앞)에 있으면 번호 없이 "충전 스테이션"
      var rr = window.APRISM_RR, atDock = false;
      try { atDock = !!(rr && rr.ready() && rr.get() <= rr.total() * 0.002); } catch (e) { atDock = false; }
      if (atDock) { k.wp = null; k.loc = "충전 스테이션"; }
      else if (cur && cur.name) { k.wp = cur.n; k.loc = cur.name; }
    }
    return k;
  }

  function mapRobotName() {
    var t = document.querySelector("[data-map-bot-title]") || document.querySelector("[data-map-bot-name]");
    var s = t && t.textContent.trim();
    return LABEL(s || ROBOT("r05", "Robot 05"));
  }

  /* 고르기 — 관제사 선택. 기본값이 이미 진행됐으면 "기본값 뒤 관제사 변경" */
  function press(q, a) {
    if (a === "chase") {
      // [12/07] 기계실 모델(트윈 구역)이 다 불러와지기 전엔 APRISM_MAP_CHASE 가 없어 조용히 무시됐다 — 준비되는 대로 켬(최대 20초 기다림)
      var on = !document.documentElement.hasAttribute("data-map-chase"), t0 = Date.now();
      (function go() {
        if (window.APRISM_MAP_CHASE) { q.chased = on; window.APRISM_MAP_CHASE(on); return; }
        if (Date.now() - t0 < 20000) { setTimeout(go, 300); }
      })();
      return;
    }
    if (a === "close") { q.closed = true; place(); return; }
    if (a === "change") { q.st = "change"; q.cAt = Date.now(); q.cCtx = sitNow(); q.el.setAttribute("data-st", "change"); return; }
    var after = q.st === "change" ? q.auto : null;
    act(q, a, 4);
    record(q, after ? "기본값(" + oname(q.kind, after) + ") 뒤 관제사 변경: " + oname(q.kind, a) : "관제사 선택: " + oname(q.kind, a), false);
    if (a === "wait") { toWait(q); return; }
    q.reply = rtext(q, a); q.sub = after ? "기본값 뒤 관제사 변경" : "관제사 선택";
    done(q, resHTML(q), 4);
  }

  /* 로봇이 하는 일 — 실험실은 지도 시뮬레이션 단추로 대신 */
  function act(q, a, sec) {   // sec = 답 글("다시 촬영 중")이 카드에 남는 시간
    if (!q.onMap) { return; }
    // [12/08] 기본값이든 관제사 선택이든, 그 지점을 측정 없이 지나가면 지점 목록에 남김(알림으로 부르지 않는 대신 결과는 그 자리에)
    if (q.wpId && ((q.kind === "shot" && a === "ignore") || (q.kind === "reach" && a === "next"))) { skips[q.wpId] = q.kind === "shot" ? "측정 못 함" : "건너뜀"; skipDraw(); }
    var RS = window.APRISM_RSIM;
    // [12/09] 답과 같은 행동 — 촬영 실패 "다시 시도"는 그 지점에서 다시 측정, 도달 실패 "다음 waypoint로"는 그 지점을 측정 없이 지나 다음 지점으로, "정지"는 일시정지 상태로(예전엔 멈추기만 해 상태가 "이동 중"으로 남음)
    if (q.kind === "shot" && a === "retry" && RS) { RS.retake(sec); return; }   // [12/09] 답 글이 남는 동안은 그 지점에 서서 촬영(예전엔 3.6초 뒤 떠나 "다시 촬영 중"인데 움직였음)
    if (q.kind === "reach" && a === "next" && RS) { RS.skipNext(); return; }
    if (q.kind === "shot" && a === "ignore" && RS) { RS.skipNext(); return; }   // 질문 때 지점 바로 앞에 세워 두므로 그 지점을 측정 없이 지나 다음 지점으로
    if (a === "stop") { simStop(); simMode("pause"); return; }
    if (a === "dock") { simMode("return"); simGo(); }
    else if (a === "wait") { var wb = document.querySelector("[data-map-bot]"); if (wb && q.onMap) { wb.setAttribute("data-ask-wait", ""); } simMode("pause"); }   // 표시 먼저 — 지도가 일시정지로 바뀔 때 회색 빛으로 칠함   // [12/08] 기다리기 = 로봇 일시정지 상태(지도에 일시정지 배지, 점 셋으로 바뀜)
    else if (a === "stop") { simStop(); }
    else { simMode("run"); simGo(); }   // 무시하기, 다시 시도, 다음 waypoint로 이동
  }

  /* 지점 목록 표시 — route-sim 이 목록을 다시 그려도 남게 매 자리 잡기(place)마다 확인 */
  var skips = {};
  function skipDraw() {
    Object.keys(skips).forEach(function (id) {
      var it = document.querySelector('[data-timeline] .timeline-item[data-waypoint="' + id + '"]'); if (!it) { return; }
      var row = it.querySelector(".step-title-row"); if (!row) { return; }
      var n = row.querySelector(".ask-skip");
      if (!n) { n = document.createElement("span"); n.className = "ask-skip t-caption"; row.appendChild(n); }
      setTxt(n, skips[id]);
    });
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
    q.st = "wait"; q.waitAt = Date.now(); q.waitSec = null;   // 기다리기 = 충전 60% 될 때까지(끝은 실험 판 [상황 풀림])
    q.el.setAttribute("data-st", "wait");
    q.el.classList.add("is-waiting");
    if (q.chased && window.APRISM_MAP_CHASE) { window.APRISM_MAP_CHASE(false); q.chased = false; }
    if (q.onMap && q.kind === "battery") { charge(q); }
    labSync();
  }

  /* [12/09 디자이너] 배터리 충전 대기 — 에이프로 원문(46% → 60%) 그대로 보이게. 질문 때 로봇 카드 배터리를 46%로 두고,
   *   기다리기(관제사 선택이든 기본값이든)면 도크(충전 스테이션)로 갔다가(route-sim APRISM_RSIM.dockTrip) 도착하면 충전 표시와 함께 1%씩 올라
   *   60%가 되면 멈췄던 지점으로 돌아가 순회를 이음(clear → dockBack). 무시하기면 46% 그대로 이동. 실험실(경로 시뮬레이션 없음)은 그 자리에서 충전 */
  var BAT_FROM = 46, BAT_STEP = 400, chargeTimer = null;   // 1% 오르는 데 0.4초(46 → 60 약 6초)
  function batEl() { return document.querySelector(".robot-strip .is-active .ds-battery, .robot-card .ds-battery, .ds-battery"); }   // kindNow 가 읽는 곳과 같음
  function setBat(v, chg) {
    var bt = batEl(); if (!bt) { return; }
    if (window.ds && window.ds.batteryCls) { bt.className = window.ds.batteryCls(v, chg); }
    var f = bt.querySelector(".battery-fill"); if (f) { f.style.width = v + "%"; }
    setTxt(bt.querySelector(".num"), v + "%");
    var bolt = bt.querySelector(".battery-bolt");
    if (chg && !bolt && f) { bolt = document.createElement("span"); bolt.className = "i battery-bolt"; bolt.style.setProperty("--i", "var(--ic-bolt)"); bolt.setAttribute("aria-hidden", "true"); f.parentNode.appendChild(bolt); }
    if (!chg && bolt) { bolt.parentNode.removeChild(bolt); }
  }
  function stopCharge() { if (chargeTimer) { clearInterval(chargeTimer); chargeTimer = null; } }
  function charge(q) {
    stopCharge();
    var RS = window.APRISM_RSIM;
    if (RS && RS.dockTrip && !q.docked) { q.docked = true; RS.dockTrip(function () { if (q.st === "wait") { charge(q); } }); return; }   // 먼저 도크로, 닿으면 여기로 다시
    var goal = (q.k && q.k.goal) || 60, bt = batEl();
    q.bat = bt ? parseInt(bt.textContent, 10) || BAT_FROM : BAT_FROM;
    setBat(q.bat, true);
    chargeTimer = setInterval(function () {
      if (q.st !== "wait") { stopCharge(); return; }
      q.bat = Math.min(goal, q.bat + 1);
      setBat(q.bat, true);
      if (q.bat >= goal) { stopCharge(); clear(); }
    }, BAT_STEP);
  }

  /* 지금 로봇 상황 — 가는(재는) 지점, 지도 상태. 다른 선택을 닫는 기준 */
  var RR_NAME = { estop: "긴급정지", lost: "통신 끊김", done: "미션 완료", "return": "자동복귀", pause: "일시정지" };
  function sitNow() {
    // [12/08] 질문으로 멈춘 동안은 is-running 이 빠져 빈 값이 됐고, 다시 붙는 순간 "지점이 바뀜"으로 읽혀 다시 선택이 곧바로 닫혔음 → 지금 지점(data-wp-state=current)도 봄
    var it = document.querySelector("[data-timeline] .timeline-item[data-waypoint].is-running") || document.querySelector('[data-timeline] .timeline-item[data-waypoint][data-wp-state="current"]'), wp = it ? it.getAttribute("data-waypoint") : "";
    var b = document.querySelector("[data-map-bot]");
    return { wp: wp, n: parseInt(wp.replace(/\D+/g, ""), 10) || "", rr: b ? b.getAttribute("data-rr") || "" : "" };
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
      var goal = (q.k && q.k.goal) || 60;
      if (q.kind === "battery") { stopCharge(); setBat(goal, false); }   // [실험 판] 충전 60% 도달 단추도 같은 끝(배터리 목표값, 번개 끔)
      record(q, "충전 " + goal + "% 도달, " + (q.docked ? "멈췄던 지점으로 다시 이동" : "다시 이동"), false);
      var RS = window.APRISM_RSIM;
      if (q.docked && RS && RS.trip && RS.trip()) { RS.dockBack(); }   // 도크 왕복 — 상태 칩을 누르지 않음(누르면 왕복이 끝남)
      else { simMode("run"); simGo(); }
      close(q);
    });
  }

  function record(q, result, auto) {
    log.unshift({ t: new Date(), robot: q.robot, what: KIND[q.kind].what, wp: wpName((q.k || KIND[q.kind]).wp), result: result, auto: auto });
    drawLog();
  }

  /* ---------- 시간 — 질문이 생긴 순간부터 셈 ---------- */
  function tick() {
    var now = Date.now(), pend = [];
    qs.slice().forEach(function (q) {
      if (q.st === "ask") {
        if (q !== front()) { q.t0 = now; return; }   // [12/08] 줄 선 질문 — 화면에 나오기 전엔 초를 세지 않음
        var left = SEC - (now - q.t0) / 1000;
        if (left <= 0) {
          var d = (q.k || KIND[q.kind]).def;
          q.auto = d;
          act(q, d, UNDO);
          record(q, "응답 없음, 기본값(" + oname(q.kind, d) + ") 진행", true);
          if (d === "wait") { toWait(q); }
          else { q.reply = rtext(q, d); q.sub = "응답 없음, 기본값 적용"; done(q, resHTML(q), UNDO, true); }
          return;
        }
        pend.push(left);
        setTxt(q.el.querySelector("[data-left]"), Math.ceil(left));
        setTxt(q.el.querySelector("[data-vleft]"), Math.ceil(left) + "초");
        q.el.style.setProperty("--ask-p", (left / SEC).toFixed(3));
      } else if (q.st === "auto" || q.st === "done") {
        var rest = q.doneSec - (now - q.doneAt) / 1000;
        if (rest <= 0) { close(q); return; }
        q.el.querySelector(".ask-done-bar").style.setProperty("--ask-p", (rest / q.doneSec).toFixed(3));
      } else if (q.st === "change") {
        // [12/08 디자이너] 다른 선택도 닫는 조건 둘 — 질문과 같은 10초가 지나거나, 그 전에 로봇 상황(지금 가는 지점, 상태)이 바뀌면 기본값 그대로 두고 닫음.
        //   로봇은 기본값대로 이미 움직이는 중이라 오래 열어 두면 지금 행동과 어긋난 선택을 하게 됨
        if (q !== front()) { q.cAt = now; return; }
        var cl = SEC - (now - q.cAt) / 1000, sn = q.onMap ? sitNow() : null, why = "";
        if (sn && q.cCtx && sn.wp && q.cCtx.wp && sn.wp !== q.cCtx.wp) { why = "로봇이 " + sn.n + "번 지점으로 이동해 선택 닫힘"; }
        else if (sn && q.cCtx && sn.rr !== q.cCtx.rr && /^(estop|lost|done|return|pause)$/.test(sn.rr)) { why = "로봇이 " + (RR_NAME[sn.rr] || "다른 상태") + "(으)로 바뀌어 선택 닫힘"; }   // 이동, 측정, 위험 감지 사이 오감은 순회 안이라 닫지 않음
        else if (cl <= 0) { why = "선택 시간 지남, 기본값(" + oname(q.kind, q.auto) + ") 유지"; }
        if (why) { record(q, why, true); q.reply = why; q.sub = ""; done(q, why, 4); return; }
        pend.push(cl);
        setTxt(q.el.querySelector("[data-left]"), Math.ceil(cl));
        setTxt(q.el.querySelector("[data-vleft]"), Math.ceil(cl) + "초");
        q.el.style.setProperty("--ask-p", (cl / SEC).toFixed(3));
      } else if (q.st === "wait") {
        if (q.waitSec == null) { return; }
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
    // 상태 줄 알약
    if (pill) {
      var n = qs.filter(function (q) { return q.st === "ask" || q.st === "change"; }).length;
      pill.classList.toggle("is-on", n > 0);
      if (n) { var m = Math.min.apply(null, pend.filter(function (v) { return v > 0; }).concat([SEC])); setTxt(pill.querySelector("span"), "로봇 판단 요청 " + n + "건, " + Math.ceil(m) + "초 남음"); }
    }
    labSync();
  }

  /* ---------- 자리 — 대화형(talk), 지도 중앙 하단 카드(bottom), 지도 로봇 위 팝오버(pop, 12/08 오른쪽 패널 대신) ---------- */
  // [12/21 v7.2] 12/18 클라이언트 회신 "사진 + 메시지를 상단으로" — 관제 v7.2 기본 = 상단 중앙 카드(top, 중앙 하단 카드와 같은 사진 + 말 + 선택지, 자리만 지도 위 가운데). v7.1 은 대화형 그대로
  var V72 = !!(document.body && document.body.classList.contains("ver-7-2"));
  var at = (/[?&]at=(pop|panel|bottom|talk|top)/.exec(location.search) || [0, V72 ? "top" : "talk"])[1];
  if (at === "panel") { at = "pop"; }   // [12/08] 오른쪽 패널 안 → 로봇 위 팝오버로 바뀜(예전 주소 그대로 받음)
  document.documentElement.setAttribute("data-ask-at", at);
  var slots = {};
  function slotFor(m) {
    if (slots[m]) { return slots[m]; }
    if (!host) { return null; }
    var el = document.createElement("div");
    el.className = "ask-slot is-" + m;
    el.innerHTML = '<p class="ask-next"></p>';
    host.appendChild(el);
    return (slots[m] = el);
  }
  // [12/08] 카드도 질문 하나씩(줄 세움, 대화형과 같음) — 맨 앞 하나만 보이고 아래에 "다음 질문 N". 기다리는 중은 카드를 닫음(지도 배지, 오른쪽 상태 줄이 말함)
  //   중앙 하단 = 지도 가운데 아래 폭 600 / 팝오버 = 지도 로봇 위 폭 312(로봇이 화면 위쪽이면 아래로 뒤집음, 지도 밖 로봇이면 지도 위 가운데)
  function place() {
    if (!botBox) { botBox = document.querySelector("[data-map-bot]"); host = botBox && botBox.parentNode; }
    if (!host) { return; }
    skipDraw();
    if (at === "talk") { talkDraw(); tagDraw(); return; }
    var slot = slotFor(at); if (!slot) { return; }
    var q = front(), show = q && q.st !== "wait" && !(at === "pop" && q.closed) ? q : null;
    if (show && show.el.parentNode !== slot) { slot.insertBefore(show.el, slot.firstChild); }
    // [12/24 디자이너 v7.2] 상단 카드는 닫힐 때 위로 올라가며 사라짐(떠 있는 판 나가기 --ds-motion-exit), 들어올 땐 지도 위 끝 바깥에서 내려옴(CSS ask-drop)
    var LIFT = V72 && at === "top" && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (show && show.el._lv) { show.el._lv = 0; show.el.classList.remove("is-leave"); }
    Array.prototype.forEach.call(slot.querySelectorAll(".ask"), function (e) {
      if (show && e === show.el) { return; }
      if (!LIFT) { slot.removeChild(e); return; }
      if (e._lv) { return; }
      var tk = e._lv = Date.now();
      e.classList.add("is-leave");
      var ms = parseFloat(getComputedStyle(document.body).getPropertyValue("--ds-motion-exit")) || 300;
      setTimeout(function () { if (e._lv !== tk) { return; } e._lv = 0; e.classList.remove("is-leave"); if (e.parentNode === slot) { slot.removeChild(e); } slot.hidden = !slot.querySelector(".ask"); }, ms);
    });
    slot.hidden = !show && !slot.querySelector(".ask.is-leave");
    if (at === "bottom" && !LAB) {   // v7.1 — 지도 아래 상태 선택판(fixed)에 가리지 않게 그 위로
      var rsb = document.querySelector(".rsim"), off = "", sx = "";
      if (rsb && !rsb.classList.contains("is-folded")) {
        var rr = rsb.getBoundingClientRect(), hr = host.getBoundingClientRect(), cw = slot.offsetWidth || 600, cl = hr.left + hr.width / 2 - cw / 2;
        if (rr.left < cl + cw && rr.right > cl) {   // 판과 가로로 겹치면 먼저 판 왼쪽으로 비킴, 그래도 지도 밖으로 나가면 판 위로
          var nl = rr.left - 12 - cw;
          if (nl >= hr.left + 8) { sx = Math.round(nl - hr.left + cw / 2) + "px"; } else { off = Math.max(16, Math.round(hr.bottom - rr.top + 8)) + "px"; }
        }
      }
      if (slot.style.left !== sx) { slot.style.left = sx; }
      if (slot.style.bottom !== off) { slot.style.bottom = off; }
    }
    var nx = qs.filter(function (o) { return o !== show && (o.st === "ask" || o.st === "change"); }).length;
    setTxt(slot.querySelector(".ask-next"), nx ? "다음 질문 " + nx : "");
    if (show && at === "pop") {
      // [12/08 디자이너] 로봇을 가리지 않게 — 로봇 그림, 머리 위 표식, 바닥 빛 고리(map-v6 --bot-rx, --bot-ry)를 합친 상자를 피할 곳으로 두고
      //   위 → 오른쪽 → 왼쪽 → 아래 차례로 지도 안에 다 들어가는 첫 자리. 로봇이 가는 쪽(--bot-ang) 자리는 맨 뒤로(앞 경로를 덮지 않게)
      //   고른 자리는 들어가는 동안 유지(로봇이 움직여도 튀지 않게). 넷 다 안 되면 지도를 로봇 쪽으로 한 번 옮기고, 그래도 안 되면 가장 덜 겹치는 자리
      var onBot = show.onMap && botBox && !botBox.hidden && botBox.style.visibility !== "hidden";
      var hw = host.clientWidth, hh = host.clientHeight, w = slot.offsetWidth || 312, h = slot.offsetHeight, x, top;
      var rsb = document.querySelector(".rsim"), floor = hh - 8;
      if (rsb && !LAB && !rsb.classList.contains("is-folded")) { floor = Math.min(hh, rsb.getBoundingClientRect().top - host.getBoundingClientRect().top) - 8; }
      var ceil = 8;   // 실험실은 위쪽 실험 판(fixed)에 머리가 가려 닫기를 못 눌렀음 — 그 아래부터
      if (LAB && lab) { ceil = Math.max(8, Math.round(lab.getBoundingClientRect().bottom - host.getBoundingClientRect().top + 8)); }
      var bs = onBot ? botBox.style : null, bx = bs ? parseFloat(bs.getPropertyValue("--x")) : NaN, by = bs ? parseFloat(bs.getPropertyValue("--y")) : NaN;
      if (isNaN(bx) || isNaN(by)) {   // 지도 밖 로봇 = 지도 위 가운데
        x = hw / 2 - w / 2; top = Math.max(16, ceil); show.side = "";
      } else {
        var bz = parseFloat(bs.getPropertyValue("--bot-zoom")) || 1, rx = parseFloat(bs.getPropertyValue("--bot-rx")) || 0, ry = parseFloat(bs.getPropertyValue("--bot-ry")) || 0, G = 12;
        var ex = { l: bx - Math.max(rx, 30 * bz), r: bx + Math.max(rx, 30 * bz), t: Math.min(by - ry, by - 64 * bz), b: by + Math.max(ry, 16 * bz) };
        var cx = function (v) { return Math.max(8, Math.min(hw - 8 - w, v)); }, cy = function (v) { return Math.max(ceil, Math.min(floor - h, v)); };
        var C = {
          up: { d: [0, -1], x: cx(bx - w / 2), y: ex.t - G - h },
          right: { d: [1, 0], x: ex.r + G, y: cy(by - h / 2) },
          left: { d: [-1, 0], x: ex.l - G - w, y: cy(by - h / 2) },
          down: { d: [0, 1], x: cx(bx - w / 2), y: ex.b + G }
        };
        var fits = function (k) { var c = C[k]; return c.x >= 8 && c.x + w <= hw - 8 && c.y >= ceil && c.y + h <= floor; };
        var ang = parseFloat(bs.getPropertyValue("--bot-ang")), order = ["up", "right", "left", "down"];
        if (!isNaN(ang)) {
          var hx = Math.cos(ang * Math.PI / 180), hy = Math.sin(ang * Math.PI / 180);
          order = order.filter(function (k) { return C[k].d[0] * hx + C[k].d[1] * hy <= 0.5; }).concat(order.filter(function (k) { return C[k].d[0] * hx + C[k].d[1] * hy > 0.5; }));
        }
        var side = show.side && C[show.side] && fits(show.side) ? show.side : order.filter(fits)[0];
        if (!side && !show.panned && window.APRISM_MAP_CENTER_BOT) { show.panned = true; window.APRISM_MAP_CENTER_BOT(); }
        if (!side) {   // 가장 덜 겹치는 자리를 지도 안으로 밀어 넣음
          var best = null, bestA = Infinity;
          order.forEach(function (k) {
            var c = C[k], px = cx(c.x), py = cy(c.y);
            var a = Math.max(0, Math.min(px + w, ex.r) - Math.max(px, ex.l)) * Math.max(0, Math.min(py + h, ex.b) - Math.max(py, ex.t));
            if (a < bestA) { bestA = a; best = k; }
          });
          side = best; C[side].x = cx(C[side].x); C[side].y = cy(C[side].y);
        }
        show.side = side; x = C[side].x; top = C[side].y;
        if (slot.getAttribute("data-side") !== side) { slot.setAttribute("data-side", side); }
      }
      x += w / 2;   // 자리 칸은 가운데 기준(translateX -50%)
      // [12/08 디자이너] 팝오버는 로봇에서 말풍선처럼 튀어나옴 — 커지는 기준점 = 카드 안에서 본 로봇 자리(몸 가운데)
      var ox = isNaN(bx) ? w / 2 : bx - x + w / 2, oy = isNaN(by) ? 0 : by - (parseFloat(bs.getPropertyValue("--bot-head")) || 30) / 2 - top;
      slot.style.setProperty("--ox", Math.round(ox) + "px"); slot.style.setProperty("--oy", Math.round(oy) + "px");
      var sx = Math.round(x) + "px", sy = Math.round(top) + "px";
      if (slot.style.getPropertyValue("--x") !== sx) { slot.style.setProperty("--x", sx); }
      if (slot.style.getPropertyValue("--y") !== sy) { slot.style.setProperty("--y", sy); }
    }
    tagDraw();
  }
  // 지도 꼬리표 — 로봇 화면 자리(--x, --y)를 그대로 받음
  function tagDraw() {
    var mq = qs.filter(function (q) { return q.onMap; })[0];
    var botOn = botBox && !botBox.hidden && botBox.style.visibility !== "hidden";
    if (!botBox) { return; }
    // [12/08] 지도 꼬리표(판단 요청 N초) 뺌 — 로봇 머리 위 배지 하나로 상태를 읽음(디자이너)
    //   질문, 기다림, 일시정지는 프리즘 표식 하나가 모션으로 나눔(data-ask-wait 는 지도 빛 회색에 씀)
    var waiting = !!(mq && mq.st === "wait"), askNow = !!(mq && mq.st === "ask");   // askNow — 답을 기다리는 중(로봇 멈춤)
    if (waiting || askNow) { if (!botBox.hasAttribute("data-ask-wait")) { botBox.setAttribute("data-ask-wait", ""); } }   // 지도 빛 회색(로봇 라이팅: 로봇 응답 기다림)
    else if (botBox.hasAttribute("data-ask-wait")) { botBox.removeAttribute("data-ask-wait"); }
    var asking = !!(mq && botOn && (mq.st === "ask" || mq.st === "change")) && !(at === "pop" && front() === mq && !mq.closed);   // 팝오버가 로봇 위에 있으면 배지는 숨김
    prismDraw(asking ? "ask" : waiting ? "wait" : (botOn && botBox.getAttribute("data-rr") === "pause") ? "pause" : "", asking ? mq : null);
    // [12/08 디자이너] 질문 중이면 표시 자리, 카드 열림과 상관없이 늘 작고 느리게 위아래로 뜸 — 상태마다 모션 하나(질문 둥둥, 기다림 테 돎, 일시정지 숨쉬기). 팝오버가 열려 있으면 표식은 숨김(asking 거짓)
    if (prism) { if (prism.hasAttribute("data-bob") !== asking) { prism.toggleAttribute("data-bob", asking); } }
    // 오른쪽 패널 상태 줄 — 기다리는 동안 "일시정지" 대신 무엇을 기다리는지(점은 회색)
    var ban = document.querySelector(".rr-banner.is-pause"), b = ban && ban.querySelector(".rr-state b");
    if (ban) { ban.classList.toggle("is-ask-wait", waiting || askNow); }
    if (b) { setTxt(b, askNow ? "관제사 응답 기다리는 중" : waiting ? rtext(mq, "wait") : "일시정지"); }   // [12/08] 질문과 같은 값(지금 배터리에서 정한 목표 %, kindNow). 예전엔 기다리기를 누른 순간 답 글이 비어 원문 60% 가 나왔음
  }
  /* 프리즘 표식 — 질문, 기다림, 일시정지에만, 평소 없음 */
  // [12/08 3차] Figma UI_00 2354:3421 "로봇 표식 모션" — 유리 역삼각(bg/glass) 안 세모 하나(.pm)가 모양을 바꿔 가며 이어짐(CSS d 모핑)
  // [12/08 5차] 기호 없이 모션으로 나눔 — 질문 = 꽉 찬 세모(예전 남은 시간 지움은 12/08 뺌, 시간은 카드 막대에만),
  //   일시정지 = 바깥 테가 숨 쉼, 기다림 = 속에서 바깥으로 퍼짐. 지움은 테 가운데 선을 따라 그린 가림(mask)의 점선 끝을 옮김
  // [12/08 7차] 세모 모서리 살짝 둥글게(진행 막대 커서처럼, 바깥 1.5 안 구멍 1, 크기에 비례 — 모핑 모양 모두 같은 꼴 M L Q L Q L Q Z)
  // [12/08 6차] 유리 판 = 진행 막대 유리 커서(.ds-progress-cursor.is-glass)와 같은 꼴 — 판은 바깥 세모와 같은 크기(틈 없음, 12/08 디자이너), 면 흰 10% + 안쪽 테 1(흰 빛 대각선 그라데이션), 속 세모는 회색 50 + 아래 그림자
  var PRISM = '<svg viewBox="0 0 18.0234 14.1689" aria-hidden="true"><defs><linearGradient id="askGlassR" x1="0" y1="0" x2="1" y2="1"><stop class="ge-a" offset="0" stop-color="#fff" stop-opacity=".8"/><stop class="ge-b" offset=".5" stop-color="#fff" stop-opacity=".08"/><stop class="ge-c" offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>' +
    '<clipPath id="askGlassC"><path d="M1.500 0.000 L16.523 0.000 Q18.023 0.000 17.218 1.266 L9.817 12.903 Q9.012 14.169 8.207 12.903 L0.805 1.266 Q0.000 0.000 1.500 0.000 Z"/></clipPath><filter id="askPmSh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation=".6" flood-color="#000" flood-opacity=".25"/></filter></defs>' +
    '<path class="pr-bg" d="M1.500 0.000 L16.523 0.000 Q18.023 0.000 17.218 1.266 L9.817 12.903 Q9.012 14.169 8.207 12.903 L0.805 1.266 Q0.000 0.000 1.500 0.000 Z"/><path class="pr-edge" clip-path="url(#askGlassC)" d="M1.500 0.000 L16.523 0.000 Q18.023 0.000 17.218 1.266 L9.817 12.903 Q9.012 14.169 8.207 12.903 L0.805 1.266 Q0.000 0.000 1.500 0.000 Z"/><g filter="url(#askPmSh)"><path class="pm" fill-rule="evenodd" d="M1.500 0.000 L16.523 0.000 Q18.023 0.000 17.218 1.266 L9.817 12.903 Q9.012 14.169 8.207 12.903 L0.805 1.266 Q0.000 0.000 1.500 0.000 Z M4.542 2.066 L13.480 2.066 Q14.038 2.066 13.739 2.537 L9.311 9.499 Q9.012 9.970 8.713 9.499 L4.283 2.537 Q3.984 2.066 4.542 2.066 Z"/>';
  var RUN_D = "M9.0117 1.0332 L16.0308 1.0332 L9.0117 12.0693 L1.9922 1.0332 Z";
  var MASK_RUN = '<defs><mask id="askMkRun" maskUnits="userSpaceOnUse" x="-2" y="-2" width="22.03" height="18.17"><path fill="none" stroke="#4d4d4d" stroke-width="4" stroke-linejoin="miter" d="' + RUN_D + '"/><path class="pr-run" pathLength="100" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="miter" d="' + RUN_D + '"/></mask></defs>';
  function prismDraw(st, q) {
    if (!botBox) { return; }
    if (!prism) { prism = document.createElement("span"); prism.className = "ask-prism"; prism.addEventListener("click", function (e) { if (prism.getAttribute("data-st") === "ask") { reopen(e); } }); }
    if (prism.parentNode !== botBox) { botBox.appendChild(prism); }
    var key = st + ":" + (q ? q.id + q.st : "");
    if (key !== prismKey) {
      prismKey = key; prism.setAttribute("data-v", "a"); prism.setAttribute("data-st", st);
      var svg = st ? PRISM + "</g></svg>" : "";
      // [12/08 디자이너] 기다림 = 테 위 밝은 구간이 시계방향으로 돎(CSS .pr-run). 가림 안: 바탕 회색 선(테 30%로 남김) + 흰 점선 구간. 선은 테 가운데 선, 위 가운데에서 시작
      if (st === "wait") { svg = svg.replace('<path class="pm"', MASK_RUN + '<path class="pm" mask="url(#askMkRun)"'); }
      prism.innerHTML = svg;
      // [12/08 디자이너] 질문 중 남은 시간 지움은 뺌 — 남은 시간은 카드 선택지 막대 한 곳에서만. 표식은 "답하지 않은 질문 있음, 누르면 열림"만(카드를 닫으면 둥둥)
      // [12/08 디자이너] 새 질문이 올 때만 작은 점에서 세모로 뿅(말풍선 등장 값). 팝오버를 닫거나 표시 자리를 바꿔 다시 보일 때는 안 뜀
      if (st === "ask" && q && q.id !== prismPopId) { prismPopId = q.id; var ps = prism.querySelector("svg"); if (ps) { ps.classList.add("is-pop"); } }
    }
    if (prism.hidden === !!st) { prism.hidden = !st; }
  }
  // [12/08] 지도 로봇 위 질문 표식(프리즘)을 누르면 닫았던 질문 카드를 다시 열고 맨 앞으로
  function reopen(e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    var mq = qs.filter(function (q) { return q.onMap && (q.st === "ask" || q.st === "change"); })[0];
    if (!mq) { return; }
    mq.closed = false; mq.front = Date.now(); place();
  }
  setInterval(function () { if (!botBox) { botBox = document.querySelector("[data-map-bot]"); host = botBox && botBox.parentNode; } tagDraw(); }, 200);   // 질문 없이 일시정지만 해도 표식이 뜨게
  function setAt(m) {
    at = m;
    document.documentElement.setAttribute("data-ask-at", m);   // [12/08] 실험 판 자리: 대화형(위쪽)이면 아래, 그 밖은 위
    Object.keys(slots).forEach(function (k) { slots[k].hidden = k !== m; });
    if (talk) { talk.hidden = m !== "talk"; }
    place();
  }

  /* ---------- 대화형(12/02 기본) — 상자 없이 요소만: 얼굴, 이름, 남은 초, 로봇 말, 사진, 선택지 목록. 지도 중앙 하단
   *   디자이너 레퍼런스: 동물의 숲(이름 탭 + 말 + 오른쪽 선택지), 중국 전기차 HUD(판 없이 글과 아이콘만 장면 위에)
   *   맨 앞 질문 하나만 크게, 나머지는 위쪽 한 줄 칩(누르면 맨 앞으로) */
  var talk = null, talkKey = "", talkId = null;
  function front() {
    return qs.filter(function (q) { return q.st !== "gone" && !(q.st === "wait"); })
      .sort(function (a, b) { return (b.front || 0) - (a.front || 0) || a.t0 - b.t0; })[0] || null;
  }
  function talkDraw() {
    if (!host) { return; }
    if (!talk) {
      talk = document.createElement("div");
      talk.className = "talk";
      talk.innerHTML = '<div class="talk-blur" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="talk-row"></div><p class="talk-next"></p>';   // [12/08] 흐림 층 넷(아래로 갈수록 옅게, CSS .talk-blur)
      host.insertBefore(talk, host.firstChild);   // 지도 칸 맨 앞 — 같은 z 의 설비 카드, 로봇 표식이 위로
      talk.addEventListener("click", function (e) {
        var c = e.target.closest("[data-front]");
        if (c) { var t = qs.filter(function (q) { return q.id === +c.getAttribute("data-front"); })[0]; if (t) { t.front = Date.now(); } return; }
        var ph = e.target.closest(".talk-photo"); if (ph) { ph.classList.toggle("is-big"); return; }
        var b = e.target.closest("[data-ask]"), q = front();
        if (b && q) { press(q, b.getAttribute("data-ask")); }
      });
    }
    talk.hidden = false;
    var q = front();
    // [12/08] 위쪽 칩 뺌 — 질문은 줄 세움(뒤 질문의 10초는 화면에 나올 때부터, tick). 대화 아래엔 남은 질문 수만
    var nx = qs.filter(function (o) { return o !== q && (o.st === "ask" || o.st === "change"); }).length;
    setTxt(talk.querySelector(".talk-next"), nx ? "다음 질문 " + nx : "");
    var row = talk.querySelector(".talk-row");
    var key = q ? q.id + ":" + q.st : "";
    if (key !== talkKey) {
      talkKey = key;
      row.innerHTML = q ? talkHTML(q) : "";
      talk.classList.toggle("is-empty", !q);
      // [12/08 디자이너] 상단 중앙은 새 질문이 뜰 때만 위에서 아래로 들어옴(같은 질문의 상태 바뀜은 그대로)
      if (q && q.id !== talkId) { row.classList.remove("is-enter"); void row.offsetWidth; row.classList.add("is-enter"); }
      talkId = q ? q.id : null;
    }
    if (!q) { return; }
    var left = Math.max(0, SEC - (Date.now() - (q.st === "change" ? q.cAt : q.t0)) / 1000);   // 다른 선택은 누른 때부터 10초
    talk.querySelectorAll("[data-vleft]").forEach(function (e) { setTxt(e, Math.ceil(left) + "초"); });
    if (q.st === "ask" || q.st === "change") { row.style.setProperty("--ask-p", (left / SEC).toFixed(3)); }
    if (q.st === "auto") { talk.querySelectorAll("[data-dleft]").forEach(function (e) { setTxt(e, Math.max(0, Math.ceil(q.doneSec - (Date.now() - q.doneAt) / 1000)) + "초"); }); }
    if (q.st === "auto" || q.st === "done") { row.style.setProperty("--ask-p", Math.max(0, (q.doneSec - (Date.now() - q.doneAt) / 1000) / q.doneSec).toFixed(3)); }
  }
  function talkHTML(q) {
    var k = q.k || KIND[q.kind], st = q.st;
    // [12/08] 질문 중 지도 로봇이면 이름 줄 없이 말부터(시점 보기 버튼은 디자이너 요청으로 뺌). 다른 로봇 질문, 결과 줄은 이름 그대로
    var who = "";   // [12/08 디자이너] 상단 중앙은 로봇 이름 줄 없이 말부터(다른 선택, 결과 줄도)
    // [12/08 3차] 결과는 한 줄(Figma 2338:2923) — 누가 정했는지 보조 줄은 대화형에서 뺌(카드, 패널은 그대로)
    if (st !== "ask" && st !== "change" && q.onMap) { who = ""; }
    var body = (st === "ask" || st === "change") ? '<p class="talk-say is-q">' + k.say.join("<br>")   /* [12/08 디자이너] 문장 끝마다 줄바꿈 */ + "</p>" : '<p class="talk-say">' + (q.reply || "") + "</p>";
    var acts = "";
    if (st === "ask" || st === "change") {
      acts = '<ol class="talk-acts" aria-label="로봇에게 보낼 응답">' + k.opts.map(function (o) {
        var d = (st === "ask" || st === "change") && o.id === k.def;   // [12/08] 다른 선택도 남은 시간(10초)을 기본값 줄에
        return '<li><button type="button" data-ask="' + o.id + '"' + (d ? ' class="is-default"' : "") + "><b>" + o.name + (d ? '<span class="talk-check" aria-label="기본값"></span>' : "") + "</b>" + (d ? '<span class="talk-v"><em data-vleft></em></span><i></i>' : "<span></span>") + "</button></li>";
      }).join("") + "</ol>";
    } else if (st === "auto") {
      // [12/08 4차] Figma 2345:2981 — 결과 한 줄 아래 [다른 선택하기] Small 26(글 너비만큼), 버튼 면이 남은 시간만큼 왼쪽부터 차 있다가 줄어듦(--ask-p)
      acts = '<button type="button" class="btn btn-secondary is-xs talk-again" data-ask="change">다른 선택하기</button>';
    }
    return '<div class="talk-main">' + who + body + (st === "ask" && q.onMap ? '<button type="button" class="talk-link" data-ask="chase">로봇 시점으로 보기</button>' : "") + "</div>" +
      (st === "ask" || st === "change" ? '<button type="button" class="talk-photo" style="background-image:url(' + PHOTO + ')" aria-label="로봇 카메라 사진 크게 보기"><span>로봇 카메라</span></button>' : "") +
      acts;
  }
  setInterval(skipDraw, 500);   // 질문이 끝난 뒤에도 목록 표시 유지
  (function loop() { if (qs.length || (botBox && botBox.hasAttribute("data-ask-wait")) || (talk && !talk.classList.contains("is-empty"))) { place(); } requestAnimationFrame(loop); })();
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
  // [12/08] v7.1 관제(main-v7-1)에도 실음 — 실험 판 대신 지도 아래 상태 선택판(.rsim, route-sim.js)에 "로봇 질문" 줄로 합침(디자이너)
  var LAB = /lab-robot-ask/.test(location.pathname);
  if (LAB) { document.documentElement.setAttribute("data-ask-lab", ""); }
  // 지도 효과, 그림자는 처음 세울 때 정해지므로 저장값을 바꾸고 다시 불러옴(관제 껍데기 안에서는 주소 바꾼 것이 안 남아 저장값을 씀). 이 탭을 닫을 때까지 다른 화면에도 그대로
  function setLite(on) {
    try {
      sessionStorage.setItem("aprism-lite-force", on ? "1" : "0");
      if (!on) { localStorage.removeItem("aprism-lite-auto"); }   // 이 기기 "느린 PC" 기록도 지움
    } catch (e) { return; }
    var qs2 = location.search.slice(1).split("&").filter(function (p) { return p && !/^lite(=|$)/.test(p); }).join("&");   // 주소의 lite 가 저장값을 덮지 않게. 나머지 값은 글자 그대로 둠(URLSearchParams 는 쉼표, 콜론을 %2C 로 바꿔 fxset 을 못 읽게 함)
    history.replaceState(history.state, "", location.pathname + (qs2 ? "?" + qs2 : "") + location.hash);
    location.reload();
  }
  window.addEventListener("aprism:lite", function () { var b = lab && lab.querySelector('[data-lab="lite"]'); if (b) { b.setAttribute("aria-pressed", "true"); } });   // 느린 PC 에서 저절로 켜질 때
  function build() {
    var rs = LAB ? null : document.querySelector(".rsim");
    if (!LAB && !rs) { setTimeout(build, 300); return; }   // 상태 선택판이 먼저 생겨야 함
    lab = document.createElement("div");
    lab.className = LAB ? "ask-lab" : "rsim-ask";
    lab.setAttribute("role", "group");
    lab.setAttribute("aria-label", LAB ? "질의 응답 실험" : "로봇 질문 시뮬레이션");
    lab.innerHTML = (LAB ? '<span>지도 로봇 질문</span>' : "<span>로봇 질문</span>") +
      Object.keys(KIND).map(function (k) { return '<button type="button" data-kind="' + k + '">' + KIND[k].what + "</button>"; }).join("") +
      '<span class="ask-lab-gap"></span>' +
      '<button type="button" data-lab="clear" hidden>충전 60% 도달</button>' +
      
      '<span class="ask-lab-gap"></span><span>카드 자리</span><button type="button" data-at="talk">상단 중앙</button><button type="button" data-at="bottom">중앙 하단</button><button type="button" data-at="pop">팝오버</button>' +
      '<span class="ask-lab-gap"></span><button type="button" data-lab="sound" aria-pressed="false">소리</button><button type="button" data-lab="log">조치 이력 0</button>';
    if (!LAB) {
      // [12/08 디자이너] v7.1 상태 선택판 정리 — 왼쪽 이름 칸 + 줄 넷(로봇 상태 / 알림 시뮬레이션 / 로봇 질문 / 질문 표시). 판(route-sim.js)의 상태 칩, 델타, 통신 묶음을 이 줄들로 옮김(묶음마다 제 클릭 처리라 옮겨도 그대로)
      var K = Object.keys(KIND).map(function (k) { return '<button type="button" data-kind="' + k + '">' + KIND[k].what + "</button>"; }).join("");
      lab.className = "rsim-rows";
      lab.innerHTML =
        '<div class="rsim-row" data-row="state"><span class="rsim-lbl">로봇 상태</span></div>' +
        '<div class="rsim-row" data-row="sim"><span class="rsim-lbl">알림</span></div>' +
        '<div class="rsim-row"><span class="rsim-lbl">로봇 질문</span><span class="rsim-grp">' + K + '<button type="button" data-lab="clear" hidden>충전 60% 도달</button></span>' +
          '<span class="rsim-grp is-end"><button type="button" data-lab="sound" aria-pressed="false">소리</button><button type="button" data-lab="log">조치 이력 0</button></span></div>' +
        // [12/23 디자이너] 가벼운 모드 켜고 끄기 — 주소 ?lite=1, ?lite=0 과 같음(ds-v7.js)
        (V72 ? '<div class="rsim-row"><span class="rsim-lbl">화면</span><span class="rsim-grp"><button type="button" data-lab="lite" aria-pressed="' + !!window.APRISM_LITE + '" title="누르면 화면을 다시 불러옴">가벼운 모드</button></span></div>' : '') +
        (V72 ? '' :   // [12/21 디자이너] v7.2 는 카드 자리 확정(상단 중앙 카드) — 질문 표시 줄을 뺌(주소 ?at= 로만 바꿈)
        '<div class="rsim-row"><span class="rsim-lbl">질문 표시</span><span class="rsim-grp"><span class="rsim-sub">카드 자리</span><button type="button" data-at="talk">상단 중앙</button><button type="button" data-at="bottom">중앙 하단</button><button type="button" data-at="pop">팝오버</button></span></div>');
      var chips = rs.querySelector(".rsim-chips"), simRow = lab.querySelector('[data-row="sim"]');
      Array.prototype.forEach.call(chips.querySelectorAll(".rsim-dsim"), function (g) { simRow.appendChild(g); });
      lab.querySelector('[data-row="state"]').appendChild(chips);
      rs.insertBefore(lab, rs.querySelector(".rsim-bar"));
      rs.classList.add("has-rows");
      // [12/08 디자이너] 접혔을 때 = 글 "로봇 상태 설정" + 펼침 단추(글을 눌러도 펼침)
      var fb = rs.querySelector(".rsim-fold");
      if (fb && !rs.querySelector(".rsim-fold-lbl")) {
        var fl = document.createElement("button"); fl.type = "button"; fl.className = "rsim-fold-lbl"; fl.textContent = "로봇 상태 설정";
        fl.addEventListener("click", function () { fb.click(); });
        rs.insertBefore(fl, fb);
      }
      // [12/08 디자이너] 판은 화면 오른쪽 아래(웨이포인트 패널과 겹쳐도 됨) — 중앙 하단 질문 카드를 가리지 않게. 자리는 CSS(.rsim.has-rows)
    }
    if (LAB) { document.body.appendChild(lab); }
    lab.querySelectorAll("[data-at]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.at === at)); });
    var others = ["r02", "r07", "r09"], oi = 0, kinds = ["shot", "reach", "battery"];
    lab.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      if (b.dataset.kind === "shot") { simGo(); atPoint(function () { ask("shot", null, true); }); return; }   // [12/09] 촬영 실패는 지점에 닿아 찍다가 남 — 길 위에서 묻고 지점까지 걸어가며 "다시 촬영 중"이던 것
      if (b.dataset.kind) { simGo(); setTimeout(function () { ask(b.dataset.kind, null, true); }, 600); return; }
      if (b.dataset.at) { setAt(b.dataset.at); lab.querySelectorAll("[data-at]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); return; }
      var l = b.dataset.lab;
      if (l === "other") { ask(kinds[oi % 3], others[oi % 3], false); oi += 1; }
      else if (l === "clear") { clear(); }
      else if (l === "lite") { setLite(!window.APRISM_LITE); }
      else if (l === "sound") { soundOn = !soundOn; b.setAttribute("aria-pressed", String(soundOn)); }
      else if (l === "log") { logBox.hidden = !logBox.hidden; }
    });
    logBox = document.createElement("section");
    logBox.className = "ask-log"; logBox.hidden = true;
    logBox.innerHTML = "<h2>조치 이력 (" + (LAB ? "실험실" : "시연") + " 기록)</h2><p>아직 기록 없음</p><ol></ol>";
    document.body.appendChild(logBox);
    // [12/08] 상태 줄 가운데 남은 시간 알약(.ask-pill)은 뺌(디자이너) — 지도 배지 "?"와 카드의 남은 초가 같은 말을 함
    window.APRISM_ASK = { ask: ask, list: function () { return qs; }, log: log, KIND: KIND };
    // [12/09] 일시정지 아랫줄(route-sim.js "자동복귀까지") — 답을 기다리는 동안은 실제로 일어날 일: 응답 없으면 N초 뒤 기본값
    window.APRISM_PAUSE_NOTE = function () {
      var cq = qs.filter(function (q) { return q.onMap && q.st === "wait" && q.kind === "battery" && q.bat != null; })[0];
      if (cq) { return "배터리 " + cq.bat + "% 충전 중, " + ((cq.k && cq.k.goal) || 60) + "%가 되면 다시 이동"; }   // [12/09] 기다리는 동안 아랫줄 = 지금 충전량과 다음 일
      var mq = qs.filter(function (q) { return q.onMap && q.st === "ask"; })[0];
      if (!mq) { return null; }
      var left = Math.max(0, Math.ceil(SEC - (Date.now() - mq.t0) / 1000)), d = (mq.k || KIND[mq.kind]).def;
      return "응답 없으면 " + left + "초 뒤 " + oname(mq.kind, d);
    };
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", build); } else { build(); }
})();
