# APRISM 디지털 트윈 — 설비20 기계실 v2 (12/02). 격자 규칙: screens/lab-twin-grid-v7.html
# 실행: "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P assets/twin/build_eq20.py -- [--layout 파일] [--res 2048] [--samples 128]
# 읽는 것: assets/twin/eq20-layout.json(배치 파일 — 실험실 편집 모드 [저장]이 같은 꼴로 내려받음)
# 결과: assets/twin/eq20.glb(모듈 하나 = 빈 노드 하나, 이름 = 배치 id, 자식 이름 = id__부품), eq20-ao.png(그늘 굽기, UV 0), eq20-report.json
#       .blend 는 assets/source/twin/eq20.blend(공개 저장소에 안 올림)
#
# v2: 모듈마다 자기 기준점(바닥 면적 가운데, 바닥 높이)에서 만들고, 자리 · 회전 · 크기 값은 배치 파일에서 읽음
#   모듈 쪽 앞 = 기준점에서 −Y(방 앞쪽), 뒤 = +Y. 회전은 위에서 보아 반시계 90도 단위
#   바닥 면적(칸)은 FOOT 한 곳 — 실험실 화면(twin-eq20-v7.js)의 FOOT 와 같아야 함
# 규칙(초안)
#   형태 격자 C = 0.125 m — 모든 크기는 C 의 정수배. 배치 격자 0.5 m — 바닥 면적 왼쪽 앞 모서리를 여기에 맞춤(실험실에서)
#   높이 3 m(24C) 위는 그리지 않음. 배관 바깥 지름 3단(1C · 2C · 3C), 플랜지는 3C 관에만 4C. 둥글기 R = 0.02 m
#   색: 회색 두 단 + 어두운 점. 계통(가스 · 급수 · 소화 · 배기)은 재질 이름으로만 나눠 두고 화면에서 켬
# 크기는 사진 두 장 추정(기준물: 판넬 물탱크 판 1 m) — 실측, 명판 확인 전
import bpy, bmesh, math, sys, os, json
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
RES = int(arg("--res", "2048"))
SAMPLES = int(arg("--samples", "128"))
LAYOUT = arg("--layout", os.path.join(HERE, "eq20-layout.json"))
BLEND = os.path.join(REPO, "assets", "source", "twin", "eq20.blend")
os.makedirs(os.path.dirname(BLEND), exist_ok=True)

C = 0.125
R = 0.02
BUDGET_TRIS = 120000
L = json.load(open(LAYOUT, encoding="utf-8"))
ROOM_W, ROOM_D = L["room"]

# 바닥 면적(형태 칸, 회전 전 폭 × 깊이) — twin-eq20-v7.js FOOT 와 같게
FOOT = {
    "boiler": lambda p: (p["units"] * 4.5 + 10.5, 12),
    "cabinet": lambda p: (p["w"] + 3, p["d"] + 7),
    "vpump": lambda p: (p["count"] * 4 + 6, 10),
    "tank": lambda p: (p["dia"], p["dia"]),
    "hpump": lambda p: (18, p["sets"] * 6 + 2),
    "riser": lambda p: (8, 7),
    "fire": lambda p: ((p["count"] - 1) * 4 + 5, 5),
}

