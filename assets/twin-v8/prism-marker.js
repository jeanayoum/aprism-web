/* [트윈 v8 12/24] 로봇 머리 위 표식(.ask-prism)을 평면 역삼각 대신 투명 유리 4면 프리즘으로 — 시험판, 로컬 v8 만
 *   재질: Delta 오브(prism-orb.js SHELL_FRAG)와 같은 유리 — 조명 둘, 면마다 다른 밝기, 가장자리 반사, 테두리 선 없이 깎인 모서리, 안쪽 흰 빛이 면마다 꺾여 보임
 *   색: 회색만(--color-gray-*). 분광, 단계색은 DELTA 의 빛이라 안 씀(aprism-web/CLAUDE.md)
 *   뜨는 때, 자리, 둥둥, 누르면 질문 열림은 robot-ask-lab-v7.js 그대로. 여기선 그림만 바꿈. ?prism=0 이면 예전 역삼각
 *   질문 = 안쪽 빛 켜짐 + 천천히 돎 / 기다림 = 빛 약함 + 더 빨리 돎 / 일시정지 = 빛 꺼짐, 멈춘 채 숨쉬기. 가벼운 모드, 움직임 줄이기에서는 멈춘 그림 */
(function () {
  "use strict";
  if (/[?&]prism=0/.test(location.search)) { return; }
  var st = document.createElement("style");
  st.textContent = "html body .map-bot .ask-prism.is-oct > svg{display:none}" +
    ".ask-prism.is-oct > canvas{position:absolute;left:50%;bottom:0;width:calc(30px*var(--bot-zoom,1));height:calc(36px*var(--bot-zoom,1));margin-left:calc(-15px*var(--bot-zoom,1));display:block;filter:drop-shadow(0 calc(1.5px*var(--bot-zoom,1)) calc(2px*var(--bot-zoom,1)) rgb(10 15 24/35%))}" +
    ".ask-prism.is-oct > canvas.is-pop{transform-origin:50% 100%;animation:ask-pop-out var(--ds-motion-pop) var(--ds-ease-pop) both}" +
    "@media (prefers-reduced-motion:reduce){.ask-prism.is-oct > canvas.is-pop{animation:none}}";
  document.head.appendChild(st);
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, cv = document.createElement("canvas"), gl = cv.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) { return; }   // 못 그리면 예전 역삼각 그대로
  var VS = "attribute vec3 p; attribute vec3 n; uniform vec2 a; uniform mat3 m; varying vec3 vN; varying vec3 vP; " +
    "void main(){ vP = m * p; vN = m * n; float w = 1.0 - vP.z * 0.16; gl_Position = vec4(vP.xy * a, -vP.z * 0.3 * w, w); }";
  // 뒤 면을 먼저 어둡게, 앞 면을 위에 겹침. 안쪽 빛은 오브처럼 따로 그려 흐리는 대신, 굴절로 밀린 자리에서 바로 셈(작은 표식이라 같은 모습)
  var FS = "precision highp float; varying vec3 vN; varying vec3 vP; uniform vec3 lo; uniform vec3 hi; uniform float front; uniform float lit;" +
    "float core(vec2 p, float r){ return exp(-dot(p, p) / (r * r)); }" +
    "void main(){ vec3 F = normalize(vN), V = normalize(vec3(0.0, 0.0, 6.0) - vP);" +
    " vec3 N = F; if (dot(N, V) < 0.0) N = -N;" +
    " float ndv = clamp(dot(N, V), 0.0, 1.0), fres = pow(1.0 - ndv, 2.4); vec3 L1 = normalize(vec3(-0.45, 0.85, 0.55)), L2 = normalize(vec3(0.75, -0.35, 0.40));" +
    " float d1 = max(dot(N, L1), 0.0), d2 = max(dot(N, L2), 0.0), lum = clamp(0.16 + 0.85 * pow(d1, 1.3) + 0.32 * pow(d2, 2.0) - 0.20 * N.x, 0.0, 1.0);" +
    " vec3 c = mix(lo, hi, smoothstep(0.08, 0.85, lum));" +
    " vec2 q = vP.xy + refract(-V, N, 1.0 / 1.45).xy * 0.62 - vec2(0.0, 0.10);" +
    " float hot = core(q, 0.34), halo = core(q, 0.72); c = mix(c, vec3(1.0), clamp(halo * 0.55 + hot * 1.1, 0.0, 1.0) * lit);" +
    " float a = clamp(0.36 + 0.50 * pow(fres, 1.1) + (halo * 0.45 + hot * 0.3) * lit + 0.16 * lum, 0.0, 1.0);" +
    " if (front < 0.5) { c = mix(c, lum > 0.42 ? hi : lo, 0.55); a = 0.62; }" +
    " c += pow(max(dot(N, normalize(L1 + V)), 0.0), 72.0) * 0.26 + hi * pow(fres, 2.0) * 0.45; c = min(c, vec3(1.0)); gl_FragColor = vec4(c * a, a); }";
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn("[프리즘 표식]", gl.getShaderInfoLog(o)); } return o; }
  var pg = gl.createProgram(); gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg);
  if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { return; }
  gl.useProgram(pg);
  // 윗면 + 옆 세 면, 꼭짓점 아래(예전 ▽ 와 같은 방향)
  var D = [], tp = [0, 1, 2].map(function (i) { var a = i * Math.PI * 2 / 3; return [1.12 * Math.cos(a), 0.62, 1.12 * Math.sin(a)]; }), lo = [0, -1.05, 0], F = [tp, [lo, tp[0], tp[1]], [lo, tp[1], tp[2]], [lo, tp[2], tp[0]]];
  // 모서리, 꼭짓점 깎기 — 오브 bevelize 와 같은 꼴(면 평면까지 거리의 p-노름). SOFT 가 작을수록 둥긂
  var SOFT = 8, SEG = 20, PL = F.map(function (q) {
    var a = q[0], b = q[1], c = q[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    var n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
    return [n[0] / d, n[1] / d, n[2] / d];   // n·x = 1 이 그 면
  });
  function carve(x) {   // 방향 x → 깎인 자리 + 매끈한 노멀
    var sum = 0, n = [0, 0, 0];
    PL.forEach(function (p) { var h = p[0] * x[0] + p[1] * x[1] + p[2] * x[2]; if (h > 0) { sum += Math.pow(h, SOFT); var g = Math.pow(h, SOFT - 1); n[0] += p[0] * g; n[1] += p[1] * g; n[2] += p[2] * g; } });
    var k = Math.pow(sum, -1 / SOFT), l = Math.hypot(n[0], n[1], n[2]);
    return [x[0] * k, x[1] * k, x[2] * k, n[0] / l, n[1] / l, n[2] / l];
  }
  F.forEach(function (q) {
    function at(i, j) { var a = i / SEG, b = j / SEG, c = 1 - a - b; return carve([0, 1, 2].map(function (k) { return q[0][k] * c + q[1][k] * a + q[2][k] * b; })); }
    function put(a, b, c) {   // 바깥에서 볼 때 반시계로 맞춤
      var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      var out = (u[1] * v[2] - u[2] * v[1]) * a[3] + (u[2] * v[0] - u[0] * v[2]) * a[4] + (u[0] * v[1] - u[1] * v[0]) * a[5] > 0;
      (out ? [a, b, c] : [a, c, b]).forEach(function (p) { D.push.apply(D, p); });
    }
    for (var i = 0; i < SEG; i += 1) { for (var j = 0; j < SEG - i; j += 1) { put(at(i, j), at(i + 1, j), at(i, j + 1)); if (i + j < SEG - 1) { put(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); } } }
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(D), gl.STATIC_DRAW);
  ["p", "n"].forEach(function (k, i) { var l = gl.getAttribLocation(pg, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, i * 12); });
  var U = {}; ["a", "m", "lo", "hi", "front", "lit"].forEach(function (k) { U[k] = gl.getUniformLocation(pg, k); });
  gl.enable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  var box = null, raf = 0, ang = 0.62, last = 0, lit = 1, sig = "";
  var tone = { th: "", lo: [0, 0, 0], hi: [1, 1, 1] };
  function rgb(cs, n, alt) {   // --color-gray-n → 0~1
    var h = cs.getPropertyValue("--color-gray-" + n).trim().replace("#", ""); if (!/^[0-9a-f]{6}/i.test(h)) { h = alt; }
    return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; });
  }
  function draw(t) {
    raf = 0;
    if (!box || box.hidden || !cv.isConnected || document.hidden) { last = 0; return; }
    var s = box.getAttribute("data-st"), dt = last ? Math.min(0.1, (t - last) / 1000) : 0, still = calm || window.APRISM_LITE === true; last = t;
    var k = Math.max(2, Math.min(3, window.devicePixelRatio || 1)), w = Math.max(2, Math.round(cv.offsetWidth * k)), h = Math.max(2, Math.round(cv.offsetHeight * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (!still) { ang += dt * (s === "ask" ? 0.9 : s === "wait" ? 1.7 : 0); }
    cv.style.opacity = s === "pause" && !still ? (0.78 + 0.22 * Math.sin(t / 1000 * Math.PI * 2 / 1.6)).toFixed(3) : "";
    var c = Math.cos(ang), q = Math.sin(ang), x = 0.42, cx = Math.cos(x), sx = Math.sin(x);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix3fv(U.m, false, [c, sx * q, -cx * q, 0, cx, sx, q, -sx * c, cx * c]);
    gl.uniform2f(U.a, 0.88 * Math.min(1, h / w), 0.88 * Math.min(1, w / h));
    var th = document.documentElement.getAttribute("data-theme");
    if (th !== tone.th) { var cs = getComputedStyle(box); tone = th === "light" ? { th: th, lo: rgb(cs, 850, "151e26"), hi: rgb(cs, 500, "667685") } : { th: th, lo: rgb(cs, 600, "4e5c6a"), hi: rgb(cs, 50, "f7f9fa") }; }   // 라이트는 짙은 유리
    var to = s === "ask" ? 0.94 + 0.06 * Math.sin(t / 1000 * 0.9 * 2) : s === "wait" ? 0.4 : 0; lit = still ? (s === "ask" ? 1 : to) : lit + (to - lit) * Math.min(1, dt * 5);
    gl.uniform3fv(U.lo, tone.lo); gl.uniform3fv(U.hi, tone.hi); gl.uniform1f(U.lit, lit);
    [0, 1].forEach(function (v) { gl.uniform1f(U.front, v); gl.cullFace(v ? gl.BACK : gl.FRONT); gl.drawArrays(gl.TRIANGLES, 0, D.length / 6); });
    if (!still) { raf = requestAnimationFrame(draw); }
  }
  // 표식은 상태가 바뀔 때마다 속을 새로 씀 → 그때마다 캔버스를 다시 넣음
  setInterval(function () {
    var b = document.querySelector(".map-bot .ask-prism"); if (!b) { return; }
    box = b; var on = !b.hidden && !!b.getAttribute("data-st");
    if (!on) { sig = ""; return; }
    var svg = b.querySelector("svg"), pop = svg && svg.classList.contains("is-pop"), z = b.getAttribute("data-st") + "|" + cv.offsetWidth + "|" + (window.APRISM_LITE === true) + document.documentElement.getAttribute("data-theme");
    if (cv.parentNode !== b) { b.classList.add("is-oct"); cv.className = pop ? "is-pop" : ""; b.appendChild(cv); }
    if (!raf && (z !== sig || !(calm || window.APRISM_LITE === true))) { sig = z; raf = requestAnimationFrame(draw); }
  }, 60);
})();
