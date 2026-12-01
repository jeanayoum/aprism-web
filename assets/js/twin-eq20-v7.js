// [12/01] 디지털 트윈 설비20 기계실 v1 — screens/lab-twin-eq20-v7.html
//   모델: assets/twin/eq20.glb(Blender 스크립트 assets/twin/build_eq20.py, 격자 규칙 screens/lab-twin-grid-v7.html)
//   그늘: assets/twin/eq20-ao.png 를 aoMap 으로(Blender 에서 구움) — 화면에서 그늘을 계산하지 않아 느린 노트북에도 가볍다
//   그리기: 바뀔 때만 그린다(돌리기, 마우스 올림, 버튼). 같은 모듈 · 같은 재질은 한 덩이로 합쳐 그리기 명령을 줄인다
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const MOD = {
  M1: { n: "① 벽걸이 보일러 3대", s: "틀 14 × 4 × 14칸, 본체 4 × 2 × 6칸", c: "배기관 3줄, 원형 표시창, 철제 틀" },
  M2: { n: "② 펌프 제어반", s: "5 × 3 × 16칸 (받침 포함)", c: "터치 화면, 통풍구, 회전 스위치" },
  M3: { n: "③ 수직 펌프 2대", s: "2 × 2 × 8칸, 받침 4 × 4칸", c: "위쪽 모터, 가는 몸통, 아래 플랜지" },
  M4: { n: "④ 팽창 탱크", s: "지름 6칸 × 높이 10칸", c: "둥근 위아래, 짧은 다리" },
  M5: { n: "⑤ 수평 펌프 세트 2조", s: "받침 12 × 5칸, 높이 5칸", c: "펌프와 모터, 받침 틀" },
  M6: { n: "⑥ 급수 공급관", s: "굵은 관 3칸, 3m 까지", c: "플랜지, 밸브 상자" },
  M7: { n: "⑦ 소화 배관 묶음", s: "굵은 관 3칸 × 2줄", c: "밸브 휠, 플랜지" }
};
// 계통색 — 현장 배관 색을 채도를 낮춰 씀(주의 노랑, 위험 빨강 신호색과 구분)
const SYS = { pipe_gas: 0xb59a4c, pipe_water: 0x4f78b0, pipe_fire: 0xa8585c };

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

// 관제 지도처럼 좁은 화각으로 멀리서 — 투시가 약해 도면처럼 읽힌다
const camera = new THREE.PerspectiveCamera(12, 1, 1, 400);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.45;
controls.minDistance = 12; controls.maxDistance = 90;
const HOME = { pos: new THREE.Vector3(-10, 26, 26), tgt: new THREE.Vector3(4, 0.6, -3) };
camera.position.copy(HOME.pos); controls.target.copy(HOME.tgt);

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

// ---------- 모델 ----------
const groups = [];   // { mod, mesh, mat }
let aoTex = null;
const pipeMats = [];
Promise.all([
  new GLTFLoader().loadAsync("../assets/twin/eq20.glb"),
  new THREE.TextureLoader().loadAsync("../assets/twin/eq20-ao.png")
]).then(([gltf, tex]) => {
  tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
  aoTex = tex;
  gltf.scene.updateMatrixWorld(true);
  const buckets = new Map();
  gltf.scene.traverse((o) => {
    if (!o.isMesh) { return; }
    const mod = (o.name.match(/^(M\d)_/) || [])[1] || "M0";
    const key = mod + "|" + o.material.name;
    if (!buckets.has(key)) { buckets.set(key, { mod, mat: o.material, geos: [] }); }
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    buckets.get(key).geos.push(g);
  });
  buckets.forEach((b) => {
    const geo = mergeGeometries(b.geos, false);
    const mat = b.mat.clone();
    mat.aoMap = aoTex; mat.aoMapIntensity = 1;
    mat.envMapIntensity = 1;
    if (SYS[mat.name]) { mat.userData.base = mat.color.getHex(); pipeMats.push(mat); }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.mod = b.mod;
    scene.add(mesh);
    groups.push({ mod: b.mod, mesh, mat });
  });
  document.getElementById("loading").remove();
  size();
}).catch((e) => { document.getElementById("loading").textContent = "모델을 불러오지 못함: " + e.message; });

