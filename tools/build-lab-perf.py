# [12/01] 성능 실험실 screens/lab-perf-v7.html 을 관제 화면 screens/main-v7.html 에서 뽑는다.
#   main-v7.html 을 고치면 이것을 다시 돌린다(실험실 html 은 손으로 고치지 않음). 뒤에 tools/stamp-assets.py.
#   덧붙이는 것: <html data-perf-lab>, 제목, 실험실 판(perf-lab-v7.css, perf-lab-v7.js — 지도 스크립트보다 먼저)
import os

here = os.path.dirname(os.path.abspath(__file__))
repo = os.path.dirname(here)
src = open(os.path.join(repo, 'screens/main-v7.html'), encoding='utf-8').read()


def once(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)


out = once(src, '<html lang="ko"', '<html lang="ko" data-perf-lab')
out = once(out, '<!DOCTYPE html>\n',
           '<!DOCTYPE html>\n<!-- [12/01] 성능 실험실 — main-v7.html 을 tools/build-lab-perf.py 로 복제한 판. 손으로 고치지 말고 다시 뽑기 -->\n')
out = once(out, '<title>v7 통합 관제 메인 — APRISM</title>', '<title>성능 실험실 (v7 관제) — APRISM</title>')
out = once(out, '  <script src="../assets/js/demo-base-v7.js',
           '  <link rel="stylesheet" href="../assets/css/perf-lab-v7.css?v=0" />\n'
           '  <script src="../assets/js/perf-lab-v7.js?v=0"></script>\n'
           '  <script src="../assets/js/demo-base-v7.js')
open(os.path.join(repo, 'screens/lab-perf-v7.html'), 'w', encoding='utf-8', newline='').write(out)
print('screens/lab-perf-v7.html 다시 뽑음')
