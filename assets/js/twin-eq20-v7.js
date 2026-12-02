// [12/02] 디지털 트윈 설비20 기계실 v2 — screens/lab-twin-eq20-v7.html (보기 + 편집)
//   모델: assets/twin/eq20.glb + 그늘 eq20-ao.png + 배치 eq20-layout.json(Blender 스크립트 assets/twin/build_eq20.py 가 같은 배치 파일로 만듦)
//   편집: 모듈을 끌어 옮기면 바닥 면적 왼쪽 앞 모서리가 배치 격자 0.5 m 에 붙음(Shift = 형태 격자 0.125 m). 회전 90도, 복제, 삭제, 크기 값(형태 칸)
//     크기 값 미리보기는 늘이기라 대략. [저장]으로 내려받은 배치 파일로 다시 뽑으면 그늘까지 정확해짐
//     편집 중 바닥 그늘은 끄고(구운 자리가 옛 자리) 모듈 밑에 간단한 그림자 판만 따라다님
//   그리기: 바뀔 때만. 같은 모듈 · 같은 재질은 한 덩이
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const C = 0.125, STEP = 0.5;
// 바닥 면적(형태 칸, 회전 전 폭 × 깊이) — build_eq20.py FOOT 와 같게
const FOOT = {
  boiler: (p) => [p.units * 4.5 + 10.5, 12],
  cabinet: (p) => [p.w + 3, p.d + 7],
  vpump: (p) => [p.count * 4 + 6, 10],
  tank: (p) => [p.dia, p.dia],
  hpump: (p) => [18, p.sets * 6 + 2],
  riser: () => [8, 7],
  fire: (p) => [(p.count - 1) * 4 + 5, 5]
};
const HEIGHT = { cabinet: (p) => p.h, tank: (p) => p.h };   // 높이를 바꾸는 값이 있는 것만
const TYPE = {
  boiler: { n: "벽걸이 보일러", c: "배기관, 원형 표시창, 철제 틀", ps: [["units", "대수", 1, 5]] },
  cabinet: { n: "펌프 제어반", c: "터치 화면, 통풍구, 회전 스위치", ps: [["w", "폭(칸)", 4, 8], ["d", "깊이(칸)", 3, 5], ["h", "높이(칸)", 12, 18]] },
  vpump: { n: "수직 펌프", c: "위쪽 모터, 가는 몸통, 아래 받침", ps: [["count", "대수", 1, 4]] },
  tank: { n: "팽창 탱크", c: "둥근 위아래, 짧은 다리", ps: [["dia", "지름(칸)", 4, 10], ["h", "높이(칸)", 8, 16]] },
  hpump: { n: "수평 펌프 세트", c: "펌프와 모터, 받침 틀", ps: [["sets", "조 수", 1, 3]] },
  riser: { n: "급수 공급관", c: "굵은 관, 플랜지, 밸브 상자", ps: [] },
  fire: { n: "소화 배관 묶음", c: "밸브 휠, 플랜지", ps: [["count", "줄 수", 1, 4]] }
};
const SYS = { pipe_gas: 0xb59a4c, pipe_water: 0x4f78b0, pipe_fire: 0xa8585c };
const LS = "aprism-twin-eq20-layout";

const view = document.getElementById("view");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
view.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070a10);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
scene.environmentIntensity = 0.35;
scene.add(new THREE.HemisphereLight(0xdfe6f2, 0x1a2030, 1.05));
const sun = new THREE.DirectionalLight(0xfff8f0, 1.3);
sun.position.set(-4, 9, 6);
scene.add(sun);

const camera = new THREE.PerspectiveCamera(12, 1, 1, 400);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.45;
controls.minDistance = 12; controls.maxDistance = 300;
// 처음 시점 — 방 크기(배치 파일 room)에 맞춰 멀리 선다. 8 x 6 m 방일 때 예전 값과 같음
const HOME = { pos: new THREE.Vector3(), tgt: new THREE.Vector3() };
function homeFor(W, D) {
  const k = Math.max(W / 8, D / 6);
  HOME.tgt.set(W / 2, 0.6, -D / 2);
  HOME.pos.copy(HOME.tgt).add(new THREE.Vector3(-14, 25.4, 29).multiplyScalar(k));
  camera.position.copy(HOME.pos); controls.target.copy(HOME.tgt); controls.update();
}
homeFor(8, 6);

