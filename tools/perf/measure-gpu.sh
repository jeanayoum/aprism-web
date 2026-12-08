#!/bin/bash
# [12/08] 발열 진단 — 관제 v7.1 화면의 진단 스위치(?off=…, ds-v7.js)를 하나씩 켜 가며 맥 GPU 전력을 잰다.
# 쓰는 법: 크롬에서 아무 탭이나 앞에 두고, 터미널에서  bash tools/perf/measure-gpu.sh  (안전진단은 끝에 safety)
#   - 처음에 맥 로그인 비밀번호를 한 번 묻는다(powermetrics 가 관리자 권한을 씀). 맥에 아무것도 바꾸지 않는다
#   - 터미널이 크롬을 조종해도 되는지 처음 한 번 묻는다 → 허용
#   - 크롬 창이 일부라도 보이게 둔다(완전히 가려지면 크롬이 그리기를 줄여 값이 낮게 나옴)
#   - 설정마다 30초 기다린 뒤 2초씩 3번 재서 평균. 화면마다 약 2분
BASE="${BASE:-https://jeanayoum.github.io/aprism-web/screens/main-v7-1.html}"
WAIT="${WAIT:-30}"
# 12/08 1차: 하나씩 끄면 거의 그대로, glow,blur 를 같이 끄면 6.2W, all 0 → 2차는 glow,blur 위에 하나씩 더 끔
# 2차: pins, ring 은 상관없음. glow,blur 위에 r2,shimmer 를 더 끄면 3.8W(곱해지는 구조) → 3차는 glow 를 edge, surge, filter 로 나누고 r2, shimmer, orb 를 하나씩
# 3차: blur + (edge 또는 surge) 가 비싼 층, r2 · shimmer · orb 가 쉬지 않는 움직임(셋 다 멈춰야 1.9W) → 장식 박자기(20/s), 오브 30/s, 파동 층 숨김 적용 뒤 4차
#   "?…" 로 시작하면 주소 뒤에 그대로 붙임(예: ?decorfps=0 = 장식 박자기 끈 예전 동작)
# 4차: 장식 박자기 적용 뒤 그대로 9.4W, blur 4.4W, glow,blur 2.4W → 흐림은 유지하고 싶음(디자이너). 5차는 흐림을 판별로 나눔
# 5차: blurpanel 8.7W(효과 작음), blursmall 3.8W, blur 2.6W → 6차는 작은 판을 하나씩 + 캔버스 불투명(?opaque=1, 흐림 그대로)
# 6차: 작은 판 하나씩 끄면 그대로, 셋 다 꺼야 3.8W, 캔버스 불투명 효과 없음 → 가짜 유리(APRISM_GLASS) 적용 뒤 7차
# 7차: 가짜 유리(drawImage) 9.2W 로 효과 없음 — 지도 그림 전체를 꺼내 오는 탓으로 보여 필요한 영역만 readPixels 로 → 8차
#   기준: realblur=1&off=blursmall = 흐림도 가짜 유리도 없음(지난번 3.8W)
# 8차: 가짜 유리(readPixels) 5.0W(진짜 흐림 9.3W, 흐림 없음 3.9W) → 9차: 효과 작았던 모양 변화를 되돌려도 되는지 + 관제 껍데기
#   "@control" = 관제 껍데기(전체 미션 + 미션 관제, 평소 여는 주소). 진단 스위치는 껍데기 안 화면에 안 넘어감
# 9차: 박자기 유지(끄면 +4.8W), 엣지 맥박은 원래대로(차이 0.5W), 관제 껍데기 6.1W
# 쓰는 법: bash tools/perf/measure-gpu.sh          → 미션 관제
#          bash tools/perf/measure-gpu.sh safety   → 안전진단 v6.1
if [ "$1" = "safety" ]; then
  BASE="${BASE%/*}/safety-v6-1.html"
  CASES=("" "?decorfps=0" "?off=all")
else
  CASES=("" "?decorfps=0" "@control")
fi

echo "관리자 비밀번호를 한 번 입력해 주세요(화면에 안 보이는 게 정상)."
sudo -v || exit 1
( while true; do sudo -n true; sleep 50; done ) 2>/dev/null &
KEEP=$!
trap 'kill $KEEP 2>/dev/null' EXIT

printf "\n%-14s %10s %10s\n" "끈 것" "GPU 전력" "GPU 속도"
printf "%-14s %10s %10s\n" "--------------" "----------" "----------"
for c in "${CASES[@]}"; do
  if [ "$c" = "@control" ]; then url="${BASE%/*}/control-v7-1.html?mission=%EC%A0%95%EA%B8%B0%20%EC%88%9C%ED%9A%8C%20%EC%A0%90%EA%B2%80&r=$RANDOM"; name="관제 껍데기"; elif [ -z "$c" ]; then url="$BASE?r=$RANDOM"; name="(그대로)"; elif [ "${c:0:1}" = "?" ]; then url="$BASE$c&r=$RANDOM"; name="${c:1}"; else url="$BASE?off=$c&r=$RANDOM"; name="$c"; fi
  osascript -e "tell application \"Google Chrome\" to set URL of active tab of front window to \"$url\"" >/dev/null || { echo "크롬 조종이 막힘 — 시스템 설정 > 개인정보 보호 및 보안 > 자동화에서 터미널의 Google Chrome 을 켜 주세요"; exit 1; }
  sleep "$WAIT"
  out=$(sudo -n powermetrics --samplers gpu_power -i 2000 -n 3 2>/dev/null)
  mw=$(echo "$out" | awk '/GPU Power/ {s+=$3; n++} END { if (n) printf "%d", s/n; else print "?" }')
  mhz=$(echo "$out" | awk '/GPU HW active frequency/ {s+=$5; n++} END { if (n) printf "%d", s/n; else print "?" }')
  printf "%-14s %7s mW %6s MHz\n" "$name" "$mw" "$mhz"
done
osascript -e "tell application \"Google Chrome\" to set URL of active tab of front window to \"$BASE\"" >/dev/null
echo
echo "끝. 이 표를 그대로 복사해서 보내 주세요."
