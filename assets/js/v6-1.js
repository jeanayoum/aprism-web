/*
 * [12/08] 안전진단 v6.1 주소 잇기 — 안전진단은 v6 으로 결정(디자이너, v7 · v8 은 rejected). safety-v6-1.html 에만 싣는다.
 *   화면 모양은 v6 그대로(v7.js 를 싣지 않음 — v7 계정 메뉴, 글자 바꾸기 등이 끼어들지 않게).
 *   주소만: 안전진단 → safety-v6-1, 관제 여섯 장(미션 설정, 사전 점검, 통합 순회 현황, 미션 관제, 알림 센터, 관제 껍데기) → 작업판 v7.1. 보고서는 v6 그대로
 *   1) JS 가 부르는 window.aprismHref  2) 링크 · iframe 등의 속성(바뀔 때마다)  3) 그래도 빠진 이동은 Navigation API 로
 */
(function () {
  "use strict";
  var RX_CTRL = /(^|\/)(mission-setup|mission-precheck|building|main|control|alert-center)-v[67]\.html(?=$|[?#])/;
  var RX_SAFE = /(^|\/)safety-v[678](-[ab]|-study)?\.html(?=$|[?#])/;
  function to61(u) {
    if (typeof u !== "string") { return u; }
    return u.replace(RX_CTRL, "$1$2-v7-1.html").replace(RX_SAFE, "$1safety-v6-1.html");
  }
  window.aprismHref = to61;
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