// ---------- 그리기: 바뀔 때만 ----------
let need = true, moving = false;
function redraw() { need = true; if (!moving) { moving = true; requestAnimationFrame(loop); } }
function loop() {
  const damping = controls.update();
  if (need || damping) { renderer.render(scene, camera); need = false; stats(); }
  if (damping) { requestAnimationFrame(loop); } else { moving = false; }
}
controls.addEventListener("change", redraw);
function size() {
  const w = view.clientWidth, h = view.clientHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); redraw();
}
window.addEventListener("resize", size);

// ---------- 상태 ----------
let L = null;            // 지금 배치(파일 꼴)
let BUILT = null;        // GLB 를 뽑은 배치(그늘이 맞는 배치)
const INST = new Map();  // id → { group, inner, mdl, base(p 뽑을 때 값), foot(선), blob }
const PROTO = {};        // type → { buckets: [{geo, mat}], p }
let aoTex = null, floorMats = [], roomMats = [];
const pipeMats = [];
let mode = "view", sel = null;
const undo = [];

function footM(m) {   // 회전 반영 바닥 면적(m) [가로, 세로]
  const [w, d] = FOOT[m.type](m.p || {});
  const q = ((m.rot || 0) % 180 + 180) % 180 === 90;
  return q ? [d * C, w * C] : [w * C, d * C];
}
function rectOf(m) { const [w, d] = footM(m); return { x0: m.x - w / 2, x1: m.x + w / 2, y0: m.y - d / 2, y1: m.y + d / 2 }; }

// ---------- 불러오기 ----------
Promise.all([
  new GLTFLoader().loadAsync("../assets/twin/eq20.glb"),
  new THREE.TextureLoader().loadAsync("../assets/twin/eq20-ao.png"),
  fetch("../assets/twin/eq20-layout.json").then((r) => r.json())
]).then(([gltf, tex, layout]) => {
  tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
  aoTex = tex;
  BUILT = layout;
  gltf.scene.updateMatrixWorld(true);
  const byId = Object.fromEntries(layout.modules.map((m) => [m.id, m]));
  const room = new Map();
  gltf.scene.children.slice().forEach((node) => {
    const mdl = byId[node.name];
    if (!mdl) {   // 방(바닥, 벽, 물탱크)
      node.traverse((o) => { if (o.isMesh) { bucket(room, o, o.matrixWorld); } });
      return;
    }
    const inv = node.matrixWorld.clone().invert(), b = new Map();
    node.traverse((o) => { if (o.isMesh) { bucket(b, o, inv.clone().multiply(o.matrixWorld)); } });
    const buckets = [...b.values()].map((x) => ({ geo: mergeGeometries(x.geos, false), mat: x.mat }));
    if (!PROTO[mdl.type]) { PROTO[mdl.type] = { buckets, p: JSON.parse(JSON.stringify(mdl.p || {})) }; }
    makeInst(JSON.parse(JSON.stringify(mdl)), buckets, mdl.p || {});
  });
  room.forEach((x) => {
    const mat = material(x.mat);
    if (mat.name === "floor") { floorMats.push(mat); } else { roomMats.push(mat); }
    scene.add(new THREE.Mesh(mergeGeometries(x.geos, false), mat));
  });
  // 저장 안 한 편집이 있으면 이어서
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(LS) || "null"); } catch (e) { saved = null; }
  L = JSON.parse(JSON.stringify(layout));
  if (saved && saved.modules && JSON.stringify(saved.modules) !== JSON.stringify(layout.modules)) {
    setLayout(saved); note("저장 안 한 편집을 불러옴. [처음 배치로]로 되돌릴 수 있음");
  }
  homeFor(L.room[0], L.room[1]);
  marks.position.z = -(L.room[1] - 6);
  fine = gridLines(C, 0x9ea8bb, 0.14, L.room); coarse = gridLines(0.5, 0xc9d0dc, 0.35, L.room);
  document.getElementById("loading").remove();
  apply(); size(); sync();
}).catch((e) => { document.getElementById("loading").textContent = "모델을 불러오지 못함: " + e.message; console.error(e); });

