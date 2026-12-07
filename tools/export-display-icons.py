# [12/07] 로봇(SPOT) 디스플레이 기호를 spot-display.html 의 기호 표(const I={...})에서 SVG 파일로 꺼낸다 → assets/icons/display/
#   원본은 spot-display.html(Figma KISTA-2026 Pictogram 828:2780, 240 격자). 기호를 고치면 이것을 다시 돌린다
#   움직일 때만 보이는 조각(계단의 공 sdot, 사람의 스캔 선 pscan, 온도계 수은은 Figma 컴포넌트 높이로 멈춤)은 뺀다. 배터리 안 색은 var(--pl) 로 두고 기본값을 붙인다(충전 초록, 부족 빨강)
#   원형 배지(.ic)와 카운트다운 링은 기호가 아니라 화면 CSS 라 꺼내지 않는다
import os, re

here = os.path.dirname(os.path.abspath(__file__))
repo = os.path.dirname(here)
src = open(os.path.join(repo, 'spot-display.html'), encoding='utf-8').read()
table = re.search(r'\nconst I=\{(.*?)\n\};', src, re.S).group(1)
out = os.path.join(repo, 'assets/icons/display')
os.makedirs(out, exist_ok=True)
names = []
for k, svg in re.findall(r'^\s*(\w+):`(.*?)`,', table, re.M):
    svg = re.sub(r'^<span[^>]*>|</span>$', '', svg)
    assert '${' not in svg, k
    svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" ', 1)
    svg = re.sub(r'<(circle|rect) class="(sdot|pscan)"[^>]*/>', '', svg)
    svg = svg.replace('class="thm" x="110" y="36" width="20" height="134"', 'x="110" y="81" width="20" height="89"')   # 온도계 수은 기둥은 화면에서 차오름 — 파일은 Figma 컴포넌트(1213:1062)와 같은 y81 높이로 멈춘 꼴
    svg = svg.replace('var(--pl)', 'var(--pl, %s)' % ('#FE2E1F' if k == 'batLow' else '#16A145'))
    open(os.path.join(out, k + '.svg'), 'w', encoding='utf-8', newline='\n').write(svg + '\n')
    names.append(k)
print(len(names), 'assets/icons/display/', ' '.join(names))