# ---------- 색 (sRGB) ----------
HEX = {
    "floor": "161B24", "pad": "232A35", "wall": "2A313D", "tank": "3A4352",
    "body": "959EAD", "body2": "6A7383", "dark": "141820", "steel": "5A6271", "metal": "AEB5C1",
    "pipe_gas": "7D8696", "pipe_water": "7D8696", "pipe_fire": "7D8696", "pipe_flue": "AEB5C1",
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
CUR = {"id": "room", "parent": None}
def link(o):
    scene.collection.objects.link(o)
    o.name = f"{CUR['id']}__{o.name}"
    o.parent = CUR["parent"]   # 부모(모듈 빈 노드) 안 좌표 = 모듈 기준점 좌표
    OBJS.append(o)
    return o

def bevel(o, w=R, seg=2, angle=40):
    b = o.modifiers.new("Bevel", "BEVEL")
    b.width = w; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(angle)
    b.use_clamp_overlap = True; b.harden_normals = True
    return o

def box(name, x0, y0, z0, x1, y1, z1, m="body", r=R):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = x1 - x0, y1 - y0, z1 - z0
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(M(m))
    o = bpy.data.objects.new(name, me)
    o.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    link(o)
    if r and min(sx, sy, sz) > r * 2.2:
        bevel(o, r)
    return o

def cyl(name, r, p0, p1, m="body", seg=24, r1=None, cap_bevel=True):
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
    link(o)
    if cap_bevel and r > R * 1.5 and h > R * 3:
        bevel(o, min(R, r * 0.25), 2, angle=60)
    return o

def ball(name, r, p, m="body"):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(M(m))
    for f in me.polygons:
        f.use_smooth = True
    o = bpy.data.objects.new(name, me); o.location = p
    return link(o)

def pipe(name, pts, tier, m, flanges=False):
    """직선 + 90도 꺾임만. tier = 바깥 지름 칸 수(1 · 2 · 3)"""
    r = tier * C / 2
    for i in range(len(pts) - 1):
        cyl(f"{name}{i}", r, pts[i], pts[i + 1], m, seg=16 if tier == 1 else 20, cap_bevel=False)
    for i in range(1, len(pts) - 1):
        ball(f"{name}_elb{i}", r, pts[i], m)
    if flanges and tier >= 3:
        for i in range(len(pts) - 1):
            a, b = Vector(pts[i]), Vector(pts[i + 1])
            if (b - a).length > 1.0:
                mid = (a + b) / 2; u = (b - a).normalized()
                cyl(f"{name}_fl{i}", 4 * C / 2, mid - u * C / 4, mid + u * C / 4, "steel", seg=24)

def pad(W, D):
    box("pad", -W / 2, -D / 2, 0, W / 2, D / 2, C, "pad", r=0.01)

# ---------- 모듈 설계도(기준점 = 바닥 면적 가운데) ----------
def b_boiler(p):   # ① 벽걸이 보일러(Rinnai) — 대수 units
    n = p["units"]; fw, fd = FOOT["boiler"](p); W, D = fw * C, fd * C
    pad(W, D)
    rackW = (n * 4.5 + 0.5) * C
    FX0 = -W / 2 + 3 * C; FX1 = FX0 + rackW
    FY = D / 2 - 5 * C   # 틀 앞쪽
    ns = max(2, n)
    for k in range(ns):
        x = FX0 + k * (rackW - C / 2) / (ns - 1)
        box(f"stand{k}", x - C / 4, FY, C, x + C / 4, FY + 4 * C, C + C / 4, "steel", r=0.008)
        box(f"post{k}", x - C / 4, FY + 3 * C, C, x + C / 4, FY + 3.5 * C, 14 * C, "steel", r=0.008)
    box("rail_lo", FX0 - C / 4, FY + 3 * C, 7 * C, FX1 + C / 4, FY + 3.5 * C, 7.5 * C, "steel", r=0.008)
    box("rail_hi", FX0 - C / 4, FY + 3 * C, 13 * C, FX1 + C / 4, FY + 3.5 * C, 13.5 * C, "steel", r=0.008)
    for k in range(n):
        x0 = FX0 + C / 2 + k * 4.5 * C
        box(f"unit{k}", x0, FY + C, 8 * C, x0 + 4 * C, FY + 3 * C, 14 * C, "body")
        cyl(f"unit{k}_disp", C * 0.6, (x0 + 2 * C, FY + C + 0.004, 10 * C), (x0 + 2 * C, FY + C - 0.012, 10 * C), "dark", seg=24)
        xf = x0 + 2 * C
        pipe(f"flue{k}_", [(xf, FY + 2 * C, 14 * C), (xf, FY + 2 * C, 21 * C), (xf, D / 2 + 2 * C, 21 * C)], 1, "pipe_flue")
        pipe(f"drop_w{k}_", [(x0 + C, FY + 1.5 * C, 8 * C), (x0 + C, FY + 1.5 * C, 3 * C), (x0 + C, FY - 4 * C, 3 * C)], 1, "pipe_water")
        pipe(f"drop_g{k}_", [(x0 + 3 * C, FY + 1.5 * C, 8 * C), (x0 + 3 * C, FY + 1.5 * C, 5 * C), (x0 + 3 * C, FY - 3 * C, 5 * C)], 1, "pipe_gas")
    pipe("hdr_w", [(-W / 2 + 2 * C, FY - 4 * C, 3 * C), (W / 2 - C, FY - 4 * C, 3 * C), (W / 2 - C, FY - 4 * C, 2 * C)], 2, "pipe_water")
    pipe("hdr_g", [(-W / 2 + 2 * C, FY - 3 * C, 5 * C), (W / 2 - 3 * C, FY - 3 * C, 5 * C), (W / 2 - 3 * C, D / 2 + 2 * C, 5 * C)], 1, "pipe_gas")
    box("ctrl", -W / 2, FY + C, 9 * C, -W / 2 + 3 * C, FY + 3 * C, 13 * C, "body2")

def b_cabinet(p):   # ② 펌프 제어반(Wilo) — 폭 w · 깊이 d · 높이 h 칸, 앞면 −Y
    w, d, h = p["w"] * C, p["d"] * C, p["h"]
    fw, fd = FOOT["cabinet"](p); pad(fw * C, fd * C)
    X0, X1, Y0, Y1 = -w / 2, w / 2, -d / 2, d / 2
    box("plinth", X0, Y0, C, X1, Y1, 2 * C, "dark", r=0.006)
    box("body", X0, Y0, 2 * C, X1, Y1, h * C, "body")
    box("screen", X0 + C, Y0 - 0.01, (h - 4.5) * C, X1 - C, Y0 + 0.004, (h - 2) * C, "dark", r=0.006)
    box("louver", X0 + 1.5 * C, Y0 - 0.008, 3 * C, X1 - 1.5 * C, Y0 + 0.004, 5 * C, "body2", r=0.004)
    for s in range(4):
        z = 3 * C + (s + 0.5) * C / 2
        box(f"slot{s}", X0 + 1.75 * C, Y0 - 0.012, z - 0.006, X1 - 1.75 * C, Y0 - 0.006, z + 0.006, "dark", r=0)
    cyl("switch", C / 3, (0, Y0, (h - 7) * C), (0, Y0 - 0.035, (h - 7) * C), "dark", seg=20)

def b_vpump(p):   # ③ 수직 펌프(Wilo) — 대수 count
    n = p["count"]; fw, fd = FOOT["vpump"](p); W, D = fw * C, fd * C
    pad(W, D)
    for k in range(n):
        x, y = -W / 2 + 4 * C + k * 4 * C, (C if k % 2 == 0 else 0)
        box(f"base{k}", x - 2 * C, y - 2 * C, C, x + 2 * C, y + 2 * C, 1.5 * C, "steel", r=0.008)
        cyl(f"inlet{k}", 1.25 * C, (x, y, 1.5 * C), (x, y, 2.5 * C), "metal", seg=24)
        cyl(f"body{k}", 0.75 * C, (x, y, 2.5 * C), (x, y, 5 * C), "metal", seg=24)
        cyl(f"lantern{k}", C, (x, y, 5 * C), (x, y, 5.75 * C), "body2", seg=24)
        cyl(f"motor{k}", 1.1 * C, (x, y, 5.75 * C), (x, y, 7.75 * C), "body", seg=28)
        cyl(f"fan{k}", 0.9 * C, (x, y, 7.75 * C), (x, y, 8 * C), "body2", seg=28)
        box(f"tbox{k}", x + C, y - C / 2, 6.25 * C, x + 1.75 * C, y + C / 2, 7.25 * C, "body2", r=0.006)
    pipe("hdr", [(-W / 2 + 2 * C, -3 * C, 2 * C), (W / 2 - 2 * C, -3 * C, 2 * C), (W / 2 - 2 * C, D / 2, 2 * C)], 2, "pipe_water")

def b_tank(p):   # ④ 팽창 탱크 — 지름 dia · 높이 h 칸
    r = p["dia"] / 2 * C; h = p["h"] * C
    for k in range(3):
        a = k * 2 * math.pi / 3 + 0.4
        lx, ly = math.cos(a) * r * 0.66, math.sin(a) * r * 0.66
        cyl(f"leg{k}", C / 5, (lx, ly, 0), (lx, ly, 2.5 * C), "steel", seg=10, cap_bevel=False)
    zb, zt = 2.5 * C + 0.55 * r, h - 0.55 * r
    cyl("shell", r, (0, 0, zb), (0, 0, zt), "body", seg=32, cap_bevel=False)
    for k, z in enumerate([zb, zt]):
        o = ball(f"dome{k}", r, (0, 0, z), "body"); o.scale = (1, 1, 0.55)
    cyl("nozzle", C / 2, (-r, 0, 3 * C), (-r - 1.5 * C, 0, 3 * C), "steel", seg=16, cap_bevel=False)

def b_hpump(p):   # ⑤ 수평 펌프 세트 — 조 수 sets
    n = p["sets"]; fw, fd = FOOT["hpump"](p); W, D = fw * C, fd * C
    pad(W, D)
    for k in range(n):
        y1 = D / 2 - C - k * 6 * C; y0 = y1 - 5 * C
        x0 = -W / 2 + 2 * C; x1 = x0 + 12 * C
        box(f"base{k}", x0, y0, C, x1, y1, 2 * C, "steel", r=0.008)
        yc = (y0 + y1) / 2
        cyl(f"motor{k}", 1.5 * C, (x0 + 6 * C, yc, 4 * C), (x1 - C / 2, yc, 4 * C), "body", seg=24)
        cyl(f"cap{k}", 1.1 * C, (x1 - C / 2, yc, 4 * C), (x1 - C / 8, yc, 4 * C), "body2", seg=24)
        box(f"coupling{k}", x0 + 4.5 * C, yc - C / 2, 3.5 * C, x0 + 6 * C, yc + C / 2, 4.5 * C, "steel", r=0.008)
        cyl(f"volute{k}", 1.75 * C, (x0 + 2.5 * C, y0 + C / 2, 4 * C), (x0 + 2.5 * C, y1 - C / 2, 4 * C), "body2", seg=28)
        box(f"foot{k}", x0 + 1.5 * C, yc - C, 2 * C, x0 + 3.5 * C, yc + C, 3 * C, "body2", r=0.008)
        pipe(f"out{k}_", [(x0 + 2.5 * C, yc, 5.5 * C), (x0 + 2.5 * C, yc, 9 * C)], 2, "pipe_fire")

def b_riser(p):   # ⑥ 급수 공급관 — 굵은 관, 바닥 → 3 m, 밸브 상자
    GX, GY = -2.5 * C, 1.75 * C
    pipe("riser", [(GX, GY, 24 * C), (GX, GY, 2 * C), (GX + 5 * C, GY, 2 * C), (GX + 5 * C, GY - 3.5 * C, 2 * C)], 3, "pipe_water", flanges=True)
    box("valvebox", GX - 1.5 * C, GY - 1.5 * C, 11 * C, GX + 1.5 * C, GY + 1.5 * C, 14 * C, "body2")
    cyl("valvecap", C, (GX, GY - 1.5 * C, 12.5 * C), (GX, GY - 2 * C, 12.5 * C), "dark", seg=20)

def b_fire(p):   # ⑦ 소화 배관 묶음 — 줄 수 count
    n = p["count"]; xs = [-(n - 1) * 2 * C + k * 4 * C for k in range(n)]
    for k, x in enumerate(xs):
        pipe(f"riser{k}_", [(x, 0, C), (x, 0, 24 * C)], 3, "pipe_fire", flanges=True)
        cyl(f"valve{k}", 2.25 * C, (x, -1.6 * C, 9 * C), (x, -1.9 * C, 9 * C), "steel", seg=24)
        cyl(f"stem{k}", C / 6, (x, -1.5 * C, 9 * C), (x, -1.6 * C, 9 * C), "steel", seg=12, cap_bevel=False)
    if n > 1:
        pipe("link", [(xs[0], 0, 9 * C), (xs[-1], 0, 9 * C)], 2, "pipe_fire")
    xl = xs[-1]
    pipe("hdr", [(xl + 2 * C, 0, 18 * C), (xl + 8 * C, 0, 18 * C), (xl + 8 * C, -8 * C, 18 * C), (xl + 8 * C, -8 * C, 10 * C)], 2, "pipe_fire")

BUILD = {"boiler": b_boiler, "cabinet": b_cabinet, "vpump": b_vpump, "tank": b_tank, "hpump": b_hpump, "riser": b_riser, "fire": b_fire}

# ---------- 방(고정) ----------
CUR.update(id="room", parent=None)
box("floor", 0, 0, -C, ROOM_W, ROOM_D, 0, "floor", r=0)
WALL_H = 10 * C
TANK_X = L.get("tankX", 4.0)   # 판넬 물탱크 왼쪽 끝(m) — 12/02 방을 23 x 13.5 로 넓힐 때 예전 자리(4 ~ 8 m) 그대로
box("wall_back", 0, ROOM_D, 0, TANK_X, ROOM_D + 2 * C, WALL_H, "wall")
if ROOM_W - (TANK_X + 4.0) > 0.1:
    box("wall_back2", TANK_X + 4.0, ROOM_D, 0, ROOM_W, ROOM_D + 2 * C, WALL_H, "wall")
box("wall_left", -2 * C, 0, 0, 0, ROOM_D + 2 * C, WALL_H, "wall")
box("wall_right", ROOM_W, 0, 0, ROOM_W + 2 * C, ROOM_D + 2 * C, WALL_H, "wall")
TX0, TX1, TY0, TY1 = TANK_X, TANK_X + 4.0, ROOM_D - 4 * C, ROOM_D + 2 * C   # 판넬 물탱크(판 1 m)
box("tank", TX0, TY0 + C / 2, 0, TX1, TY1, 20 * C, "tank", r=0)
for i in range(4):
    for j in range(2):
        box(f"tank_panel{i}{j}", TX0 + i + C / 4, TY0, j * 1.0 + C / 4 + 0.25, TX0 + i + 1 - C / 4, TY0 + C / 2 + 0.01, j * 1.0 + 1.25 - C / 4, "tank", r=0.015)

# ---------- 배치 파일대로 모듈 ----------
EMPTIES = []
for mdl in L["modules"]:
    e = bpy.data.objects.new(mdl["id"], None)
    scene.collection.objects.link(e)
    e.location = (mdl["x"], mdl["y"], 0)
    e.rotation_euler = (0, 0, math.radians(mdl.get("rot", 0)))
    e["type"] = mdl["type"]; e["params"] = json.dumps(mdl.get("p", {}))
    EMPTIES.append(e)
    CUR.update(id=mdl["id"], parent=e)
    BUILD[mdl["type"]](mdl.get("p", {}))
bpy.context.view_layer.update()

# ---------- 모디파이어 적용 · 한 판 UV · 그늘 굽기 ----------
bpy.ops.object.select_all(action="DESELECT")
for o in OBJS:
    o.select_set(True)
bpy.context.view_layer.objects.active = OBJS[0]
bpy.ops.object.convert(target="MESH")
for o in OBJS:   # 공 하나만 납작하게 늘인 것(돔) — 크기를 메시에 굳힌다
    if tuple(o.scale) != (1.0, 1.0, 1.0):
        o.data.transform(__import__("mathutils").Matrix.Diagonal((*o.scale, 1)))
        o.scale = (1, 1, 1)
for o in OBJS:
    me = o.data
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name="AO")
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(rotate=True, margin=0.004)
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
w.light_settings.distance = 0.9
scene.render.bake.margin = 6
bpy.ops.object.bake(type="AO", margin=6, use_clear=True)
AO_PNG = os.path.join(HERE, "eq20-ao.png")
img.filepath_raw = AO_PNG; img.file_format = "PNG"; img.save()
for m in mats.values():
    for n in list(m.node_tree.nodes):
        if n.type == "TEX_IMAGE":
            m.node_tree.nodes.remove(n)

# ---------- 점검 · 내보내기 ----------
dg = bpy.context.evaluated_depsgraph_get()
tris = sum(sum(len(p.vertices) - 2 for p in o.evaluated_get(dg).data.polygons) for o in OBJS)
report = {"tris": tris, "budget": BUDGET_TRIS, "objects": len(OBJS), "modules": [m["id"] + ":" + m["type"] for m in L["modules"]],
          "ao_res": RES, "samples": SAMPLES, "room_m": [ROOM_W, ROOM_D], "grid_C": C, "layout": os.path.basename(LAYOUT)}
print("REPORT", json.dumps(report, ensure_ascii=False))
assert tris <= BUDGET_TRIS, f"삼각형 {tris} > 예산 {BUDGET_TRIS}"
json.dump(report, open(os.path.join(HERE, "eq20-report.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE, "eq20.glb"), export_format="GLB", export_yup=True,
                          export_apply=True, export_texcoords=True, export_normals=True, export_extras=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)
print("DONE")
