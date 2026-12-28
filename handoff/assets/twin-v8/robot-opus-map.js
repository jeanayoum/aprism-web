(function() {
  "use strict";
  var OLD = window.APRISM_SPOT, DIR = "../assets/twin-v8/robot/";
  if (!OLD || !window.APRISM_ROBOT_MOTION) {
    return;
  }
  var FIT = 1;
  var RED = "#ff383c", FACE = {
    run: [ "순회 중", "정기 점검", "#19a145", "go" ],
    inspect: [ "측정 중", "설비 점검", "#19a145", "scan" ],
    alert: [ "위험 감지", "접근 금지", "#d92b2f", "warn" ],
    pause: [ "일시정지", "대기 중", "#b86e00", "pause" ],
    return: [ "복귀 중", "충전 스테이션으로", "#5a6477", "back" ],
    estop: [ "긴급정지", "접근 금지", "#d92b2f", "warn" ],
    done: [ "순회 완료", "충전 스테이션", "#5a6477", "ok" ],
    ready: [ "출발 대기", "정기 점검", "#5a6477", "pause" ]
  };
  function face(g, f) {
    g.fillStyle = f[2];
    g.fillRect(0, 0, 800, 444);
    g.strokeStyle = g.fillStyle = "#fff";
    g.lineWidth = 16;
    g.lineCap = g.lineJoin = "round";
    var P = function() {
      g.beginPath();
      for (var i = 0; i < arguments.length; i += 2) {
        g[i ? "lineTo" : "moveTo"](arguments[i], arguments[i + 1]);
      }
    };
    if (f[3] === "warn") {
      P(150, 140, 238, 296, 62, 296);
      g.closePath();
      g.stroke();
      P(150, 196, 150, 238);
      g.stroke();
      g.beginPath();
      g.arc(150, 268, 10, 0, 7);
      g.fill();
    } else {
      g.beginPath();
      g.arc(150, 222, 84, 0, 7);
      g.stroke();
      if (f[3] === "go" || f[3] === "back") {
        var d = f[3] === "go" ? 1 : -1;
        P(150 - 42 * d, 222, 150 + 42 * d, 222);
        g.stroke();
        P(150 + 14 * d, 194, 150 + 42 * d, 222, 150 + 14 * d, 250);
        g.stroke();
      }
      if (f[3] === "scan") {
        g.beginPath();
        g.arc(150, 222, 38, 0, 7);
        g.stroke();
        g.beginPath();
        g.arc(150, 222, 10, 0, 7);
        g.fill();
      }
      if (f[3] === "pause") {
        P(130, 192, 130, 252);
        g.stroke();
        P(170, 192, 170, 252);
        g.stroke();
      }
      if (f[3] === "ok") {
        P(112, 224, 140, 252, 190, 196);
        g.stroke();
      }
    }
    g.textBaseline = "alphabetic";
    g.font = "800 116px SUIT, sans-serif";
    g.fillText(f[0], 286, 236, 490);
    g.font = "500 52px SUIT, sans-serif";
    g.fillText(f[1], 290, 322, 480);
  }
  var DISP = {}, SHOW = {
    ready: "charge",
    done: "charge"
  }, STILL = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  function disp(name) {
    if (!DISP[name]) {
      var d = DISP[name] = {
        ok: false,
        meta: null,
        bin: null
      };
      Promise.all([ "json", "bin" ].map(function(x) {
        return fetch(DIR + "display/" + name + "." + x).then(function(a) {
          if (!a.ok) {
            throw new Error(a.status);
          }
          return x === "json" ? a.json() : a.arrayBuffer();
        });
      })).then(function(a) {
        d.meta = a[0];
        d.bin = new Uint8Array(a[1]);
        d.ok = true;
      }).catch(function(e) {
        console.warn("로봇 등 화면을 받지 못함", name, e);
      });
    }
    return DISP[name];
  }
  window.APRISM_SPOT = function(THREE, kind) {
    var old = OLD(THREE, kind);
    if (kind !== "spot") {
      return old;
    }
    var root = new THREE.Group, pos = {}, cur = null, shown = "", cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.width = 800;
    cv.height = 444;
    root.add(old.group);
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = 8;
    var R = {
      group: root,
      ctx: {
        st: "run",
        look: null,
        pace: null,
        px: null
      },
      yaw: null,
      env: null,
      update: update,
      light: function(t) {
        R.env = t;
        Object.keys(pos).forEach(function(k) {
          if (pos[k].group) {
            lit(pos[k].group);
          }
        });
      }
    };
    function lit(o) {
      o.traverse(function(x) {
        if (x.isMesh && R.env) {
          x.material.envMap = R.env;
          x.material.envMapIntensity = 0.55;
          x.material.needsUpdate = true;
        }
      });
    }
    var sc = document.createElement("canvas");
    sc.width = sc.height = 64;
    var sg = sc.getContext("2d"), gr = sg.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, "rgba(0,0,0,1)");
    gr.addColorStop(0.5, "rgba(0,0,0,.45)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    sg.fillStyle = gr;
    sg.fillRect(0, 0, 64, 64);
    var st = new THREE.CanvasTexture(sc), blob = function(w, l, o) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({
        map: st,
        color: 0,
        transparent: true,
        depthWrite: false,
        opacity: o
      }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.004;
      return m;
    };
    var under = blob(0.72, 1.35, 0.6), dots = [ 0, 1, 2, 3 ].map(function() {
      return blob(0.17, 0.17, 0.6);
    }), tmp = new THREE.Vector3;
    function shade() {
      cur.legs.forEach(function(l, i) {
        l.kn.localToWorld(tmp.set(0, -0.3, 0));
        cur.group.worldToLocal(tmp);
        dots[i].position.x = tmp.x;
        dots[i].position.z = tmp.z;
        dots[i].scale.setScalar(1 - Math.min(0.6, l.y * 8));
      });
    }
    function get(k) {
      if (pos[k]) {
        return;
      }
      pos[k] = "wait";
      import("three/addons/loaders/GLTFLoader.js").then(function(m) {
        return (new m.GLTFLoader).loadAsync(DIR + "robot-opus-" + k + ".glb");
      }).then(function(gl) {
        var o = window.APRISM_ROBOT_MOTION(THREE, gl.scene), lamps = [];
        o.group.scale.setScalar(FIT);
        o.group.traverse(function(x) {
          if (!x.isMesh) {
            return;
          }
          var a = x.material, n = a.name.replace(/\.\d+$/, "");
          if (a.map) {
            a.map.anisotropy = 8;
          }
          if (n === "w_screen") {
            a.emissiveMap = tex;
            a.needsUpdate = true;
          }
          if ((n === "w_green" || n === "w_led") && !lamps.some(function(l) {
            return l.m === a;
          })) {
            lamps.push({
              m: a,
              c: a.color.clone(),
              e: a.emissive.clone()
            });
          }
        });
        lit(o.group);
        o.lamps = lamps;
        pos[k] = o;
      }).catch(function(e) {
        pos[k] = "fail";
        console.warn("로봇 모델을 받지 못함", k, e);
      });
    }
    function swap(o) {
      if (cur) {
        Object.assign(o.state, cur.state);
        o.legs.forEach(function(l, i) {
          [ "x", "w", "y", "sw", "fx", "fw", "k" ].forEach(function(n) {
            l[n] = cur.legs[i][n];
          });
        });
        root.remove(cur.group);
      } else {
        root.remove(old.group);
      }
      cur = o;
      root.add(o.group);
      [ under ].concat(dots).forEach(function(m) {
        o.group.add(m);
      });
      root.userData.ghost = undefined;
      shown = "";
    }
    function paint(st) {
      if (st === shown) {
        return;
      }
      shown = st;
      play.name = SHOW[st] || (FACE[st] || st === "ask" || st === "lost" ? st : "run");
      play.t = 0;
      play.at = -1;
      if (!disp(play.name).ok) {
        face(g, FACE[st] || FACE.pause);
        tex.needsUpdate = true;
      }
      var red = st === "alert" || st === "estop";
      cur.lamps.forEach(function(l) {
        if (red) {
          l.m.color.set(RED);
          l.m.emissive.set(RED);
        } else {
          l.m.color.copy(l.c);
          l.m.emissive.copy(l.e);
        }
      });
    }
    var play = {
      name: "",
      t: 0,
      at: -1,
      busy: false
    };
    function screen(dt) {
      var d = disp(play.name);
      if (!d.ok || play.busy) {
        play.t += d.ok ? dt : 0;
        return;
      }
      var m = d.meta, n = m.frames.length, still = window.APRISM_LITE || STILL && STILL.matches || R.ctx.px !== null && R.ctx.px < 24, i;
      if (still) {
        i = Math.min(n - 1, 38);
      } else {
        play.t += dt;
        i = Math.floor(play.t * m.fps);
        if (i >= n) {
          i = m.loop + (i - m.loop) % (n - m.loop);
        }
      }
      if (i === play.at) {
        return;
      }
      var f = m.frames[i], name = play.name;
      play.busy = true;
      createImageBitmap(new Blob([ d.bin.subarray(f[0], f[0] + f[1]) ], {
        type: "image/webp"
      })).then(function(b) {
        play.busy = false;
        if (name === play.name) {
          g.drawImage(b, 0, 0, 800, 444);
          tex.needsUpdate = true;
          play.at = i;
        }
        b.close();
      }).catch(function() {
        play.busy = false;
        play.at = i;
      });
    }
    function update(dt, motion) {
      var c = R.ctx, k = window.APRISM_LITE ? "lod0" : "hi";
      get(k);
      if (pos[k] === "fail") {
        k = k === "hi" ? "lod0" : "hi";
        get(k);
      }
      var want = pos[k] && pos[k].group ? pos[k] : null;
      if (want && want !== cur) {
        swap(want);
      }
      if (!cur) {
        old.update(dt, motion === "inspect" || motion === "alert" ? "idle" : motion);
        return R;
      }
      cur.look = c.look;
      cur.pace = c.pace;
      cur.update(dt, motion);
      R.yaw = cur.state.yaw;
      cur.group.updateWorldMatrix(true, true);
      shade();
      paint(c.st);
      screen(dt);
      return R;
    }
    if (document.fonts && document.fonts.load) {
      Promise.all([ document.fonts.load("800 116px SUIT", "순회"), document.fonts.load("500 52px SUIT", "점검") ]).then(function() {
        if (!play.name || !disp(play.name).ok) {
          shown = "";
        }
      }).catch(function() {});
    }
    R.disp = play;
    R.face = function(dt) {
      if (cur) {
        paint(R.ctx.st);
        screen(dt);
      }
    };
    return R;
  };
})();
