# [12/02] 로봇 질의 응답 실험실 screens/lab-robot-ask-v7.html 을 관제 화면 screens/main-v7.html 에서 뽑는다.
#   main-v7.html 을 고치면 이것을 다시 돌린다(실험실 html 은 손으로 고치지 않음). 뒤에 tools/stamp-assets.py.
#   덧붙이는 것: 제목, window.APRISM_TWIN_SLOT(트윈 구역 실험실과 같은 값, 처음 확대만 뺌 — [로봇 시점으로 보기]가 이 판의 3인칭 카메라를 씀),
#   질문 카드 robot-ask-lab-v7.css, robot-ask-lab-v7.js(</body> 앞)
import os

here = os.path.dirname(os.path.abspath(__file__))
repo = os.path.dirname(here)
src = open(os.path.join(repo, 'screens/main-v7.html'), encoding='utf-8').read()


def once(s, a, b):
    assert s.count(a) == 1, a
    return s.replace(a, b)


SLOT = ('  <script>\n'
        '    /* [12/02] 트윈 구역(lab-twin-map-v7 과 같은 값) — 로봇 시점(3인칭) 카메라가 이 판에서만 켜져서 같이 씀. 처음 확대(focus)는 뺌 */\n'
        '    window.APRISM_TWIN_SLOT = { floor: "B4", parts: [{ ids: ["m1"], at: [24, 65.3], rot: 0 }, { ids: ["m2"], at: [16.4, 53.9], rot: 0 }, { ids: ["m6"], at: [21, 54.1], rot: 0 }, { ids: ["m3"], at: [16.4, 49.3], rot: 270 }, { ids: ["m4"], at: [21.1, 49], rot: 0 }, { ids: ["m5"], at: [26.6, 52.1], rot: 270 }, { ids: ["m7"], at: [31.4, 52.2], rot: 0 }], hideTitles: ["설비 15"], block: [[14.4, 46.6, 18.4, 55.5], [19.3, 47.8, 22.7, 55.2], [23.9, 48.6, 29.3, 55.6], [29.2, 49.2, 33.6, 55.2], [19.4, 62.5, 28.6, 68.0]], wps: { "Robot 01": [[25.5, 40], [8, 40.5], [3.5, 25], [3.5, 17], [3.5, 34.5], [7.5, 51], [17.5, 59], [33.5, 59], [17, 63], [11, 78], [11, 96], [18, 107], [36, 107], [40, 107], [22, 107], [10.5, 97], [10.5, 79], [10.5, 61], [10.5, 43], [25.5, 40]] }, mapScale: 3, liftMap: true, tone: 0.8, realRobot: true, fanReachM: 4, cutH: 3 ,\n'
        '      title: "보일러, 펌프 (디지털 트윈)", glb: "../assets/twin/eq20.glb", ao: "../assets/twin/eq20-ao.png" };\n'
        '  </script>\n')

out = once(src, '<!DOCTYPE html>\n',
           '<!DOCTYPE html>\n<!-- [12/02] 로봇 질의 응답 실험실 — main-v7.html 을 tools/build-lab-robot-ask.py 로 복제한 판. 손으로 고치지 말고 다시 뽑기 -->\n')
out = once(out, '<title>v7 통합 관제 메인 — APRISM</title>', '<title>로봇 질의 응답 실험 (v7 관제) — APRISM</title>')
out = once(out, '  <script src="../assets/js/demo-base-v7.js',
           '  <link rel="stylesheet" href="../assets/css/robot-ask-lab-v7.css?v=0" />\n' + SLOT + '  <script src="../assets/js/demo-base-v7.js')
out = once(out, '</body>', '<script src="../assets/js/robot-ask-lab-v7.js?v=0"></script>\n</body>')
open(os.path.join(repo, 'screens/lab-robot-ask-v7.html'), 'w', encoding='utf-8', newline='').write(out)
print('screens/lab-robot-ask-v7.html 다시 뽑음')