function bucket(map, o, mtx) {
  const key = o.material.name;
  if (!map.has(key)) { map.set(key, { mat: o.material, geos: [] }); }
  const g = o.geometry.clone(); g.applyMatrix4(mtx);
  map.get(key).geos.push(g);
}
function material(src) {
  const mat = src.clone();
  mat.aoMap = aoTex; mat.aoMapIntensity = 1; mat.envMapIntensity = 1;
  if (SYS[mat.name]) { mat.userData.base = mat.color.getHex(); pipeMats.push(mat); }
  return mat;
}
const blobTex = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  r.addColorStop(0, "rgba(0,0,0,0.55)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
function makeInst(mdl, buckets, baseP) {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  buckets.forEach((b) => { const m = new THREE.Mesh(b.geo, material(b.mat)); m.userData.id = mdl.id; inner.add(m); });
  const [fw, fd] = FOOT[mdl.type](baseP);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(fw * C * 1.25, fd * C * 1.25), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; blob.visible = false; blob.renderOrder = 1;
  inner.add(blob);
  const foot = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([0, 1, 2, 3].map(() => new THREE.Vector3())), new THREE.LineBasicMaterial({ color: 0x9ea8bb, depthTest: false }));
  foot.renderOrder = 3; foot.visible = false;
  scene.add(group, foot);
  INST.set(mdl.id, { group, inner, mdl, base: JSON.parse(JSON.stringify(baseP)), foot, blob });
  place(mdl.id);
}
function place(id) {
  const it = INST.get(id), m = it.mdl;
  it.group.position.set(m.x, 0, -m.y);
  it.group.rotation.y = THREE.MathUtils.degToRad(m.rot || 0);
  const [bw, bd] = FOOT[m.type](it.base), [nw, nd] = FOOT[m.type](m.p || {});
  const hk = HEIGHT[m.type];
  it.inner.scale.set(nw / bw, hk ? hk(m.p) / hk(it.base) : 1, nd / bd);
  const r = rectOf(m), y = 0.008;
  it.foot.geometry.setFromPoints([new THREE.Vector3(r.x0, y, -r.y0), new THREE.Vector3(r.x1, y, -r.y0), new THREE.Vector3(r.x1, y, -r.y1), new THREE.Vector3(r.x0, y, -r.y1)]);
}

// ---------- 배치 바꾸기 ----------
function cloneL() { return JSON.parse(JSON.stringify(L)); }
function commit(prev) {
  undo.push(prev); if (undo.length > 60) { undo.shift(); }
  try { localStorage.setItem(LS, JSON.stringify(L)); } catch (e) { /* 저장 못 해도 화면은 그대로 */ }
  sync();
}
function setLayout(next) {
  // 없어진 것 숨기고 지우기, 새로 생긴 것(복제) 만들기, 나머지 자리 맞추기
  const ids = new Set(next.modules.map((m) => m.id));
  [...INST.keys()].forEach((id) => { if (!ids.has(id)) { const it = INST.get(id); scene.remove(it.group, it.foot); INST.delete(id); } });
  next.modules.forEach((m) => {
    if (INST.has(m.id)) { INST.get(m.id).mdl = m; place(m.id); return; }
    const pr = PROTO[m.type];
    if (pr) { makeInst(m, pr.buckets, pr.p); }
  });
  L = next;
  if (sel && !INST.has(sel)) { sel = null; }
}
function snapTo(m, x, y, fine) {
  const st = fine ? C : STEP, [w, d] = footM(m);
  m.x = Math.round((x - w / 2) / st) * st + w / 2;
  m.y = Math.round((y - d / 2) / st) * st + d / 2;
}
function rotate(id) {
  const prev = cloneL(), m = L.modules.find((q) => q.id === id);
  m.rot = ((m.rot || 0) + 90) % 360;
  snapTo(m, m.x, m.y, false); place(id); commit(prev);
}
function duplicate(id) {
  const prev = cloneL(), src = L.modules.find((q) => q.id === id);
  let n = 2, nid;
  do { nid = src.type + "-" + n++; } while (L.modules.some((q) => q.id === nid));
  const m = JSON.parse(JSON.stringify(src)); m.id = nid;
  snapTo(m, m.x + 1, m.y - 1, false);
  L.modules.push(m);
  setLayout(L); sel = nid; commit(prev);
}
function remove(id) {
  const prev = cloneL();
  L.modules = L.modules.filter((q) => q.id !== id);
  setLayout(L); sel = null; commit(prev);
}
function setParam(id, k, v) {
  const prev = cloneL(), m = L.modules.find((q) => q.id === id);
  m.p = Object.assign({}, m.p, { [k]: v });
  snapTo(m, m.x, m.y, false); place(id); commit(prev);
}

