import os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
repo = os.path.dirname(here)
lab = open(os.path.join(repo, 'screens/lab-detect-graphs-v8.html'), encoding='utf-8').read()

# ---------- JS: 실험실 카드 그림 코드(머리 ~ 버전별 모음 자료 앞) + 스터디 덧붙임 ----------
i = lab.index('  <script>\n  (function () {')
j = lab.index('    // ---------- 버전별 모음 자료(v8 코드')
body = lab[i + len('  <script>\n'):j]
a = body.index("    [['ok', 'galA8ok'], ['warn', 'galA8warn']].forEach(")
b = body.index('    });\n', a) + len('    });\n')
body = body[:a] + body[b:]
head = ('/*\n * v8 GUI 스터디(11/30) — 안전진단 미션별 화면의 감지 카드 6장을 버전별 그림(A · B · C)으로 바꿔 끼움. screens/safety-v8-study.html 만 씀\n'
        ' *   카드 그림 코드는 실험실 screens/lab-detect-graphs-v8.html 의 것을 그대로 옮김(그림을 고치면 tools/build-safety-v8-study.py 로 다시 뽑기 — 손으로 고치지 말 것)\n */\n')
tail = open(os.path.join(here, 'safety-v8-study-tail.js'), encoding='utf-8').read()
open(os.path.join(repo, 'assets/js/safety-v8-study.js'), 'w', encoding='utf-8', newline='').write(head + body + tail)

# ---------- CSS: 실험실 카드 규칙을 .sv8s 아래로 ----------
st = lab[lab.index('<style>') + 7:lab.index('</style>')]
part1 = st[st.index('    /* 카드 — 디자이너 Figma'):st.index('    /* 상세 */')]
part2 = st[st.index('    /* A · 11/30 Figma 안'):]
css = re.sub(r'/\*.*?\*/', '', part1 + part2, flags=re.S)
out = []
for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css):
    sel, decl = m.group(1).strip(), m.group(2).strip()
    if not sel:
        continue
    parts, depth, cur = [], 0, ''
    for ch in sel:
        if ch == '(':
            depth += 1
        if ch == ')':
            depth -= 1
        if ch == ',' and depth == 0:
            parts.append(cur); cur = ''
        else:
            cur += ch
    parts.append(cur)
    sel2 = ', '.join('.sv8s ' + p.strip() for p in parts)
    out.append(sel2 + ' { ' + ' '.join(decl.split()) + ' }')
extra = '''
/* 안전진단 카드 단추 안에 끼움: 단추 자체 면 · 여백은 빼고 카드 그림이 칸을 채움 */
.sv8 .det.lc.is-study { padding: 0 !important; background: none !important; overflow: hidden; border-radius: 8px; }
.sv8 .det.lc.is-study:hover .sv8s .card { box-shadow: inset 0 0 0 1px var(--border-strong); }
.sv8s { display: block; width: 100%; height: 100%; text-align: left; }
.sv8s .card { width: 100%; height: 100%; }
.sv8s .a8eq .tl.is-on img:not([src*="helmet"]) { filter: brightness(0) invert(1); }
/* [v8 반영 때 옮길 것] 판 색 나눔(11/30): 탭 색(bg-cell)은 그대로 두고, 위 지도 칸까지는 탭과 같은 면, 지도 아래(카드 · 로봇 칸)는 어두운 바탕(bg/panel).
   나누는 높이 --sv8s-split 은 safety-v8-study.js 가 지도 칸 아래 + 12(지도와 카드 사이 24 의 가운데)로 넣음. 지도가 없는 화면은 원래 판 색 */
.sv8 main.body { background: linear-gradient(to bottom, var(--bg-cell) 0, var(--bg-cell) var(--sv8s-split, 100%), var(--bg-panel) var(--sv8s-split, 100%), var(--bg-panel) 100%) !important; }
/* 상단바 버전 고르기 */
.sv8s-ver { display: inline-flex; align-items: center; gap: 8px; margin-right: 16px; color: var(--text-secondary); }
'''
hdr = '/* v8 GUI 스터디(11/30) — 실험실 lab-detect-graphs-v8.html 카드 규칙을 .sv8s 아래로 옮김(tools/build-safety-v8-study.py 로 뽑음). screens/safety-v8-study.html 만 씀 */\n'
open(os.path.join(repo, 'assets/css/safety-v8-study.css'), 'w', encoding='utf-8', newline='').write(hdr + '\n'.join(out) + '\n' + extra)

# ---------- HTML: safety-v8-a.html 복제 ----------
h = open(os.path.join(repo, 'screens/safety-v8-a.html'), encoding='utf-8').read()
h = re.sub(r'<!-- v8 안전진단 시안 A\(11/24\).*?-->', '<!-- v8 GUI 스터디(11/30) — safety-v8-a.html 복제. 미션별 화면의 감지 카드 6장을 버전별 그림으로 바꿔 끼워 페이지에서의 느낌을 봄\n     A = 실험실 A(11/30 Figma 안) · B = Figma B(지점별 막대) · C = 실험실 B(위젯형). 상단바 오른쪽 "카드" 칸에서 고름(브라우저에 기억)\n     그림 코드는 assets/js/safety-v8-study.js · assets/css/safety-v8-study.css(실험실에서 뽑음) -->', h, count=1, flags=re.S)
h = re.sub(r'<title>.*?</title>', '<title>v8 GUI 스터디 — APRISM</title>', h, count=1)
h = re.sub(r'<meta name="description" content="[^"]*"', '<meta name="description" content="v8 GUI 스터디 — 안전진단 화면에 감지 카드 A · B · C 버전을 끼워 페이지 안에서의 느낌을 비교한다."', h, count=1)
h = h.replace('<link rel="stylesheet" href="../assets/css/safety-v8.css?v=', '<link rel="stylesheet" href="../assets/css/safety-v8-study.css?v=0" />\n  <link rel="stylesheet" href="../assets/css/safety-v8.css?v=', 1)
# 스터디 CSS 는 safety-v8.css 뒤에 와야 단추 면을 덮음
h = h.replace('  <link rel="stylesheet" href="../assets/css/safety-v8-study.css?v=0" />\n', '', 1)
h = re.sub(r'(<link rel="stylesheet" href="../assets/css/safety-v8\.css\?v=[^"]*" />)', r'\1\n  <link rel="stylesheet" href="../assets/css/safety-v8-study.css?v=0" />', h, count=1)
h = re.sub(r'(<script src="../assets/js/safety-v8\.js\?v=[^"]*"></script>)', r'\1\n<script src="../assets/js/safety-v8-study.js?v=0"></script>', h, count=1)
open(os.path.join(repo, 'screens/safety-v8-study.html'), 'w', encoding='utf-8', newline='').write(h)
print('ok', len(out), 'css rules')
