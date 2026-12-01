# APRISM 디지털 트윈 — 설비20 기계실 v1 (12/01). 격자 규칙: screens/lab-twin-grid-v7.html
# 실행: "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P assets/twin/build_eq20.py -- [--res 2048] [--samples 128]
# 결과: assets/twin/eq20.glb(모듈 = 노드, 이름 앞 M1_ … M7_), assets/twin/eq20-ao.png(그늘 굽기, UV 0), assets/twin/eq20-report.json
#       .blend 는 assets/source/twin/eq20.blend(공개 저장소에 안 올림) — Blender 에서 열어 보기용, 다음 빌드에 덮어써짐
#
# 규칙(초안)
#   형태 격자 C = 0.125 m — 모든 크기는 C 의 정수배. 배치 격자 0.5 m — 모듈 자리
#   높이 3 m(24C) 위는 그리지 않음(천장 덕트, 트레이, 조명 생략)
#   배관 바깥 지름 3단: 1C · 2C · 3C, 플랜지는 3C 관에만 4C. 직선 + 90도 꺾임만
#   둥글기 하나 R = 0.02 m. 모듈 사이 틈 1C 이상
#   색: 회색 두 단 + 어두운 점. 계통(가스 · 급수 · 소화 · 배기)은 재질 이름으로만 나눠 두고 화면에서 켠다
# 좌표: Blender X = 평면 x(오른쪽), Y = 평면 안쪽(뒤쪽 벽 쪽이 +), Z 위. 방 8 × 6 m, 왼쪽 앞 모서리 = (0, 0)
#   평면 초안(lab-twin-grid-v7 그림 4)의 px 는 1C = 8px, 그 그림의 y(아래 = 앞)는 Y = 6 − y/64
# 크기는 사진 두 장 추정(기준물: 판넬 물탱크 판 1 m) — 실측, 명판 확인 전
import bpy, bmesh, math, sys, os, json
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default
RES = int(arg("--res", "2048"))
SAMPLES = int(arg("--samples", "128"))
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
BLEND = os.path.join(REPO, "assets", "source", "twin", "eq20.blend")
os.makedirs(os.path.dirname(BLEND), exist_ok=True)

C = 0.125          # 형태 격자
R = 0.02           # 둥글기
ROOM_W, ROOM_D = 8.0, 6.0
BUDGET_TRIS = 80000

def pxx(px): return px / 64.0                 # 평면 그림 x(px) → m
def pxy(py): return ROOM_D - py / 64.0        # 평면 그림 y(px, 아래 = 앞) → m(뒤가 +)

# ---------- 색 (sRGB) — 다크 지도 위 정밀 단순형 ----------
HEX = {
    "floor": "161B24", "pad": "232A35", "wall": "2A313D", "tank": "3A4352",
    "body": "959EAD", "body2": "6A7383", "dark": "141820", "steel": "5A6271", "metal": "AEB5C1",
    "pipe_gas": "7D8696", "pipe_water": "7D8696", "pipe_fire": "7D8696", "pipe_flue": "AEB5C1",   # 계통색은 화면에서 켬
}
ROUGH = {"metal": 0.32, "pipe_flue": 0.32, "steel": 0.55, "dark": 0.35, "floor": 0.9, "pad": 0.85, "wall": 0.9, "tank": 0.8}
METAL = {"metal": 0.7, "pipe_flue": 0.7, "steel": 0.3}
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
mats = {}
def M(key):
    if key in mats:
        return mats[key]
    m = bpy.data.materials.new(key); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*lin(HEX[key]), 1)
    b.inputs["Roughness"].default_value = ROUGH.get(key, 0.6)
    b.inputs["Metallic"].default_value = METAL.get(key, 0.0)
    m.diffuse_color = (*lin(HEX[key]), 1)
    mats[key] = m
    return m

OBJS = []
def link(o, mod):
    scene.collection.objects.link(o)
    o["module"] = mod
    o.name = f"{mod}_{o.name}"
    OBJS.append(o)
    return o

def bevel(o, w=R, seg=2, angle=40):
    b = o.modifiers.new("Bevel", "BEVEL")
    b.width = w; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(angle)
    b.use_clamp_overlap = True; b.harden_normals = True
    return o

