(function() {
  "use strict";
  var tl = null, flow = null, raf = 0;
  function place() {
    raf = 0;
    tl = tl || document.querySelector("[data-timeline]");
    if (!tl) {
      return;
    }
    var hb = tl.getBoundingClientRect();
    var dys = Array.prototype.map.call(tl.querySelectorAll(".timeline-item.is-done .rail-stub, .timeline-item.is-done .rail-line, .timeline-item.is-done .rail-mark"), function(el) {
      var y = el.getBoundingClientRect().top - hb.top + tl.scrollTop;
      return [ el, (-((y % 6 + 6) % 6)).toFixed(2) + "px" ];
    });
    var run = tl.querySelector(".timeline-item.is-running"), prev = run && run.previousElementSibling;
    var a = prev && (prev.querySelector(".rail-mark") || prev.querySelector(".rail-capsule"));
    var b = run && run.querySelector(".rail-mark");
    if (!flow) {
      flow = document.createElement("span");
      flow.className = "rail-flow";
      flow.setAttribute("aria-hidden", "true");
    }
    var write = function() {
      dys.forEach(function(d) {
        if (d[0].style.getPropertyValue("--dy") !== d[1]) {
          d[0].style.setProperty("--dy", d[1]);
        }
      });
    };
    if (!a || !b) {
      write();
      flow.hidden = true;
      return;
    }
    var host = hb, ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    var pd = prev.querySelector(".rail-dot"), top = (pd ? pd.getBoundingClientRect().bottom : ra.top + ra.height / 2) - host.top + tl.scrollTop, bottom = (run.querySelector(".rail-dot") || b).getBoundingClientRect().top - host.top + tl.scrollTop;
    if (document.body.classList.contains("ver-7-2")) {
      var mid = function(el) {
        var r = el.getBoundingClientRect();
        return r.top + r.height / 2 - host.top + tl.scrollTop;
      };
      top = mid(pd || a) - 5;
      bottom = mid(run.querySelector(".rail-dot") || b);
    }
    var cx = rb.left + rb.width / 2 - host.left + tl.scrollLeft;
    if (document.body.classList.contains("ver-7-2")) {
      cx -= tl.clientLeft;
      top -= tl.clientTop;
      bottom -= tl.clientTop;
    }
    write();
    if (flow.parentNode !== tl) {
      tl.appendChild(flow);
    }
    flow.hidden = false;
    flow.style.top = top + "px";
    flow.style.height = Math.max(0, bottom - top) + "px";
    flow.style.left = cx - 5 + "px";
    flow.style.setProperty("--h", Math.max(0, bottom - top) + "px");
  }
  function later() {
    if (!raf) {
      raf = requestAnimationFrame(place);
    }
  }
  var sig = "", ro = null;
  function look() {
    var items = tl.querySelectorAll(".timeline-item"), s = items.length + ":";
    for (var i = 0; i < items.length; i++) {
      var c = items[i].classList;
      s += c.contains("is-running") ? "r" : c.contains("is-done") ? "d" : "-";
    }
    if (s === sig) {
      return;
    }
    sig = s;
    if (ro) {
      ro.disconnect();
      for (var k = 0; k < items.length; k++) {
        ro.observe(items[k]);
      }
    }
    later();
  }
  function start() {
    if (!document.body.classList.contains("ver-6")) {
      return;
    }
    tl = document.querySelector("[data-timeline]");
    if (!tl) {
      setTimeout(start, 300);
      return;
    }
    if (getComputedStyle(tl).position === "static") {
      tl.style.position = "relative";
    }
    if (window.ResizeObserver) {
      ro = new ResizeObserver(later);
    }
    new MutationObserver(look).observe(tl, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [ "class" ]
    });
    window.addEventListener("resize", later);
    look();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
