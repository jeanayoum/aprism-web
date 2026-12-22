/*
 * 로봇개 동작 — robot-opus-*.glb 를 움직인다. 지도 로봇(robot-spot.js)과 같은 꼴로 부른다.
 *   var r = window.APRISM_ROBOT_MOTION(THREE, gltf.scene)
 *   r.group            앞(코)은 로컬 -z, 발바닥 y 0
 *   r.update(dt, m)    m = "walk" | "idle" | "sit" | "inspect" | "alert"
 *   r.look = 라디안    측정, 위험 감지 때 머리가 볼 쪽(왼쪽 +). 비우면 기본값
 *                      걷는 중에도 값을 주면 그쪽을 봄
 *   r.pace = m/s       걸을 빠르기(지도에서 실제로 옮겨지는 빠르기). 비우면 0.44. 빠를수록 보폭을 넓히고 박자를 당김(2.3 까지)
 *   r.bounce = 0.008   걸을 때 몸 바운스(m),  r.speed = 지금 걷는 빠르기(m/s, 읽기)
 * 원리: 발 자리를 먼저 정하고(디딘 발은 바닥에 고정) 관절 12개를 거꾸로 셈한다. 동작이 바뀌어도 발이 미끄러지지 않는다.
 */
(function () {
  "use strict";
  var HX = 0.29785, HY = 0.055, D = 0.110945, A = Math.hypot(0.025, 0.3205), B = 0.3, E = Math.atan(0.025 / 0.3205), FOOT = 0.0305;
  var T0 = 0.9, T1 = 0.4, VMAX = 2.3, DUTY = 0.56, V0 = 0.4365, LIFT = 0.065, STAND = 0.53;
  var SIT = { h: 0.0975, dx: -0.036, wide: 0.052 };   // 앉은 자세(현장 사진 134721604): 배가 바닥, 다리는 바깥으로 벌어짐
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, ease = function (t) { return t * t * t * (t * (6 * t - 15) + 10); };
  var toward = function (v, to, step) { return v + clamp(to - v, -step, step); };

  window.APRISM_ROBOT_MOTION = function (THREE, model) {
    var N = {}; model.traverse(function (o) { N[o.name.replace(/\./g, "")] = o; });
    var body = N.body, pan = N.ptzpan, tilt = N.ptztilt;
    [N.ptz_plates, N.ptz_pbolt, N.ptz_table].forEach(function (o) { if (o && o.parent === pan) { body.updateMatrixWorld(true); body.attach(o); } });   // 받침판은 몸에 고정, 머리만 돈다
    var group = new THREE.Group(); model.rotation.y = Math.PI / 2; group.add(model);
    var legs = [["fl", 1, 1, 0], ["hr", -1, -1, 0], ["fr", 1, -1, 0.5], ["hl", -1, 1, 0.5]].map(function (a) {
      return { hx: N[a[0] + "hx"], hy: N[a[0] + "hy"], kn: N[a[0] + "kn"], sx: a[1], sy: a[2], ph: a[3], x: 0, w: 0, y: 0, sw: false, fx: 0, fw: 0, k: 0 };   // x, w = 기본 발 자리에서 앞뒤, 바깥쪽 차이
    });
    var M = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), eul = new THREE.Euler(0, 0, 0, "XYZ"), qt = new THREE.Quaternion();
    var s = { v: 0, p: DUTY, sit: 0, t: 0, yaw: 0, yawV: 0, tip: 0, tipV: 0, low: 0, act: 0, m: "" };
    var T = T0, R = { group: group, bounce: 0.008, look: null, pace: null, speed: 0, state: s, legs: legs };

    function feet(dt, tx, tw) {
      var busy = s.v > 1e-4, near = true;
      legs.forEach(function (l) { if (l.sw) { busy = true; } if (Math.abs(l.x - tx) > 0.006 || Math.abs(l.w - tw) > 0.004) { near = false; } });
      if (!busy && near) { s.p = DUTY; return true; }
      s.p += dt / T;
      legs.forEach(function (l) {
        var f = (s.p + l.ph) % 1, land = tx + s.v * DUTY * T / 2, D1 = (1 - DUTY) * T;
        if (f < DUTY) { if (l.sw) { l.sw = false; l.x = land; l.w = tw; l.y = 0; } l.x -= s.v * dt; return; }
        if (!l.sw) { l.sw = true; l.fx = l.x; l.fw = l.w; l.k = clamp(Math.hypot(land - l.x, tw - l.w) / 0.04 + s.v / V0, 0, 1); }
        var u = (f - DUTY) / (1 - DUTY), u2 = u * u, u3 = u2 * u, h = 3 * u2 - 2 * u3;
        l.x = l.fx + (land - l.fx) * h - s.v * D1 * (u - 3 * u2 + 2 * u3); l.w = l.fw + (tw - l.fw) * h; l.y = LIFT * l.k * Math.pow(Math.sin(Math.PI * u), 2);
      });
      return false;
    }
    function pose(h, pitch, roll) {
      body.position.set(0, h, 0); eul.set(roll, 0, pitch); body.quaternion.setFromEuler(eul); M.compose(body.position, body.quaternion, one).invert();
      legs.forEach(function (l) {
        P.set(l.sx * HX + 0.005 + l.x, FOOT + l.y + 0.0027 * ease(s.sit), -l.sy * (HY + D + l.w)).applyMatrix4(M);
        var out = -l.sy * P.z - HY, len = Math.sqrt(Math.max(1e-6, out * out + P.y * P.y - D * D)), phi = Math.atan2(P.y, out) - Math.atan2(-len, D);
        if (phi < -Math.PI) { phi += 2 * Math.PI; }
        var x = P.x - l.sx * HX, d = clamp(Math.hypot(x, len), 0.128, A + B - 0.002), t = Math.acos((d * d - A * A - B * B) / (2 * A * B));
        var th = Math.atan2(-x, len) + Math.atan2(B * Math.sin(t), A + B * Math.cos(t));
        l.q = [phi, th + E, -t - E]; l.hx.rotation.set(l.sy * phi, 0, 0); l.hy.rotation.set(0, 0, -(th + E)); l.kn.rotation.set(0, 0, t + E);
      });
    }
    function spring(k, to, w, dt) { s[k + "V"] += (w * w * (to - s[k]) - 2 * w * s[k + "V"]) * dt; s[k] += s[k + "V"] * dt; }   // 넘치지 않고 멈추는 머리 움직임

    R.update = function (dt, m) {
      for (dt = Math.min(dt, 0.1); dt > 1e-6; dt -= 1 / 60) { step(Math.min(dt, 1 / 60), m); }
      return R;
    };
    function step(dt, m) {
      if (m !== s.m) { s.m = m; s.act = 0; }
      s.t += dt;
      var sit = m === "sit", up = s.sit < 1e-4;
      var want = R.pace === null ? V0 : clamp(R.pace, 0, VMAX);
      s.v = toward(s.v, m === "walk" && up ? want : 0, dt * (R.pace !== null ? 7 : m === "alert" ? 1.6 : 0.8));
      T = T0 + (T1 - T0) * clamp((s.v - V0) / (VMAX - V0), 0, 1);
      var wide = sit || !up, still = feet(dt, wide ? SIT.dx : 0, wide ? SIT.wide : 0);
      s.sit = toward(s.sit, sit && (still || !up) ? 1 : 0, dt / 1.6);
      var e = ease(s.sit), g = Math.min(1, s.v / V0), calm = (1 - g) * (1 - e);
      if (still && up || R.look !== null) { s.act += dt; }   // 완전히 멈춘 뒤부터 센 시간(볼 곳을 받았으면 바로)
      // 머리: 측정은 설비 쪽으로 돌려 좌우, 위아래로 훑고, 위험 감지는 바로 그쪽을 보고 고정
      var yaw = 0, tip = 0, low = 0, w = 5;
      if (m === "inspect" && s.act > 0.15) {
        var c = R.look === null ? 1.15 : R.look, a = Math.max(0, s.act - 1.1);
        yaw = c + 0.2 * Math.sin(a * 1.15) * Math.min(1, a); tip = 0.1 * Math.sin(a * 2.3) * Math.min(1, a);
      } else if (m === "alert") { yaw = R.look === null ? 0.6 : R.look; low = 0.022; w = 9; } else if (m === "walk" && R.look !== null) { yaw = R.look; }
      spring("yaw", yaw, w, dt); spring("tip", tip, 7, dt);
      s.low += (low - s.low) * Math.min(1, dt * 5);
      pan.rotation.set(0, s.yaw, 0); tilt.rotation.set(0, 0, s.tip);
      // 몸: 디딤 가운데에서 가장 낮고 발을 바꿀 때 가장 높음. 서 있을 때는 아주 약하게 숨 쉼
      var k = R.bounce * g, q = 4 * Math.PI * s.p - 2 * Math.PI * DUTY, breath = m === "alert" ? 0 : 0.0016 * Math.sin(s.t * 1.5) * calm;
      var h = STAND - 0.012 * g - k * Math.cos(q) + breath - s.low * calm;
      pose(h + (SIT.h - h) * e, k * 1.3 * Math.sin(q) - 0.03 * Math.sin(Math.PI * e), k * 0.9 * Math.sin(q / 2));
      R.speed = s.v;
    }
    step(1 / 60, "idle");
    return R;
  };
})();
