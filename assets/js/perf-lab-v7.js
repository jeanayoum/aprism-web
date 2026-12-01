/*
 * [12/01] 성능 실험실 — screens/lab-perf-v7.html 만 읽는다(관제 화면 main-v7.html 을 tools/build-lab-perf.py 로 복제한 판).
 *   느린 사무용 노트북(LG gram, 클라이언트 검토 기기)에서 버벅임을 줄이는 방법을 하나씩 켜고 끄며 견준다.
 *   모양이 바뀌는 것만 여기서 고른다. 모양이 그대로인 고침(스타일 다시 계산 줄이기 등)은 운영에 이미 들어가 있다.
 *
 *   1. 지도 효과 단계   자동 · 높음(운영) · 중간 · 낮음 · 끔 — map-fx-v6.js tier()
 *   2. 뒤 흐림         켬(운영) · 끔(흐림 대신 바탕을 진하게)
 *   3. 지도 위 반복 모션 그대로(운영) · 멈춤
 *   4. 지도 다시 그리기 자동 묶음(운영) · 늘 60 · 늘 30 — map-v6.js APRISM_MAP_GOV
 *   5. 지도 캔버스 불투명, 성능 그래픽 칩 요청 — 지도를 만들 때 정해져 새로 고침
 *   값은 localStorage 에 남는다. 아래 배지에 화면 갱신 수 · 지도 그린 수 · 끊긴 프레임 · 그리기 명령 수를 띄운다.
 */
