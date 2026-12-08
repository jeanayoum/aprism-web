# APRISM 로봇개(Spot, APRISM 네온 랩 #007) — 3D 모델 빌드 v1.
# 실행: blender -b -P build_spot.py -- [--pose stand|sit] [--out out] [--norender]
#
# 구조: 관절 = 빈 노드(empty). 이름은 Spot SDK joint_states 이름 그대로(fl.hx …).
#   three.js 에선 GLB 를 불러와 node.rotation 에 실제 관절 각도만 넣으면 된다(뼈 · 스키닝 없음).
# 치수 출처(우선순위):
#   1) 제조사 제원 spot.clobot.co.kr — 전장 · 전폭 · 서기/앉기 높이
#   2) 공개 URDF(spot_ros) — 관절 위치 · 가동 범위 · 레일 위치 (메시는 안 씀: 라이선스 표기 없음)
#   3) 기존 지도 모델 robot-spot.js(디자이너 시안 10/29) — 몸 윗판 850 · 허리 222 · 엉덩이 쪽 168 mm, 색
#   4) 측면 사진 IMG_3547 실측(엉덩이 간격 596 mm ≈ 590 px) — 몸 두께 · 아랫다리 · 발 모양
# 좌표: Blender Z 위 · X 앞 · Y 왼쪽 = Spot body 프레임. GLB 로 내보내면 Y 위로 바뀐다.
import bpy, bmesh, math, sys, os, json
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default
POSE = arg("--pose", "stand")
RENDER = "--norender" not in argv
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, arg("--out", "out"))
TEX = os.path.join(OUT, "tex")
os.makedirs(TEX, exist_ok=True)

# ---------- 기준 수치 (m · rad) ----------
SPEC = {"length": 1.100, "width": 0.500, "h_sit": 0.191, "h_stand": 0.610}
HIP_X, HIP_Y = 0.29785, 0.05500        # URDF hip_x
UPPER_Y = 0.110945                     # URDF hip_y (엉덩이에서 옆으로)
KNEE = (0.025, 0.0, -0.3205)           # URDF knee (윗다리 끝)
LOWER_LEN = 0.300                      # 무릎 → 발 중심, 사진 실측 [확인]
FOOT_R = 0.033                         # 발 반지름, 사진 실측
LIMIT = {"hx": (-0.7854, 0.7854), "hy": (-0.8988, 2.2951), "kn": (-2.7929, -0.2476)}
RAIL_X, RAIL_Z = 0.223, 0.0805         # URDF front/rear rail
BODY_TOP, BODY_BOT = 0.080, -0.085     # 엉덩이 높이 기준 몸 위 · 아래 (사진 두께 165 mm)
BL, NW, WW = 0.425, 0.084, 0.111       # 몸 반길이 · 엉덩이 쪽 반폭 · 허리 반폭 (robot-spot.js 도면값)
BUDGET_TRIS = 12000

# ---------- 색 (sRGB) — robot-spot.js 와 같은 값(Figma 2D 일러스트 기준) ----------
HEX = {"neon": "E4F400", "black": "070A10", "joint": "1A1F29", "rubber": "1A1F29", "cam": "B9BEC6",   # cam: 11/20 D1D5DE 에서 한 단계 어둡게
       "metal": "9EA8BB", "red": "FF383C", "lens": "2B3A55", "led": "3DFF6E", "gold": "D9A21B", "core": "15181D"}
def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

# ---------- 장면 ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
mats = {}
def mat(key, rough=0.6, metal=0.0, emit=None, image=None):
    if key in mats:
        return mats[key]
    m = bpy.data.materials.new(key); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get("Principled BSDF")
    col = lin(HEX[key]) if key in HEX else (0.5, 0.5, 0.5)
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if image:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(image)
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
        nt.links.new(t.outputs["Alpha"], b.inputs["Alpha"])
        if emit:
            nt.links.new(t.outputs["Color"], b.inputs["Emission Color"])
            b.inputs["Emission Strength"].default_value = emit
        else:
            m.blend_method = "BLEND" if hasattr(m, "blend_method") else None
    elif emit:
        b.inputs["Emission Color"].default_value = (*col, 1)
        b.inputs["Emission Strength"].default_value = emit
    m.diffuse_color = (*col, 1)
    mats[key] = m
    return m

ROUGH = {"neon": 0.32, "black": 0.55, "joint": 0.5, "rubber": 0.85, "cam": 0.45, "metal": 0.35, "red": 0.4, "lens": 0.12}
def M(key):
    return mat(key, ROUGH.get(key, 0.6), 0.6 if key == "metal" else 0.0, emit=3.0 if key == "led" else None)

def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = "ARROWS"; e.empty_display_size = 0.05
    scene.collection.objects.link(e)
    e.parent = parent; e.location = loc; e.rotation_mode = "XYZ"
    return e

def finish(o, smooth_deg=40):
    me = o.data
    for p in me.polygons:
        p.use_smooth = True
    try:
        me.set_sharp_from_angle(angle=math.radians(smooth_deg))
    except Exception:
        pass
    return o

def mesh_obj(name, bm, parent, loc, rot, m, smooth=40):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(m if isinstance(m, bpy.types.Material) else M(m))
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    o.parent = parent; o.location = loc; o.rotation_euler = rot
    return finish(o, smooth) if smooth else o

# --- 둥글기는 메시에 굽지 않고 Blender Bevel 모디파이어로 둔다(11/20 디자이너 요청) ---
#   기본 도형(각진 상자 · 원통 · 다각형 기둥)에 모디파이어를 붙여, Blender 에서 Width · Segments 를 바로 바꿔 볼 수 있다.
#   Bevel_rim    : 테두리 둥글기 — 각도 제한(꺾인 모서리만)
#   Bevel_corner : 위/옆에서 본 모서리 둥글기 — 모서리마다 다른 반지름은 bevel_weight_edge(= 반지름 / Width)로
#   GLB 로 내보낼 때(export_apply) 모디파이어가 적용된다. Blender 에서 바꾼 값은 다음 빌드에 덮어써지니 값을 알려 주면 스크립트에 옮긴다.
def smooth_all(o):
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def add_bevel(o, name, width, segments, limit="ANGLE", angle=35, harden=True):
    b = o.modifiers.new(name, "BEVEL")
    b.width = width; b.segments = max(1, segments); b.limit_method = limit
    if limit == "ANGLE":
        b.angle_limit = math.radians(angle)
    b.profile = 0.5; b.use_clamp_overlap = True; b.harden_normals = harden
    return b