def box(mod, name, x0, y0, z0, x1, y1, z1, m="body", r=R):
    """모서리 좌표로 상자(m) — 크기는 C 의 배수로 넘긴다"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = x1 - x0, y1 - y0, z1 - z0
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(M(m))
    o = bpy.data.objects.new(name, me)
    o.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    link(o, mod)
    if r and min(sx, sy, sz) > r * 2.2:
        bevel(o, r)
    return o

def cyl(mod, name, r, p0, p1, m="body", seg=24, r1=None, cap_bevel=True):
    """p0 → p1 원통(축 방향 자유). r1 이 있으면 원뿔대"""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0; h = d.length
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r1 is None else r1, depth=h)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(M(m))
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    o.location = (p0 + p1) / 2
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Z", "Y")
    link(o, mod)
    if cap_bevel and r > R * 1.5 and h > R * 3:
        bevel(o, min(R, r * 0.25), 2, angle=60)
    return o

def ball(mod, name, r, p, m="body"):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(M(m))
    for f in me.polygons:
        f.use_smooth = True
    o = bpy.data.objects.new(name, me); o.location = p
    return link(o, mod)

def pipe(mod, name, pts, tier, m, flanges=False):
    """직선 + 90도 꺾임만. tier = 바깥 지름 칸 수(1 · 2 · 3). 꺾이는 곳은 공 하나로 매끈하게"""
    r = tier * C / 2
    for i in range(len(pts) - 1):
        cyl(mod, f"{name}{i}", r, pts[i], pts[i + 1], m, seg=16 if tier == 1 else 20, cap_bevel=False)
    for i in range(1, len(pts) - 1):
        ball(mod, f"{name}_elb{i}", r, pts[i], m)
    if flanges and tier >= 3:
        for i in range(len(pts) - 1):
            a, b = Vector(pts[i]), Vector(pts[i + 1])
            if (b - a).length > 1.0:
                mid = (a + b) / 2; u = (b - a).normalized()
                cyl(mod, f"{name}_fl{i}", 4 * C / 2, mid - u * C / 4, mid + u * C / 4, "steel", seg=24)
    return r

# ---------- 방 ----------
box("M0", "floor", 0, 0, -C, ROOM_W, ROOM_D, 0, "floor", r=0)
WALL_H = 10 * C   # 1.25 m — 지도처럼 낮게 잘라 안이 보이게
box("M0", "wall_back", 0, ROOM_D, 0, 4.0, ROOM_D + 2 * C, WALL_H, "wall")
box("M0", "wall_left", -2 * C, 0, 0, 0, ROOM_D + 2 * C, WALL_H, "wall")
box("M0", "wall_right", ROOM_W, 0, 0, ROOM_W + 2 * C, ROOM_D + 2 * C, WALL_H, "wall")
# 판넬 물탱크(뒤 오른쪽) — 판 1 m 격자가 그대로 기준물. 높이 20C(2.5 m)에서 자름
TX0, TX1, TY0, TY1 = 4.0, ROOM_W, ROOM_D - 4 * C, ROOM_D + 2 * C
box("M0", "tank", TX0, TY0 + C / 2, 0, TX1, TY1, 20 * C, "tank", r=0)
for i in range(4):
    for j in range(2):
        box("M0", f"tank_panel{i}{j}", TX0 + i + C / 4, TY0, j * 1.0 + C / 4 + 0.25, TX0 + i + 1 - C / 4, TY0 + C / 2 + 0.01, j * 1.0 + 1.25 - C / 4, "tank", r=0.015)

# ---------- ① 벽걸이 보일러 3대 (Rinnai) — 틀 14 × 4 × 14C ----------
box("M1", "pad", pxx(16), pxy(112), 0, pxx(208), pxy(16), C, "pad", r=0.01)
FX0, FX1 = pxx(40), pxx(152)          # 0.625 ~ 2.375 m (14C)
FY = pxy(56)                          # 틀 앞쪽 Y(= 5.125)
for k, x in enumerate([FX0, FX0 + 7 * C, FX1 - C / 2]):   # A 자 받침 셋
    box("M1", f"stand{k}", x - C / 4, FY, C, x + C / 4, FY + 4 * C, C + C / 4, "steel", r=0.008)
    box("M1", f"post{k}", x - C / 4, FY + 3 * C, C, x + C / 4, FY + 3.5 * C, 14 * C, "steel", r=0.008)
box("M1", "rail_lo", FX0 - C / 4, FY + 3 * C, 7 * C, FX1 + C / 4, FY + 3.5 * C, 7 * C + C / 2, "steel", r=0.008)
box("M1", "rail_hi", FX0 - C / 4, FY + 3 * C, 13 * C, FX1 + C / 4, FY + 3.5 * C, 13 * C + C / 2, "steel", r=0.008)
for k in range(3):
    x0 = FX0 + C / 2 + k * (4 * C + C / 2)
    box("M1", f"unit{k}", x0, FY + C, 8 * C, x0 + 4 * C, FY + 3 * C, 14 * C, "body")
    cyl("M1", f"unit{k}_disp", C * 0.6, (x0 + 2 * C, FY + C + 0.004, 10 * C), (x0 + 2 * C, FY + C - 0.012, 10 * C), "dark", seg=24)
    # 배기관(스테인리스 1C) — 위로 올라가 뒤 벽 쪽으로 꺾임, 3 m 에서 자름
    xf = x0 + 2 * C
    pipe("M1", f"flue{k}_", [(xf, FY + 2 * C, 14 * C), (xf, FY + 2 * C, 21 * C), (xf, ROOM_D, 21 * C)], 1, "pipe_flue")
    # 아래 물 · 가스 내림관(1C)
    pipe("M1", f"drop_w{k}_", [(x0 + C, FY + 1.5 * C, 8 * C), (x0 + C, FY + 1.5 * C, 3 * C), (x0 + C, pxy(88), 3 * C)], 1, "pipe_water")
    pipe("M1", f"drop_g{k}_", [(x0 + 3 * C, FY + 1.5 * C, 8 * C), (x0 + 3 * C, FY + 1.5 * C, 5 * C), (x0 + 3 * C, pxy(80), 5 * C)], 1, "pipe_gas")
# 받침 앞 모음관: 급수(2C, 낮게) · 가스(1C, 조금 위)
pipe("M1", "hdr_w", [(pxx(32), pxy(88), 3 * C), (pxx(232), pxy(88), 3 * C), (pxx(232), pxy(88), C + C)], 2, "pipe_water")
pipe("M1", "hdr_g", [(pxx(32), pxy(80), 5 * C), (pxx(200), pxy(80), 5 * C), (pxx(200), ROOM_D, 5 * C)], 1, "pipe_gas")
# 보일러 제어함(벽, 3 × 4 × 2C) — 틀 왼쪽 기둥 옆
box("M1", "ctrl", pxx(16), FY + C, 9 * C, pxx(16) + 3 * C, FY + 3 * C, 13 * C, "body2")

# ---------- ② 펌프 제어반 (Wilo) — 5 × 3 × 16C, 앞면이 방 앞쪽(−Y) ----------
box("M2", "pad", pxx(224), pxy(240), 0, pxx(288), pxy(160), C, "pad", r=0.01)
CX0, CX1, CY0, CY1 = pxx(236), pxx(276), pxy(208), pxy(184)   # 폭 5C · 깊이 3C
box("M2", "plinth", CX0, CY0, C, CX1, CY1, 2 * C, "dark", r=0.006)
box("M2", "body", CX0, CY0, 2 * C, CX1, CY1, 16 * C, "body")
box("M2", "screen", CX0 + C, CY0 - 0.01, 11.5 * C, CX1 - C, CY0 + 0.004, 14 * C, "dark", r=0.006)
box("M2", "louver", CX0 + 1.5 * C, CY0 - 0.008, 3 * C, CX1 - 1.5 * C, CY0 + 0.004, 5 * C, "body2", r=0.004)
for s in range(4):
    z = 3 * C + (s + 0.5) * C / 2
    box("M2", f"slot{s}", CX0 + 1.75 * C, CY0 - 0.012, z - 0.006, CX1 - 1.75 * C, CY0 - 0.006, z + 0.006, "dark", r=0)
cyl("M2", "switch", C / 3, ((CX0 + CX1) / 2, CY0, 9 * C), ((CX0 + CX1) / 2, CY0 - 0.035, 9 * C), "dark", seg=20)

# ---------- ⑤ 수평 펌프 세트 2조 — 받침 12 × 5C ----------
box("M5", "pad", pxx(304), pxy(192), 0, pxx(448), pxy(80), C, "pad", r=0.01)
for k, py in enumerate([96, 144]):
    y0, y1 = pxy(py + 40), pxy(py)
    x0, x1 = pxx(320), pxx(416)
    box("M5", f"base{k}", x0, y0, C, x1, y1, 2 * C, "steel", r=0.008)
    yc = (y0 + y1) / 2
    cyl("M5", f"motor{k}", 1.5 * C, (x0 + 6 * C, yc, 4 * C), (x1 - C / 2, yc, 4 * C), "body", seg=24)
    cyl("M5", f"cap{k}", 1.1 * C, (x1 - C / 2, yc, 4 * C), (x1 - C / 8, yc, 4 * C), "body2", seg=24)
    box("M5", f"coupling{k}", x0 + 4.5 * C, yc - C / 2, 3.5 * C, x0 + 6 * C, yc + C / 2, 4.5 * C, "steel", r=0.008)
    cyl("M5", f"volute{k}", 1.75 * C, (x0 + 2.5 * C, y0 + C / 2, 4 * C), (x0 + 2.5 * C, y1 - C / 2, 4 * C), "body2", seg=28)
    box("M5", f"foot{k}", x0 + 1.5 * C, yc - C, 2 * C, x0 + 3.5 * C, yc + C, 3 * C, "body2", r=0.008)
    # 위로 나가는 토출관(2C) → 소화 배관 묶음 쪽
    pipe("M5", f"out{k}_", [(x0 + 2.5 * C, yc, 5.5 * C), (x0 + 2.5 * C, yc, 9 * C)], 2, "pipe_fire")

# ---------- ⑦ 소화 배관 묶음 — 굵은 관 3C × 2, 3 m 까지 ----------
for k, px in enumerate([304, 336]):
    x, y = pxx(px), pxy(56)
    pipe("M7", f"riser{k}_", [(x, y, C), (x, y, 24 * C)], 3, "pipe_fire", flanges=True)
    cyl("M7", f"valve{k}", 2.25 * C, (x, y - 1.6 * C, 9 * C), (x, y - 1.9 * C, 9 * C), "steel", seg=24)   # 핸들 휠
    cyl("M7", f"stem{k}", C / 6, (x, y - 1.5 * C, 9 * C), (x, y - 1.6 * C, 9 * C), "steel", seg=12, cap_bevel=False)
pipe("M7", "link", [(pxx(304), pxy(56), 9 * C), (pxx(336), pxy(56), 9 * C)], 2, "pipe_fire")
pipe("M7", "hdr", [(pxx(336) + 2 * C, pxy(56), 18 * C), (pxx(400), pxy(56), 18 * C), (pxx(400), pxy(120), 18 * C), (pxx(400), pxy(120), 10 * C)], 2, "pipe_fire")

# ---------- ⑥ 급수 공급관 — 굵은 관 3C, 바닥 → 3 m, 밸브 상자 ----------
GX, GY = pxx(344), pxy(244)
pipe("M6", "riser", [(GX, GY, 24 * C), (GX, GY, 2 * C), (pxx(384), GY, 2 * C), (pxx(384), pxy(272), 2 * C)], 3, "pipe_water", flanges=True)
box("M6", "valvebox", GX - 1.5 * C, GY - 1.5 * C, 11 * C, GX + 1.5 * C, GY + 1.5 * C, 14 * C, "body2")
cyl("M6", "valvecap", C, (GX, GY - 1.5 * C, 12.5 * C), (GX, GY - 2 * C, 12.5 * C), "dark", seg=20)

# ---------- ③ 수직 펌프 2대 (Wilo) — 2 × 2 × 8C, 받침 4 × 4C ----------
box("M3", "pad", pxx(352), pxy(336), 0, pxx(464), pxy(256), C, "pad", r=0.01)
for k, (px, py) in enumerate([(384, 288), (416, 296)]):
    x, y = pxx(px), pxy(py)
    box("M3", f"base{k}", x - 2 * C, y - 2 * C, C, x + 2 * C, y + 2 * C, 1.5 * C, "steel", r=0.008)
    cyl("M3", f"inlet{k}", 1.25 * C, (x, y, 1.5 * C), (x, y, 2.5 * C), "metal", seg=24)
    cyl("M3", f"body{k}", 0.75 * C, (x, y, 2.5 * C), (x, y, 5 * C), "metal", seg=24)
    cyl("M3", f"lantern{k}", C, (x, y, 5 * C), (x, y, 5.75 * C), "body2", seg=24)
    cyl("M3", f"motor{k}", 1.1 * C, (x, y, 5.75 * C), (x, y, 7.75 * C), "body", seg=28)
    cyl("M3", f"fan{k}", 0.9 * C, (x, y, 7.75 * C), (x, y, 8 * C), "body2", seg=28)
    box("M3", f"tbox{k}", x + C, y - C / 2, 6.25 * C, x + 1.75 * C, y + C / 2, 7.25 * C, "body2", r=0.006)
pipe("M3", "hdr", [(pxx(368), pxy(320), 2 * C), (pxx(448), pxy(320), 2 * C), (pxx(448), pxy(256), 2 * C), (pxx(456), pxy(256), 2 * C)], 2, "pipe_water")

# ---------- ④ 팽창 탱크 — 지름 6C × 높이 10C ----------
TXc, TYc = pxx(456), pxy(232)
for k in range(3):
    a = k * 2 * math.pi / 3 + 0.4
    lx, ly = TXc + math.cos(a) * 2 * C, TYc + math.sin(a) * 2 * C
    cyl("M4", f"leg{k}", C / 5, (lx, ly, 0), (lx, ly, 2.5 * C), "steel", seg=10, cap_bevel=False)
cyl("M4", "shell", 3 * C, (TXc, TYc, 4 * C), (TXc, TYc, 8 * C), "body", seg=32, cap_bevel=False)
for k, z in enumerate([4 * C, 8 * C]):   # 둥근 위아래(납작한 공)
    o = ball("M4", f"dome{k}", 3 * C, (TXc, TYc, z), "body")
    o.scale = (1, 1, 0.55)
cyl("M4", "nozzle", C / 2, (TXc - 3 * C, TYc, 3 * C), (TXc - 4.5 * C, TYc, 3 * C), "steel", seg=16, cap_bevel=False)

# ---------- 모디파이어 적용 · 한 판 UV · 그늘 굽기 ----------
bpy.ops.object.select_all(action="DESELECT")
for o in OBJS:
    o.select_set(True)
bpy.context.view_layer.objects.active = OBJS[0]
bpy.ops.object.convert(target="MESH")             # 둥글기 모디파이어 적용
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
for o in OBJS:
    me = o.data
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name="AO")
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(rotate=True, margin=0.004)   # 모든 모듈을 한 판에 — 넓이 비례(텍스처 밀도 고름)
bpy.ops.object.mode_set(mode="OBJECT")

img = bpy.data.images.new("eq20_ao", RES, RES, alpha=False, float_buffer=False)
img.colorspace_settings.name = "Non-Color"
for m in mats.values():
    nt = m.node_tree
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = img
    nt.nodes.active = t
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
w = bpy.data.worlds.new("w"); scene.world = w
w.light_settings.distance = 0.9                       # 그늘이 닿는 거리(m)
scene.render.bake.margin = 6
bpy.ops.object.bake(type="AO", margin=6, use_clear=True)
AO_PNG = os.path.join(HERE, "eq20-ao.png")
img.filepath_raw = AO_PNG; img.file_format = "PNG"; img.save()

# 굽기용 이미지 노드는 GLB 에 넣지 않는다(화면에서 aoMap 으로 붙임)
for m in mats.values():
    for n in list(m.node_tree.nodes):
        if n.type == "TEX_IMAGE":
            m.node_tree.nodes.remove(n)

# ---------- 점검 · 내보내기 ----------
dg = bpy.context.evaluated_depsgraph_get()
tris = sum(sum(len(p.vertices) - 2 for p in o.evaluated_get(dg).data.polygons) for o in OBJS)
mods = {}
for o in OBJS:
    mods[o["module"]] = mods.get(o["module"], 0) + 1
report = {"tris": tris, "budget": BUDGET_TRIS, "objects": len(OBJS), "modules": mods, "ao_res": RES, "samples": SAMPLES,
          "room_m": [ROOM_W, ROOM_D], "grid_C": C}
print("REPORT", json.dumps(report, ensure_ascii=False))
assert tris <= BUDGET_TRIS, f"삼각형 {tris} > 예산 {BUDGET_TRIS}"
json.dump(report, open(os.path.join(HERE, "eq20-report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, "eq20.glb"), export_format="GLB", export_yup=True,
                          export_apply=True, export_texcoords=True, export_normals=True, export_extras=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
print("DONE")