// ---------- 겹침 검사: 바닥 면적 사이 1칸(0.125 m) 미만이거나 방 밖 ----------
function conflicts() {
  const bad = new Set(), ms = L.modules, W = L.room[0], D = L.room[1];
  ms.forEach((a) => {
    const r = rectOf(a);
    if (r.x0 < -1e-6 || r.y0 < -1e-6 || r.x1 > W + 1e-6 || r.y1 > D + 1e-6) { bad.add(a.id); }
  });
  // 배관 모듈(급수 공급관, 소화 배관)은 다른 받침 바로 옆에 서는 것이 현장 그대로라 간격 검사에서 뺌(방 밖만 봄)
  const PIPE = { riser: 1, fire: 1 };
  for (let i = 0; i < ms.length; i++) {
    for (let j = i + 1; j < ms.length; j++) {
      if (PIPE[ms[i].type] || PIPE[ms[j].type]) { continue; }
      const a = rectOf(ms[i]), b = rectOf(ms[j]), g = C - 1e-6;
      if (a.x0 < b.x1 + g && b.x0 < a.x1 + g && a.y0 < b.y1 + g && b.y0 < a.y1 + g) { bad.add(ms[i].id); bad.add(ms[j].id); }
    }
  }
  return bad;
}

// ---------- 화면 맞추기 ----------
function sync() {
  const edit = mode === "edit", bad = edit ? conflicts() : new Set();
  INST.forEach((it, id) => {
    it.foot.visible = edit;
    it.foot.material.color.setHex(id === sel ? 0xffffff : bad.has(id) ? 0xff383c : 0x9ea8bb);
    it.blob.visible = edit;
    it.inner.children.forEach((c) => { if (c.material && c.material.emissive) { c.material.emissive.setHex(id === sel ? 0x1c2a40 : 0x000000); } });
  });
  floorMats.forEach((m) => { m.aoMapIntensity = edit || ST.ao === "off" ? 0 : 1; });
  roomMats.forEach((m) => { m.aoMapIntensity = ST.ao === "off" ? 0 : 1; });
  document.body.classList.toggle("is-edit", edit);
  const diff = BUILT && JSON.stringify(L.modules) !== JSON.stringify(BUILT.modules);
  const st = document.getElementById("estate");
  st.textContent = edit ? (bad.size ? "간격 부족 또는 방 밖 " + bad.size + "곳(빨강)" : "겹침 없음") + (diff ? ", 다시 뽑기 전 배치" : "") : "";
  st.classList.toggle("is-warn", bad.size > 0);
  panel();
  redraw();
}
function panel() {
  const box = document.getElementById("insp");
  if (mode !== "edit" || !sel) { box.hidden = true; return; }
  const m = L.modules.find((q) => q.id === sel), t = TYPE[m.type], r = rectOf(m);
  box.hidden = false;
  box.querySelector("[data-name]").textContent = t.n + " (" + m.id + ")";
  box.querySelector("[data-pos]").textContent = "왼쪽 앞 모서리 " + r.x0.toFixed(2) + ", " + r.y0.toFixed(2) + " m, 회전 " + (m.rot || 0) + "도";
  const ps = box.querySelector("[data-ps]");
  ps.innerHTML = "";
  t.ps.forEach(([k, label, lo, hi]) => {
    const v = (m.p || {})[k];
    const row = document.createElement("div"); row.className = "prow";
    row.innerHTML = '<span></span><button type="button" data-d="-1" aria-label="줄이기">−</button><b></b><button type="button" data-d="1" aria-label="늘리기">+</button>';
    row.querySelector("span").textContent = label; row.querySelector("b").textContent = v;
    row.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      const nv = Math.min(hi, Math.max(lo, v + +b.dataset.d));
      if (nv !== v) { setParam(m.id, k, nv); }
    }));
    ps.appendChild(row);
  });
  if (!t.ps.length) { ps.textContent = "크기 값 없음"; }
}