def rbox(name, parent, size, loc=(0, 0, 0), rot=(0, 0, 0), m="black", r=0.006, seg=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    o = smooth_all(mesh_obj(name, bm, parent, loc, rot, m, smooth=0))
    if r > 0:
        add_bevel(o, "Bevel_rim", min(r, min(size) / 2.05), seg)
    return o

def cyl(name, parent, r, h, loc=(0, 0, 0), axis="Z", m="black", seg=24, r2=None, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    rot = {"Z": (0, 0, 0), "Y": (math.pi / 2, 0, 0), "X": (0, math.pi / 2, 0)}[axis]
    o = smooth_all(mesh_obj(name, bm, parent, loc, rot, m, smooth=0))
    if bevel:
        add_bevel(o, "Bevel_rim", bevel, 1, angle=50)   # 둘레 칸 사이(360/seg°)는 빼고 위아래 테두리만
    else:   # 모디파이어 없는 원통은 둘레만 부드럽게, 위아래 면은 평평하게
        try:
            o.data.set_sharp_from_angle(angle=math.radians(50))
        except Exception:
            pass
    return o

def prism(name, parent, outline, half, loc=(0, 0, 0), rot=(0, 0, 0), m="neon",
          corner=0.0, corner_seg=4, rim=0.0, rim_seg=2, holes=()):
    """각진 2D 다각형(바깥 + 구멍)을 두께 2·half 로 밀어 낸 기본 기둥 + Bevel 모디파이어.
    corner: 꼭짓점마다의 둥글기 반지름(숫자 하나 또는 꼭짓점 수만큼의 목록), rim: 테두리 둥글기."""
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = half
    for pts in [outline, *holes]:
        sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
        for i, (x, y) in enumerate(pts):
            sp.points[i].co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    tmp = bpy.data.objects.new(name + "_c", cu); scene.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp); bpy.data.curves.remove(cu)
    # 곡선 → 메시는 앞뒤 면과 옆면 점이 따로 논다 — 합쳐야 테두리가 '꺾인 모서리'가 되어 Bevel_rim 이 걸린다
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(me); bm.free()
    me.materials.clear(); me.materials.append(M(m))
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    o.parent = parent; o.location = loc; o.rotation_euler = rot
    smooth_all(o)
    radii = list(corner) if isinstance(corner, (list, tuple)) else [corner] * len(outline)
    cw = max(radii) if radii else 0
    if cw > 0:
        key = {(round(x, 5), round(y, 5)): r for (x, y), r in zip(outline, radii)}
        attr = me.attributes.get("bevel_weight_edge") or me.attributes.new("bevel_weight_edge", "FLOAT", "EDGE")
        for e in me.edges:
            a, b = me.vertices[e.vertices[0]].co, me.vertices[e.vertices[1]].co
            if abs(a.x - b.x) < 1e-6 and abs(a.y - b.y) < 1e-6 and abs(a.z - b.z) > 1e-6:
                attr.data[e.index].value = key.get((round(a.x, 5), round(a.y, 5)), 0.0) / cw
        add_bevel(o, "Bevel_corner", cw, corner_seg, limit="WEIGHT", harden=False)
    if rim > 0:
        add_bevel(o, "Bevel_rim", rim, rim_seg, angle=40)
    return o

# --- 2D 도형 도구: 모서리 둥글리기 · 원 두 개의 볼록 껍질(가늘어지는 캡슐 · 물방울) ---
def fillet(poly, r, n=4):
    out = []
    N = len(poly)
    radii = r if isinstance(r, (list, tuple)) else [r] * N
    for i in range(N):
        r = radii[i]
        a, b, c = Vector(poly[i - 1]), Vector(poly[i]), Vector(poly[(i + 1) % N])
        u1, u2 = (a - b), (c - b)
        l1, l2 = u1.length, u2.length
        u1.normalize(); u2.normalize()
        th = math.acos(max(-1, min(1, u1.dot(u2))))
        if th > math.pi - 1e-3 or r <= 0:
            out.append(tuple(b)); continue
        d = min(r / math.tan(th / 2), l1 / 2, l2 / 2)
        rr = d * math.tan(th / 2)
        p1, p2 = b + u1 * d, b + u2 * d
        bis = (u1 + u2).normalized()
        cen = b + bis * (rr / math.sin(th / 2))
        a1 = math.atan2(p1.y - cen.y, p1.x - cen.x); a2 = math.atan2(p2.y - cen.y, p2.x - cen.x)
        da = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
        for k in range(n + 1):
            t = a1 + da * k / n
            out.append((cen.x + rr * math.cos(t), cen.y + rr * math.sin(t)))
    return out

def hull_circles(circles, n=12):
    pts = []
    for (cx, cy, r) in circles:
        pts += [(cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
    pts = sorted(set(pts))
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, hi = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(hi) >= 2 and cross(hi[-2], hi[-1], p) <= 0: hi.pop()
        hi.append(p)
    return lo[:-1] + hi[:-1]

def slab(name, parent, splines, half, bevel, loc=(0, 0, 0), rot=(0, 0, 0), m="neon", bres=2):
    """2D 도형(바깥 + 구멍)을 두께 2·half 로 밀어 내고 테두리를 둥글린다. 결과 두께 · 외곽은 정확히 도형 크기."""
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"
    cu.extrude = max(0.0, half - bevel); cu.bevel_depth = bevel; cu.bevel_resolution = bres
    for pts in splines:
        sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
        for i, (x, y) in enumerate(pts):
            sp.points[i].co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    tmp = bpy.data.objects.new(name + "_c", cu); scene.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp); bpy.data.curves.remove(cu)
    me.materials.clear(); me.materials.append(M(m))
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    o.parent = parent; o.location = loc; o.rotation_euler = rot
    return finish(o, 35)

def offset_poly(poly, d):
    """단순 다각형의 모든 변을 안쪽으로 d 만큼 평행 이동(꺾인 모서리도 정확). 곡선 bevel 이 d 만큼 바깥으로 늘리는 걸 미리 상쇄."""
    area = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    P = poly if area > 0 else list(reversed(poly))
    N = len(P); lines = []
    for i in range(N):
        a, b = Vector(P[i]), Vector(P[(i + 1) % N]); e = (b - a).normalized(); n = Vector((-e.y, e.x))
        lines.append((a + n * d, e))
    out = []
    for i in range(N):
        (p1, e1), (p2, e2) = lines[i - 1], lines[i]
        den = e1.x * e2.y - e1.y * e2.x
        if abs(den) < 1e-9:
            out.append(tuple(p2)); continue
        t = ((p2.x - p1.x) * e2.y - (p2.y - p1.y) * e2.x) / den
        q = p1 + e1 * t; out.append((q.x, q.y))
    return out

def inset(poly, d):
    """볼록 · 거의 볼록 도형을 안쪽으로 d 만큼(곡선 bevel 이 바깥으로 d 늘리므로 미리 줄인다)."""
    cx = sum(p[0] for p in poly) / len(poly); cy = sum(p[1] for p in poly) / len(poly)
    out = []
    for x, y in poly:
        v = Vector((x - cx, y - cy)); L = v.length
        out.append((x - v.x / L * d, y - v.y / L * d) if L > d else (x, y))
    return out

XZ = (math.pi / 2, 0, 0)   # 2D (x, y) → 부모의 (x, z) 평면, 두께는 Y

def lathe(name, parent, stations, loc=(0, 0, 0), m="black", seg=14):
    """세로(-Z)로 늘어선 타원 단면(z, rx, ry)을 이어 붙인 막대."""
    bm = bmesh.new(); rings = []
    for z, rx, ry in stations:
        rings.append([bm.verts.new((rx * math.cos(2 * math.pi * k / seg), ry * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, parent, loc, (0, 0, 0), m, smooth=70)

def quad(name, parent, corners, uvs, m):
    bm = bmesh.new(); vs = [bm.verts.new(c) for c in corners]; f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new("UVMap")
    for loop, t in zip(f.loops, uvs):
        loop[uv].uv = t
    return mesh_obj(name, bm, parent, (0, 0, 0), (0, 0, 0), m, smooth=0)

# ---------- 텍스처(랩핑 글자 · 디스플레이 화면) — PIL 없이 Blender 이미지로 그리기 어려워 미리 만든 PNG 를 쓴다 ----------
DECAL_L = os.path.join(TEX, "decal_left.png")
DECAL_R = os.path.join(TEX, "decal_right.png")
SCREEN = os.path.join(TEX, "screen.png")
FRONT_PANEL = os.path.join(TEX, "front_panel.png")
REAR_PANEL = os.path.join(TEX, "rear_panel.png")
for p in (DECAL_L, DECAL_R, SCREEN, FRONT_PANEL, REAR_PANEL):
    assert os.path.exists(p), f"텍스처 없음: {p} — 먼저 python make_textures.py"

# ---------- 자세 풀기: 발이 엉덩이 바로 아래 · 몸 높이가 목표에 오게 ----------
def leg_fk(hy, kn):
    kx, _, kz = KNEE
    x1 = kx * math.cos(hy) + kz * math.sin(hy); z1 = -kx * math.sin(hy) + kz * math.cos(hy)
    a = hy + kn
    return x1 - LOWER_LEN * math.sin(a), z1 - LOWER_LEN * math.cos(a)   # 발 중심 (x, z), 엉덩이 기준

def solve(hip_h, foot_x, w_x=1.0):
    best = None
    for i in range(0, 241):
        hy = LIMIT["hy"][0] + (LIMIT["hy"][1] - LIMIT["hy"][0]) * i / 240
        for j in range(0, 241):
            kn = LIMIT["kn"][0] + (LIMIT["kn"][1] - LIMIT["kn"][0]) * j / 240
            fx, fz = leg_fk(hy, kn)
            kz = -KNEE[0] * math.sin(hy) + KNEE[2] * math.cos(hy)
            if fz + hip_h - FOOT_R < -0.002 or kz + hip_h < 0.032:   # 발이 땅 밑 · 무릎이 바닥을 뚫음
                continue
            e = (fz + hip_h - FOOT_R) ** 2 + w_x * (fx - foot_x) ** 2
            if best is None or e < best[0]:
                best = (e, hy, kn)
    return best[1], best[2]

if POSE == "stand":
    HIP_H = SPEC["h_stand"] - BODY_TOP
    hy, kn = solve(HIP_H, 0.0)
else:
    # 앉기(사진 KakaoTalk_20261117_134721604): 윗다리는 거의 수평으로 뒤, 아랫다리는 무릎을 끝까지 접어 앞으로 눕는다.
    # 이 다리 길이로는 몸 윗면이 약 0.24 m — 제원 0.191 과 5 cm 차이 [확인: 아랫다리 길이 · 앉기 자세]
    hy, kn = 1.50, LIMIT["kn"][0]
    fx, fz = leg_fk(hy, kn)
    HIP_H = -fz + FOOT_R
POSE_J = {"hx": 0.0, "hy": hy, "kn": kn}

# ---------- 몸 ----------
root = empty("spot")
body = empty("body", root, (0, 0, HIP_H))
BEV = 0.016
# 위에서 본 몸: 앞뒤(엉덩이 자리)는 좁고 가운데 허리가 넓다 — 각진 다각형 + Bevel_corner(위에서 본 둥글기) + Bevel_rim(위아래 테두리)
plan = [(BL, -NW), (BL, NW), (0.27, NW), (0.235, WW), (-0.18, WW), (-0.215, NW), (-BL, NW), (-BL, -NW),
        (-0.215, -NW), (-0.18, -WW), (0.235, -WW), (0.27, -NW)]
PLAN_R = [0.028, 0.028, 0.03, 0.03, 0.03, 0.03, 0.028, 0.028, 0.03, 0.03, 0.03, 0.03]   # 앞뒤 끝은 넓고 평평한 얼굴
hz = (BODY_TOP - BODY_BOT) / 2; zc = (BODY_TOP + BODY_BOT) / 2
shell = prism("body_shell", body, plan, hz, (0, 0, zc), (0, 0, 0), "neon", corner=PLAN_R, corner_seg=5, rim=BEV, rim_seg=3)
# 아래 검은 배판
belly = [(x * 0.94, y * 0.86) for x, y in plan]
belly_o = prism("belly", body, belly, 0.012, (0, 0, BODY_BOT - 0.004), (0, 0, 0), "black", corner=PLAN_R, corner_seg=3, rim=0.006, rim_seg=1)
# 앞뒤 끝면 기울기 — 수직이 아니라 아래가 안으로 들어간다(앞뒤 카메라가 바닥 쪽을 본다). 끝 0.1 m 구간만 휜다
RAKE_D = 0.020
RAKE = math.atan2(RAKE_D, BODY_TOP - BODY_BOT)
def rake(o):
    for v in o.data.vertices:
        x = v.co.x; zb = v.co.z + o.location.z
        t = min(1, max(0, (BODY_TOP - zb) / (BODY_TOP - BODY_BOT)))
        w = min(1, max(0, (abs(x) - 0.29) / 0.10)); w = w * w * (3 - 2 * w)
        v.co.x = x - math.copysign(RAKE_D * t * w, x)
    o.data.update()
rake(shell); rake(belly_o)
# 허리선 — 위아래 모서리가 수평이 아니라 엉덩이 쪽 끝으로 가면서 살짝 내려간다(가운데 탑재 구간 |x| < 0.26 은 그대로)
DROOP = 0.012
def droop_at(x):
    w = min(1, max(0, (abs(x) - 0.26) / 0.16)); return -DROOP * w * w * (3 - 2 * w)
def droop(o):
    for v in o.data.vertices:
        v.co.z += droop_at(v.co.x)
    o.data.update()
droop(shell); droop(belly_o)
# 앞 얼굴(사진 IMG_3559): 노란 끝면에 검은 판 — 가운데 타공 그릴 + 위 초록 원형 표시등, 양옆 카메라 창 세 칸씩.
#   판 바깥 노란 면에 초록 LED 점 다섯 개씩 세로로. 판 위 무늬는 텍스처(front_panel.png). 끝면 기울기에 맞춰 판도 기운다.
FW, FH = 0.128, 0.118
face_f = empty("face_front", body, (BL - RAKE_D / 2 + 0.0005, 0, zc + droop_at(BL))); face_f.rotation_euler.y = RAKE
rbox("front_panel", face_f, (0.008, FW, FH), (-0.002, 0, 0), m="black", r=0.012, seg=2)
quad("front_panel_tex", face_f, [(0.0025, FW / 2, -FH / 2), (0.0025, -FW / 2, -FH / 2), (0.0025, -FW / 2, FH / 2), (0.0025, FW / 2, FH / 2)],
     [(1, 0), (0, 0), (0, 1), (1, 1)], mat("front_panel", 0.5, image=FRONT_PANEL))   # 앞에서 볼 때 왼쪽 = 텍스처 왼쪽
cyl("front_status", face_f, 0.011, 0.006, (0.004, 0, 0.036), axis="X", m="led", seg=16)
for yy in (-0.074, 0.074):
    for k in range(5):
        rbox(f"front_led_{yy:+.2f}_{k}", face_f, (0.003, 0.005, 0.006), (0.0005, yy, -0.022 + k * 0.011), m="led", r=0)
# 뒤 얼굴(사진 KakaoTalk_..._150101416_02): 아래쪽 움푹한 포트 판 — 위 포트 세 칸, 아래 파란 · 빨간 버튼과 고무 캡 포트
RW, RH = 0.13, 0.07
face_r = empty("face_rear", body, (-(BL - RAKE_D / 2 + 0.0005), 0, zc + droop_at(BL))); face_r.rotation_euler.y = -RAKE
rbox("rear_panel", face_r, (0.008, RW, RH), (0.002, 0, -0.022), m="black", r=0.01, seg=2)
quad("rear_panel_tex", face_r, [(-0.0025, -RW / 2, -0.022 - RH / 2), (-0.0025, RW / 2, -0.022 - RH / 2),
                                (-0.0025, RW / 2, -0.022 + RH / 2), (-0.0025, -RW / 2, -0.022 + RH / 2)],
     [(1, 0), (0, 0), (0, 1), (1, 1)], mat("rear_panel", 0.5, image=REAR_PANEL))   # 뒤에서 볼 때 왼쪽 = 텍스처 왼쪽
# 옆 스테레오 카메라 창은 APRISM 랩핑 사진에서 보이지 않아 넣지 않는다(로고 자리)
# 윗면: 레일 두 줄 · 비상정지
for sy, nm in ((1, "l"), (-1, "r")):
    rbox(f"rail_{nm}", body, (0.60, 0.018, 0.010), (0, sy * 0.068, BODY_TOP + 0.004), m="black", r=0.003)
# 비상정지: 윗면 뒤 오른쪽 모서리, 노란 받침 위 빨간 버섯 버튼
ES_Z = BODY_TOP + droop_at(0.375)
cyl("estop_base", body, 0.026, 0.008, (-0.375, -0.050, ES_Z + 0.004), m="gold", seg=14)
cyl("estop", body, 0.024, 0.018, (-0.375, -0.050, ES_Z + 0.017), m="red", r2=0.021, bevel=0.005, seg=14)
# 랩핑 글자(옆면) — ΔPRISM · #007 · Λ-PRO, 앞쪽이 로고
# 옆면 패널 라인(사진 KakaoTalk_20261109_150101416 실측, 1 px ≈ 1.22 mm) — 랩핑 그림이 아니라 차체 형태:
#   ① 위 · 아래 패널 사이 검은 홈: 앞 엉덩이에서 포드까지, 앞은 13 mm · 포드 앞에서 아랫선이 S 자로 내려갔다가 포드 밑으로 올라붙는다
#   ② 슬롯 포드: 홈 끝 뒤쪽, 살짝 볼록한 둥근 사각(115 × 27 mm)에 작은 칸 · 넓은 칸(렌즈 둘) · 작은 칸
#   ③ 윗판 이음선: 맨 위 모서리 바로 아래 가는 검은 줄
SIDE_Y = WW + 0.0004
#   (11/20 재실측: 원본 해상도 사진, 몸 앞끝 ~ 뒤끝을 모델 ±0.43 m 에 맞춤 — X = 0.43 − (x − 35) × 0.891 mm, Z = 0.08 − (y − 25) × 1.0 mm)
#   홈: 앞 엉덩이 곡면부터 15 mm 두께로 고르게 오다가, 포드 앞에서 윗선 · 아랫선이 함께 위로 휘어 포드 왼쪽 아래에서 뾰족하게 끝난다.
#   평평한 옆면을 넘어 곡면까지 가므로 몸 표면에 밀착(shrinkwrap)시킨다.
G_TOP = [(0.231, 0.008), (-0.025, 0.008), (-0.045, 0.0095), (-0.060, 0.0125), (-0.071, 0.017)]
G_BOT = [(0.231, -0.007), (-0.020, -0.006), (-0.036, -0.003), (-0.050, 0.002), (-0.062, 0.007), (-0.071, 0.017)]
def interp(pts, x):
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        if x1 <= x <= x0:
            t = (x0 - x) / (x0 - x1); t = t * t * (3 - 2 * t) * 0.35 + t * 0.65   # 꺾임을 조금 부드럽게
            return z0 + (z1 - z0) * t
    return pts[-1][1]
def side_strip(name, sy, top, bot, m, off=0.0006, step=0.012):
    xs = []; x = top[0][0]
    while x > top[-1][0]:
        xs.append(x); x -= step if x > -0.02 else 0.004
    xs.append(top[-1][0])
    bm = bmesh.new(); rows = []
    for x in xs:
        rows.append((bm.verts.new((x, sy * (WW + 0.003), interp(top, x))), bm.verts.new((x, sy * (WW + 0.003), interp(bot, x)))))
    for (a0, b0), (a1, b1) in zip(rows, rows[1:]):
        bm.faces.new((a0, b0, b1, a1) if sy > 0 else (a0, a1, b1, b0))
    o = mesh_obj(name, bm, body, (0, 0, 0), (0, 0, 0), m, smooth=0)
    # 옆에서 수평(Y)으로 쏘아 몸 표면에 붙인다 — "가장 가까운 점" 방식은 허리 곡면 근처 점이 엉뚱한 면으로 끌려갔다
    sw = o.modifiers.new("wrap", "SHRINKWRAP"); sw.target = shell; sw.wrap_method = "PROJECT"
    sw.use_project_y = True; sw.use_negative_direction = True; sw.use_positive_direction = True
    sw.wrap_mode = "ON_SURFACE"; sw.offset = off
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old)
    return o
POD_X, POD_Z, POD_L, POD_H = -0.1155, 0.0145, 0.115, 0.025
#   엉덩이 공간: 앞뒤 다리 위 옆면은 노란 판이 아니라 깊은 검은 공간(모터가 보인다) — 노란 옆판이 앞코 · 허리 판 · 뒤 블록으로 나뉘어 보인다.
#   같은 좌표 변환으로 사진 실측: 앞 X 0.228 ~ 0.354, 뒤 −0.205 ~ −0.335, 위 테두리 1.5 cm 아래부터 바닥까지.
POCKETS = {"f": (0.354, 0.245), "h": (-0.222, -0.335)}   # 허리 곡면(앞 0.235~0.27 · 뒤 −0.18~−0.215)에 걸치지 않게
for sy, nm in ((1, "l"), (-1, "r")):
    for k, (x0, x1) in POCKETS.items():
        side_strip(f"hip_pocket_{k}{nm}", sy, [(x0, 0.064), (x1, 0.064)], [(x0, -0.080), (x1, -0.080)], "joint", off=0.0008, step=0.015)
    side_strip(f"side_groove_{nm}", sy, G_TOP, G_BOT, "core")
    rbox(f"side_seam_{nm}", body, (0.40, 0.0012, 0.0025), (0.025, sy * SIDE_Y, 0.067), m="core", r=0)
    rbox(f"side_pod_{nm}", body, (POD_L, 0.010, POD_H), (POD_X, sy * (WW + 0.001), POD_Z), m="neon", r=0.0075, seg=2)
    for sx_, sl, sh in ((0.043, 0.016, 0.015), (0.002, 0.045, 0.015), (-0.0385, 0.018, 0.015)):   # 앞 → 뒤: 작은 · 넓은 · 작은
        rbox(f"side_slot_{nm}_{sx_:+.3f}", body, (sl, 0.004, sh), (POD_X + sx_, sy * (WW + 0.0055), POD_Z + 0.001), m="black", r=0.004, seg=1)
    for lx in (-0.007, 0.011):   # 넓은 칸 속 렌즈 둘
        cyl(f"side_slens_{nm}_{lx:+.3f}", body, 0.0045, 0.002, (POD_X + lx, sy * (WW + 0.0075), POD_Z + 0.001), axis="Y", m="lens", seg=12)
DX0, DX1, DZ0, DZ1 = 0.200, -0.200, -0.060, 0.064   # 텍스처 판(1 m = 3540 px, make_textures.py 와 같은 값)
yy = WW + 0.0012
quad("decal_l", body, [(DX0, yy, DZ0), (DX1, yy, DZ0), (DX1, yy, DZ1), (DX0, yy, DZ1)],
     [(0, 0), (1, 0), (1, 1), (0, 1)], mat("decal_l", 0.32, image=DECAL_L))
quad("decal_r", body, [(DX1, -yy, DZ0), (DX0, -yy, DZ0), (DX0, -yy, DZ1), (DX1, -yy, DZ1)],
     [(0, 0), (1, 0), (1, 1), (0, 1)], mat("decal_r", 0.32, image=DECAL_R))

# ---------- 다리 ----------
LEGS = {"fl": (1, 1), "fr": (1, -1), "hl": (-1, 1), "hr": (-1, -1)}
upper_cover = hull_circles([(0.0, 0.004, 0.060), (0.021, -0.296, 0.040)], 10)
upper_frame = hull_circles([(0.0, 0.0, 0.045), (0.025, -0.3205, 0.030)], 8)
L = LOWER_LEN
foot_out = hull_circles([(0.0, -L, FOOT_R), (-0.004, -L + 0.078, 0.015)], 10)
foot_hole = hull_circles([(0.002, -L + 0.004, 0.016), (-0.002, -L + 0.058, 0.005)], 8)
lower_st = [(0.02, 0.030, 0.024), (0.0, 0.034, 0.027), (-0.04, 0.029, 0.023), (-0.10, 0.020, 0.016),
            (-0.18, 0.016, 0.013), (-L + 0.085, 0.015, 0.013), (-L + 0.07, 0.012, 0.011)]
for leg, (sx, sy) in LEGS.items():
    jhx = empty(f"{leg}.hx", body, (sx * HIP_X, sy * HIP_Y, 0))
    jhy = empty(f"{leg}.hy", jhx, (0, sy * UPPER_Y, 0))
    jkn = empty(f"{leg}.kn", jhy, KNEE)
    # 엉덩이: 몸 옆 홈에 들어간 검은 모터 + 은색 테
    cyl(f"{leg}_hip_motor", jhy, 0.058, 0.075, (0, -sy * 0.048, 0), axis="Y", m="joint", seg=16, bevel=0.006)
    cyl(f"{leg}_hip_ring", jhy, 0.061, 0.008, (0, -sy * 0.012, 0), axis="Y", m="metal", seg=16)
    # 윗다리: 안쪽 검은 뼈대 + 바깥 네온 덮개(위가 넓고 무릎 쪽이 좁다)
    prism(f"{leg}_upper_frame", jhy, upper_frame, 0.016, (0, -sy * 0.006, 0), XZ, "black", rim=0.005, rim_seg=1)
    up = prism(f"{leg}_upper", jhy, upper_cover, 0.026, (0, sy * 0.022, 0), XZ, "neon", rim=0.012, rim_seg=2)
    # 바깥 면이 무릎 쪽으로 갈수록 안으로 — 두께 35% 줄고 10 mm 안쪽으로(도형 y = 다리 방향, z = 몸 옆 방향의 반대)
    for v in up.data.vertices:
        t = min(1, max(0, -v.co.y / 0.30))
        v.co.z = v.co.z * (1 - 0.35 * t) + sy * 0.010 * t
    up.data.update()
    # 무릎 축
    cyl(f"{leg}_knee", jkn, 0.027, 0.07, (0, 0, 0), axis="Y", m="joint", seg=12, bevel=0.004)
    # 아랫다리: 무릎 쪽이 불룩한 검은 대 + 물방울 고리 발
    lathe(f"{leg}_lower", jkn, lower_st, m="black")
    prism(f"{leg}_foot", jkn, foot_out, 0.02, (0, 0, 0), XZ, "rubber", rim=0.006, rim_seg=1, holes=[foot_hole])
    jhx.rotation_euler.x = POSE_J["hx"]
    jhy.rotation_euler.y = POSE_J["hy"]
    jkn.rotation_euler.y = POSE_J["kn"]

# ---------- PTZ 카메라 (앞 레일) — 사진: 받침 70 mm + 머리 200 mm, 길이 250 · 폭 220 ----------
# 사진 z_head(KakaoTalk_..._134751029_07) · IMG_3547 · IMG_3559:
#   받침 = 볼트 4개 검은 판 두 겹 + 돌림판. 목 = 검은 블록, 앞에 금색 점 두 개.
#   머리 = 검은 본체(윗면 뒤 2/3 방열 핀) + 앞쪽 회색 블록(앞면 가로 창에 렌즈 셋, 옆면 창에 렌즈 둘)
#          + 옆면 뒤쪽 L 자 회색 볼판. 블록과 볼판 사이 틈으로 검은 속이 보인다.
ptz = empty("ptz", body, (RAIL_X, 0, BODY_TOP + 0.006))
rbox("ptz_plate", ptz, (0.235, 0.205, 0.010), (0, 0, 0.005), m="black", r=0.016, seg=2)
rbox("ptz_plate2", ptz, (0.19, 0.165, 0.010), (0, 0, 0.015), m="core", r=0.014, seg=2)
for bx in (-0.092, 0.092):
    for by in (-0.078, 0.078):
        cyl(f"ptz_bolt_{bx:+.2f}_{by:+.2f}", ptz, 0.009, 0.006, (bx, by, 0.013), m="metal", seg=10)
cyl("ptz_turntable", ptz, 0.072, 0.02, (0, 0, 0.03), m="black", seg=24, bevel=0.003)
pan = empty("ptz.pan", ptz, (0, 0, 0.04))
rbox("ptz_neck", pan, (0.15, 0.13, 0.03), (0, 0, 0.015), m="black", r=0.010, seg=2)
for yy in (-0.035, 0.035):
    cyl(f"ptz_dot_{yy:+.2f}", pan, 0.006, 0.004, (0.076, yy, 0.016), axis="X", m="gold", seg=12)
HDX, HDY, HDZ = 0.245, 0.220, 0.210
tilt = empty("ptz.tilt", pan, (0.0, 0, 0.03 + HDZ / 2))
rbox("ptz_core", tilt, (HDX - 0.010, HDY - 0.018, HDZ - 0.004), (-0.006, 0, 0.0), m="black", r=0.036, seg=3)
# 옆모습(사진 z_head 실측, 머리 길이 245 mm ≈ 275 px) — 수직 대신 조금씩 기운 선:
#   앞 회색 블록 = Γ 자: 앞면(위가 4 mm 앞), 윗부분 후드가 렌즈 창 위로 뒤까지, 이음선은 아래로 갈수록 앞으로 기운다(약 9°).
#   L 자 볼판 = 아래 팔이 앞으로 뻗어 이음선과 나란히 끝나고, 안쪽 홈 선은 위로 갈수록 뒤로 기운다. 뒷선도 약간 기운다.
#   두 판 사이 틈(검은 속)에 옆 렌즈 둘. 볼판은 앞 블록보다 2 mm 바깥으로 나와 있다.
Z0, Z1 = -HDZ / 2 - 0.010, HDZ / 2 - 0.006
front_side = [(0.1185, Z0 + 0.006), (0.1225, Z1), (-0.020, Z1), (-0.020, 0.018), (0.054, 0.012), (0.074, Z0), (0.104, Z0)]
FB = 0.016
front_side = offset_poly(front_side, -FB * 0.4)   # 각진 옆모습(바깥선). 둥글기는 모디파이어로
prism("ptz_front", tilt, front_side, HDY / 2, (0, 0, 0), XZ, "cam",
      corner=[0.026, 0.032, 0.018, 0.012, 0.010, 0.012, 0.026], corner_seg=3, rim=FB, rim_seg=2)
cheek_side = offset_poly([(-0.118, Z0 - 0.006), (0.060, Z0 - 0.006), (0.047, -0.036), (-0.024, -0.032),
                          (-0.044, 0.074), (-0.112, 0.074)], -0.003)
for sy, nm in ((1, "l"), (-1, "r")):
    prism(f"ptz_cheek_{nm}", tilt, cheek_side, 0.006, (0, sy * (HDY / 2 - 0.004), 0), XZ, "cam",
          corner=[0.019, 0.009, 0.009, 0.007, 0.009, 0.023], corner_seg=3, rim=0.003, rim_seg=1)
    # 틈 속 옆 렌즈 둘(검은 본체 면 위)
    for lx, lr in ((0.006, 0.015), (0.036, 0.012)):
        cyl(f"ptz_sring_{nm}_{lx:+.3f}", tilt, lr + 0.004, 0.004, (lx, sy * ((HDY - 0.018) / 2 + 0.001), -0.010), axis="Y", m="core", seg=16)
        cyl(f"ptz_slens_{nm}_{lx:+.3f}", tilt, lr, 0.004, (lx, sy * ((HDY - 0.018) / 2 + 0.003), -0.010), axis="Y", m="lens", seg=16)
# 앞면 — 가로 창에 렌즈 셋(가운데 줌). 앞면 기울기(위가 4 mm 앞)에 맞춘다
FX = 0.1205
face_h = empty("ptz_face", tilt, (FX + FB * 0.4, 0, 0.022)); face_h.rotation_euler.y = -math.atan2(0.004, Z1 - Z0)
rbox("ptz_window", face_h, (0.012, 0.168, 0.074), (0.001, 0, 0), m="black", r=0.014, seg=2)
rbox("ptz_zoom", face_h, (0.006, 0.058, 0.044), (0.007, 0, 0), m="lens", r=0.01, seg=2)
for yy in (-0.058, 0.058):
    cyl(f"ptz_ring_{yy:+.2f}", face_h, 0.022, 0.006, (0.006, yy, 0), axis="X", m="core", seg=20)
    cyl(f"ptz_lens_{yy:+.2f}", face_h, 0.014, 0.004, (0.0095, yy, 0), axis="X", m="lens", seg=20)
# 윗면 방열 핀 — 후드 뒤에서 뒤끝까지
for i in range(10):
    rbox(f"ptz_fin_{i}", tilt, (0.092, 0.0055, 0.009), (-0.072, -0.072 + i * 0.016, HDZ / 2 + 0.002), m="core", r=0)

# ---------- 로봇 디스플레이 — A 자(두 판의 위가 맞닿고 양옆을 본다), 뒤 레일. KISTA 장면 값 ----------
TH = math.radians(22); WD, HD, DD = 0.17, 0.13, 0.03
disp = empty("display", body, (-RAIL_X + 0.008, 0, BODY_TOP + 0.006))
foot_w = 2 * (math.sin(TH) * HD + math.cos(TH) * DD)
rbox("display_base", disp, (WD + 0.012, foot_w + 0.012, 0.012), (0, 0, 0.006), m="black", r=0.003)
for sy, nm in ((1, "l"), (-1, "r")):
    pnl = empty(f"display_{nm}", disp, (0, sy * (math.sin(TH) * HD / 2 + math.cos(TH) * DD / 2),
                                         0.012 + math.cos(TH) * HD / 2 + math.sin(TH) * DD / 2))
    pnl.rotation_euler.x = sy * TH    # 위가 몸 가운데로 기운다 — 두 판의 위가 맞닿는 A(Λ) 자, 화면은 바깥 아래를 본다
    rbox(f"display_bezel_{nm}", pnl, (WD, DD, HD), m="black", r=0.006, seg=2)
    sw, sh = 0.135, 0.135 * 86 / 155   # 실물 표시 영역 155:86
    y0 = sy * (DD / 2 + 0.0008)
    if sy > 0:
        cs = [(sw / 2, y0, -sh / 2 + 0.006), (-sw / 2, y0, -sh / 2 + 0.006), (-sw / 2, y0, sh / 2 + 0.006), (sw / 2, y0, sh / 2 + 0.006)]
    else:
        cs = [(-sw / 2, y0, -sh / 2 + 0.006), (sw / 2, y0, -sh / 2 + 0.006), (sw / 2, y0, sh / 2 + 0.006), (-sw / 2, y0, sh / 2 + 0.006)]
    quad(f"display_screen_{nm}", pnl, cs, [(0, 0), (1, 0), (1, 1), (0, 1)], mat("screen", 0.4, emit=1.2, image=SCREEN))
rbox("display_ridge", disp, (WD, 0.02, 0.012), (0, 0, 0.012 + math.cos(TH) * HD + 0.004), m="black", r=0.003)

# ---------- 검사 ----------
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
tris, lo, hi = 0, Vector((1e9,) * 3), Vector((-1e9,) * 3)
for o in scene.objects:
    if o.type != "MESH":
        continue
    me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); tris += len(me.loop_triangles)
    for v in me.vertices:
        w = o.matrix_world @ v.co
        lo = Vector(map(min, lo, w)); hi = Vector(map(max, hi, w))
    o.evaluated_get(dg).to_mesh_clear()
size = hi - lo
heavy = {}
for o in scene.objects:
    if o.type == "MESH":
        k = o.name.split("_")[1] if o.name[:2] in LEGS else o.name.split("_")[0]
        heavy[k] = heavy.get(k, 0) + len(o.data.polygons)
print("HEAVY", sorted(heavy.items(), key=lambda kv: -kv[1])[:10])
report = {"pose": POSE, "joints": {k: round(v, 3) for k, v in POSE_J.items()}, "tris": tris, "budget": BUDGET_TRIS,
          "bbox_m": [round(v, 3) for v in size], "min_z": round(lo.z, 4),
          "hip_h": round(HIP_H, 3), "body_top_h": round(HIP_H + BODY_TOP, 3), "spec": SPEC}
print("REPORT", json.dumps(report, ensure_ascii=False))
for j, a in POSE_J.items():
    assert LIMIT[j][0] - 1e-6 <= a <= LIMIT[j][1] + 1e-6, f"{j}={a:.3f} 가동 범위 밖"
assert tris <= BUDGET_TRIS, f"삼각형 {tris} > 예산 {BUDGET_TRIS}"
assert size.y <= SPEC["width"] + 0.01, f"폭 {size.y:.3f} > 제원 {SPEC['width']}"
assert abs(lo.z) < 0.006, f"가장 낮은 점 {lo.z:.3f} m — 발이 떠 있거나 파묻힘"
json.dump(report, open(os.path.join(OUT, f"report_{POSE}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# ---------- GLB (관절 노드 이름 유지) ----------
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f"spot_{POSE}.glb"), export_format="GLB",
                          export_yup=True, export_apply=True)

# ---------- 비교 렌더 ----------
if RENDER:
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except TypeError:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x, scene.render.resolution_y = 1100, 825
    scene.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); scene.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.56, 0.58, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.7
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); scene.collection.objects.link(sun)
    sun.data.energy = 2.3; sun.data.angle = math.radians(8); sun.rotation_euler = (math.radians(40), math.radians(10), math.radians(-35))
    fill = bpy.data.objects.new("fill", bpy.data.lights.new("fill", "AREA")); scene.collection.objects.link(fill)
    fill.data.energy = 120; fill.data.size = 3; fill.location = (-1.5, 2.0, 2.0)
    fill.rotation_euler = (Vector((0, 0, 0.4)) - fill.location).to_track_quat("-Z", "Y").to_euler()
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=4)
    fm = bpy.data.materials.new("floor"); fm.use_nodes = True
    fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.42, 0.43, 0.44, 1)
    floor = mesh_obj("floor", bm, None, (0, 0, 0), (0, 0, 0), fm, smooth=0)
    cam_data = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam); scene.camera = cam
    VIEWS = {
        "side":  ((0.0, -3.4, 0.42), (0, 0, 0.38), 50),   # 오른쪽 옆 — 사진 IMG_3547 처럼 앞이 오른쪽
        "front": ((3.4, 0.0, 0.50), (0, 0, 0.36), 50),
        "q34":   ((1.45, 1.80, 1.10), (0.02, 0, 0.34), 40),   # KakaoTalk_..._150101416_01 과 비슷한 각
        "back34": ((-1.6, -1.7, 1.0), (0, 0, 0.34), 40),
        "rear":  ((-3.4, 0.0, 0.62), (0, 0, 0.55), 85),   # 뒤에서 — 디스플레이 A 자 확인
        "z_head": ((0.95, 0.80, 0.98), (0.22, 0, 0.80), 70),       # 가까이 — 머리
        "z_face": ((1.15, 0.30, 0.60), (0.42, 0, 0.53), 80),       # 가까이 — 앞 얼굴
        "z_rear": ((-1.05, -0.45, 0.72), (-0.42, 0, 0.53), 75),    # 가까이 — 뒤 얼굴 · 비상정지
        "z_side": ((0.10, 1.60, 0.62), (0.0, 0, 0.53), 55),        # 가까이 — 왼쪽 옆면 라인 · 로고(사진 KakaoTalk_..._150101416 각)
        "o_side": ((-0.029, 2.0, HIP_H - 0.005), (-0.029, 0, HIP_H - 0.005), 0.98),   # 직교 정측면 — 사진 대조용(가로 1 px ≈ 0.891 mm)
        "p_side": ((-0.03, 1.45, HIP_H + 0.53), (-0.03, 0, HIP_H - 0.01), 42),       # 사진 KakaoTalk_..._150101416 처럼 약 20° 내려다본 옆
    }
    for vname, (pos, tgt, lens) in VIEWS.items():
        cam.location = pos
        cam.rotation_euler = (Vector(tgt) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        if vname.startswith("o_"):   # 직교 — lens 자리에 화면 가로 폭(m)
            cam_data.type = "ORTHO"; cam_data.ortho_scale = lens
            scene.render.resolution_x, scene.render.resolution_y = 1100, 325
        else:
            cam_data.type = "PERSP"; cam_data.lens = lens
            scene.render.resolution_x, scene.render.resolution_y = 1100, 825
        scene.render.filepath = os.path.join(OUT, f"{POSE}_{vname}.png")
        bpy.ops.render.render(write_still=True)
# ---------- .blend 저장 — Blender 에서 열어 보기용(텍스처 포함). 손으로 고친 내용은 다음 빌드에 덮어써진다 ----------
try:
    bpy.ops.file.pack_all()
except Exception as e:
    print("pack 실패", e)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"spot_{POSE}.blend"), compress=True)
print("DONE", OUT)
