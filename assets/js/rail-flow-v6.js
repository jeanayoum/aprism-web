/*
 * [11/03 v6] 웨이포인트 레일 "지금 가는 길" 빛줄기 — 한 줄로 이어 흐르게(디자이너 "빛이 다 끊긴 채로").
 *   예전엔 위 칸 선(rail-line) · 지금 칸 머리(rail-stub)에 따로 흘러 칸 경계에서 사라졌다 다시 나타났고(0.9초 늦춤), 고리 자리엔 빛이 없었다.
 *   지나온 지점 점 가운데 → 지금 지점 고리 가운데를 덮는 판(.rail-flow) 하나를 레일 위에 얹고 그 안에서만 빛 띠가 흐른다.
 *   이동 중(.rr-flow)에만 흐른다 — route-sim 이 켜고 끈다. 판 자리는 목록이 바뀌거나 스크롤 · 크기가 바뀔 때 다시 잰다.
 */
(function () {
  "use strict";
  var tl = null, flow = null, raf = 0;

  function place() {
    raf = 0;
    tl = tl || document.querySelector("[data-timeline]");
    if (!tl) { return; }
    // [11/03] 지나온 길 점선 위상 — 칸 선 · 칸 머리 · 표식 자리가 따로 점선을 시작해 경계마다 간격이 어긋났다. 목록 맨 위에서 6 마다 오게 맞춘다
    // [12/01] 다 재고 나서 한꺼번에 쓴다 — 하나 쓰고 다음 것을 재면 그때마다 화면 전체 배치를 다시 계산했다(느린 노트북 버벅임)
    var hb = tl.getBoundingClientRect();
    var dys = Array.prototype.map.call(tl.querySelectorAll(".timeline-item.is-done .rail-stub, .timeline-item.is-done .rail-line, .timeline-item.is-done .rail-mark"), function (el) {
      var y = el.getBoundingClientRect().top - hb.top + tl.scrollTop;
      return [el, (-(((y % 6) + 6) % 6)).toFixed(2) + "px"];
    });
    var run = tl.querySelector(".timeline-item.is-running"), prev = run && run.previousElementSibling;
    var a = prev && (prev.querySelector(".rail-mark") || prev.querySelector(".rail-capsule"));
    var b = run && run.querySelector(".rail-mark");
    if (!flow) { flow = document.createElement("span"); flow.className = "rail-flow"; flow.setAttribute("aria-hidden", "true"); }
    var write = function () {
      dys.forEach(function (d) { if (d[0].style.getPropertyValue("--dy") !== d[1]) { d[0].style.setProperty("--dy", d[1]); } });
    };
    if (!a || !b) { write(); flow.hidden = true; return; }
    var host = hb, ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    var pd = prev.querySelector(".rail-dot"), top = (pd ? pd.getBoundingClientRect().bottom : ra.top + ra.height / 2) - host.top + tl.scrollTop,   // [11/03] 지나온 표식(세모 · 점) 아랫변에서 시작 — 빛이 표식 위로 지나지 않게
      bottom = (run.querySelector(".rail-dot") || b).getBoundingClientRect().top - host.top + tl.scrollTop;   // 고리 윗변에서 끝 — 고리 안으로 빛이 새지 않게
    if (document.body.classList.contains("ver-7-2")) {   // [12/23 디자이너 v7.2] 빛이 지나온 점 중심 ~ 지금 고리 중심까지(원 가장자리에서 잘려 보였음). 표식은 빛 위(components-v7.css .rail-mark z 2)
      var mid = function (el) { var r = el.getBoundingClientRect(); return r.top + r.height / 2 - host.top + tl.scrollTop; };
      top = mid(pd || a) - 5; bottom = mid(run.querySelector(".rail-dot") || b);   // 위 끝은 점과 같은 중심의 반원(.rail-flow 둥근 위 모서리 5)
    }
    var cx = rb.left + rb.width / 2 - host.left + tl.scrollLeft;
    if (document.body.classList.contains("ver-7-2")) { cx -= tl.clientLeft; top -= tl.clientTop; bottom -= tl.clientTop; }   // [12/23] 자리 기준은 목록 테 안쪽 — 테 1 만큼 오른쪽, 아래로 어긋나 왼쪽 끝에 1px 계단이 보였음
    write();
    if (flow.parentNode !== tl) { tl.appendChild(flow); }
    flow.hidden = false;
    flow.style.top = top + "px";
    flow.style.height = Math.max(0, bottom - top) + "px";
    flow.style.left = (cx - 5) + "px";
    flow.style.setProperty("--h", Math.max(0, bottom - top) + "px");
  }
  function later() { if (!raf) { raf = requestAnimationFrame(place); } }

  /*
   * [12/01] 목록의 클래스는 경로 재생(route-sim)이 박자마다 다시 써서, 바뀐 것이 없어도 관찰이 초당 수십 번 깨웠다.
   *   그때마다 자리를 재느라 화면 전체 스타일을 다시 계산했다(CPU 4배 늦춤 측정에서 CPU 의 23%).
   *   지나온 칸 · 지금 칸 차림이 실제로 바뀌었을 때와 칸 크기가 바뀌었을 때만 다시 잰다. 클래스만 읽으니 배치 계산이 없다.
   */
  var sig = "", ro = null;
  function look() {
    var items = tl.querySelectorAll(".timeline-item"), s = items.length + ":";
    for (var i = 0; i < items.length; i++) {
      var c = items[i].classList;
      s += c.contains("is-running") ? "r" : c.contains("is-done") ? "d" : "-";
    }
    if (s === sig) { return; }
    sig = s;
    if (ro) { ro.disconnect(); for (var k = 0; k < items.length; k++) { ro.observe(items[k]); } }
    later();
  }

  function start() {
    if (!document.body.classList.contains("ver-6")) { return; }   // <head> 에서 읽혀 body 를 여기서 본다
    tl = document.querySelector("[data-timeline]");
    if (!tl) { setTimeout(start, 300); return; }
    if (getComputedStyle(tl).position === "static") { tl.style.position = "relative"; }
    if (window.ResizeObserver) { ro = new ResizeObserver(later); }   // 칸 높이가 바뀌면(글이 늘어남 등) 다시 잰다
    new MutationObserver(look).observe(tl, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", later);
    look();
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
