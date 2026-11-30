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
/* [v8 반영 때 옮길 것] 레이아웃(11/30): 관제 · 보고서처럼 왼쪽 접기 패널(로봇) | 오른쪽 본문(위 지도, 아래 감지 6종)
   - 틀(왼쪽 패널 · 본문 둘레 8) = 탭 색 bg-cell → 지금 탭과 한 면, 본문 판 = bg/panel(어두움), 카드 = bg-cell 로 떠 보임(v7 안전진단과 같은 구조)
   - 패널 머리는 공통 .ds-phead(접기 단추 + 이름), 접으면 머리 아이콘만(보고서 .rp-body.is-fold 와 같은 폭 44) */
/* GNB 자리는 칠하지 않음(v7 처럼 GNB = 가장 어두운 바탕) — 왼쪽 패널부터 면이 시작, 왼쪽 위 모서리 8(첫 탭이 지금 탭이면 0) */
.sv8s-side { border-top-left-radius: var(--radius-8); }
body:has(.sb-tab.is-on:first-child) .sv8s-side { border-top-left-radius: 0; }
/* v7 관제 왼쪽 패널(monitor.css .v2 .context-panel)과 같게: 폭 320(관제 실측), 머리 45 + 아래 border/default, 접으면 44, 몸은 320 고정 + 흐려짐 */
.sv8s-side { flex: 0 0 320px; width: auto; min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; background-color: var(--bg-cell); transition: flex-basis 200ms ease; }
.sv8s-side.is-fold { flex-basis: calc(var(--size-icon-20) + var(--space-12) * 2); }
.sv8s-side .ds-phead::after { opacity: 1; } .sv8s-side.is-fold .ds-phead::after { opacity: 0 !important; }
.sv8s-side.is-fold .ds-phead-t { display: none; }
.sv8s-side.is-fold .sv8s-ptog { transform: scaleX(-1); }
.sv8s-ptog { display: grid; place-items: center; width: 20px; height: 20px; color: var(--text-secondary) !important; background: none; border: 0; padding: 0; cursor: pointer; }
.sv8s-ptog:hover { color: var(--text-primary) !important; }
.sv8s-body { flex: 1 1 auto; min-height: 0; width: 320px; display: flex; flex-direction: column; padding-top: var(--space-16); transition: opacity 140ms ease; }
.sv8s-side.is-fold .sv8s-body { opacity: 0; pointer-events: none; }
.sv8s-head { flex: none; display: flex; align-items: center; gap: var(--space-8); min-height: 28px; padding: 0 var(--space-12); }
.sv8s-head h2 { flex: 1 1 auto; min-width: 0; margin: 0; color: var(--text-primary); }
.sv8s-sbody { flex: 1; min-height: 0; padding: var(--space-12) var(--space-8) var(--space-8); overflow: auto; }
.sv8s-robot { position: relative !important; left: auto !important; top: auto !important; width: auto !important; height: auto !important; }
.sv8s-robot .ds-robot-card-top { flex-direction: column-reverse; align-items: stretch; gap: var(--space-12); }
.sv8s-robot .ds-robot-card-top > .ds-robot-card-fig { width: 100%; height: 132px; }
.sv8s-robot .ds-robot-card-live img { display: block; width: 100%; height: auto; border-radius: var(--radius-4); }
body.sv8s-lc .sv8 { background-color: var(--bg-cell); }
.sv8s-robot .ds-robot-card-rows { align-self: stretch; width: 100%; }
/* 카드가 405 보다 넓어지면(왼쪽 패널 접음 등) 가운데형 그림(누출 구슬 · 계기 호 · 부분방전 별)은 381 그대로 가운데에 */
.sv8s .a8leak2, .sv8s .a8pd2 { width: 381px; flex: 1 0 auto; align-self: center; }
.sv8s .a8gg { width: 384px; align-self: center; }
.sv8s .v8r > svg { align-self: center; }   /* B · C 그래프(381 고정)도 넓은 카드에서 가운데 */
body.sv8s-lc .sv8 .body { top: var(--space-8) !important; min-width: 0 !important; min-height: 0 !important; border-radius: var(--radius-8) !important; background-color: var(--bg-page) !important; }   /* v7 안전진단 본문 판(.sf-main)과 같은 bg/page */
.sv8s-robot { background-color: var(--bg-panel) !important; box-shadow: inset 0 0 0 var(--border-width-thin) var(--border-default); }   /* v7 왼쪽 패널 안 카드처럼 패널보다 한 단 어둡게 */
/* C(11/30 Figma 2259:4546) — 지점 7칸 위젯 */
.sv8s .c8 .v8h .std { font-weight: 700; }
.sv8s .c8r { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; padding: 0 12px 12px; }
.sv8s .c8r .a8v .gap { font-weight: 700; }
.sv8s .c8wp { flex: 1; display: flex; align-items: flex-end; justify-content: space-between; }
.sv8s .c8wp .lb { font-size: 12px; line-height: 18px; color: var(--text-tertiary); }
.sv8s .c8s { width: 24px; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.sv8s .c8s .g { position: relative; width: 24px; height: 60px; display: grid; place-items: center; }
.sv8s .c8s .n { height: 16px; font-family: var(--font-family-mono); font-size: 12px; font-weight: 700; color: var(--text-tertiary); }
.sv8s .c8s .n.is-cur { color: var(--text-primary); }
.sv8s .c8pill { position: relative; width: 24px; height: 60px; border-radius: 9999px; overflow: hidden; background: #202C38; box-shadow: inset 0 3px 4px rgba(7,12,16,.55); }
.sv8s .c8pill.is-cur { background: rgba(44,56,67,.55); box-shadow: 0 3.7px 3.7px rgba(7,12,16,.55), inset 0 8px 7px -3px rgba(255,255,255,.14); }
.sv8s .c8pill i { position: absolute; left: 0; right: 0; bottom: 0; }
.sv8s .c8pill i b { position: absolute; left: 0; right: 0; top: -2px; height: 4px; border-radius: 50%; background: rgba(255,255,255,.55); }
.sv8s .c8ring { position: relative; width: 33px; height: 33px; }
.sv8s .c8ring i { position: absolute; border-radius: 50%; background: rgba(32,44,56,.6); box-shadow: inset 0 3px 4px rgba(7,12,16,.55); }
.sv8s .c8ring .r3 { inset: 0; } .sv8s .c8ring .r2 { inset: 5px; } .sv8s .c8ring .r1 { inset: 10px; }
.sv8s .c8ring i.is-on { box-shadow: none; }
.sv8s .c8stack { display: flex; flex-direction: column; gap: 2px; width: 24px; height: 60px; }
.sv8s .c8stack i { flex: 1; border-radius: 2px; background: #37434E; } .sv8s .c8stack i.t { opacity: .55; }
.sv8s .c8bar { width: 24px; height: 60px; border-radius: 2px; background: #202C38; box-shadow: inset 0 3px 4px rgba(7,12,16,.55); }
.sv8s .c8bolt { width: 24px; height: 60px; display: grid; place-items: center; border-radius: 9999px; }
.sv8s .c8bolt.is-cur { background: rgba(44,56,67,.55); box-shadow: 0 3.7px 1.8px rgba(7,12,16,.55), inset 0 8px 7px -3px rgba(255,255,255,.14), inset 0 0 0 1px rgba(255,255,255,.12); }
.sv8s .c8bolt .w { filter: drop-shadow(0 2px 2px rgba(7,12,16,.6)); }
.sv8s .c8eq { flex-direction: row; gap: 8px; }
.sv8s .c8eq .now { flex: none; width: 148px; display: flex; flex-direction: column; gap: 4px; padding: 8px; border-radius: 8px; background: rgba(44,56,67,.55); box-shadow: inset 0 3px 4px rgba(7,12,16,.55); }
.sv8s .c8eq .now.is-bad { background: linear-gradient(180deg, #FF6B72 0%, #B92B18 42%, rgba(44,56,67,.55) 100%); box-shadow: 0 8px 24px rgba(0,0,0,.4), inset 0 3px 3px -1px rgba(255,255,255,.14); }
.sv8s .c8eq .now b { font-size: 28px; line-height: 44px; font-weight: 600; color: var(--text-primary); }
.sv8s .c8eq .now .row { display: flex; align-items: center; gap: 4px; height: 24px; font-size: 12px; color: var(--text-secondary); }
.sv8s .c8eq .now .row img { width: 24px; height: 24px; } .sv8s .c8eq .now .row em { margin-left: auto; font-style: normal; color: var(--text-primary); }
.sv8s .c8eq .list { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 4px 10px; }
.sv8s .c8eq .list .row { display: flex; align-items: center; gap: 6px; height: 30px; font-size: 13px; color: var(--text-secondary); }
.sv8s .c8eq .list .row + .row { border-top: 1px solid rgba(255,255,255,.06); }
.sv8s .c8eq .list .row i { flex: none; display: grid; place-items: center; width: 16px; height: 16px; border-radius: 50%; background: #070C10; border: 1px solid #4E5C6A; font: 700 10px/1 var(--font-family-sans); font-style: normal; }
.sv8s .c8eq .list .row span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sv8s .c8eq .list .row em { font-style: normal; color: var(--text-tertiary); } .sv8s .c8eq .list .row em.is-bad { color: var(--status-critical-text); }
/* v8-a: 본문이 창 높이를 따라 줄 수 있게(카드는 242 유지, 지도가 줄어듦) */
body.sv8s-la .sv8 .body { min-height: 0 !important; }
/* v8-c 왼쪽 패널 = v7 관제 로봇 패널 부품(12/01) — 자리 잡기만 덮음 */
.sv8s-rp { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }
.sv8s-rp > .right-panel { position: relative !important; inset: auto !important; width: 100% !important; height: 100% !important; max-height: none !important; margin: 0 !important; }
.sv8s-body.is-rp { padding-top: 0; }
.sv8s-live { padding: var(--space-12) var(--space-12) 0; }
.sv8s-live .ds-robot-card-live { position: relative; border-radius: var(--radius-4); overflow: hidden; }
.sv8s-live .ds-robot-card-live img { display: block; width: 100%; height: auto; }
.sv8s-live .ds-badge.is-live { position: absolute; left: 8px; top: 8px; }
.sv8s-tl .rail-line { display: none; }
body.ver-7 .sv8s-tl .timeline-item .step-title-row::after { content: none !important; display: none !important; }   /* 관제의 [출발] · [도착] 꼬리표는 여기선 뺌(두 줄만 보여 줌) */
.sv8s-tl .timeline-item.is-pending .rail-dot { background: var(--text-tertiary) !important; box-shadow: none !important; }
.sv8s-tl .timeline-item.is-pending .rail-mark { filter: grayscale(1) brightness(.8); }
.sv8s-tl .rr-st:not(.is-blue) .rr-st-l { color: var(--text-secondary) !important; }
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
# v8-c 왼쪽 패널 = v7 관제 로봇 패널 부품(12/01): 그 꼴(monitor.css · route-rules.css)
h = re.sub(r'(<link rel="stylesheet" href="../assets/css/text-parts\.css\?v=[^"]*" />)', r'\1\n  <link rel="stylesheet" href="../assets/css/monitor.css?v=0" />', h, count=1)
h = re.sub(r'(<link rel="stylesheet" href="../assets/css/components-v7\.css\?v=[^"]*" />)', r'\1\n  <link rel="stylesheet" href="../assets/css/route-rules.css?v=0" />', h, count=1)
# 레이아웃 고르기(11/30): v8-a(원래 A) · v8-b(원래 B) · v8-c(왼쪽 접기 패널, 기본). safety-v8.js 가 읽기 전에 body 에 표시
h = h.replace('<script src="../assets/js/mini-routes.js', '<script>(function(){var L="c";try{L=localStorage.getItem("aprism.sv8study.layout")||"c";}catch(e){}document.body.dataset.sv8=L==="b"?"B":"A";document.body.classList.add("sv8s-l"+L);})();</script>\n<script src="../assets/js/mini-routes.js', 1)
open(os.path.join(repo, 'screens/safety-v8-study.html'), 'w', encoding='utf-8', newline='').write(h)
print('ok', len(out), 'css rules')
