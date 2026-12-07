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
        '       rot = 기계실을 위에서 보아 돌리는 각(도), tone = 지도 조명에 맞춰 색을 몇 배로(블룸 문턱 아래로), focus = 처음 확대 배율(기계실 가운데), realRobot = 확대하면 로봇을 실제 크기로, fanReachM = 시야 부채꼴 길이(m, 실제 거리, 4 는 임시값 — 카메라 판독 거리 확인 필요), cutH = 벽, 설비 덩이를 자르는 단면 높이(m, 트윈 기계실 벽과 같게), noWalls = 기계실 둘레 벽 없이 */\n'
        '    window.APRISM_TWIN_SLOT = { floor: "B4", parts: [{ ids: ["m1"], at: [24, 65.3], rot: 0 }, { ids: ["m2"], at: [16.4, 53.9], rot: 0 }, { ids: ["m6"], at: [21, 54.1], rot: 0 }, { ids: ["m3"], at: [16.4, 49.3], rot: 270 }, { ids: ["m4"], at: [21.1, 49], rot: 0 }, { ids: ["m5"], at: [26.6, 52.1], rot: 270 }, { ids: ["m7"], at: [31.4, 52.2], rot: 0 }], hideTitles: ["설비 15"], block: [[14.4, 46.6, 18.4, 55.5], [19.3, 47.8, 22.7, 55.2], [23.9, 48.6, 29.3, 55.6], [29.2, 49.2, 33.6, 55.2], [19.4, 62.5, 28.6, 68.0]], wps: { "Robot 01": [[25.5, 40], [8, 40.5], [3.5, 25], [3.5, 17], [3.5, 34.5], [7.5, 51], [17.5, 59], [33.5, 59], [17, 63], [11, 78], [11, 96], [18, 107], [36, 107], [40, 107], [22, 107], [10.5, 97], [10.5, 79], [10.5, 61], [10.5, 43], [25.5, 40]] }, mapScale: 3, liftMap: true, tone: 0.8, focus: 2.5, realRobot: true, fanReachM: 4, cutH: 3 ,\n'
        '      title: "보일러, 펌프 (디지털 트윈)", glb: "../assets/twin/eq20.glb", ao: "../assets/twin/eq20-ao.png" };\n'
        '    /* ?cut=1.25 | 2 | 3 | 0(실제 높이) — 벽, 설비 덩이, 계단, 기계실 벽을 같은 단면 높이로(12/02 디자이너 — 한 규칙으로). 비교 버튼은 화면 위 가운데 */\n'
        '    (function () { var m = /[?&]cut=([0-9.]+)/.exec(location.search); if (m) { window.APRISM_TWIN_SLOT.cutH = +m[1]; } })();\n'
        '  </script>\n')

CUTBAR = ('<div class="twin-cutbar" aria-label="단면 높이">\n'
          '  <span>단면 높이</span>\n'
          '  <a href="?cut=1.25">1.25m</a><a href="?cut=2">2m</a><a href="?cut=3">3m</a><a href="?cut=0">실제 높이</a>\n'
          '  <span class="twin-cutbar-gap"></span>\n'
          '  <button type="button" class="twin-chase" aria-pressed="false">로봇 시점</button>\n'
          '</div>\n'
          '<style>\n'
          '  .twin-cutbar { position: fixed; left: 50%; top: 64px; transform: translateX(-50%); z-index: 50; display: flex; align-items: center; gap: 4px; padding: 4px; border-radius: 8px; background: #11161f; border: 1px solid #2a3140; font: 500 12px/18px "SUIT Variable", SUIT, sans-serif; color: #9ea8bb; }\n'
          '  .twin-cutbar span { padding: 0 8px; }\n'
          '  .twin-cutbar a { padding: 4px 8px; border-radius: 4px; color: #c3cad6; text-decoration: none; }\n'
          '  .twin-cutbar a:hover { background: #1a2030; color: #fff; }\n'
          '  .twin-cutbar a.is-on { background: #e4e8ef; color: #0a0f18; }\n'
          '  .twin-cutbar-gap { width: 1px; height: 18px; padding: 0; margin: 0 4px; background: #2a3140; }\n'
          '  .twin-chase { padding: 4px 8px; border-radius: 4px; border: 0; background: transparent; color: #c3cad6; font: inherit; cursor: pointer; }\n'
          '  .twin-chase:hover { background: #1a2030; color: #fff; }\n'
          '  .twin-chase[aria-pressed="true"] { background: #e4e8ef; color: #0a0f18; }\n'
          '</style>\n'
          '<script>\n'
          '  (function () { var c = String(window.APRISM_TWIN_SLOT.cutH || 0); document.querySelectorAll(".twin-cutbar a").forEach(function (a) { if (a.getAttribute("href") === "?cut=" + c) { a.classList.add("is-on"); } }); })();\n'
          '  /* [로봇 시점] — 지도(map-v6.js)가 기계실을 다 올린 뒤 window.APRISM_MAP_CHASE 를 둠. Esc 로 나가면 버튼도 따라 꺼짐(html[data-map-chase]) */\n'
          '  (function () {\n'
          '    var b = document.querySelector(".twin-chase"), root = document.documentElement;\n'
          '    b.addEventListener("click", function () { if (window.APRISM_MAP_CHASE) { window.APRISM_MAP_CHASE(!root.hasAttribute("data-map-chase")); } });\n'
          '    new MutationObserver(function () { b.setAttribute("aria-pressed", String(root.hasAttribute("data-map-chase"))); }).observe(root, { attributes: true, attributeFilter: ["data-map-chase"] });\n'
          '  })();\n'
          '</script>\n')

out = once(src, '<!DOCTYPE html>\n',
           '<!DOCTYPE html>\n<!-- [12/02] 트윈 구역 실험실 — main-v7.html 을 tools/build-lab-twin-map.py 로 복제한 판. 손으로 고치지 말고 다시 뽑기 -->\n')
out = once(out, '<title>v7 통합 관제 메인 — APRISM</title>', '<title>트윈 구역 실험 (v7 관제) — APRISM</title>')
out = once(out, '  <script src="../assets/js/demo-base-v7.js', SLOT + '  <script src="../assets/js/demo-base-v7.js')
out = once(out, '</body>', CUTBAR + '</body>')
open(os.path.join(repo, 'screens/lab-twin-map-v7.html'), 'w', encoding='utf-8', newline='').write(out)
print('screens/lab-twin-map-v7.html 다시 뽑음')
