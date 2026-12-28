/*
 * [12/08] 안전진단 v6.1 주소 잇기 — 안전진단은 v6 으로 결정(디자이너, v7 · v8 은 rejected). safety-v6-1.html 에만 싣는다.
 *   v7.js 는 싣지 않는다 — v7.js 주소 잇기가 안전진단을 v7 로 보내므로. 공용 CSS, 알림 데이터는 화면이 따로 싣는다.
 *   주소만: 안전진단 → safety-v6-1, 관제 여섯 장(미션 설정, 사전 점검, 통합 순회 현황, 미션 관제, 알림 센터, 관제 껍데기) → 작업판 v7.1, 보고서 → v7(12/08 디자이너)
 *   1) JS 가 부르는 window.aprismHref  2) 링크 · iframe 등의 속성(바뀔 때마다)  3) 그래도 빠진 이동은 Navigation API 로
 */
(function () {
  "use strict";
  var RX_CTRL = /(^|\/)(mission-setup|mission-precheck|building|main|control|alert-center)-v[67]\.html(?=$|[?#])/;
  var RX_SAFE = /(^|\/)safety-v[678](-[ab]|-study)?\.html(?=$|[?#])/;
  // [12/21 v6.2] safety-v6-2.html 도 이 파일을 씀 — v6.2 에서는 관제를 v7.2, 안전진단을 v6.2 로(12/18 클라이언트 회신 반영본)
  // [12/28 v8] v6.2 는 관제 v8 과 한 벌. 멈춘 v7.2 에서 들어왔을 때만 v7.2 로 돌아감
  var MEM = null; try { MEM = sessionStorage.getItem("aprism-bundle"); } catch (e) { MEM = null; }
  var V62 = /\/safety-v6-2\.html$/.test(location.pathname), CV = V62 ? (MEM === "v7-2" ? "v7-2" : "v8") : "v7-1", SV = V62 ? "safety-v6-2" : "safety-v6-1";
  try { sessionStorage.setItem("aprism-bundle", CV); } catch (e) { /* 저장 막힘 */ }
  function to61(u) {
    if (typeof u !== "string") { return u; }
    if (V62) { u = u.replace(/(^|\/)(mission-setup|mission-precheck|building|main|control|alert-center)-v7-[12]\.html(?=$|[?#])/, "$1$2-" + CV + ".html").replace(/(^|\/)safety-v6-1\.html(?=$|[?#])/, "$1safety-v6-2.html"); }
    return u.replace(RX_CTRL, "$1$2-" + CV + ".html").replace(RX_SAFE, "$1" + SV + ".html").replace(/(^|\/)report-v6\.html(?=$|[?#])/, "$1report-v7.html");
  }
  window.aprismHref = to61;
  window.APRISM_VER = 7;   // 공용 JS 가 v7 화면으로 읽는 표시(v7.js 와 같은 값)
  var ATTRS = ["href", "src", "data-goto", "data-monitor-href", "data-modal-confirm", "action"];
  function fix(el) {
    if (!el || !el.getAttribute) { return; }
    // GNB [관제]는 safety.js 가 "control-v6" 로 찾아 미션 주소를 붙인다(그때 aprismHref 로 v7.1 이 됨) — 먼저 바꾸면 못 찾으므로 그대로 두고, 눌렀을 때는 아래 Navigation API 가 잇는다
    if (el.classList && el.classList.contains("gnb-item") && /control-v6\.html/.test(el.getAttribute("href") || "")) { return; }
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v) { var t = to61(v); if (t !== v) { el.setAttribute(ATTRS[i], t); } }
    }
  }
  function sweep(root) {
    if (!root || root.nodeType !== 1) { return; }
    fix(root);
    var list = root.querySelectorAll("[href],[src],[data-goto],[data-monitor-href],[data-modal-confirm],[action]");
    for (var i = 0; i < list.length; i++) { fix(list[i]); }
  }
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { if (m.type === "attributes") { fix(m.target); } else { m.addedNodes.forEach(sweep); } });
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ATTRS });
  document.addEventListener("DOMContentLoaded", function () { sweep(document.documentElement); });
  if (window.navigation) {
    window.navigation.addEventListener("navigate", function (e) {
      if (!e.cancelable || e.hashChange || e.downloadRequest) { return; }
      var u = e.destination.url, t = to61(u);
      if (t === u) { return; }
      e.preventDefault();
      location.href = t;
    });
  }
})();