// ---------- 격자 (바닥 위) ----------
const W = 8, D = 6, C = 0.125;
function gridLines(step, color, opacity) {
  const p = [];
  for (let x = 0; x <= W + 1e-6; x += step) { p.push(x, 0, 0, x, 0, -D); }
  for (let z = 0; z <= D + 1e-6; z += step) { p.push(0, 0, -z, W, 0, -z); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  l.position.y = 0.004; l.renderOrder = 2;
  scene.add(l);
  return l;
}
const fine = gridLines(C, 0x9ea8bb, 0.14), coarse = gridLines(0.5, 0xc9d0dc, 0.35);

// ---------- 로봇 크기, 경로, 웨이포인트(실제 좌표) ----------
const P = (px, py) => new THREE.Vector3(px / 64, 0.02, -(6 - py / 64));   // 평면 초안 px → 장면
const route = new THREE.Line(new THREE.BufferGeometry().setFromPoints([P(152, 384), P(152, 312), P(256, 312), P(256, 286)]),
  new THREE.LineDashedMaterial({ color: 0x4db2ff, dashSize: 0.18, gapSize: 0.12 }));
route.computeLineDistances(); scene.add(route);
const robot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0x4db2ff, transparent: true, opacity: 0.55 }));
robot.position.copy(P(152, 352)).setY(0.27); robot.rotation.y = Math.PI / 2; scene.add(robot);
const wp = P(200, 296);
const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24), new THREE.MeshBasicMaterial({ color: 0xffffff }));
pin.position.copy(wp); scene.add(pin);
const tol = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.26, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
tol.rotation.x = -Math.PI / 2; tol.position.copy(wp).setY(0.012); scene.add(tol);

// ---------- 마우스 올림 → 모듈 카드 ----------
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), card = document.getElementById("card");
let hot = null;
renderer.domElement.addEventListener("pointermove", (e) => {
  const r = renderer.domElement.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(groups.map((g) => g.mesh), false)[0];
  const mod = hit && MOD[hit.object.userData.mod] ? hit.object.userData.mod : null;
  if (mod !== hot) {
    hot = mod;
    groups.forEach((g) => { g.mat.emissive.setHex(g.mod === hot ? 0x1c2a40 : 0x000000); });
    card.classList.toggle("on", !!hot);
    if (hot) { card.querySelector("b").textContent = MOD[hot].n; card.querySelector("[data-s]").textContent = MOD[hot].s; card.querySelector("[data-c]").textContent = MOD[hot].c; }
    redraw();
  }
  if (hot) { card.style.left = e.clientX + 16 + "px"; card.style.top = e.clientY + 16 + "px"; }
});

// ---------- 보기 버튼 ----------
const ST = { grid: "coarse", sys: "off", ao: "on" };
function apply() {
  fine.visible = ST.grid === "fine"; coarse.visible = ST.grid !== "off";
  pipeMats.forEach((m) => m.color.setHex(ST.sys === "on" ? SYS[m.name] : m.userData.base));
  groups.forEach((g) => { g.mat.aoMapIntensity = ST.ao === "on" ? 1 : 0; });
  document.querySelectorAll("[data-k]").forEach((b) => b.classList.toggle("on", ST[b.dataset.k] === b.dataset.v));
  redraw();
}
document.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.k === "home") { camera.position.copy(HOME.pos); controls.target.copy(HOME.tgt); controls.update(); redraw(); return; }
  ST[b.dataset.k] = b.dataset.v; apply();
}));
apply();

// ---------- 배지 ----------
const tag = document.getElementById("tag");
function stats() {
  const i = renderer.info.render;
  tag.textContent = "그리기 명령 " + i.calls + ", 삼각형 " + Math.round(i.triangles / 1000) + "천";
}