// ---------- 마우스 ----------
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), card = document.getElementById("card");
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
let hot = null, drag = null;
function aim(e) {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
}
function pick() {
  const meshes = []; INST.forEach((it) => it.inner.children.forEach((c) => { if (c.isMesh && c !== it.blob) { meshes.push(c); } }));
  const h = ray.intersectObjects(meshes, false)[0];
  return h ? h.object.userData.id : null;
}
function onGround() { return ray.ray.intersectPlane(ground, hitP) ? { x: hitP.x, y: -hitP.z } : null; }
renderer.domElement.addEventListener("pointerdown", (e) => {
  if (mode !== "edit" || e.button !== 0) { return; }
  aim(e);
  const id = pick();
  sel = id; sync();
  if (!id) { return; }
  const g = onGround(), m = L.modules.find((q) => q.id === id);
  if (!g) { return; }
  drag = { id, dx: m.x - g.x, dy: m.y - g.y, prev: cloneL(), moved: false };
  controls.enabled = false;
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener("pointermove", (e) => {
  aim(e);
  if (drag) {
    const g = onGround(); if (!g) { return; }
    const m = L.modules.find((q) => q.id === drag.id), ox = m.x, oy = m.y;
    snapTo(m, g.x + drag.dx, g.y + drag.dy, e.shiftKey);
    if (m.x !== ox || m.y !== oy) { drag.moved = true; place(m.id); sync(); }
    return;
  }
  const id = mode === "view" ? pick() : null;
  if (id !== hot) {
    hot = id;
    INST.forEach((it, k) => it.inner.children.forEach((c) => { if (c.material && c.material.emissive) { c.material.emissive.setHex(k === hot ? 0x1c2a40 : 0x000000); } }));
    card.classList.toggle("on", !!hot);
    if (hot) {
      const m = L.modules.find((q) => q.id === hot), t = TYPE[m.type], [w, d] = FOOT[m.type](m.p || {});
      card.querySelector("b").textContent = t.n;
      card.querySelector("[data-s]").textContent = "바닥 " + w + " × " + d + "칸" + (t.ps.length ? ", " + t.ps.map(([k, l]) => l + " " + m.p[k]).join(", ") : "");
      card.querySelector("[data-c]").textContent = t.c;
    }
    redraw();
  }
  if (hot) { card.style.left = e.clientX + 16 + "px"; card.style.top = e.clientY + 16 + "px"; }
});
renderer.domElement.addEventListener("pointerup", () => {
  if (!drag) { return; }
  if (drag.moved) { commit(drag.prev); }
  drag = null; controls.enabled = true;
});
window.addEventListener("keydown", (e) => {
  if (mode !== "edit" || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) { return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); doUndo(); return; }
  if (!sel) { return; }
  const k = e.key.toLowerCase();
  if (k === "r") { rotate(sel); }
  else if (k === "d") { duplicate(sel); }
  else if (k === "delete" || k === "backspace") { remove(sel); }
  else if (k === "escape") { sel = null; sync(); }
  else if (k.startsWith("arrow")) {
    e.preventDefault();
    const prev = cloneL(), m = L.modules.find((q) => q.id === sel), st = e.shiftKey ? C : STEP;
    const d = { arrowleft: [-st, 0], arrowright: [st, 0], arrowup: [0, st], arrowdown: [0, -st] }[k];
    snapTo(m, m.x + d[0], m.y + d[1], e.shiftKey); place(sel); commit(prev);
  }
});
function doUndo() {
  const prev = undo.pop();
  if (!prev) { return; }
  setLayout(prev);
  try { localStorage.setItem(LS, JSON.stringify(L)); } catch (e) { /* 그대로 */ }
  sync();
}

// ---------- 버튼 ----------
const ST = { grid: "coarse", sys: "off", ao: "on" };
function apply() {
  if (fine) { fine.visible = ST.grid === "fine"; coarse.visible = ST.grid !== "off"; }
  pipeMats.forEach((m) => m.color.setHex(ST.sys === "on" ? SYS[m.name] : m.userData.base));
  INST.forEach((it) => it.inner.children.forEach((c) => { if (c.material && c.material.aoMap) { c.material.aoMapIntensity = ST.ao === "on" ? 1 : 0; } }));
  document.querySelectorAll("[data-k]").forEach((b) => b.classList.toggle("on", ST[b.dataset.k] === b.dataset.v || (b.dataset.k === "mode" && b.dataset.v === mode)));
  if (L) { sync(); } else { redraw(); }
}
document.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
  const k = b.dataset.k;
  if (k === "home") { camera.position.copy(HOME.pos); controls.target.copy(HOME.tgt); controls.update(); redraw(); return; }
  if (k === "mode") { mode = b.dataset.v; sel = null; hot = null; card.classList.remove("on"); apply(); return; }
  ST[k] = b.dataset.v; apply();
}));
document.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
  const a = b.dataset.act;
  if (a === "rot" && sel) { rotate(sel); }
  if (a === "dup" && sel) { duplicate(sel); }
  if (a === "del" && sel) { remove(sel); }
  if (a === "undo") { doUndo(); }
  if (a === "reset") {
    const prev = cloneL();
    setLayout(JSON.parse(JSON.stringify(BUILT))); commit(prev);
    try { localStorage.removeItem(LS); } catch (e) { /* 그대로 */ }
  }
  if (a === "save") {
    const out = Object.assign({}, BUILT, { modules: L.modules });
    const url = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "eq20-layout.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    note("eq20-layout.json 내려받음. aprism-web/assets/ 에 넣고 다시 뽑기를 요청");
  }
}));
function note(t) { const n = document.getElementById("note"); n.textContent = t; n.hidden = false; }

