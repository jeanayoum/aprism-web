# build_spot.py 가 쓰는 텍스처를 만든다(시스템 Python + Pillow + Chrome).  python make_textures.py
#   decal_left/right.png  옆면 랩핑 — 사진(KakaoTalk_20261109_150101416_01 · _02) 배치: 앞쪽 APRISM 로고, 뒤쪽 위 #007 · 아래 A-PRO 로고
#                         로고는 그리지 않고 원본을 쓴다: APRISM = 관제 화면 상단 로고(app-shell.css --ic-brand-wordmark),
#                         A-PRO = assets/source/Logo_En_Blue.svg. 랩핑은 검은 글씨라 두 로고 모두 #070A10 으로 칠한다.
#                         SVG 를 Chrome 헤드리스로 투명 PNG 로 찍는다(Pillow 는 SVG 를 못 그린다).
#   screen.png            디스플레이 화면 — KISTA 장면 "순회 중"(SPOT 디스플레이 A안 색)
import os, re, subprocess, tempfile, urllib.parse
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out", "tex")
os.makedirs(OUT, exist_ok=True)
UF = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "Windows", "Fonts")
def font(name, size):
    for p in (os.path.join(UF, name), os.path.join("C:/Windows/Fonts", name), "C:/Windows/Fonts/malgunbd.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    raise FileNotFoundError(name)

INK = "#2C5790"                 # 사진의 랩핑 글자는 남색 — A-PRO 원본 색과 같다(11/20 사진 대조)
W, H = 1416, 440                # 옆면 판 0.40 × 0.124 m (X 0.20 ~ -0.20, Z 0.064 ~ -0.060), 1 m = 3540 px
PX = 3540
def U(X): return (0.20 - X) * PX    # 왼쪽 면 기준 가로 위치(앞 = 0)
def V(Z): return (0.064 - Z) * PX   # 세로 위치(위 = 0)
WEB = os.path.abspath(os.path.join(HERE, "..", "..", ".."))           # aprism-web
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

def svg_wordmark():
    """관제 화면 상단 로고 — app-shell.css 의 --ic-brand-wordmark 데이터 URI 를 그대로 꺼낸다."""
    css = open(os.path.join(WEB, "assets", "css", "app-shell.css"), encoding="utf-8").read()
    m = re.search(r'--ic-brand-wordmark:\s*url\("data:image/svg\+xml,(.*?)"\)', css)
    svg = urllib.parse.unquote(m.group(1)).replace('""', '"')
    return re.sub(r'fill="#[0-9A-Fa-f]{3,6}"', f'fill="{INK}"', svg)

def svg_apro():
    svg = open(os.path.join(WEB, "assets", "source", "Logo_En_Blue.svg"), encoding="utf-8").read()
    return re.sub(r'fill="#[0-9A-Fa-f]{3,6}"', f'fill="{INK}"', svg)

def decal_html(front_left):
    """배치는 사진 KakaoTalk_20261109_150101416(거의 정면 옆모습, 1 px ≈ 1.22 mm) 실측.
    홈 · 슬롯 포드 · 윗판 이음선은 build_spot.py 가 형태로 만든다 — 여기엔 로고와 번호만."""
    X = (lambda u, w: u) if front_left else (lambda u, w: W - u - w)   # 오른쪽 면은 배치만 좌우로 뒤집는다(글자는 그대로)
    # 원본 해상도 사진 실측(build_spot.py 옆면 라인 주석과 같은 좌표 변환)
    wm_w = 0.179 * PX; wm_h = wm_w * 89.15 / 692.11                    # APRISM — 홈 바로 위 앞쪽, 폭 179 mm
    ap_w = 0.106 * PX; ap_h = ap_w * 17 / 78                           # A-PRO — 포드 아래, 폭 106 mm
    num_w = 0.094 * PX                                                 # #007 — 포드 위, 폭 91 mm 안팎
    return f"""<!doctype html><meta charset="utf-8"><style>
html,body{{margin:0;width:{W}px;height:{H}px;background:transparent;overflow:hidden}}
.a{{position:absolute}} .a svg{{width:100%;height:100%;display:block}}
.num{{position:absolute;font:400 92px/1 "SUIT","SUIT Variable",sans-serif;color:{INK};text-align:center;letter-spacing:4px;transform:scaleX(1.3)}}
</style><body>
<div class="a" style="left:{X(U(0.196), wm_w):.1f}px;top:{V(0.0425):.1f}px;width:{wm_w:.1f}px;height:{wm_h:.1f}px">{svg_wordmark()}</div>
<div class="num" style="left:{X(U(-0.067), num_w):.0f}px;top:{V(0.0635):.0f}px;width:{num_w:.0f}px">#007</div>
<div class="a" style="left:{X(U(-0.066), ap_w):.1f}px;top:{V(-0.009):.1f}px;width:{ap_w:.1f}px;height:{ap_h:.1f}px">{svg_apro()}</div>
</body>"""

def shoot(html, png):
    tmp = tempfile.mkdtemp(prefix="decal-")
    page = os.path.join(tmp, "decal.html"); open(page, "w", encoding="utf-8").write(html)
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={os.path.join(tmp, 'ud')}",
                    "--default-background-color=00000000", f"--window-size={W},{H}", "--timeout=3000",
                    f"--screenshot={png}", "file:///" + page.replace("\\", "/")], timeout=60, capture_output=True)
    assert os.path.exists(png), f"Chrome 이 {png} 를 못 찍음"
    im = Image.open(png).convert("RGBA")
    assert im.getpixel((5, 5))[3] == 0, "배경이 투명하지 않음"
    im.crop((0, 0, W, H)).save(png)