(function () {
  "use strict";
  var KEY = "aprism-perf-lab";
  var DEF = { tier: "high", blur: "on", motion: "on", cap: "auto", opaque: false, power: false };
  var V = {};
  try { V = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { V = {}; }
  Object.keys(DEF).forEach(function (k) { if (!(k in V)) { V[k] = DEF[k]; } });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(V)); } catch (e) { /* 저장 못 해도 이번 화면에는 적용 */ } }

  // 지도를 만들 때 읽는 값(map-v6.js) — 이 스크립트는 <head> 에서 지도보다 먼저 돈다
  window.APRISM_PERF = { opaque: !!V.opaque, power: !!V.power };

  var autoTier = "high", autoNote = "";

  /* ---------- 1. 지도 효과 단계 ---------- */
  function fx() { return window.APRISM_MAP_FX && window.APRISM_MAP_FX.tier ? window.APRISM_MAP_FX : null; }
  function applyTier() {
    var f = fx();
    if (!f) { setTimeout(applyTier, 300); return; }
    f.tier(V.tier === "auto" ? autoTier : V.tier);
  }

  /* ---------- 2. 뒤 흐림 ---------- */
  var blurred = [];   // [요소, 원래 인라인 바탕, 우선순위]
  var blurSheet = null;
  function rgba(s) {
    var m = /rgba?\(([^)]+)\)/.exec(s || "");
    if (!m) { return null; }
    var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  // 측정을 흐리지 않게 — 처음엔 화면 전체를 한 번, 그 뒤로는 새로 붙은 요소만 본다(매초 전체를 훑으면 그것도 스타일 계산이다)
  function blurScan(root) {
    if (V.blur !== "off") { return; }
    var list = root ? [root].concat(Array.prototype.slice.call(root.querySelectorAll("*"))) : document.body.querySelectorAll("*");
    Array.prototype.forEach.call(list, function (el) {
      if (el.hasAttribute("data-perf-blur")) { return; }
      var cs = getComputedStyle(el), bf = cs.backdropFilter || cs.webkitBackdropFilter;
      if (!bf || bf === "none") { return; }
      el.setAttribute("data-perf-blur", "");
      blurred.push([el, el.style.getPropertyValue("background-color"), el.style.getPropertyPriority("background-color")]);
      el.style.setProperty("backdrop-filter", "none", "important");
      el.style.setProperty("-webkit-backdrop-filter", "none", "important");
      // 흐림이 가리던 만큼 바탕을 진하게 — 남은 투명도의 55% 를 채운다(지도는 아직 살짝 비친다)
      var c = rgba(cs.backgroundColor);
      if (c && c.a > 0 && c.a < 1) {
        var a = c.a + (1 - c.a) * 0.55;
        el.style.setProperty("background-color", "rgba(" + c.r + "," + c.g + "," + c.b + "," + a.toFixed(3) + ")", "important");
      }
    });
  }
  function applyBlur() {
    if (!blurSheet) { blurSheet = document.createElement("style"); document.head.appendChild(blurSheet); }
    // 가상 요소(::before · ::after)의 흐림은 인라인으로 못 건드려 규칙으로 끈다(바탕 보정은 없음)
    blurSheet.textContent = V.blur === "off" ? "body *::before, body *::after { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }" : "";
    if (V.blur === "off") { blurScan(); return; }
    blurred.forEach(function (b) {
      var el = b[0];
      el.removeAttribute("data-perf-blur");
      el.style.removeProperty("backdrop-filter");
      el.style.removeProperty("-webkit-backdrop-filter");
      if (b[1]) { el.style.setProperty("background-color", b[1], b[2]); } else { el.style.removeProperty("background-color"); }
    });
    blurred = [];
  }

  /* ---------- 3. 지도 위 반복 모션 ---------- */
  var paused = [];
  function mapRect() { var v = document.querySelector(".map-canvas") || document.querySelector(".map-view"); return v ? v.getBoundingClientRect() : null; }
  function motionScan() {
    if (V.motion !== "off" || !document.getAnimations) { return; }
    var mr = mapRect();
    if (!mr) { return; }
    document.getAnimations().forEach(function (an) {
      if (an.playState !== "running" || paused.indexOf(an) >= 0) { return; }
      var ef = an.effect, el = ef && ef.target;
      if (!el || !el.getBoundingClientRect || ef.getComputedTiming().iterations !== Infinity) { return; }
      if (el.closest(".right-panel, .ds-gnb, .status-bar, .gnb-rail, [data-perf-panel]")) { return; }   // 지도 위가 아닌 판의 모션은 그대로
      var r = el.getBoundingClientRect();
      if (r.right < mr.left || r.left > mr.right || r.bottom < mr.top || r.top > mr.bottom) { return; }
      an.pause();
      paused.push(an);
    });
  }
  function applyMotion() {
    if (V.motion === "off") { motionScan(); return; }
    paused.forEach(function (an) { try { an.play(); } catch (e) { /* 이미 사라진 모션 */ } });
    paused = [];
  }

  /* ---------- 4. 지도 다시 그리기 ---------- */
  function applyCap() {
    var G = window.APRISM_MAP_GOV;
    if (!G) { setTimeout(applyCap, 300); return; }
    if (V.cap === "auto") { if (!G.lab) { return; } G.auto = true; G.cap = 0; G.t0 = 0; G.prev = 0; G.iv = []; }
    else { G.auto = false; G.cap = V.cap === "30" ? 1000 / 30 : 0; }
    G.lab = true;
  }

  /* ---------- 측정 ---------- */
  var M = { tick: 0, raf: 0, long: 0, last: 0, n0: 0, t0: 0, pageFps: 0, mapFps: 0, longPerS: 0, slow: 0 };
  function rafTick(t) {
    if (M.last && t - M.last > 50) { M.long += 1; }   // 0.05초 넘게 걸린 갱신 = 눈에 띄는 끊김
    M.last = t; M.raf += 1;
    requestAnimationFrame(rafTick);
  }
  function sample() {
    var now = performance.now(), G = window.APRISM_MAP_GOV, n = G && G.n || 0;
    if (M.t0) {
      var s = (now - M.t0) / 1000;
      M.pageFps = Math.round(M.raf / s);
      M.mapFps = Math.round((n - M.n0) / s);
      M.longPerS = M.long / s;
    }
    M.t0 = now; M.raf = 0; M.long = 0; M.n0 = n;
    autoStep();
    if (++M.tick % 3 === 0) { motionScan(); }   // 새로 뜬 핀의 모션도 잡는다(3초마다)
    if (M.tick % 5 === 0) { blurScan(); }   // 클래스로 뜨는 판(팝오버 등)은 5초마다 한 번 훑어 잡는다
    badge();
  }
  // 자동 — 화면 갱신이 초당 45번 밑으로 2초 이어지면 한 단계 내린다(올리지는 않는다). 처음 4초(굽기 · 준비)는 보지 않는다
  var started = performance.now(), holdUntil = 0;
  function autoStep() {
    if (V.tier !== "auto" || !fx() || !M.pageFps) { return; }
    var now = performance.now();
    if (now - started < 4000 || now < holdUntil) { return; }
    M.slow = M.pageFps < 45 ? M.slow + 1 : 0;
    if (M.slow < 2) { return; }
    var next = { high: "mid", mid: "low" }[autoTier];
    if (!next) { return; }
    autoNote = "초당 " + M.pageFps + "번이라 " + NAME[autoTier] + "에서 " + NAME[next] + "으로 내림";
    autoTier = next; M.slow = 0; holdUntil = now + 3000;
    applyTier(); syncPanel();
  }

  /* ---------- 판 ---------- */
  var NAME = { auto: "자동", high: "높음", mid: "중간", low: "낮음", off: "끔" };
  var ROWS = [
    ["tier", "지도 효과 단계", [["auto", "자동"], ["high", "높음 (운영)"], ["mid", "중간"], ["low", "낮음"], ["off", "끔"]],
      "중간: 빛 번짐을 반 크기로 계산, 모서리 다듬기 줄임\n낮음: 빛 번짐 끔, 모서리 다듬기 끔\n끔: 효과 없이 2배로 직접 그림(예전 운영)\n자동: 높음에서 시작, 느리면 한 단계씩 내림"],
    ["blur", "패널 뒤 흐림", [["on", "켬 (운영)"], ["off", "끔"]], "끄면 흐림 대신 패널 바탕을 진하게 함"],
    ["motion", "지도 위 반복 모션", [["on", "그대로 (운영)"], ["off", "멈춤"]], "지도 칸 위의 무한 반복 CSS 모션(맥동, 점멸, 빛)만 멈춤"],
    ["cap", "지도 다시 그리기", [["auto", "자동 묶음 (운영)"], ["60", "늘 60"], ["30", "늘 30"]], "자동: 느린 기기로 보이면 초당 30번으로 묶음"],
    ["opaque", "지도 캔버스 불투명", [[false, "투명 (운영)"], [true, "불투명"]], "바꾸면 새로 고침", true],
    ["power", "성능 그래픽 칩 요청", [[false, "기본 (운영)"], [true, "요청"]], "그래픽 칩이 둘인 노트북만 차이, 바꾸면 새로 고침", true]
  ];
  var panel = null, tag = null;
  function build() {
    panel = document.createElement("aside");
    panel.className = "perf-lab";
    panel.setAttribute("data-perf-panel", "");
    var h = '<div class="perf-lab-head"><b>성능 실험실</b><button type="button" class="perf-lab-fold" aria-expanded="true">접기</button></div><div class="perf-lab-body">';
    ROWS.forEach(function (r) {
      h += '<div class="perf-lab-row"><div class="perf-lab-name">' + r[1] + '</div><div class="perf-lab-seg" role="group" aria-label="' + r[1] + '">';
      r[2].forEach(function (o) { h += '<button type="button" data-k="' + r[0] + '" data-v="' + String(o[0]) + '">' + o[1] + "</button>"; });
      h += '</div><div class="perf-lab-help">' + r[3].replace(/\n/g, "<br>") + "</div></div>";
    });
    h += '<div class="perf-lab-row perf-lab-auto" hidden></div><button type="button" class="perf-lab-reset">처음 값으로 (운영과 같게)</button></div>';
    panel.innerHTML = h;
    document.body.appendChild(panel);
    panel.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) { return; }
      if (b.classList.contains("perf-lab-fold")) {
        var open = panel.classList.toggle("is-folded");
        b.textContent = open ? "펼치기" : "접기";
        b.setAttribute("aria-expanded", String(!open));
        return;
      }
      if (b.classList.contains("perf-lab-reset")) {
        var reload = V.opaque || V.power;
        V = JSON.parse(JSON.stringify(DEF)); save();
        if (reload) { location.reload(); return; }
        applyAll(); return;
      }
      var k = b.getAttribute("data-k"), raw = b.getAttribute("data-v"), v = raw === "true" ? true : raw === "false" ? false : raw;
      if (!k || V[k] === v) { return; }
      V[k] = v; save();
      var row = ROWS.filter(function (r) { return r[0] === k; })[0];
      if (row[4]) { location.reload(); return; }
      if (k === "tier") { autoTier = "high"; autoNote = ""; started = performance.now(); applyTier(); }
      if (k === "blur") { applyBlur(); }
      if (k === "motion") { applyMotion(); }
      if (k === "cap") { applyCap(); }
      syncPanel();
    });
    tag = document.createElement("div");
    tag.className = "perf-lab-tag";
    panel.insertBefore(tag, panel.querySelector(".perf-lab-body"));   // 판 안 제목 아래 — 접어도 보인다
    syncPanel();
  }
  function syncPanel() {
    if (!panel) { return; }
    Array.prototype.forEach.call(panel.querySelectorAll("[data-k]"), function (b) {
      var on = String(V[b.getAttribute("data-k")]) === b.getAttribute("data-v");
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    var a = panel.querySelector(".perf-lab-auto");
    a.hidden = V.tier !== "auto";
    a.textContent = "자동 지금: " + NAME[autoTier] + (autoNote ? ", " + autoNote : "");
  }
  function badge() {
    if (!tag) { return; }
    var f = fx(), st = f && f.stats ? f.stats() : null, G = window.APRISM_MAP_GOV;
    var lines = [
      "화면 갱신 " + (M.pageFps || "–") + "/초, 끊김 " + M.longPerS.toFixed(1) + "/초",
      "지도 그리기 " + (M.mapFps || 0) + "/초" + (G && G.cap ? " (30 묶음)" : ""),
      st ? "그리기 명령 " + st.calls + ", 삼각형 " + Math.round(st.tris / 1000) + "천" : ""
    ];
    tag.textContent = lines.filter(Boolean).join("\n");
  }

  function applyAll() { applyTier(); applyBlur(); applyMotion(); applyCap(); syncPanel(); }

  function start() {
    new MutationObserver(function (ms) {
      if (V.blur !== "off") { return; }
      ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1 && !n.closest("[data-perf-panel]")) { blurScan(n); } }); });
    }).observe(document.body, { childList: true, subtree: true });
    build();
    applyAll();
    requestAnimationFrame(rafTick);
    setInterval(sample, 1000);
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
