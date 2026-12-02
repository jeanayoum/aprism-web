# [12/02] 트윈 구역 실험실 screens/lab-twin-map-v7.html 을 관제 화면 screens/main-v7.html 에서 뽑는다.
#   main-v7.html 을 고치면 이것을 다시 돌린다(실험실 html 은 손으로 고치지 않음). 뒤에 tools/stamp-assets.py.
#   덧붙이는 것: 제목, window.APRISM_TWIN_SLOT(지도 스크립트보다 먼저) — map-v6.js 가 B4 의 WP-08 옆 큰 설비 덩이를 감추고
#   디지털 트윈 설비20 기계실(assets/twin/eq20.glb, lab-twin-eq20-v7.html 에서 편집, assets/twin/build_eq20.py 로 뽑음)을 그 자리에 놓음
import os

here = os.path.dirname(os.path.abspath(__file__))
repo = os.path.dirname(here)
src = open(os.path.join(repo, 'screens/main-v7.html'), encoding='utf-8').read()


def once(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)


SLOT = ('  <script>\n'
        '    /* [12/02] 트윈 구역 — B4 의 WP-08 옆 큰 설비 덩이(도면 X 38.6, Y 45.5, 13.6 x 23.1 m, 11/02 트윈 실험과 같은 구역)를 기계실로 바꿈.\n'
        '       rot = 기계실을 위에서 보아 돌리는 각(도), tone = 지도 조명에 맞춰 색을 몇 배로(블룸 문턱 아래로), focus = 처음 확대 배율(기계실 가운데), realRobot = 확대하면 로봇을 실제 크기로, fanReachM = 시야 부채꼴 길이(m, 실제 거리, 4 는 임시값 — 카메라 판독 거리 확인 필요), cutH = 벽, 설비 덩이를 자르는 단면 높이(m, 트윈 기계실 벽과 같게) */\n'
        '    window.APRISM_TWIN_SLOT = { floor: "B4", zone: { X: 38.6, Y: 45.5, W: 13.6, H: 23.1 }, room: [23, 13.5], rot: 90, tone: 0.8, focus: 2.5, realRobot: true, fanReachM: 4, cutH: 1.25,\n'
        '      title: "설비20 기계실 (디지털 트윈)", glb: "../assets/twin/eq20.glb", ao: "../assets/twin/eq20-ao.png" };\n'
        '  </script>\n')

out = once(src, '<!DOCTYPE html>\n',
           '<!DOCTYPE html>\n<!-- [12/02] 트윈 구역 실험실 — main-v7.html 을 tools/build-lab-twin-map.py 로 복제한 판. 손으로 고치지 말고 다시 뽑기 -->\n')
out = once(out, '<title>v7 통합 관제 메인 — APRISM</title>', '<title>트윈 구역 실험 (v7 관제) — APRISM</title>')
out = once(out, '  <script src="../assets/js/demo-base-v7.js', SLOT + '  <script src="../assets/js/demo-base-v7.js')
open(os.path.join(repo, 'screens/lab-twin-map-v7.html'), 'w', encoding='utf-8', newline='').write(out)
print('screens/lab-twin-map-v7.html 다시 뽑음')