// ---------- 격자, 로봇, 경로, 웨이포인트 ----------
let fine = null, coarse = null;   // 방 크기를 읽은 뒤 만듦
function gridLines(step, color, opacity, room) {
  const W0 = room[0], D0 = room[1], p = [];
  for (let x = 0; x <= W0 + 1e-6; x += step) { p.push(x, 0, 0, x, 0, -D0); }
  for (let z = 0; z <= D0 + 1e-6; z += step) { p.push(0, 0, -z, W0, 0, -z); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  l.position.y = 0.004; l.renderOrder = 2;
  scene.add(l);
  return l;
}
const P = (px, py) => new THREE.Vector3(px / 64, 0.02, -(6 - py / 64));
const route = new THREE.Line(new THREE.BufferGeometry().setFromPoints([P(152, 384), P(152, 312), P(256, 312), P(256, 286)]),
  new THREE.LineDashedMaterial({ color: 0x4db2ff, dashSize: 0.18, gapSize: 0.12 }));
route.computeLineDistances();
// 로봇 크기, 경로, 웨이포인트는 한 묶음 — 방이 넓어지면(배치 파일 room) 모듈과 함께 뒤로 옮김(12/02 방 23 x 13.5, 모듈 +7.5 m)
const marks = new THREE.Group(); scene.add(marks); marks.add(route);
const robot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x4db2ff, transparent: true, opacity: 0.55 }));
robot.position.copy(P(152, 352)).setY(0.27); robot.rotation.y = Math.PI / 2; marks.add(robot);
const wp = P(200, 296);
const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
pin.position.copy(wp); marks.add(pin);
const tol = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.26, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
tol.rotation.x = -Math.PI / 2; tol.position.copy(wp).setY(0.012); marks.add(tol);

const tag = document.getElementById("tag");
function stats() {
  const i = renderer.info.render;
  tag.textContent = "그리기 명령 " + i.calls + ", 삼각형 " + Math.round(i.triangles / 1000) + "천";
}
apply();

// 확인용(헤드리스 시험): 지금 배치, 모듈 화면 자리
window.APRISM_TWIN = {
  layout: () => L,
  screenOf: (id) => {
    const m = L.modules.find((q) => q.id === id), v = new THREE.Vector3(m.x, 0.3, -m.y).project(camera), r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }
};
