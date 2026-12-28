(function() {
  "use strict";
  var RX_CTRL = /(^|\/)(mission-setup|mission-precheck|building|main|control|alert-center)-v[67]\.html(?=$|[?#])/;
  var RX_SAFE = /(^|\/)safety-v[678](-[ab]|-study)?\.html(?=$|[?#])/;
  var MEM = null;
  try {
    MEM = sessionStorage.getItem("aprism-bundle");
  } catch (e) {
    MEM = null;
  }
  var V62 = /\/safety-v6-2\.html$/.test(location.pathname), CV = V62 ? MEM === "v7-2" ? "v7-2" : "v8" : "v7-1", SV = V62 ? "safety-v6-2" : "safety-v6-1";
  try {
    sessionStorage.setItem("aprism-bundle", CV);
  } catch (e) {}
  function to61(u) {
    if (typeof u !== "string") {
      return u;
    }
    if (V62) {
      u = u.replace(/(^|\/)(mission-setup|mission-precheck|building|main|control|alert-center)-v7-[12]\.html(?=$|[?#])/, "$1$2-" + CV + ".html").replace(/(^|\/)safety-v6-1\.html(?=$|[?#])/, "$1safety-v6-2.html");
    }
    return u.replace(RX_CTRL, "$1$2-" + CV + ".html").replace(RX_SAFE, "$1" + SV + ".html").replace(/(^|\/)report-v6\.html(?=$|[?#])/, "$1report-v7.html");
  }
  window.aprismHref = to61;
  window.APRISM_VER = 7;
  var ATTRS = [ "href", "src", "data-goto", "data-monitor-href", "data-modal-confirm", "action" ];
  function fix(el) {
    if (!el || !el.getAttribute) {
      return;
    }
    if (el.classList && el.classList.contains("gnb-item") && /control-v6\.html/.test(el.getAttribute("href") || "")) {
      return;
    }
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v) {
        var t = to61(v);
        if (t !== v) {
          el.setAttribute(ATTRS[i], t);
        }
      }
    }
  }
  function sweep(root) {
    if (!root || root.nodeType !== 1) {
      return;
    }
    fix(root);
    var list = root.querySelectorAll("[href],[src],[data-goto],[data-monitor-href],[data-modal-confirm],[action]");
    for (var i = 0; i < list.length; i++) {
      fix(list[i]);
    }
  }
  new MutationObserver(function(ms) {
    ms.forEach(function(m) {
      if (m.type === "attributes") {
        fix(m.target);
      } else {
        m.addedNodes.forEach(sweep);
      }
    });
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ATTRS
  });
  document.addEventListener("DOMContentLoaded", function() {
    sweep(document.documentElement);
  });
  if (window.navigation) {
    window.navigation.addEventListener("navigate", function(e) {
      if (!e.cancelable || e.hashChange || e.downloadRequest) {
        return;
      }
      var u = e.destination.url, t = to61(u);
      if (t === u) {
        return;
      }
      e.preventDefault();
      location.href = t;
    });
  }
})();