shoot(decal_html(True), os.path.join(OUT, "decal_left.png"))
shoot(decal_html(False), os.path.join(OUT, "decal_right.png"))

# 디스플레이 화면(155:86) — 초록 #16A145 바탕, 흰 화살표 원 + "순회 중" / "정기 점검"
SW, SH = 800, 444
im = Image.new("RGB", (SW, SH), (0x16, 0xA1, 0x45)); d = ImageDraw.Draw(im)
d.ellipse([60, 132, 240, 312], outline="white", width=14)
d.polygon([(118, 222), (190, 222), (190, 196), (222, 222 + 0), (190, 248), (190, 222)], fill="white")
d.line([(105, 222), (190, 222)], fill="white", width=16)
d.text((290, 120), "순회 중", font=font("SUIT-ExtraBold.ttf", 120), fill="white")
d.text((294, 270), "정기 점검", font=font("SUIT-SemiBold.ttf", 56), fill=(255, 255, 255))
im.save(os.path.join(OUT, "screen.png"))

def rr(d, box, r, fill, outline=None, width=0):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)

def lens(d, cx, cy, r):
    d.ellipse([cx - r - 6, cy - r - 6, cx + r + 6, cy + r + 6], fill=(58, 66, 78))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(18, 26, 40))
    d.ellipse([cx - r * 0.55, cy - r * 0.55, cx + r * 0.55, cy + r * 0.55], fill=(43, 58, 85))
    d.ellipse([cx - r * 0.35 - 3, cy - r * 0.45, cx - r * 0.35 + 5, cy - r * 0.45 + 8], fill=(150, 175, 210))

# 몸 앞 검은 판(0.128 × 0.118 m) — 사진 IMG_3559
FWp, FHp = 512, 472
im = Image.new("RGBA", (FWp, FHp), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
rr(d, [0, 0, FWp - 1, FHp - 1], 44, (11, 13, 16, 255))
rr(d, [186, 18, 326, 454], 18, (16, 18, 22, 255))                       # 가운데 그릴 기둥
for y in range(110, 446, 13):
    for x in range(198, 318, 13):
        d.ellipse([x + (6 if (y // 13) % 2 else 0), y, x + 6 + (6 if (y // 13) % 2 else 0), y + 6], fill=(44, 50, 59, 255))
d.ellipse([222, 30, 290, 98], fill=(20, 60, 34, 255))                    # 표시등 자리(모델의 초록 원이 위에 놓인다)
for x0 in (28, 340):                                                     # 양옆 카메라 기둥 — 노란 외피에 검은 창이 뚫려 있다
    rr(d, [x0, 26, x0 + 144, 446], 22, (228, 244, 0, 255))
    rr(d, [x0 + 40, 52, x0 + 104, 112], 12, (12, 15, 20, 255)); lens(d, x0 + 72, 82, 15)
    rr(d, [x0 + 30, 132, x0 + 114, 330], 18, (12, 15, 20, 255)); lens(d, x0 + 72, 182, 22); lens(d, x0 + 72, 274, 22)
    rr(d, [x0 + 40, 352, x0 + 104, 412], 12, (12, 15, 20, 255)); lens(d, x0 + 72, 382, 15)
im.save(os.path.join(OUT, "front_panel.png"))

# 몸 뒤 포트 판(0.13 × 0.07 m) — 사진 KakaoTalk_20261109_150101416_02
RWp, RHp = 520, 280
im = Image.new("RGBA", (RWp, RHp), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
rr(d, [0, 0, RWp - 1, RHp - 1], 36, (11, 13, 16, 255))
for x0, x1 in ((70, 150), (180, 330), (360, 440)):                       # 위 포트 세 칸
    rr(d, [x0, 34, x1, 104], 10, (34, 39, 47, 255)); rr(d, [x0 + 10, 48, x1 - 10, 90], 6, (5, 6, 7, 255))
for cx, ring in ((110, (46, 123, 255)), (205, (255, 56, 60))):           # 왼쪽: 파란 전원 · 빨간 버튼
    d.ellipse([cx - 40, 150, cx + 40, 230], fill=(150, 156, 165, 255))
    d.ellipse([cx - 32, 158, cx + 32, 222], fill=(14, 16, 20, 255))
    d.ellipse([cx - 22, 168, cx + 22, 212], outline=ring + (255,), width=7)
rr(d, [360, 146, 440, 218], 10, (22, 25, 30, 255)); rr(d, [378, 162, 422, 202], 6, (5, 6, 7, 255))   # 오른쪽: 고무 캡 포트
d.rounded_rectangle([392, 218, 408, 262], 4, fill=(10, 11, 13, 255))                                      # 늘어진 캡 끈
im.save(os.path.join(OUT, "rear_panel.png"))
print("ok", OUT)
