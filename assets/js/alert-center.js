/*
 * 알림 센터 (SD-08).
 *
 *   미확인 탭      Figma 1177:15915 "B안 · 미확인 선택 상세"
 *   조치 완료 탭   Figma 1202:16151 "B안 · 조치 완료 기록 상세"
 *
 * 두 탭은 줄 모양도 오른쪽 칸도 다르다 —
 *   미확인은 "무엇이 났나"(단계 · 발생 · 위치 · 미션)를 보여 주고 조치를 입력받는다.
 *   조치 완료는 "무엇을 했나"(조치 시각 · 조치 내용 · 원 등급 · 담당)를 보여 주고 입력이 없다.
 * 조치 완료 목록은 조치한 날짜로 묶이고(오늘 · 어제 · 날짜), 탭마다 마지막으로 고른 항목을 따로 기억한다.
 *
 * screen.js 는 쓰지 않는다 — 통합 관제 메인 전용 코드가 대부분이고 이 화면에 없는 요소를 찾는다.
 * 필요한 조각(Status Bar 드롭다운 · Select)만 아래에 작게 두었다.
 *
 * 건수는 모두 데이터에서 센다. 1202 판이 적어 둔 숫자와 맞아떨어진다 —
 *   전체 22 = 미확인 11(위험 3 · 주의 8) + 조치 완료 11(위험 5 · 주의 6)
 *   등급 합계 = 위험 8 · 주의 14
 */
(function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(t) {
    return String(t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  var SEV_LABEL = { critical: "위험", warning: "주의" };
  var SEV_ICON = { critical: "--ic-error", warning: "--ic-warning" };

  // 조치 완료 목록을 묶는 날짜. rank 가 큰 쪽이 위다.
  var DAYS = {
    today: { label: "오늘", rank: 3 },
    yesterday: { label: "어제", rank: 2 },
    "d-1011": { label: "10월 11일 (일)", rank: 1 }
  };

  // ==================================================================
  // 알림 데이터
  //
  // sev    위험(critical) · 주의(warning). 알림 정책을 따른다 — NG 판정 · 안전 감지는 위험,
  //        기준치를 넘은 이상징후(누출 · 농도 · 진동 · 과열 · 압력)는 주의다.
  // day    발생한 날. time 은 발생 시각이다.
  // live   스냅숏 그림(assets/img/alert-live-*.webp). 디자이너가 준 검출 캡처 세 장이라
  //        알림 내용과 딱 맞는 그림은 아니다 — v2.2 monitor.js 와 같은 사정이다.
  // lead   DELTA 조치 제안 한 줄. why 는 근거, fp 는 오탐 가능성(%)이다.
  // acts   조치 내용 선택지. delta:true 가 DELTA 추천이다.
  // done   조치가 끝난 알림. done.day 는 "조치한" 날이라 발생한 날과 다를 수 있다
  //        (어제 23:51 에 난 알림을 오늘 08:33 에 조치한 B-3 이 그렇다).
  // ==================================================================
  var ALERTS = [
    /* ---- 미확인 11건 (위험 3 · 주의 8) ---- */
    { id: "A-1", sev: "critical", day: "today", time: "10:11:19", stamp: "2026-10-13 10:11:19",
      title: "안전모 미착용 작업자 감지", wp: "WP-07", place: "지하발전소 B3 터빈 2",
      mission: "터빈 정기점검", detect: "안전감지", robot: "R-07", live: "ppe",
      lead: "작업자에게 안전모 착용 안내가 필요합니다.",
      why: ["WP-07에서 최근 7일 NG 3회 (10/08 · 10/11 · 오늘)",
            "지난 2회는 설비 담당 전달로 처리 · 평균 6분",
            "같은 미션 계기판 지침 이탈(WP-05)이 2분 전 발생"],
      fp: 12, fpLabel: "낮음",
      acts: [{ t: "작업 중지 요청", delta: true }, { t: "전화 안내", delta: true },
             { t: "현장 확인" }, { t: "설비 담당 전달" }, { t: "오탐 처리" }] },

    { id: "A-2", sev: "critical", day: "today", time: "10:11:19", stamp: "2026-10-13 10:11:19",
      title: "터빈 2 NG 1건 발견", wp: "WP-07", place: "지하발전소 B3 터빈 2",
      mission: "터빈 정기점검", detect: "계기판독", robot: "R-07", live: "discharge",
      lead: "재측정 뒤 설비 담당에게 전달하는 것이 좋겠습니다.",
      why: ["Spiral Casing Pr. 측정값 90 · 기준값 87 초과",
            "최근 3회 측정이 잇달아 올라 NG 로 판정",
            "같은 웨이포인트에서 안전모 미착용이 함께 올라옴"],
      fp: 18, fpLabel: "낮음",
      acts: [{ t: "재측정 요청", delta: true }, { t: "설비 담당 전달", delta: true },
             { t: "현장 확인" }, { t: "작업 중지 요청" }, { t: "오탐 처리" }] },

    { id: "A-3", sev: "critical", day: "yesterday", time: "어제 21:02", stamp: "2026-10-12 21:02:44",
      title: "탱크 외벽 균열 의심", wp: "WP-02", place: "옥외 저장탱크 T-3 외벽",
      mission: "옥외 저장탱크 순찰", detect: "외관검사", robot: "R-03", live: "deid",
      lead: "날이 밝으면 현장 확인이 필요합니다.",
      why: ["균열 패턴 신뢰도 0.91 · 임계 0.70 초과",
            "지난달 같은 자리에서 0.63 으로 한 번 걸러짐",
            "야간 순찰이라 조도가 낮아 재촬영 권장"],
      fp: 24, fpLabel: "보통",
      acts: [{ t: "현장 확인", delta: true }, { t: "주간 재촬영", delta: true },
             { t: "설비 담당 전달" }, { t: "오탐 처리" }] },

    /* 농도가 기준을 넘은 이상징후다 — 알림 정책상 주의다(NG 판정만 위험).
       1177 판에서는 "가스 누출 경보"(위험)였는데, 1202 판의 등급 합계(미확인 위험 3)에 맞추면서
       정책에도 맞는 쪽으로 돌렸다. */
    { id: "A-4", sev: "warning", day: "yesterday", time: "어제 20:47", stamp: "2026-10-12 20:47:03",
      title: "가스 농도 기준 초과", wp: "WP-09", place: "옥외 저장탱크 T-3 밸브실",
      mission: "옥외 저장탱크 순찰", detect: "가스감지", robot: "R-03", live: "discharge",
      lead: "밸브실 출입을 막고 환기부터 해야 합니다.",
      why: ["측정 농도 42 ppm · 경보 기준 25 ppm 초과",
            "4분 동안 계속 올라 자연 환기로는 내려가지 않음",
            "밸브실은 밀폐 공간 — 출입 통제가 먼저"],
      fp: 8, fpLabel: "낮음",
      acts: [{ t: "출입 통제", delta: true }, { t: "환기 요청", delta: true },
             { t: "전화 안내" }, { t: "설비 담당 전달" }, { t: "오탐 처리" }] },

    { id: "A-5", sev: "warning", day: "today", time: "10:09:42", stamp: "2026-10-13 10:09:42",
      title: "계기판 지침 정상 범위 이탈", wp: "WP-05", place: "지하발전소 B3 터빈 1",
      mission: "터빈 정기점검", detect: "계기판독", robot: "R-07", live: "discharge",
      lead: "다음 순회에서 재측정하면 되겠습니다.",
      why: ["지침 92 · 정상 범위 84~90 에서 2 벗어남",
            "앞선 2회는 범위 안이라 추이로는 아직 판단 못 함",
            "같은 미션 WP-07 NG 와 설비가 다름"],
      fp: 31, fpLabel: "보통",
      acts: [{ t: "다음 순회 재측정", delta: true }, { t: "추이 관찰", delta: true },
             { t: "현장 확인" }, { t: "오탐 처리" }] },

    { id: "A-6", sev: "warning", day: "today", time: "10:08:15", stamp: "2026-10-13 10:08:15",
      title: ("누출감지 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl03") : "냉각수 배관 밸브")), wp: "WP-03", place: "지하발전소 B3 냉각수 배관",
      mission: "터빈 정기점검", detect: "누출감지", robot: "R-07", live: "discharge",
      lead: "현장 점검을 요청하는 것이 좋겠습니다.",
      why: ["누출 패턴 신뢰도 0.87 · 임계 0.70 초과",
            "연속 2프레임에서 같은 자리에 나옴",
            "같은 배관에서 지난주 체결 작업 기록 있음"],
      fp: 15, fpLabel: "낮음",
      acts: [{ t: "현장 점검 요청", delta: true }, { t: "설비 담당 전달", delta: true },
             { t: "다음 순회 재측정" }, { t: "오탐 처리" }] },

    { id: "A-7", sev: "warning", day: "today", time: "10:06:41", stamp: "2026-10-13 10:06:41",
      title: "부분방전 · 이상 점수 9.41", wp: "WP-06", place: ("지하발전소 B3 " + (window.APRISM_PLACE_S ? APRISM_PLACE_S("pl04") : "수배전반")),
      mission: "전기실 순회", detect: "부분방전", robot: "R-02", live: "discharge",
      lead: "재진단을 예약해 두는 편이 좋습니다.",
      why: ["이상 점수 9.41 · 임계 9.23 초과",
            "PRPD 패턴이 코로나 방전 유형과 일치",
            ("같은 " + (window.APRISM_PLACE_S ? APRISM_PLACE_S("pl04") : "수배전반") + "에서 8월에 같은 유형 1회")],
      fp: 21, fpLabel: "보통",
      acts: [{ t: "재진단 예약", delta: true }, { t: "현장 점검 요청", delta: true },
             { t: "추이 관찰" }, { t: "오탐 처리" }] },

    { id: "A-8", sev: "warning", day: "today", time: "10:04:02", stamp: "2026-10-13 10:04:02",
      title: ("진동 상승 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2")), wp: "WP-12", place: ("지하발전소 B3 " + (window.APRISM_PLACE_S ? APRISM_PLACE_S("pl02") : "냉각 펌프")),
      mission: "터빈 정기점검", detect: "진동측정", robot: "R-07", live: "discharge",
      lead: "베어링 점검을 요청하는 것이 좋겠습니다.",
      why: ["진동 RMS 4.8 mm/s · 주의 기준 4.5 초과",
            "최근 3회 측정에서 계속 오름",
            "같은 펌프 과열 기록은 없음"],
      fp: 17, fpLabel: "낮음",
      acts: [{ t: "베어링 점검 요청", delta: true }, { t: "다음 순회 재측정", delta: true },
             { t: "추이 관찰" }, { t: "오탐 처리" }] },

    { id: "A-9", sev: "warning", day: "today", time: "10:01:58", stamp: "2026-10-13 10:01:58",
      title: ("과열 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl07") : "발전기 베어링") + " 68.4℃"), wp: "WP-02", place: "지하발전소 B3 발전기",
      mission: "터빈 정기점검", detect: "열화상", robot: "R-07", live: "discharge",
      lead: "윤활 상태 점검을 요청해 주세요.",
      why: ["표면 온도 68.4℃ · 주의 기준 65℃ 초과",
            "주변 온도보다 31℃ 높음",
            "지난 윤활 작업이 6주 전"],
      fp: 13, fpLabel: "낮음",
      acts: [{ t: "윤활 상태 점검 요청", delta: true }, { t: "열화상 재촬영", delta: true },
             { t: "추이 관찰" }, { t: "오탐 처리" }] },

    { id: "A-10", sev: "warning", day: "today", time: "09:58:30", stamp: "2026-10-13 09:58:30",
      title: ("압력 편차 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl08") : "공기 압축기 C-1")), wp: "WP-20", place: "지하발전소 B3 압축기실",
      mission: "설비 순회", detect: "압력측정", robot: "R-05", live: "discharge",
      lead: "흡입 필터 점검을 요청하는 것이 좋겠습니다.",
      why: ["토출 압력 7.9 bar · 정상 범위 8.2~8.8 아래",
            "필터 교체 주기가 2주 지났음",
            "같은 압축기에서 지난달 같은 편차 1회"],
      fp: 19, fpLabel: "낮음",
      acts: [{ t: "필터 점검 요청", delta: true }, { t: "재측정 예약", delta: true },
             { t: "추이 관찰" }, { t: "오탐 처리" }] },

    { id: "A-11", sev: "warning", day: "yesterday", time: "어제 20:12", stamp: "2026-10-12 20:12:19",
      title: "안전난간 개방 감지", wp: "WP-04", place: "옥외 저장탱크 T-3 계단",
      mission: "옥외 저장탱크 순찰", detect: "안전감지", robot: "R-03", live: "deid",
      lead: "난간을 닫아 달라고 전달해 주세요.",
      why: ["난간 개방 상태 신뢰도 0.84 · 임계 0.70 초과",
            "야간이라 작업자 통행은 확인되지 않음",
            "같은 계단에서 9월에 2회 같은 알림"],
      fp: 26, fpLabel: "보통",
      acts: [{ t: "설비 담당 전달", delta: true }, { t: "주간 재촬영", delta: true },
             { t: "현장 확인" }, { t: "오탐 처리" }] },

    /* ---- 조치 완료 11건 (위험 5 · 주의 6) — Figma 1202:16199 Done List ---- */
    { id: "B-1", sev: "critical", day: "today", time: "09:48:12", stamp: "2026-10-13 09:48:12",
      title: "안전모 미착용 작업자 감지", wp: "WP-10", place: "지하발전소 B3 작업구역",
      mission: "터빈 정기점검", detect: "안전감지", robot: "R-07 · CAM-13", live: "ppe",
      done: { day: "today", at: "09:54", by: (window.APRISM_NAME ? APRISM_NAME("op2") : "김현대"), took: "발생 후 6분",
              picked: ["전화 안내", "안전모 착용 확인"], memo: "작업반장 통화 · 즉시 착용 확인",
              delta: "AI 추천 그대로 사용 (전화 안내 · 안전모 착용 확인)" } },

    { id: "B-2", sev: "critical", day: "today", time: "09:36:40", stamp: "2026-10-13 09:36:40",
      title: "위험 구역 내 작업자 체류", wp: "WP-11", place: "지하발전소 B3 방호문 안쪽",
      mission: "설비 순회", detect: "안전감지", robot: "R-05 · CAM-04", live: "ppe",
      done: { day: "today", at: "09:41", by: (window.APRISM_NAME ? APRISM_NAME("op1") : "홍길동"), took: "발생 후 5분",
              picked: ["작업 중지 요청", "현장 확인"], memo: "설비 2팀 자재 반입 중 · 통제선 재설치",
              delta: "AI 추천 그대로 사용 (작업 중지 요청 · 현장 확인)" } },

    { id: "B-3", sev: "critical", day: "yesterday", time: "어제 23:51", stamp: "2026-10-12 23:51:07",
      title: "작업자 쓰러짐 의심", wp: "WP-15", place: "지하발전소 B4 펌프실",
      mission: "설비 순회", detect: "안전감지", robot: "R-05 · CAM-09", live: "deid",
      done: { day: "today", at: "08:33", by: (window.APRISM_NAME ? APRISM_NAME("op2") : "김현대"), took: "발생 후 8시간 42분",
              picked: ["현장 확인", "전화 안내"],
              memo: "야간 무인 구간 · 교대 인수 뒤 현장 확인. 쪼그려 작업으로 확인됨",
              delta: "AI 추천 가운데 일부만 사용 (현장 확인)" } },

    { id: "B-4", sev: "warning", day: "today", time: "09:20:11", stamp: "2026-10-13 09:20:11",
      title: "안전화 미착용 감지", wp: "WP-10", place: "지하발전소 B3 작업구역",
      mission: "터빈 정기점검", detect: "안전감지", robot: "R-07 · CAM-13", live: "ppe",
      done: { day: "today", at: "09:26", by: (window.APRISM_NAME ? APRISM_NAME("op3") : "이수진"), took: "발생 후 6분",
              picked: ["전화 안내", "보호구 착용 확인"], memo: "",
              delta: "AI 추천 그대로 사용 (전화 안내 · 보호구 착용 확인)" } },

    { id: "B-5", sev: "warning", day: "today", time: "09:19:35", stamp: "2026-10-13 09:19:35",
      title: "소화기 지정 위치 이탈", wp: "WP-13", place: "지하발전소 B3 계단참",
      mission: "설비 순회", detect: "외관검사", robot: "R-05 · CAM-02", live: "discharge",
      done: { day: "today", at: "09:26", by: (window.APRISM_NAME ? APRISM_NAME("op3") : "이수진"), took: "발생 후 7분",
              picked: ["현장 확인", "설비 담당 전달"], memo: "청소 중 이동 · 원위치 완료",
              delta: "AI 추천 그대로 사용 (현장 확인 · 설비 담당 전달)" } },

    { id: "B-6", sev: "warning", day: "today", time: "08:52:49", stamp: "2026-10-13 08:52:49",
      title: "배관 결로 과다", wp: "WP-03", place: "지하발전소 B3 냉각수 배관",
      mission: "터빈 정기점검", detect: "누출감지", robot: "R-07 · CAM-06", live: "discharge",
      done: { day: "today", at: "09:02", by: (window.APRISM_NAME ? APRISM_NAME("op1") : "홍길동"), took: "발생 후 10분",
              picked: ["오탐 처리"], memo: "누출 아님 · 결로로 확인",
              delta: "AI 추천을 쓰지 않음 (추천: 현장 점검 요청)" } },

    { id: "B-7", sev: "critical", day: "yesterday", time: "어제 16:05", stamp: "2026-10-12 16:05:22",
      title: "출입 제한구역 무단 진입 감지", wp: "WP-17", place: "지하발전소 B4 고압반실",
      mission: "전기실 순회", detect: "안전감지", robot: "R-02 · CAM-11", live: "ppe",
      done: { day: "yesterday", at: "16:07", by: (window.APRISM_NAME ? APRISM_NAME("op1") : "홍길동"), took: "발생 후 2분",
              picked: ["작업 중지 요청"], memo: "협력사 인원 · 출입 교육 재안내",
              delta: "AI 추천 그대로 사용 (작업 중지 요청)" } },

    { id: "B-8", sev: "warning", day: "yesterday", time: "어제 18:40", stamp: "2026-10-12 18:40:16",
      title: "진동 센서 값 상승", wp: "WP-12", place: ("지하발전소 B3 " + (window.APRISM_PLACE_S ? APRISM_PLACE_S("pl02") : "냉각 펌프")),
      mission: "터빈 정기점검", detect: "진동측정", robot: "R-07 · CAM-08", live: "discharge",
      done: { day: "yesterday", at: "18:52", by: (window.APRISM_NAME ? APRISM_NAME("op3") : "이수진"), took: "발생 후 12분",
              picked: ["설비 담당 전달"], memo: "",
              delta: "AI 추천 그대로 사용 (설비 담당 전달)" } },

    { id: "B-9", sev: "warning", day: "yesterday", time: "어제 14:27", stamp: "2026-10-12 14:27:58",
      title: "바닥 물고임 감지", wp: "WP-15", place: "지하발전소 B4 펌프실",
      mission: "설비 순회", detect: "외관검사", robot: "R-05 · CAM-09", live: "discharge",
      done: { day: "yesterday", at: "14:40", by: (window.APRISM_NAME ? APRISM_NAME("op2") : "김현대"), took: "발생 후 13분",
              picked: ["현장 확인"], memo: "배수구 막힘 · 청소 요청",
              delta: "AI 추천 가운데 일부만 사용 (현장 확인)" } },

    { id: "B-10", sev: "critical", day: "d-1011", time: "09:02:31", stamp: "2026-10-11 09:02:31",
      title: "가스 농도 경보 연동", wp: "WP-09", place: "옥외 저장탱크 T-3 밸브실",
      mission: "옥외 저장탱크 순찰", detect: "가스감지", robot: "R-03 · CAM-01", live: "discharge",
      done: { day: "d-1011", at: "09:05", by: (window.APRISM_NAME ? APRISM_NAME("op1") : "홍길동"), took: "발생 후 3분",
              picked: ["현장 확인", "작업 중지 요청"], memo: "고정식 감지기 경보와 동시 · 환기 뒤 정상",
              delta: "AI 추천 그대로 사용 (현장 확인 · 작업 중지 요청)" } },

    { id: "B-11", sev: "warning", day: "d-1011", time: "11:13:04", stamp: "2026-10-11 11:13:04",
      title: "안전모 미착용 작업자 감지", wp: "WP-04", place: "옥외 저장탱크 T-3 계단",
      mission: "옥외 저장탱크 순찰", detect: "안전감지", robot: "R-03 · CAM-05", live: "ppe",
      done: { day: "d-1011", at: "11:15", by: (window.APRISM_NAME ? APRISM_NAME("op3") : "이수진"), took: "발생 후 2분",
              picked: ["전화 안내", "보호구 착용 확인"], memo: "",
              delta: "AI 추천 그대로 사용 (전화 안내 · 보호구 착용 확인)" } }
  ];

  /*
   * DELTA 인수인계 요약 — Figma 1202:16192. 조치 완료 탭에서만 뜬다.
   * 숫자와 웨이포인트는 위 데이터와 맞아떨어진다 —
   * 오늘 조치 6건(위험 3), 보호구 미착용 3회, 미확인 위험 3건(WP-07 2건 · WP-02).
   */
  var HANDOVER = {
    when: "오늘 08:00–10:15 · 조치 6건 기준",
    items: [
      ["조치", "오늘 6건 조치 · 위험 3건 · 평균 6분"],
      ["반복", "보호구 미착용 3회 (B3 작업구역 · T-3 계단). 작업 전 안내가 필요해 보여요"],
      ["남은 위험", (document.body.classList.contains("ver-7") ? "조치 필요한 위험 3건" : "미확인 위험 3건") + ": WP-07 2건 · WP-02. 탱크 T-3 외벽 균열은 어제부터 남아 있어요"],
      ["다음 근무", "옥외 저장탱크 순찰(가스 농도 · 난간 개방) 묶음을 먼저 확인해 주세요"]
    ]
  };

  /*
   * [11/02 v6] v6 관제 · 안전진단과 같은 데이터(alert-center-data-v6.js)와 같은 글.
   *   목록 제목  = "감지 · 측정 항목 + 값"(alert-text-v6.js — 관제 최신 알림 · 팝오버와 같은 표), 측정 채널(CH1)은 위치 줄 끝
   *   위치       = 층 꼬리표 + WP + 설비 이름(관제 최신 알림과 같다)
   *   상세 머리  = [단계 배지] 감지 이름 → 측정 항목 + 값(값만 단계색) → 발생 일시(관제 팝오버 · 안전진단 판정 카드와 같은 위계)
   *   DELTA 판   = 팝오버와 같은 반대색 판 — 오탐 가능성 · 제안 한 줄 · 조치 체크리스트(AI 추천 미리 체크) · 메모
   *   동작       = [진단 상세](안전진단 상세로, 고른 조치 · 메모를 넘긴다 — morph-v6.js) · [조치 요청]
   *   줄 버튼    = [진단 상세] — 이 알림의 미션 · 감지로 안전진단 상세를 바로 연다
   * 예전 판(v2.2 · v3 · v5)은 이 파일의 위 데이터와 아래 예전 그리기를 그대로 쓴다.
   */
  var V6 = document.body.classList.contains("ver-6") && !!window.APRISM_AC6;
  if (V6) {
    DAYS = window.APRISM_AC6.DAYS;
    ALERTS = window.APRISM_AC6.ALERTS;
    HANDOVER = window.APRISM_AC6.HANDOVER;
    // [11/23 디자이너] v7 인수인계 요약은 문장이라 번호 원 대신 "n번 지점"(Delta 답변과 같은 말). 보고서에 글로 옮겨도 뜻이 남는다
    if (document.body.classList.contains("ver-7") && document.documentElement.lang !== "en") {
      var wpWord = function (t) { return String(t).replace(/WP-0*(\d+)/g, "$1번 지점"); };
      HANDOVER = { when: HANDOVER.when, items: HANDOVER.items.map(function (it) { return [it[0], wpWord(it[1])]; }) };
    }
    // [11/10 v7] 미확인 12건은 알림 데이터 한 곳(alert-data-v7.js)에서 — 관제 · 안전진단 · 전체 미션과 같은 알림. 지난 기록 · 조치 요청됨은 위 파일 그대로
    if (window.APRISM_ALERTS7) {
      var C7 = {}; window.APRISM_ALERTS7.forCenter().forEach(function (a) { C7[a.id] = a; });
      ALERTS = ALERTS.map(function (a) { var b = C7[a.id]; delete C7[a.id]; return b || a; })
        .concat(Object.keys(C7).map(function (id) { return C7[id]; }));   // 여기에만 새로 넣은 알림도 목록에 오게
    }
    // [11/23] 시연 ?empty=1 — 조치 필요 알림이 하나도 없을 때(빈 상태 화면)
    if (document.body.classList.contains("ver-7") && /[?&]empty=1/.test(location.search)) { ALERTS = ALERTS.filter(function (a) { return !!a.done; }); }
    // [11/23 디자이너] v7 DELTA 조치 제안 = 안전진단 상세와 같은 내용(제안 문장 · 조치 · 받는 곳). 오탐 가능성 · 근거 줄은 안전진단처럼 뺀다
    if (document.body.classList.contains("ver-7") && document.documentElement.lang !== "en" && window.APRISM_ALERTS7 && window.APRISM_ALERTS7.sug) {
      ALERTS.forEach(function (a) {
        var s = window.APRISM_ALERTS7.sug(a.mission, a.detect);
        if (!s || a.done) { return; }
        a.lead = s[0];
        a.acts = s[1].map(function (r) { return { t: r[0], delta: !!r[1], to: r[2] }; });
        a.sug7 = true;
      });
    }
  }

  // 보이는 제목 · 측정 결과 — 관제와 같은 표(alert-text-v6.js)가 먼저, 표에 없는 지난 기록은 데이터의 res 로 적는다.
  function of6(a) { return window.APRISM_ALERT6 ? window.APRISM_ALERT6.of(a.title) : null; }
  function titleOf(a) {
    if (!V6) { return a.title; }
    var r = of6(a);
    if (window.APRISM_ALERT6 && document.body.classList.contains("ver-7")) { return window.APRISM_ALERT6.title(a.title); }   // [11/10 v7] 감지 이름 뺀 이름(alert-text-v6.js)
    return r ? r.detect + " · " + r.label + " " + r.value : a.title;
  }
  function resOf(a) {
    var r = of6(a);
    return r ? [r.label, r.value] : (a.res || [a.title, ""]);
  }
  function chOf(a) { var r = of6(a); return (r && r.ch) || a.ch || ""; }
  function safetyHref(a) {
    var q = new URLSearchParams();
    if (a.mission) { q.set("mission", a.mission); }
    if (a.detect) { q.set("detect", a.detect); }
    return "./safety-v6.html?" + q.toString();
  }
  // AI 추천은 미리 체크해 둔다(관제 팝오버와 같다) — 손대기 전에는 이 값이 고른 조치다.
  function chosenOf(a) {
    if (state.chosen[a.id]) { return state.chosen[a.id]; }
    return V6 ? (a.acts || []).filter(function (c) { return c.delta; }).map(function (c) { return c.t; }) : [];
  }

  // ==================================================================
  // 상태 — 고른 항목은 탭마다 따로 기억한다
  // (Figma 설명: "탭마다 마지막으로 선택한 항목을 따로 기억한다").
  // ==================================================================
  var state = {
    tab: "open",
    mission: "전체 미션",
    period: "전체 기간",
    sort: "위험 우선",
    sev: { all: true, critical: false, warning: false },
    picked: { open: null, done: null, prog: null },
    chosen: {},
    memo: {},
    handover: true
  };

  function isDone(a) { return !!a.done; }
  /* [12/23 디자이너 v7.2] 탭 셋 = 조치 필요 알림 / 진행 중(연락 중, 현장 조치 중) / 조치 완료된 알림 — 관제 목록(안 끝난 것 / 끝난 것)과 같은 나눔.
     진행 중 탭은 조치 요청된 줄 꼴(doneRow) 그대로, 인수인계 요약은 조치 완료 탭에만 */
  var AC72 = document.body.classList.contains("ver-7-2");
  function DT() { return state.tab === "done" || state.tab === "prog"; }
  function inTab(a) {
    if (!DT()) { return !isDone(a); }
    if (!AC72) { return isDone(a); }
    if (state.tab === "prog" && a.id === state.keep) { return true; }   // [12/23] 방금 조치 완료 확인한 줄은 탭을 바꿀 때까지 남김
    return isDone(a) && ((stageOf(a).st === "done") === (state.tab === "done"));
  }
  function dayOf(a) { return a.done ? a.done.day : a.day; }
  function picked() { return state.picked[state.tab]; }
  function setPicked(id) { state.picked[state.tab] = id; }

  /*
   * [11/23 디자이너 · 정의서 알림센터-01 Q2] v7 조치 요청된 알림의 진행 단계 — 조치 결과는 현장 몫이라 [조치 완료] 버튼 대신
   *   관제 조치 요청된 알림과 같은 단계(현장 응답 대기 · 현장 조치 중 · 조치 완료)와 받는 사람을 보인다.
   *   단계는 요청 기록(S7.req)이 먼저, 없으면 시안 값(오늘 5건은 관제 기록과 같게), 지난 날은 조치 완료
   */
  var STAGE_W = { wait: document.body.classList.contains("ver-7-1") || document.body.classList.contains("ver-7-2") ? "연락 중" : "현장 응답 대기", work: "현장 조치 중", done: document.body.classList.contains("ver-7-1") && window.APRISM_FLOW === "b" ? "조치 요청 완료" : "조치 완료" };   // [12/10] v7.1 첫 단계 = 관제사가 직접 연락하는 동안
  var STAGE7 = { "C-1": "done", "C-2": "wait", "C-3": "work", "C-4": "done", "C-5": "done" };
  function stageOf(a) {
    var S = window.APRISM_ALERTS7, d = a.done || {}, rq = S && d.reqId ? S.req.all()[d.reqId] : null;
    var st = (rq && STAGE_W[rq.st] && rq.st) || (d.reqId ? "wait" : AC72 ? "done" : STAGE7[a.id]) || (d.day === "today" ? "wait" : "done");
    var to = (rq && rq.to) || (S && S.req.to ? S.req.to({ detect: a.detect }).text : "현장 작업자");
    return { st: st, word: STAGE_W[st], to: to };
  }
  function stageHtml(a, withTo) {
    var g = stageOf(a);
    return '<span class="done-stage is-' + g.st + '"><span class="done-st">' + g.word + '</span>' + (withTo ? '<span class="ac-stage-to">' + esc(g.to) + '</span>' : "") + '</span>';
  }

  // 정렬 열쇠 — 미확인은 발생 시각, 조치 완료는 조치 시각으로 센다.
  function order(a) {
    var t = a.done ? a.done.at : a.time;
    var m = t.match(/(\d{1,2}):(\d{2})/) || [0, 0, 0];
    return (dayOf(a) === "today" ? 10000 : 0) + Number(m[1]) * 100 + Number(m[2]);
  }

  function dayRank(a) { return (DAYS[dayOf(a)] || { rank: 0 }).rank; }

  var SORT = {
    "위험 우선": function (a, b) {
      if (a.sev !== b.sev) { return a.sev === "critical" ? -1 : 1; }
      return order(b) - order(a);
    },
    "최신순": function (a, b) { return order(b) - order(a); },
    "오래된순": function (a, b) { return order(a) - order(b); }
  };

  function visible() {
    var rule = SORT[state.sort] || SORT["위험 우선"];
    var list = ALERTS.filter(function (a) {
      if (!inTab(a)) { return false; }
      if (state.mission !== "전체 미션" && a.mission !== state.mission) { return false; }
      if (state.period === "오늘" && dayOf(a) !== "today") { return false; }
      if (!state.sev.all) {
        if (a.sev === "critical" && !state.sev.critical) { return false; }
        if (a.sev === "warning" && !state.sev.warning) { return false; }
      }
      return true;
    });
    // 조치 완료는 조치한 날짜로 먼저 묶고 그 안에서 정렬한다. 미확인은 날짜 구분 없이 한 줄기다.
    list.sort(function (a, b) {
      if (DT()) {
        var d = dayRank(b) - dayRank(a);
        if (d) { return d; }
      }
      return rule(a, b);
    });
    return list;
  }

  function countBy(sev, done) {
    return ALERTS.filter(function (a) { return a.sev === sev && isDone(a) === done; }).length;
  }
  // [11/23 디자이너 · 정의서 알림센터-01 Q6] v7 등급 칩 수 = 지금 탭 + 기간 · 미션 필터를 적용한 수(목록 건수와 늘 맞게). 등급 필터는 빼고 셈 — 다른 등급 칩의 수가 남아야 눌렀을 때 몇 건인지 안다. 탭 건수는 필터 없이 전체
  function countChip(sev) {
    return ALERTS.filter(function (a) {
      if (a.sev !== sev || !inTab(a)) { return false; }
      if (state.mission !== "전체 미션" && a.mission !== state.mission) { return false; }
      if (state.period === "오늘" && dayOf(a) !== "today") { return false; }
      return true;
    }).length;
  }

  // [11/20 v7] 문구에 가운데점(·) 구분자를 쓰지 않음 — 데이터 글의 " · " 를 쉼표로
  var V7 = document.body.classList.contains("ver-7");
  function nd(t) { return V7 ? String(t).replace(/\s*·\s*/g, ", ") : t; }
  // 짧은 나열(문장이 아닌 것)은 쉼표 대신 칸으로 나눔 — 칸 사이는 CSS(.ac-cells, 사이 12). 문장 안 나열은 쉼표 그대로(11/20)
  function isSentence(t) { return /[.요다]\s*$|[.!?]\s/.test(String(t).trim()); }
  function cells(parts) { return '<span class="ac-cells">' + parts.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join("") + '</span>'; }
  function ndHtml(t) { return V7 && !isSentence(t) && /·/.test(t) ? cells(String(t).split(/\s*·\s*/)) : esc(nd(t)); }  // [11/20 v7] 처리 정보 DELTA 줄: 고른 조치는 위 조치 내용이 말하므로 괄호 목록을 되풀이하지 않음(쓰지 않은 경우의 추천 목록만 남김)
  function deltaLine(t) { return V7 && !/쓰지 않음/.test(t) ? String(t).replace(/\s*\([^)]*\)\s*$/, "") : nd(t); }

  function icon(name, size) {
    return '<span class="i i-' + size + '" style="--i:var(' + name + ')" aria-hidden="true"></span>';
  }

  // ==================================================================
  // 그리기 — 열 머리 · 목록
  // ==================================================================
  var colHead = $("[data-ac-colhead]");
  var list = $("[data-ac-list]");
  var detail = $("[data-ac-detail]");
  var slot = $("[data-ac-handover]");

  // 두 탭은 열이 다르다 — 미확인은 "무엇이 났나", 조치 완료는 "무엇을 했나" 쪽이다.
  function renderColHead() {
    // [11/23 v7] 정렬 단추는 열 머리 오른쪽 끝 칸에 산다 — 머리를 다시 그리기 전에 떼었다가 다시 붙인다(누름 처리는 그대로)
    var sortBox = null;   // [11/23 7차] v7 정렬은 거르기 줄로 옮겼다 — 열 머리 칸에 넣지 않음(아래 코드는 꺼 둠)
    if (sortBox && sortBox.parentNode) { sortBox.parentNode.removeChild(sortBox); }
    colHead.innerHTML = DT() && V7
      // [11/26 디자이너] v7 조치 요청된 알림 열: 원 등급 | 알림 | 조치 내용 | 진행상황 | 발생 | 조치 | 담당. 체크 칸 뺌, 조치 시각은 발생 옆 같은 글자
      // [11/26 디자이너] 조치 필요 탭과 같은 자리에서 시작: (아이콘 자리 빈칸 16) 발생 | 조치 | 위험도 | 알림 | 조치 내용 | 진행상황 … 담당
      ? '<span class="ac-dc-check" aria-hidden="true"></span>' +   // 체크는 뺐지만 자리(16)는 빈칸 — 조치 필요 탭 단계 아이콘 자리와 같음
        '<span class="ac-dc-occ" role="columnheader">발생</span>' +
        '<span class="ac-dc-time" role="columnheader">조치</span>' +
        '<span class="ac-dc-sev" role="columnheader">위험도</span>' +   // [11/26 디자이너] 원 등급 → 위험도, 조치와 알림 사이
        '<span class="ac-dc-body" role="columnheader">알림</span>' +
        '<span class="ac-dc-acts" role="columnheader">조치 내용</span>' +
        '<span class="ac-dc-stage" role="columnheader">진행상황</span>' +
        '<span class="ac-dc-who" role="columnheader">담당</span>'
      : DT()
      ? '<span class="ac-dc-check" role="columnheader"><span class="ac-sr">상태</span></span>' +
        '<span class="ac-dc-time" role="columnheader">조치</span>' +
        '<span class="ac-dc-body" role="columnheader">' + (V7 ? "알림" : "알림 · 조치 내용") + '</span>' +
        (V7 ? '<span class="ac-dc-stage" role="columnheader">진행</span><span class="ac-dc-sev" role="columnheader">원 등급</span><span class="ac-dc-occ" role="columnheader">발생</span>' : '<span class="ac-dc-sev" role="columnheader">원 등급 · 발생</span>') +
        '<span class="ac-dc-who" role="columnheader">담당</span>' +
        (sortBox ? '<span class="ac-dc-sort" role="columnheader"></span>' : "")
      : '<span class="ac-c-sev" role="columnheader"><span class="ac-sr">단계</span></span>' +
        '<span class="ac-c-time" role="columnheader">발생</span>' +
        '<span class="ac-c-title" role="columnheader">알림</span>' +
        '<span class="ac-c-place" role="columnheader">' + (V7 ? "발생 위치" : "웨이포인트 · 위치") + '</span>' +   // [11/27 디자이너] v7 은 한 낱말로 "발생 위치"
        '<span class="ac-c-mission" role="columnheader">미션</span>' +
        '<span class="ac-c-act" role="columnheader"><span class="ac-sr">동작</span></span>';
    // [11/27 디자이너 "칸 높이 일정하게"] v7 두 탭 머리는 공통 표 머리(.ds-table-head), 첫 칸은 상태 칸(.ds-table-mark)
    if (V7) { colHead.classList.add("ds-table-head"); if (colHead.firstElementChild) { colHead.firstElementChild.classList.add("ds-table-mark"); } }
    if (sortBox) {
      var cell = $(DT() ? ".ac-dc-sort" : ".ac-c-act", colHead);
      cell.appendChild(sortBox);
      sortBox.hidden = false;
    }
  }

  /*
   * 줄은 role="row" 다. 줄 안에 버튼이 들어가므로 줄 자체를 button 으로 두면
   * button 안에 button 이 된다 — grid 짜임으로 두고 줄에 tabindex 를 준다.
   */
  function openRow(a, sel) {
    return '<div class="ac-row' + (document.body.classList.contains("ver-7") ? " ds-table-row" : "") + '" role="row" data-id="' + a.id + '" data-sev="' + a.sev + '"' +
        ' tabindex="' + (sel ? "0" : "-1") + '" aria-selected="' + (sel ? "true" : "false") + '">' +
        '<span class="ac-stripe" aria-hidden="true"></span>' +
        '<span class="ac-c-sev' + (V7 ? " ds-table-mark" : "") + '" role="gridcell">' + icon(SEV_ICON[a.sev], 16) +
          '<span class="ac-sr">' + SEV_LABEL[a.sev] + '</span></span>' +
        '<span class="ac-c-time ac-mono" role="gridcell">' + esc(a.time) + '</span>' +
        '<span class="ac-c-title t-label-1" role="gridcell">' + esc(titleOf(a)) + '</span>' +
        '<span class="ac-c-place" role="gridcell">' + placeHtml(a, "ac-place") + '</span>' +
        '<span class="ac-c-mission t-caption" role="gridcell">' + esc(a.mission) + '</span>' +
        '<span class="ac-c-act" role="gridcell">' +
          (V6
            // [11/02 v6] 관제 최신 알림 줄과 같은 [진단 상세] — 이 알림의 미션 · 감지로 안전진단 상세를 바로 연다. 툴팁은 풀어 쓴다.
            ? '<a class="btn btn-ghost is-xs ac-report" href="' + esc(safetyHref(a)) + '" title="안전진단에서 이 알림의 감지 결과 보기">' +
                icon("--ic-shield", 16) + '<span>진단 상세</span></a>'
            : '<button type="button" class="btn btn-ghost is-xs" data-report>안전진단</button>') +
        '</span>' +
      '</div>';
  }

  // 위치 조각 — v6 는 관제 최신 알림처럼 층 꼬리표 + WP + 설비 이름.
  //   [11/05 논의] 측정 채널(CH1)은 목록 줄에서 뺐다(관제 최신 알림과 같게) — 채널은 상세가 말한다. 예전: 끝에 '· ' + chOf(a)
  function placeHtml(a, placeCls) {
    return (V6 && a.floor ? '<span class="floor-tag' + (document.body.classList.contains("ver-7") ? " ds-floor" : "") + '">' + esc(a.floor) + '</span>' : "") +
      // [11/23 디자이너] v7 은 WP-nn 대신 웨이포인트 번호 원(관제 알림 목록과 같은 .ds-wp.is-s)
      (V7 && window.ds && /\d+/.test(a.wp || "") ? window.ds.wp(parseInt(/\d+/.exec(a.wp)[0], 10), { small: true, cls: "ac-wp", attrs: 'role="img" aria-label="' + (AC72 ? parseInt(/\d+/.exec(a.wp)[0], 10) + "번" : esc(a.wp)) + '"' })
        : '<span class="ac-wp ac-mono-label">' + esc(a.wp) + '</span>') +
      '<span class="' + placeCls + ' t-body-4">' + esc(a.place) + '</span>';
  }

  /*
   * 조치 완료 줄 — Figma 1202:16057. 왼쪽 단계 띠가 없다(끝난 일이라 목록에서 단계로 외칠 까닭이 없다).
   * 대신 체크 표시가 서고, 단계는 "원 등급 · 발생" 칸에 점 + 글자로 조용히 남는다.
   */
  /*
   * "원 등급 · 발생" 칸에는 초를 떼고 적는다. 끝 두 자리만 떼면 "어제 23:51" 이 "어제 23" 이 되므로
   * HH:MM:SS 꼴일 때만 떼고, "어제 23:51" 처럼 이미 짧은 것은 그대로 둔다.
   */
  function shortTime(t) { return t.replace(/^(\d{1,2}:\d{2}):\d{2}$/, "$1"); }
  // 감지 6종 아이콘(장비착용 고깔, 계기, 물방울, 온도계, 소리, 번개). 예전 데이터의 비슷한 감지 이름도 같은 아이콘으로
  var DET_IC = { "안전감지": "cone", "계기인식": "gauge", "계기판독": "gauge", "압력측정": "gauge", "누출감지": "drop", "가스감지": "drop",
    "온도감지": "thermometer", "열화상": "thermometer", "이상음향": "sound", "진동측정": "sound", "부분방전": "bolt" };
  function detIcon(a) {
    var k = DET_IC[a.detect];
    return k ? '<span class="i i-16 ac-dc-ic" style="--i:var(--ic-' + k + ')" role="img" aria-label="' + esc(a.detect) + '"></span>' : "";
  }
  // [11/26 디자이너 "메모는 가운데점 없이, 진짜 사람이 남긴 것처럼"] v7 메모 문구. 데이터 파일은 v6 와 같이 쓰므로 v7 에서만 제목으로 바꿔 끼움
  var MEMO7 = {
    "부분방전 · 이상 점수 8.92": ("전기팀 " + (window.APRISM_NAME ? APRISM_NAME("el1") : "이도윤") + " 님께 전화로 요청함. 점심 뒤에 가 본다고 함"),
    "온도감지 · 최고 온도 41.5 ℃": "설비팀이 가 봤는데 이상 없음. 오후에 햇볕 드는 쪽이라 조금 오르는 듯",
    "누출감지 · 누출 의심도 58%": "바닥에 기름 자국 있어서 닦아 냄. 다시 쟀더니 정상",
    "안전감지 · 안전모 미착용 1명": "협력사 야간 작업자였음. 반장님 통해 바로 쓰게 함",
    "누출감지 · 누출 의심도 57%": "가 보니 결로였음. 누출 아님",
    "계기인식 · 차압 298 Pa": "필터 갈고 나서 180 Pa까지 내려옴",
    "온도감지 · 최고 온도 46.2 ℃": "오후 부하 나눠서 돌리기로 함. 다음 순회 때 다시 볼 것",
    "온도감지 · 최고 온도 71.2 ℃": "냉각팬이 멈춰 있었음. 다시 돌리고 나서 정상으로 돌아옴",
    "온도감지 · 최고 온도 66.1 ℃": "운전실에 부하 줄여 달라고 말해 둠. 다음 순회 값 꼭 확인",
    "계기인식 · 압력 0.41 MPa": "계기 유리에 빛이 반사돼서 잘못 읽은 것. 직접 보니 정상"
  };
  // 조치 시각 전체(날짜 + 시:분). 발생 stamp 날짜에서 조치한 날까지 하루 단위로 더함(오늘 3, 어제 2 순위 차)
  function doneStamp(a) {
    var d = a.done || {}, m = /^(\d{4})-(\d{2})-(\d{2})/.exec(a.stamp || "");
    if (!m) { return DAYS[d.day].label + " " + d.at; }
    var diff = (DAYS[d.day] && DAYS[a.day]) ? DAYS[d.day].rank - DAYS[a.day].rank : 0;
    var dt = new Date(+m[1], +m[2] - 1, +m[3] + Math.max(0, diff));
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return dt.getFullYear() + "-" + p(dt.getMonth() + 1) + "-" + p(dt.getDate()) + " " + d.at;
  }
  function memoOf(a) {
    var d = a.done || {};
    return V7 && MEMO7[a.title] !== undefined ? MEMO7[a.title] : (d.memo || "");
  }
  // v7 조치 요청된 알림 발생 칸: 날짜 줄과 같은 날이면 시:분:초만(초는 stamp 에서), 다른 날이면 time 그대로("어제 23:51")
  function occTime(a) {
    if (!a.done || a.day !== a.done.day) { return a.time; }
    var s = /(\d{1,2}:\d{2}:\d{2})$/.exec(a.stamp || "");
    return s ? s[1] : a.time.replace(/^.*\s(?=\d{1,2}:\d{2})/, "");
  }

  function doneRow(a, sel) {
    var d = a.done;
    if (V7 && window.ds) {   // [11/26 디자이너] 열 머리와 같은 순서: 원 등급 | 알림 | 조치 내용 | 진행상황 | 발생 | 조치 | 담당
      return '<div class="ac-done-row is-v7cols ds-table-row is-done" role="row" data-id="' + a.id + '" data-sev="' + a.sev + '"' +
          ' tabindex="' + (sel ? "0" : "-1") + '" aria-selected="' + (sel ? "true" : "false") + '">' +
          '<span class="ac-dc-check ds-table-mark" aria-hidden="true"></span>' +   // 체크 자리 빈칸(열 머리와 같음). 고른 줄은 공통 상태 칸 > 표시
          // [11/26 디자이너] 발생, 조치 시각 = 조치 필요 탭 발생과 같은 글자(.ac-mono)
          // [11/26 디자이너] 날짜는 날짜 줄이 맡으니 발생 칸은 시각만. 조치한 날과 발생한 날이 다를 때만 "어제" 같은 날짜를 남긴다
          '<span class="ac-dc-occ ac-mono" role="gridcell">' + esc(occTime(a)) + '</span>' +
          '<span class="ac-dc-time ac-mono" role="gridcell">' + esc(d.at) + '</span>' +
          '<span class="ac-dc-sev t-caption" role="gridcell">' + window.ds.badge(a.sev === "critical" ? "crit" : "warn", SEV_LABEL[a.sev], { plain: true, icon: null }) + '</span>' +   // [11/26 디자이너] 목록 원 등급은 글자만(삼각형 뺌)
          // [11/26 디자이너] 알림 앞 감지 아이콘(감지 6종 세트, components-v7.css). 목록 색 규칙대로 회색
          '<span class="ac-dc-body" role="gridcell">' + detIcon(a) + '<span class="ac-dc-title t-label-2">' + esc(titleOf(a)) + '</span></span>' +
          // [11/26 디자이너] 목록은 첫 조치 하나만("외 n건" 없음). 전체는 상세 처리 정보 "조치" 줄
          '<span class="ac-dc-acts t-caption" role="gridcell">' + esc(d.picked[0] || "") + '</span>' +
          '<span class="ac-dc-stage t-caption" role="gridcell">' + stageHtml(a, false) + '</span>' +
          '<span class="ac-dc-who t-caption" role="gridcell">' + esc(d.by) + '</span>' +
        '</div>';
    }
    return '<div class="ac-done-row" role="row" data-id="' + a.id + '" data-sev="' + a.sev + '"' +
        ' tabindex="' + (sel ? "0" : "-1") + '" aria-selected="' + (sel ? "true" : "false") + '">' +
        '<span class="ac-dc-check" role="gridcell">' + icon("--ic-check", 16) +
          '<span class="ac-sr">' + (V6 ? "조치 요청됨" : "조치 완료") + '</span></span>' +
        '<span class="ac-dc-time ac-mono" role="gridcell">' + esc(d.at) + '</span>' +
        '<span class="ac-dc-body" role="gridcell">' +
          '<span class="ac-dc-title t-label-2">' + esc(titleOf(a)) + '</span>' +
          (V7 ? '<span class="ac-dc-act t-caption">' + cells(d.picked) + '</span>' : '<span class="ac-dc-act t-caption">' + esc(d.picked.join(", ")) + '</span>') +
        '</span>' +
        (V7 ? '<span class="ac-dc-stage t-caption" role="gridcell">' + stageHtml(a, false) + '</span>' : "") +   // [11/23 Q2] 진행 단계
        '<span class="ac-dc-sev t-caption" role="gridcell">' +
          (document.body.classList.contains("ver-7") && window.ds   // [11/19 v7] 태그 [▲ 주의] + 시각 (공통 CSS)
            ? window.ds.badge(a.sev === "critical" ? "crit" : "warn", SEV_LABEL[a.sev], { plain: true }) + '</span><span class="ac-dc-occ t-caption" role="gridcell">' + esc(shortTime(a.time))   // [11/20] 원 등급, 발생 두 칸
            : '<span class="ac-sev-dot" aria-hidden="true"></span>' +
              '<span>' + SEV_LABEL[a.sev] + " " + esc(shortTime(a.time)) + '</span>') +
        '</span>' +
        '<span class="ac-dc-who t-caption" role="gridcell">' + esc(d.by) + '</span>' +
      '</div>';
  }

  function renderList() {
    var rows = visible();
    if (V7) { list.classList.add("ds-table-body"); }   // [11/27] 공통 표 목록(스크롤바 자리 고정)
    renderColHead();
    slot.hidden = !(state.tab === "done" && state.handover);

    if (!rows.length) {
      list.innerHTML = V7 ? emptyHtml() : '<p class="ac-empty t-body-3">조건에 맞는 알림이 없습니다.</p>';
      renderNth(rows);
      return;
    }

    var html = "";
    var day = null;
    rows.forEach(function (a) {
      // 조치 완료는 날짜가 바뀌는 자리마다 날짜 머리가 들어간다(Figma Date 1202:16048).
      if (DT() && dayOf(a) !== day) {
        day = dayOf(a);
        var n = rows.filter(function (x) { return dayOf(x) === day; }).length;
        html += '<div class="ac-date-row' + (V7 ? " ds-table-group" : "") + '" role="row">' +
          '<span class="t-label-2" role="gridcell">' + esc(DAYS[day].label) + '</span>' +
          '<span class="ac-date-count ac-mono" role="gridcell">' + n + '</span>' +
        '</div>';
      }
      html += DT() ? doneRow(a, a.id === picked()) : openRow(a, a.id === picked());
    });
    list.innerHTML = html;

    $$("[data-id]", list).forEach(function (row) {
      row.addEventListener("click", function () { pick(row.getAttribute("data-id")); });
      row.addEventListener("keydown", function (event) {
        if (event.key === "ArrowDown") { event.preventDefault(); step(1); }
        else if (event.key === "ArrowUp") { event.preventDefault(); step(-1); }
        else if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          pick(row.getAttribute("data-id"));
        }
      });
      // 줄의 [안전진단](10/19 · 예전 [보고서]) — 줄을 고르는 것과 다른 동작이라 전파를 끊는다.
      var report = $(".btn", row);
      if (report) { report.addEventListener("click", function (e) { e.stopPropagation(); }); }
    });

    renderNth(rows);
  }

  /*
   * [11/23 디자이너] v7 빈 목록 — 관제 조치 필요 알림 빈 목록과 같은 꼴(흐린 글 한 줄, 아이콘 · 색 없음, 해요체).
   *   필터 없음: 조치가 필요한 알림이 없어요 / 조치 요청된 알림이 없어요
   *   등급 필터만: 위험 알림이 없어요 / 주의 알림이 없어요(관제와 같은 말)
   *   기간 · 미션 필터가 걸림: 조건에 맞는 알림이 없어요
   *   필터가 하나라도 걸려 있으면 아래에 [필터 해제](전체로)
   */
  function filtersOn() { return { sev: !state.sev.all, more: state.mission !== "전체 미션" || state.period !== "전체 기간" }; }
  function emptyHtml() {
    var f = filtersOn(), word;
    if (f.more) { word = "조건에 맞는 알림이 없어요"; }
    else if (f.sev) { word = state.sev.critical ? "위험 알림이 없어요" : "주의 알림이 없어요"; }
    else { word = state.tab === "prog" ? "진행 중인 알림이 없어요" : DT() ? (AC72 ? "조치 완료된 알림이 없어요" : "조치 요청된 알림이 없어요") : "조치가 필요한 알림이 없어요"; }
    return '<div class="ac-empty ac-empty7" role="status"><p class="t-body-3">' + word + '</p>' +
      (f.sev || f.more ? '<button type="button" class="btn btn-secondary is-xs" data-ac-clear>필터 해제</button>' : "") + '</div>';
  }
  function clearFilters() {
    var all = $('[data-ac-sev="all"]'); if (all && all.getAttribute("aria-pressed") !== "true") { all.click(); }
    $$(".ac-f-mission .field-option, .ac-f-period .field-option").forEach(function (o) { if (o === o.parentNode.firstElementChild && o.getAttribute("aria-selected") !== "true") { o.click(); } });
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-ac-clear]")) { clearFilters(); } });

  function renderNth(rows) {
    rows = rows || visible();
    var i = rows.findIndex(function (a) { return a.id === shown(); });
    $("[data-ac-nth]").textContent = rows.length ? (i + 1) + " / " + rows.length : "0 / 0";
    if (V7) { var pg = $("[data-ac-nth]").closest(".ds-pager"); if (pg) { pg.hidden = !rows.length; } }   // [11/23] 빈 목록이면 페이지 넘김 숨김
    $("[data-ac-prev]").disabled = i <= 0;
    $("[data-ac-next]").disabled = i < 0 || i >= rows.length - 1;
  }

  function step(delta) {
    var rows = visible();
    var i = rows.findIndex(function (a) { return a.id === picked(); });
    var next = rows[i + delta];
    if (next) { pick(next.id); }
  }

  /*
   * 손을 얹은 줄 — 고른 줄과 다른 것이다. 미리 보여 주기만 하고 고르지는 않는다.
   * 그래서 왼쪽의 선택 표시(aria-selected)와 state.picked 는 건드리지 않는다.
   * 오른쪽 칸이 지금 무엇을 그리는지는 늘 shown() 하나로 답한다.
   */
  var hoverId = null;
  var hoverTimer = null;

  function shown() { return hoverId || picked(); }

  function preview(id) {
    clearTimeout(hoverTimer);
    if (id === shown()) { return; }
    // 오른쪽 칸 안에 포커스가 있으면(메모를 치는 중) 지우지 않는다.
    if (detail.contains(document.activeElement)) { return; }
    // 목록을 빠르게 훑고 지나갈 때 줄마다 다시 그리지 않도록 조금 기다린다.
    hoverTimer = setTimeout(function () {
      hoverId = id;
      renderNth();
      renderDetail();
    }, 60);
  }

  function previewOff() {
    clearTimeout(hoverTimer);
    if (hoverId === null) { return; }
    hoverId = null;
    renderNth();
    renderDetail();
  }

  function pick(id) {
    clearTimeout(hoverTimer);
    hoverId = null;
    setPicked(id);
    var focus = null;
    $$("[data-id]", list).forEach(function (row) {
      var on = row.getAttribute("data-id") === id;
      row.setAttribute("aria-selected", on ? "true" : "false");
      row.setAttribute("tabindex", on ? "0" : "-1");
      if (on) { focus = row; }
    });
    // 목록 안에 포커스가 있을 때만 따라 옮긴다 — 필터나 탭을 누른 것이면 그 자리에 둔다.
    if (focus && list.contains(document.activeElement)) { focus.focus(); }
    renderNth();
    renderDetail();
  }

  // ==================================================================
  // 그리기 — 오른쪽 칸
  // ==================================================================
  function alertOf(id) {
    return ALERTS.filter(function (a) { return a.id === id; })[0] || null;
  }

  /*
   * [11/10 v7] 조치 요청 기록 한 곳(alert-data-v7.js req) — 관제 · 안전진단에서 요청한 알림도 여기서 "조치 요청됨"으로.
   *   그리기 전마다 기록과 맞춘다(여러 번 불러도 같다). 기록에서 온 처리 정보는 reqId 를 단다 — 기록이 지워지면 미조치로 돌린다.
   */
  function took7(from, to) {
    var s = function (t) { var p = String(t).split(":"); return (+p[0]) * 60 + (+p[1]); }, n = s(to) - s(from);
    if (!(n > 0)) { return "방금"; }
    return "발생 후 " + (n >= 60 ? Math.floor(n / 60) + "시간 " + (n % 60) + "분" : n + "분");
  }
  function sync7() {
    var S = window.APRISM_ALERTS7;
    if (!S || !V6) { return; }
    var R = S.req.all();
    ALERTS.forEach(function (a) {
      var r = R[a.id];
      if (r && !a.done) {
        a.done = { day: "today", at: r.t.slice(0, 5), by: r.who || (window.APRISM_NAME ? APRISM_NAME("op1") : "홍길동"), took: took7(a.time, r.t), picked: (r.how || []).slice(),
                   memo: r.memo || "", delta: deltaUse(a, r.how || []), reqId: a.id };
      } else if (!r && a.done && a.done.reqId) {
        delete a.done;
      }
    });
  }
  var selfReq = false;   // 이 화면이 쓴 기록 — 곧 직접 그리므로 이벤트로 한 번 더 그리지 않는다
  document.addEventListener("aprism:requested", function () { if (!selfReq) { refresh(); } });

  function refresh() {
    sync7();
    clearTimeout(hoverTimer);
    hoverId = null;
    var rows = visible();
    if (!picked() || !rows.some(function (a) { return a.id === picked(); })) {
      setPicked(rows.length ? rows[0].id : null);
    }
    renderCounts();
    renderList();
    renderDetail();
    if (typeof newRiskBar === "function") { newRiskBar(); }   // [11/23 Q3]
  }

  function renderDetail() {
    var a = alertOf(shown());
    if (!a && V7 && !visible().length) { detail.innerHTML = ""; return; }   // [11/23 v7] 빈 목록이면 상세 칸은 비움(목록 쪽 한 줄이 말한다)
    if (!a) {
      detail.innerHTML = '<p class="ac-empty t-body-3">' +
        (V7 ? (visible().length ? "왼쪽 목록에서 알림을 골라요" : "표시할 알림이 없어요") : (visible().length ? "왼쪽 목록에서 알림을 고르세요." : "표시할 알림이 없습니다.")) + '</p>';
      return;
    }
    detail.innerHTML = a.done ? (V6 ? recordHtml6(a) : recordHtml(a)) : (V6 ? openHtml6(a) : openHtml(a));
    if (!a.done) { wireDetail(a); }
    watchFade($(a.done ? ".ac-record" : ".ac-detail-contents", detail));
  }

  /*
   * 스크롤 칸 아래쪽 흐림을 붙이고 상태를 따라간다 — 끝까지 내려가면 .is-end 로 지운다.
   * 창 크기가 바뀌면 넘침 여부도 바뀌므로 지금 칸의 갱신 함수를 들고 있다가 다시 부른다.
   */
  var fadeUpdate = null;

  function watchFade(box) {
    fadeUpdate = null;
    if (!box) { return; }
    var fade = document.createElement("div");
    fade.className = "ac-scroll-fade";
    fade.setAttribute("aria-hidden", "true");
    box.appendChild(fade);

    fadeUpdate = function () {
      box.classList.toggle("is-end", box.scrollTop + box.clientHeight >= box.scrollHeight - 1);
    };
    box.addEventListener("scroll", fadeUpdate, { passive: true });
    fadeUpdate();
  }

  window.addEventListener("resize", function () { if (fadeUpdate) { fadeUpdate(); } });

  function metaRow(label, value) {
    return '<div class="ac-d-meta-row"><dt class="t-caption">' + label + '</dt>' +
           '<dd>' + value + '</dd></div>';
  }

  function snapMeta(a, rows) {
    return '<div class="ac-d-snap-meta">' +
      '<figure class="ac-d-snap">' +
        '<img src="../assets/img/alert-live-' + a.live + '.webp" alt="' + esc(a.title) + ' 검출 장면" />' +
      '</figure>' +
      '<dl class="ac-d-meta">' + rows + '</dl>' +
    '</div>';
  }

  function sevBadge(a, prefix) {
    return '<span class="verdict-chip ' + (document.body.classList.contains("ver-7") ? "ds-badge " : "") + (a.sev === "warning" ? "is-warn" : "is-crit") + '">' +
      // 단계 칩의 표식은 점이 아니라 기호 — 위험 ⓧ · 주의 △(10/20 디자이너, 지도 알림 팝오버와 같다). 점은 상태에만 쓴다.
      prefix + SEV_LABEL[a.sev] + '</span>';
  }

  /* ── 미확인 — 조치를 입력받는 판 (Figma 1177:15981) ───────── */
  function openHtml(a) {
    var chosen = state.chosen[a.id] || [];
    return '<div class="ac-detail-contents">' +
        '<div class="ac-d-title-block">' +
          '<p class="ac-d-age t-caption">' + esc(a.stamp) + ' 발생</p>' +
          '<div class="ac-d-title-row">' + sevBadge(a, "") +
            '<h2 class="t-title-1">' + esc(a.title) + '</h2>' +
          '</div>' +
        '</div>' +
        snapMeta(a,
          metaRow("미션", '<span class="t-body-4">' + esc(a.mission) + '</span>') +
          metaRow("위치",
            '<span class="ac-mono-label">' + esc(a.wp) + '</span>' +
            '<span class="t-body-4">' + esc(a.place) + '</span>' +
            '<a class="t-caption" href="./' + (document.body.classList.contains("ver-6") ? "main-v6" : document.body.classList.contains("ver-5") ? "main-v5" : document.body.classList.contains("ver-3") ? "main-v3" : "main-v2-2") + '.html">지도에서 보기</a>') +
          metaRow("감지", '<span class="ac-d-chip t-caption">' + esc(a.detect) + '</span>') +
          metaRow("로봇", '<span class="ac-d-robot ac-mono">' + esc(a.robot) + '</span>')) +
        deltaCard(a) +
        actsBlock(a, chosen) +
        memoBlock(a) +
      '</div>' +
      actionsRow(a, chosen);
  }

  function deltaCard(a) {
    return '<section class="ac-delta">' +
      '<div class="ac-delta-mark">' + icon("--ic-cpu", 16) +
        '<span class="t-label-2">DELTA 조치 제안</span></div>' +
      '<h3 class="t-title-2">' + esc(a.lead) + '</h3>' +
      '<ul class="ac-delta-reasons">' +
        a.why.map(function (w) { return '<li class="t-body-4">' + esc(w) + '</li>'; }).join("") +
      '</ul>' +
      '<div class="ac-fp" style="--ac-fp:' + a.fp + '%">' +
        '<span class="ac-fp-label t-caption">오탐 가능성</span>' +
        '<span class="ac-fp-meter" role="img" aria-label="오탐 가능성 ' + a.fp + '퍼센트"><i></i></span>' +
        '<span class="ac-fp-value"><b class="t-label-2">' + a.fpLabel + '</b>' +
          '<span class="t-caption">' + a.fp + '%</span></span>' +
      '</div>' +
    '</section>';
  }

  function actsBlock(a, chosen) {
    var hasDelta = a.acts.some(function (c) { return c.delta; });
    return '<section class="ac-acts">' +
      '<div class="ac-acts-head">' +
        '<h3 class="t-label-1">조치 내용 <span class="ac-label-note">(여러 개 선택 가능)</span></h3>' +
        (hasDelta ? '<span class="badge t-caption"><span class="badge-dot" aria-hidden="true"></span>DELTA 추천</span>' : "") +
      '</div>' +
      '<div class="ac-presets">' +
        a.acts.map(function (c) {
          var on = chosen.indexOf(c.t) > -1;
          return '<button type="button" class="preset-chip" data-act="' + esc(c.t) + '"' +
            (c.delta ? ' data-delta' : "") + ' aria-pressed="' + (on ? "true" : "false") + '">' +
            esc(c.t) +
          '</button>';
        }).join("") +
      '</div>' +
    '</section>';
  }

  function memoBlock(a) {
    return '<section class="ac-memo field">' +
      '<label class="field-label" for="ac-memo">메모 <span class="ac-label-note">(선택)</span></label>' +
      '<textarea id="ac-memo" data-ac-memo maxlength="500" ' +
        'placeholder="현장에 전달한 내용을 적어 주세요">' + esc(state.memo[a.id] || "") + '</textarea>' +
      '<span class="field-helper t-caption">교대 인수인계에 필요한 내용을 남깁니다. 최대 500자.</span>' +
    '</section>';
  }

  function actionsRow(a, chosen) {
    var hasDraft = chosen.length > 0 || !!state.memo[a.id];
    return '<div class="ac-actions">' +
      '<span class="ac-head-spacer"></span>' +
      '<p class="ac-draft t-caption" data-ac-draft' + (hasDraft ? "" : " hidden") + '>임시저장된 상태</p>' +
      '<button type="button" class="btn btn-accent is-md" data-ac-done' +
        (chosen.length ? "" : " disabled") + '>조치 완료</button>' +
    '</div>';
  }

  /* ── 조치 완료 — 기록만 읽는 판 (Figma 1202:16214) ────────── */
  /*
   * 입력이 없다. 끝난 일이라 조치 시각 · 담당 · 소요가 제목 바로 아래 오고(미확인 판은 발생 시각이
   * 제목 위에 온다 — 거기서는 "언제 났나"가, 여기서는 "언제 끝냈나"가 먼저다),
   * 아래로 조치 내용 · 메모 · 처리 정보가 쌓인다. 아래 동작 줄이 없다.
   */
  function recordHtml(a) {
    var d = a.done;
    return '<div class="ac-record">' +
      '<div class="ac-record-title">' +
        '<div class="ac-record-title-row">' + sevBadge(a, "원 등급 ") +
          '<h2 class="t-title-1">' + esc(a.title) + '</h2>' +
        '</div>' +
        '<p class="ac-record-age">' +
          '<span class="ac-record-at t-label-1">' + esc(DAYS[d.day].label) + ' ' + esc(d.at) + '</span>' +
          '<span class="ac-record-by t-caption">조치 · ' + esc(d.by) + ' · ' + esc(d.took) + '</span>' +
        '</p>' +
      '</div>' +
      snapMeta(a,
        metaRow("발생", '<span class="ac-mono">' + esc(a.stamp) + '</span>') +
        metaRow("미션", '<span class="t-body-4">' + esc(a.mission) + '</span>') +
        metaRow("위치",
          '<span class="ac-mono-label">' + esc(a.wp) + '</span>' +
          '<span class="t-body-4">' + esc(a.place) + '</span>') +
        metaRow("감지", '<span class="ac-d-chip t-caption">' + esc(a.detect) + '</span>') +
        metaRow("로봇", '<span class="ac-d-robot ac-mono">' + esc(a.robot) + '</span>')) +

      '<section class="ac-record-section">' +
        '<h3 class="t-caption">조치 내용</h3>' +
        '<div class="ac-chips">' +
          d.picked.map(function (t) {
            return '<span class="ac-chip-done t-label-2">' + esc(t) + '</span>';
          }).join("") +
        '</div>' +
      '</section>' +

      '<section class="ac-record-section">' +
        '<h3 class="t-caption">메모</h3>' +
        '<p class="ac-memo-box t-body-4' + (memoOf(a) ? "" : " ac-memo-empty") + '">' +
          (memoOf(a) ? esc(memoOf(a)) : (V7 ? "남긴 메모가 없어요" : "남긴 메모가 없습니다.")) + '</p>' +
      '</section>' +

      '<section class="ac-record-section">' +
        '<h3 class="t-caption">처리 정보</h3>' +
        '<dl class="ac-info">' +
          infoRow("담당", '<span class="t-body-4">' + esc(d.by) + '</span>') +
          infoRow("소요", '<span class="t-body-4">' + esc(d.took) + '</span>') +
          infoRow("DELTA", '<span class="ac-info-delta t-body-4">' + esc(d.delta) + '</span>') +
        '</dl>' +
      '</section>' +
    '</div>';
  }

  function infoRow(label, value) {
    return '<div class="ac-info-row"><dt class="t-caption">' + label + '</dt><dd>' + value + '</dd></div>';
  }

  /* ── [11/02 v6] 상세 판 — 관제 팝오버 · 안전진단 상세와 같은 머리 · 그림 · DELTA 판 ───── */
  // 머리 — [단계 배지] 감지 이름 / 측정 항목 + 값(값만 단계색) / 아래 한 줄(발생 또는 조치)
  function head6(a, prefix, under) {
    var r = resOf(a);
    if (V7) {
      // [11/27 디자이너 "두 탭 구조 통일, 상태만 다르게"] 공통 패턴 .ds-ad-head: [감지] + 상태 자리 / 값 / 기준 초과(한 줄 아래). under 는 v7 에서 쓰지 않음
      var vd7 = r[1] && window.APRISM_VERDICT && window.APRISM_VERDICT(a.detect, r[1]);
      return '<div class="ac-d-title-block ac-d6-head ds-ad-head' + (a.sev === "critical" ? " is-critical" : "") + (a.done ? " is-done" : "") + '">' +
        '<div class="ac-d6-top ds-ad-top"><span class="ac-d6-kind ds-ad-kind t-label-2">' + detIcon(a) + esc(a.detect) + '</span>' +
          (prefix === null ? "" : sevBadge(a, prefix)) + '</div>' +
        // [11/27 디자이너] 기준 초과는 값과 같은 줄, 색으로만 구분(조치 필요 = 단계 색, 조치 요청된 = 한 단계 낮은 회색)
        '<h2 class="t-title-1 ac-d6-title ds-ad-title">' + esc(r[0]) + (r[1] ? ' <b class="ac-d6-val">' + esc(r[1]) + '</b>' : "") +
          (vd7 ? '<span class="ds-ad-verdict ' + (a.done ? "is-done" : a.sev === "critical" ? "is-critical" : "is-warning") + '">' + esc(vd7) + '</span>' : "") + '</h2>' +
      '</div>';
    }
    return '<div class="ac-d-title-block ac-d6-head' + (a.sev === "critical" ? " is-critical" : "") + '">' +
      // [11/27 디자이너] v7 순서: [감지 아이콘] 감지 이름 → 위험, 주의 배지. v6 은 배지 → 감지 이름 그대로. prefix null = 배지 없음
      '<div class="ac-d6-top">' + (V7 ? "" : (prefix === null ? "" : sevBadge(a, prefix))) +
        '<span class="ac-d6-kind t-label-2">' + (V7 ? detIcon(a) : "") + esc(a.detect) + '</span>' +
        (V7 && prefix !== null ? sevBadge(a, prefix) : "") + '</div>' +
      // [11/06 디자이너] 값 뒤 판정 — 관제 알림 팝오버 · 안전진단 상세와 같은 글(verdict-v6.js)
      '<h2 class="t-title-1 ac-d6-title">' + esc(r[0]) + (r[1] ? ' <b class="ac-d6-val">' + esc(r[1]) + '</b>' : "") +
        (function () { var vd = r[1] && window.APRISM_VERDICT && window.APRISM_VERDICT(a.detect, r[1]); return vd ? ' <span class="ac-d6-vd">' + esc(vd) + "</span>" : ""; })() + '</h2>' +
      under +
    '</div>';
  }

  function snap6(a, rows) {
    // [11/23 v7] 위험 · 주의 사진은 감지별 한 장(alert-data-v7.js img) — 관제 팝오버, 안전진단과 같은 사진
    var S7 = document.body.classList.contains("ver-7") && window.APRISM_ALERTS7, img = (S7 && S7.img(a.detect)) || a.img;
    return '<div class="ac-d-snap-meta">' +
      '<figure class="ac-d-snap">' +
        '<img src="../assets/img/' + esc(img) + '" alt="' + esc(titleOf(a)) + ' 검출 장면" />' +
      '</figure>' +
      '<dl class="ac-d-meta">' + rows + '</dl>' +
    '</div>';
  }

  function meta6(a, withMap) {
    return metaRow("미션", '<span class="t-body-4">' + esc(a.mission) + '</span>') +
      metaRow("위치", placeHtml(a, "ac-d-place") +
        (withMap ? '<a class="t-caption" href="./main-v6.html?' + esc(new URLSearchParams({ mission: a.mission, floor: a.floor }).toString()) + '">지도에서 보기</a>' : "")) +
      metaRow("로봇", '<span class="ac-d-robot t-body-4">' + esc(a.robot) + '</span>');
  }

  function openHtml6(a) {
    return '<div class="ac-detail-contents' + (V7 ? " ds-ad" : "") + '">' +
        head6(a, "", '<p class="ac-d-age t-caption">' + esc(a.stamp) + ' 발생</p>') +
        // [11/27] v7 은 발생 시각을 머리 아래 줄 대신 정보 첫 줄로(조치 요청된 알림과 같은 자리)
        snap6(a, (V7 ? metaRow("발생", '<span class="ac-mono">' + esc(a.stamp) + '</span>') : "") + meta6(a, true)) +
        delta6(a, chosenOf(a)) +
      '</div>' +
      '<div class="ac-actions' + (V7 ? " ds-ad-foot" : "") + '">' +
        '<span class="ac-head-spacer"></span>' +
        '<p class="ac-draft t-caption" data-ac-draft' + (draft6(a) ? "" : " hidden") + '>임시저장된 상태</p>' +
        // 관제 팝오버와 같은 두 버튼 — [진단 상세](보조 · 무채색)는 고른 조치 · 메모를 안전진단 상세로 넘긴다(morph-v6.js 가 [data-ma-more] 를 본다)
        '<a class="btn btn-secondary is-md" href="' + esc(safetyHref(a)) + '" data-ma-more title="안전진단에서 이 알림의 감지 결과 보기" style="text-decoration:none">진단 상세</a>' +
        (AC72 ? "" : '<button type="button" class="btn btn-accent is-md" data-ac-done' + (chosenOf(a).length ? "" : " disabled") + '>조치 요청</button>') +   // [12/23 v7.2] [조치 요청]은 DELTA 카드 안
      '</div>';
  }

  /*
   * DELTA 조치 제안 — 관제 팝오버(.ma-v3 .ma-delta)와 같은 반대색 판. 다크에선 흰 판(.is-light-scope), 라이트에선 짙은 판(.is-dark-scope).
   * 체크리스트 줄 짜임(.ma-check)과 메모 칸(.ma-memo-field)은 팝오버와 같은 이름이다 — [진단 상세] 가 그대로 읽어 넘긴다.
   * 알림 센터는 자리가 넉넉해 메모를 접지 않는다.
   */
  function delta6(a, chosen) {
    var fp = a.fp || 0;
    var rows = a.acts.slice().sort(function (x, y) { return (y.delta ? 1 : 0) - (x.delta ? 1 : 0); }).map(function (c) {
      var on = chosen.indexOf(c.t) > -1;
      // [11/20 v7] 조치 목록 한 줄은 ds.act (공통 CSS). 누름 처리는 예전 이름(.ma-check, data-act)을 그대로 봄
      if (V7 && window.ds) { return window.ds.act(esc(c.t), { on: on, ai: !!c.delta, sub: AC72 && c.to ? esc(c.to) : "", cls: 'ma-check', boxCls: 'ma-check-box', textCls: 'ma-check-label', attrs: 'data-act="' + esc(c.t) + '"' }); }
      return '<button type="button" class="ma-check" role="checkbox" data-act="' + esc(c.t) + '" aria-checked="' + (on ? "true" : "false") + '">' +
        '<span class="ma-check-box"><span class="i" style="--i:var(--ic-check)" aria-hidden="true"></span></span>' +
        '<span class="ma-check-label">' + esc(c.t) + '</span>' +
        (c.delta ? '<span class="ma-check-tag' + (document.body.classList.contains("ver-7") ? " ds-badge is-neutral ds-i-delta" : "") + '">AI 추천</span>' : "") +
      '</button>';
    }).join("");
    /* [12/23 디자이너 v7.2] 안전진단 v6.2 DELTA 조치 제안 카드와 같게: 판은 놓인 화면 색, 조치 목록만 반대색 판, 받는 곳 보조 줄,
       전할 말 칸(연락할 때 전할 말), [조치 요청]과 도움말이 카드 안(아래 버튼 줄엔 [진단 상세]만) */
    if (AC72) {
      return '<section class="ac-dl ds-delta-card is-ac72" aria-labelledby="ac-dl-label">' +
        '<div class="ac-dl-head ds-delta-head"><span class="ac-dl-mark ds-delta-mark">' + icon("--ic-delta", 16) + '<span class="t-caption" id="ac-dl-label">DELTA 조치 제안</span></span></div>' +
        '<p class="ac-dl-lead ds-delta-lead">' + esc(a.lead) + '</p>' +
        '<div class="ma-checks ds-acts is-light-scope is-dark-scope" role="group" aria-label="조치 내용">' + rows + '</div>' +
        '<label class="ac-dl-mm" for="ac-memo">전할 말 (선택)</label>' +
        '<textarea class="ma-memo-field ds-memo" id="ac-memo" data-ac-memo data-ma-memo-field rows="2" maxlength="500" placeholder="연락할 때 전할 말, 기록에 남음">' + esc(state.memo[a.id] || "") + '</textarea>' +
        '<div class="ac-dl-foot"><button type="button" class="btn btn-accent is-md" data-ac-done' + (chosen.length ? "" : " disabled") + '>조치 요청</button>' +
        '<p class="ac-dl-help">누르면 고른 조치가 연락 목록이 됨, 내선 번호는 연락 줄에 표시</p></div>' +
      '</section>';
    }
    return '<section class="ac-dl is-light-scope is-dark-scope' + (V7 ? ' ds-delta-card' : '') + '" aria-labelledby="ac-dl-label">' +
      '<div class="ac-dl-head' + (V7 ? ' ds-delta-head' : '') + '">' +
        '<span class="ac-dl-mark' + (V7 ? ' ds-delta-mark' : '') + '">' + icon("--ic-delta", 16) + '<span class="t-caption" id="ac-dl-label">DELTA 조치 제안</span></span>' +
        (a.sug7 ? "" : '<span class="ac-dl-fp t-caption">오탐 가능성 <span class="ac-dl-fpv' + (fp >= 40 ? " is-high" : fp >= 20 ? " is-mid" : "") + '">' +
          esc(a.fpLabel || "") + '(' + fp + '%)</span></span>') +
      '</div>' +
      '<p class="ac-dl-lead ds-delta-lead">' + esc(a.lead) + '</p>' +
      // 근거 — 팝오버에는 자리가 없어 빠진 줄. 알림 센터는 넉넉해 제안 바로 아래에 둔다(11/02 디자이너)
      (!a.sug7 && a.why && a.why.length ? '<ul class="ac-dl-why">' +
        a.why.map(function (w) { return '<li class="t-body-4">' + esc(w) + '</li>'; }).join("") + '</ul>' : "") +
      '<div class="ma-checks' + (V7 ? ' ds-acts' : '') + '" role="group" aria-label="조치 내용">' + rows + '</div>' +
      '<div class="ac-dl-memo">' +
        '<label class="t-label-2" for="ac-memo">' + (document.body.classList.contains("ver-7-2") ? "전할 말 (선택)" : "메모 (선택)") + '</label>' +   // [12/22 v7.2] 안전진단과 같은 이름
        '<textarea class="ma-memo-field" id="ac-memo" data-ac-memo data-ma-memo-field rows="2" maxlength="500" ' +
          'placeholder="' + (a.sug7 ? '현장에 전달할 내용' : '예) 현장 작업자 대피 확인, 안전 요원 배치 후 재가동 준비') + '">' + esc(state.memo[a.id] || "") + '</textarea>' +
      '</div>' +
    '</section>';
  }

  // 임시저장 — 미리 체크된 AI 추천에서 손을 댔거나 메모를 쳤을 때만
  function draft6(a) { return !!state.chosen[a.id] || !!state.memo[a.id]; }

  /* 조치 완료 — 머리는 미확인과 같은 위계(원 등급 배지 · 감지 이름 / 측정 항목 + 값), 아래 줄이 조치 시각 · 담당 · 소요다. */
  /* [12/23 디자이너 v7.2] 알림 센터도 안전진단 v6.2 처럼 조치 요청 뒤 DELTA 조치 진행 카드에서 연락([전달함], [못 함], 받은 사람) → 현장 조치 중 → 결과 칩 + [조치 완료 확인]까지.
     연락 줄, 단계는 공통 부품(req-contact-v7.js APRISM_CT), 기록은 조치 요청 한 곳(S7.req) — 관제 팝오버, 안전진단과 같은 기록. 연락 줄이 있는 기록만(예전 시안 기록은 처리 정보 그대로) */
  function progRec(a) {
    var S = window.APRISM_ALERTS7, d = a.done;
    if (!AC72 || !S || !window.APRISM_CT || !d || !d.reqId) { return null; }
    var R = S.req.all()[d.reqId];
    return R && R.contacts ? R : null;
  }
  function progCard(a) {
    var R = progRec(a);
    return '<section class="dl ds-delta-card is-sent61 rq61 ac-prog" aria-label="DELTA 조치 진행">' +
      '<div class="hh ds-delta-head"><span class="ds-delta-mark">' + icon("--ic-delta", 16) + '<span class="t-caption">DELTA 조치 진행</span></span></div>' +
      window.APRISM_CT.steps(R, detail._ctui) + '</section>';
  }
  function bindProg() {
    if (!AC72 || !window.APRISM_CT || detail._ctBound) { return; }
    window.APRISM_CT.bind(detail, {
      get: function () { var a = ALERTS.filter(function (x) { return x.id === picked(); })[0], R = a && progRec(a); return R ? { id: a.done.reqId, R: R, a: a } : null; },
      save: function (g) { selfReq = true; window.APRISM_ALERTS7.req.set(g.id, g.R); selfReq = false; if (g.R.st === "done") { state.keep = g.a.id; } },
      render: function () { renderCounts(); renderList(); renderDetail(); }
    });
  }

  function recordHtml6(a) {
    var d = a.done;
    var memoSec = '<section class="ac-record-section">' +
        '<h3 class="t-caption">메모</h3>' +
        '<p class="ac-memo-box t-body-4' + (memoOf(a) ? "" : " ac-memo-empty") + '">' +
          (memoOf(a) ? esc(memoOf(a)) : (V7 ? "남긴 메모가 없어요" : "남긴 메모가 없습니다.")) + '</p>' +
      '</section>';
    // [11/27 디자이너 "구조 통일"] v7: 처리 정보와 메모를 판 하나(.ds-ad-panel)에 — 조치 필요의 DELTA 조치 제안 카드와 같은 자리, 같은 짜임(위 내용, 아래 메모)
    if (V7) {
      memoSec = '<div class="ds-ad-memo"><h4 class="t-caption ds-ad-panel-head">메모</h4>' +
        '<p class="ac-memo-box t-body-4' + (memoOf(a) ? "" : " ac-memo-empty") + '">' + (memoOf(a) ? esc(memoOf(a)) : "남긴 메모가 없어요") + '</p></div>';
    }
    return '<div class="ac-record' + (V7 ? " ds-ad" : "") + '">' +
      head6(a, V7 ? null : "원 등급 ",   // [11/26 디자이너] v7 조치 요청된 알림은 위험, 주의 배지 없음(감지 이름만)
        // [11/26 디자이너 "정보 위계"] v7 은 머리 아래 조치 줄을 뺌: 조치 시각은 발생 아래 같은 위계, 담당은 처리 정보 진행 옆
        V7 ? "" : '<p class="ac-record-age">' +
          '<span class="ac-record-at t-label-1">' + esc(DAYS[d.day].label) + ' ' + esc(d.at) + '</span>' +
          '<span class="ac-record-by t-caption">' + '조치 · ' + esc(d.by) + ' · ' + esc(d.took) + '</span>' +
        '</p>') +
      snap6(a,
        metaRow("발생", '<span class="ac-mono">' + esc(a.stamp) + '</span>') +
        (V7 ? metaRow("조치", '<span class="ac-mono">' + esc(doneStamp(a)) + '</span>' +
          '<span class="ac-d-took t-caption">' + esc(d.took) + '</span>') : "") +   // 걸린 시간은 조치 시각 옆
        meta6(a, false)) +

      // [11/26 디자이너] v7 은 조치 내용 칸을 뺌 — 아래 처리 정보 "조치" 줄과 겹침
      (V7 ? "" : '<section class="ac-record-section">' +
        '<h3 class="t-caption">조치 내용</h3>' +
        '<div class="ac-chips">' +
          d.picked.map(function (t) {
            return '<span class="ac-chip-done t-label-2">' + esc(t) + '</span>';
          }).join("") +
        '</div>' +
      '</section>') +

      (V7 ? "" : memoSec) +   // [11/26 디자이너] v7 은 메모를 처리 정보 아래로

      (progRec(a) ? progCard(a) : '<section class="ac-record-section' + (V7 ? " ds-ad-panel" : "") + '">' +
        '<h3 class="t-caption' + (V7 ? " ds-ad-panel-head" : "") + '">처리 정보</h3>' +
        '<dl class="ac-info">' +
          // [11/26 디자이너] v7: 진행 = 단계 | 조치한 사람, 받는 사람은 한 줄 아래. 담당, 소요 줄은 뺌(소요는 위 조치 시각 옆)
          // [11/26 디자이너 "현장도 진행처럼 무엇을 했는지 | 누가"] 진행 = 조치 요청 | 요청한 사람, 현장 = 진행 단계 | 받은 사람(같은 꼴). 이름표는 진행 그대로
          (V7 ? infoRow("진행", '<span class="t-body-4"><span class="done-stage is-req"><span class="done-st">조치 요청</span>' +
                  '<span class="ac-stage-to">' + esc(d.by) + '</span></span></span>') +
                infoRow("현장", '<span class="t-body-4"><span class="done-stage is-' + stageOf(a).st + '"><span class="done-st">' + stageOf(a).word.replace(/^현장\s*/, "") + '</span>' +
                  '<span class="ac-stage-to">' + esc(stageOf(a).to) + '</span></span></span>')
              : infoRow("담당", '<span class="t-body-4">' + esc(d.by) + '</span>') +
                infoRow("소요", '<span class="t-body-4">' + esc(d.took) + '</span>')) +
          (V7 && d.picked && d.picked.length
            ? infoRow("조치", infoActs(a, d))   // [11/24 디자이너] "AI 추천 그대로 사용" 대신 실제 조치 내용, AI 추천에서 온 조치만 Delta 글자
            : infoRow("DELTA", '<span class="ac-info-delta t-body-4">' + esc(deltaLine(d.delta)) + '</span>')) +
        '</dl>' +
        (V7 ? memoSec : "") +
      '</section>') +
    '</div>' +
    // [11/27] v7 바닥 버튼 줄도 조치 필요와 같은 자리: [진단 상세]만(조치는 이미 요청됨)
    (V7 ? '<div class="ac-actions ds-ad-foot"><span class="ac-head-spacer"></span>' +
      '<a class="btn btn-secondary is-md" href="' + esc(safetyHref(a)) + '" title="안전진단에서 이 알림의 감지 결과 보기" style="text-decoration:none">진단 상세</a></div>' : "");
  }

  /*
   * 조치를 고르거나 메모를 칠 때 바뀌는 것은 둘뿐이다 — 임시저장 표시와 [조치 완료] 의 켜짐.
   * 그 둘만 손댄다. 판을 통째로 다시 그리면 상세 칸이 새 DOM 이 되면서 스크롤이 맨 위로 튀고
   * 누른 캡슐에서 포커스가 빠진다.
   */
  function syncActions(a) {
    var chosen = chosenOf(a);
    var draft = $("[data-ac-draft]", detail);
    var btn = $("[data-ac-done]", detail);
    if (draft) { draft.hidden = V6 ? !draft6(a) : !(chosen.length || state.memo[a.id]); }
    if (btn) { btn.disabled = !chosen.length; }
  }

  function wireDetail(a) {
    $$("[data-act]", detail).forEach(function (cap) {
      // v6 는 체크리스트 줄(role=checkbox · aria-checked), 예전 판은 칩(aria-pressed)
      var attr = cap.getAttribute("role") === "checkbox" ? "aria-checked" : "aria-pressed";
      cap.addEventListener("click", function () {
        var t = cap.getAttribute("data-act");
        var cur = chosenOf(a).slice();
        var i = cur.indexOf(t);
        if (i > -1) { cur.splice(i, 1); } else { cur = cur.concat([t]); }
        state.chosen[a.id] = cur;
        cap.setAttribute(attr, i > -1 ? "false" : "true");
        syncActions(a);
      });
    });

    var memo = $("[data-ac-memo]", detail);
    if (memo) {
      memo.addEventListener("input", function () {
        state.memo[a.id] = memo.value;
        syncActions(a);
      });
    }

    var btn = $("[data-ac-done]", detail);
    if (btn) {
      btn.addEventListener("click", function () {
        var acts = chosenOf(a).slice();
        a.done = { day: "today", at: nowHM(), by: (window.APRISM_NAME ? APRISM_NAME("op1") : "홍길동"), took: "방금",
                   picked: acts, memo: state.memo[a.id] || "", delta: deltaUse(a, acts) };
        // [11/10 v7] 조치 요청 기록 한 곳에 남긴다 — 관제 · 안전진단도 요청됨으로 본다
        var S7r = window.APRISM_ALERTS7;
        if (S7r && V6 && S7r.req.find(a.mission, a.detect, a.wp) === a.id) {
          var now = nowDate(), hms = [now.getHours(), now.getMinutes(), now.getSeconds()].map(function (n) { return (n < 10 ? "0" : "") + n; }).join(":");
          a.done.reqId = a.id;
          selfReq = true; S7r.req.set(a.id, document.body.classList.contains("ver-7-1") && window.APRISM_FLOW === "b" ? { t: hms, how: acts, memo: a.done.memo, who: a.done.by, to: S7r.req.to ? S7r.req.to(a).text : undefined, st: "done", t3: hms } : { t: hms, how: acts, memo: a.done.memo, who: a.done.by });   // [12/15] B 흐름은 바로 조치 요청 완료 selfReq = false;
        }
        delete state.chosen[a.id];
        delete state.memo[a.id];
        if (AC72 && window.APRISM_CT && a.done.reqId) {   // [12/23 v7.2] 연락 줄을 만들고 진행 중 탭에서 이 알림의 DELTA 조치 진행 카드로
          var R72 = S7r.req.all()[a.id];
          if (R72) {
            R72.st = "wait"; R72.t0 = Date.now();
            R72.contacts = window.APRISM_CT.from((a.acts || []).map(function (c) { return [c.t, c.delta ? 1 : 0, c.to]; }), acts, "wait");
            R72.log = [[String(R72.t).slice(0, 5), "조치 요청, 연락 " + R72.contacts.length + "곳"]];
            selfReq = true; S7r.req.set(a.id, R72); selfReq = false;
          }
          state.tab = "prog"; state.keep = null; state.picked.prog = a.id;
          $$("[data-ac-tab]").forEach(function (t) { t.setAttribute("aria-selected", t.getAttribute("data-ac-tab") === "prog" ? "true" : "false"); });
          refresh();
          return;
        }
        setPicked(null);
        refresh();
      });
    }
  }

  // [11/24 v7] 처리 정보 "조치" 줄 — 고른 조치 이름을 적고, AI 추천에서 온 조치는 Delta 아이콘 + Delta 글자 색(.ac-info-ai)
  //   추천 목록은 알림의 acts(delta:true). 없으면 기록 문구 괄호 안("AI 추천 ... (가, 나)")에서 읽는다
  function infoActs(a, d) {
    var rec = (a.acts || []).filter(function (c) { return c.delta; }).map(function (c) { return c.t; });
    if (!rec.length && d.delta && !/쓰지 않음/.test(d.delta)) {
      var m = /\(([^)]*)\)\s*$/.exec(d.delta);
      if (m) { rec = m[1].split(/\s*[·,]\s*/); }
    }
    return '<span class="ac-info-acts t-body-4">' + d.picked.map(function (t) {
      return rec.indexOf(t) > -1
        ? '<span class="ac-info-ai"><span class="ac-info-ai-i" aria-hidden="true"></span>' + esc(t) + '<span class="ds-sr"> (AI 추천)</span></span>'
        : '<span>' + esc(t) + '</span>';
    }).join("") + '</span>';
  }

  // 처리 정보의 "DELTA" 줄 — 고른 조치가 추천과 얼마나 겹치는지로 적는다.
  function deltaUse(a, acts) {
    var rec = a.acts.filter(function (c) { return c.delta; }).map(function (c) { return c.t; });
    var used = rec.filter(function (t) { return acts.indexOf(t) > -1; });
    var J = V7 ? ", " : " · ";
    if (!used.length) { return "AI 추천을 쓰지 않음 (추천: " + rec.join(J) + ")"; }
    if (used.length === rec.length) { return "AI 추천 그대로 사용 (" + rec.join(J) + ")"; }
    return "AI 추천 가운데 일부만 사용 (" + used.join(J) + ")";
  }

  // [11/23 v7] 시안 상단 시계(2026-11-02 10:20:00)에서 흐르는 시각 — 관제(monitor.js clock)와 같다. 실제 시각이면 조치 시각이 어긋났다
  var T0 = Date.now(), CLK = null;
  function nowDate() {
    if (CLK === null) {
      CLK = 0;
      if (document.body.classList.contains("ver-7") && document.documentElement.lang !== "en") {
        var m = /(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec((document.querySelector(".status-bar") || document.body).textContent || "");
        if (m) { CLK = new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() - T0; }
      }
    }
    return new Date(Date.now() + CLK);
  }
  function nowHM() {
    var d = nowDate();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  // ==================================================================
  // 그리기 — 건수 · 인수인계 요약
  // ==================================================================
  function renderCounts() {
    var openCrit = countBy("critical", false), openWarn = countBy("warning", false);
    var doneCrit = countBy("critical", true), doneWarn = countBy("warning", true);
    var open = openCrit + openWarn, closed = doneCrit + doneWarn;

    var openBadge = $("[data-ac-open-badge]");   // [11/18 v7] 제목 옆 건수 배지는 v7에서 뺐다. 없으면 건너뜀
    if (openBadge) { openBadge.textContent = (document.body.classList.contains("ver-7") ? "조치 필요 " : "미확인 ") + open + "건"; }   // [11/11 v7] 용어 통일 — 조치 필요
    $("[data-ac-count-open]").textContent = open + "건";
    if (AC72) {   // [12/23 v7.2] 진행 중 / 조치 완료 건수 나눔
      var pg = ALERTS.filter(function (a) { return isDone(a) && stageOf(a).st !== "done"; }).length;
      var pc = $("[data-ac-count-prog]"); if (pc) { pc.textContent = pg + "건"; }
      closed -= pg;
    }
    $("[data-ac-count-done]").textContent = closed + "건";

    // 탭 옆 배지는 그 탭의 단계별 건수다.
    var bc = $("[data-ac-badge-crit]"), bw = $("[data-ac-badge-warn]");   // [11/23 v7] 탭 줄 배지는 v7에서 뺐다. 없으면 건너뜀
    if (bc) { bc.textContent = "위험 " + (DT() ? doneCrit : openCrit); }
    var hb = document.querySelector(".ac-head-badges"); if (hb) { hb.classList.toggle("is-done-tab", DT()); }   // [11/20 v7] 끝난 일 건수는 회색
    if (bw) { bw.textContent = "주의 " + (DT() ? doneWarn : openWarn); }

    // 등급 필터는 두 탭을 합친 전체 건수다.
    // [11/23 v7 디자이너] v7 은 지금 탭의 건수 — 관제 등급 칩처럼 "지금 보는 목록"의 수(탭 줄 배지를 대신한다)
    var tc = V7 ? countChip("critical") : openCrit + doneCrit;
    var tw = V7 ? countChip("warning") : openWarn + doneWarn;
    // [11/23 v7 8차] 숫자는 고정폭 두 자리 칸(.num) — 탭을 바꿔 자릿수가 달라져도(9 → 11) 칩 폭이 그대로라 옆 기간 · 미션 · 정렬이 흔들리지 않는다
    var fnum = function (sel, word, n) { var e = $(sel); if (V7) { e.innerHTML = word + ' <span class="num ac-f-num">' + n + "</span>"; } else { e.textContent = word + " " + n; } };
    fnum("[data-ac-f-all]", "전체", V7 ? tc + tw : ALERTS.length);
    fnum("[data-ac-f-crit]", "위험", tc);
    fnum("[data-ac-f-warn]", "주의", tw);

    // [오늘 조치 요약 만들기] 는 조치 완료 탭에만 선다 — 끝난 조치를 묶는 일이다.
    $("[data-ac-summary]").hidden = state.tab !== "done";
  }

  // [11/25 디자이너 v7] Delta 가 요약을 만드는 동안 — 판 위 끝 빛줄기가 오가고(.is-gen, 본문 자리엔 빈 줄), 다 만든 순간 한 번 지나가고 꺼짐(.is-done).
  // 길이는 공통 CSS 디자인 값(--ds-delta-gen, --ds-delta-beam-last). 움직임 줄이기면 빛 없이 짧게
  var genTimers = [];
  function msVar(name, dflt) { var v = parseFloat(getComputedStyle(document.body).getPropertyValue(name)); return isNaN(v) ? dflt : v; }
  function genHandover() {
    var h = $(".ac-handover", slot); if (!h) { return; }
    genTimers.forEach(clearTimeout); genTimers = [];
    if (genHandover.stop) { genHandover.stop(); }
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $(".ac-handover-head", h).insertAdjacentHTML("afterend", '<div class="ac-handover-skel" aria-hidden="true"><i style="width:62%"></i><i style="width:84%"></i><i style="width:71%"></i><i style="width:78%"></i></div>');
    var when = $(".ac-handover-when", h), old = when ? when.innerHTML : "";
    if (when) { when.textContent = "오늘 조치 " + HANDOVER_COUNT() + "건을 묶고 있어요"; }
    h.setAttribute("aria-busy", "true");
    h.classList.add("is-gen");
    // [11/25 디자이너] 만드는 동안 요약 버튼의 Delta 육각에 홀로그램(ds-v7.js APRISM_DELTA_HOLO, CSS .ds-holo) — 다 만든 빛줄기가 지나가면 꺼짐
    var holoStop = window.APRISM_DELTA_HOLO ? window.APRISM_DELTA_HOLO.start($("[data-ac-summary] > .i")) : function () {};
    genHandover.stop = holoStop;
    genTimers.push(setTimeout(function () {
      if (when) { when.innerHTML = old; }
      h.removeAttribute("aria-busy");
      h.classList.remove("is-gen"); h.classList.add("is-done", "is-new");
      genTimers.push(setTimeout(function () { h.classList.remove("is-done"); holoStop(); }, msVar("--ds-delta-beam-last", 1600) + 100));
    }, reduce ? 600 : msVar("--ds-delta-gen", 3400)));
  }
  function HANDOVER_COUNT() { var m = /(\d+)건/.exec(HANDOVER.items && HANDOVER.items[0] ? String(HANDOVER.items[0][1]) : ""); return m ? m[1] : "5"; }

  function renderHandover() {
    slot.innerHTML = '<section class="ac-handover">' +
      '<div class="ac-handover-head">' +
        // [11/02 v6] Delta 표식은 DELTA 조치 제안 판과 같은 Delta 로고(예전 판은 cpu)
        '<span class="ac-handover-mark">' + icon(V6 ? "--ic-delta" : "--ic-cpu", 16) +
          '<span class="t-label-2">DELTA 인수인계 요약</span></span>' +
        // [11/26 디자이너] v7 은 시간 범위와 "조치 n건 기준" 둘 다 뺌(판 머리는 DELTA 인수인계 요약만)
        (V7 ? "" : '<span class="ac-handover-when t-caption">' + ndHtml(HANDOVER.when) + '</span>') +
        '<span class="ac-head-spacer"></span>' +
        '<button type="button" class="btn btn-ghost is-xs" data-ac-handover-close>닫기</button>' +
      '</div>' +
      '<dl class="ac-handover-list">' +
        HANDOVER.items.map(function (it) {
          return '<div class="ac-handover-row">' +
            '<dt class="t-label-2">' + esc(it[0]) + '</dt>' +
            '<dd class="t-body-4">' + ndHtml(it[1]) + '</dd></div>';
        }).join("") +
      '</dl>' +
      // [11/26 디자이너] v7 은 [초안 수정] [보고서에 넣기] 뺌
      (V7 ? "" : '<div class="ac-handover-actions">' +
        '<button type="button" class="btn btn-secondary is-xs">초안 수정</button>' +
        '<button type="button" class="btn btn-primary is-xs">보고서에 넣기</button>' +
      '</div>') +
    '</section>';

    $("[data-ac-handover-close]", slot).addEventListener("click", function () {
      state.handover = false;
      slot.hidden = true;
    });
  }

  // ==================================================================
  // 조작 걸기
  // ==================================================================
  function wire() {
    $$("[data-ac-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        state.tab = tab.getAttribute("data-ac-tab");
        state.keep = null;
        $$("[data-ac-tab]").forEach(function (t) {
          t.setAttribute("aria-selected", t === tab ? "true" : "false");
        });
        refresh();
      });
    });

    // 등급 필터 — 전체는 나머지의 부모다. 전체를 켜면 나머지가 꺼지고,
    // 나머지를 켜면 전체가 꺼진다. 다 꺼지면 전체로 돌아온다.
    $$("[data-ac-sev]").forEach(function (box) {
      box.addEventListener("click", function () {
        var key = box.getAttribute("data-ac-sev");
        // [11/23 v7] 붙은 칩(aria-pressed) — 하나만 고른다(관제 조치 필요 알림과 같다)
        if (box.hasAttribute("aria-pressed")) {
          state.sev = { all: key === "all", critical: key === "critical", warning: key === "warning" };
          $$("[data-ac-sev]").forEach(function (b) { b.setAttribute("aria-pressed", b === box ? "true" : "false"); });
          setPicked(null);
          refresh();
          return;
        }
        if (key === "all") {
          state.sev = { all: true, critical: false, warning: false };
        } else {
          state.sev[key] = !state.sev[key];
          state.sev.all = !state.sev.critical && !state.sev.warning;
        }
        $$("[data-ac-sev]").forEach(function (b) {
          b.setAttribute("aria-checked", state.sev[b.getAttribute("data-ac-sev")] ? "true" : "false");
        });
        setPicked(null);
        refresh();
      });
    });

    /*
     * 줄에 손을 얹으면 오른쪽 칸이 먼저 바뀐다. 줄마다 거는 대신 목록에 한 번만 걸어
     * 다시 그려도 살아 있게 한다. 날짜 머리(data-id 가 없다) 위를 지날 때는 직전에
     * 보던 것을 그대로 둔다 — 지나가다 한 번 깜빡이는 쪽이 더 거슬린다.
     */
    list.addEventListener("mouseover", function (event) {
      var row = event.target.closest("[data-id]");
      if (row) { preview(row.getAttribute("data-id")); }
    });
    list.addEventListener("mouseleave", previewOff);

    $("[data-ac-prev]").addEventListener("click", function () { step(-1); });
    $("[data-ac-next]").addEventListener("click", function () { step(1); });

    $("[data-ac-summary]").addEventListener("click", function () {
      state.handover = true;
      renderHandover();
      slot.hidden = false;
      if (V7) { genHandover(); }
    });

    selects({
      "ac-f-mission": function (v) { state.mission = v; },
      "ac-f-period": function (v) { state.period = v; },
      "ac-f-sort": function (v) { state.sort = v; }
    });

    statusMenus();
    newRiskDemo();
  }

  /*
   * Select 드롭다운 — app-shell.css 의 .field-select 짜임을 그대로 쓴다.
   * screen.js 에도 같은 코드가 있지만 그 파일은 통합 관제 메인 전용이라 여기 작게 다시 뒀다.
   */
  function selects(handlers) {
    var all = $$("[data-select]");

    function closeAll(except) {
      all.forEach(function (sel) {
        if (sel === except) { return; }
        sel.removeAttribute("data-open");
        $("[data-select-trigger]", sel).setAttribute("aria-expanded", "false");
        $(".field-menu", sel).hidden = true;
      });
    }

    all.forEach(function (sel) {
      var trigger = $("[data-select-trigger]", sel);
      var menu = $(".field-menu", sel);
      var value = $("[data-select-value]", sel);
      var onPick = null;
      Object.keys(handlers).forEach(function (cls) {
        if (sel.classList.contains(cls)) { onPick = handlers[cls]; }
      });

      trigger.addEventListener("click", function (event) {
        event.stopPropagation();
        var open = sel.hasAttribute("data-open");
        // 자기 것까지 모두 닫는다. closeAll(sel) 로 자기를 빼면 열려 있던 것이 안 닫혀
        // 한 번 연 뒤에는 다시 눌러도 접히지 않는다.
        closeAll();
        if (open) { return; }
        sel.setAttribute("data-open", "");
        trigger.setAttribute("aria-expanded", "true");
        menu.hidden = false;
      });

      $$(".field-option", sel).forEach(function (opt) {
        opt.addEventListener("click", function () {
          value.textContent = opt.textContent;
          $$(".field-option", sel).forEach(function (o) { o.removeAttribute("aria-selected"); });
          opt.setAttribute("aria-selected", "true");
          closeAll();
          if (onPick) {
            onPick(opt.textContent);
            setPicked(null);
            refresh();
          }
        });
      });

      sel.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && sel.hasAttribute("data-open")) {
          closeAll();
          trigger.focus();
        }
      });
    });

    document.addEventListener("click", function () { closeAll(); });
  }

  /*
   * [11/23 디자이너 · 정의서 알림센터-01 Q3] 필터 밖 새 위험 안내 — 새 위험 알림이 지금 탭 · 필터에 가려지면 필터 줄 위에 안내 띠.
   *   [보기] → 조치 필요 탭 + 필터 해제(전체) + 그 줄 선택. 필터를 바꿔 보이게 되면 띠는 사라진다.
   *   시안: ?newrisk=1 이면 3초 뒤 새 위험 1건이 들어온다(실서비스는 서버가 밀어 줌)
   */
  var NEWRISK = [];
  function newRiskBar() {
    var open = $(".ac-open"); if (!open) { return; }
    // 한 번 목록에 보인(본) 알림은 안내에서 뺀다 — 조치 요청된 탭으로 옮겨 가도 다시 띄우지 않게
    NEWRISK = NEWRISK.filter(function (id) { return !visible().some(function (a) { return a.id === id; }); });
    var hidden = NEWRISK.filter(function (id) { return !visible().some(function (a) { return a.id === id; }) && ALERTS.some(function (a) { return a.id === id && !isDone(a); }); });
    var bar = $(".ac-newrisk");
    if (!hidden.length) { if (bar) { bar.remove(); } return; }
    if (!bar) {
      bar = document.createElement("div"); bar.className = "ac-newrisk"; bar.setAttribute("role", "status");
      var f = $(".ac-filter", open); open.insertBefore(bar, f || open.firstChild);
    }
    bar.innerHTML = icon("--ic-error", 16) + '<span class="t-label-2">새 위험 알림 ' + hidden.length + '건이 필터에 가려져 있어요</span>' +
      '<button type="button" class="btn btn-secondary is-xs" data-ac-newrisk>보기</button>';
    $("[data-ac-newrisk]", bar).onclick = function () {
      var id = hidden[0];
      var tab = $('[data-ac-tab="open"]'); if (state.tab !== "open" && tab) { tab.click(); }
      var all = $('[data-ac-sev="all"]'); if (all) { all.click(); }
      $$(".ac-f-mission .field-option, .ac-f-period .field-option").forEach(function (o, i, arr) { if (o === o.parentNode.firstElementChild && o.getAttribute("aria-selected") !== "true") { o.click(); } });
      setPicked(id); refresh();
    };
  }
  function newRiskDemo() {
    if (!V7 || !/[?&]newrisk=1/.test(location.search)) { return; }
    setTimeout(function () {
      var src = ALERTS.filter(function (a) { return a.sev === "critical" && !isDone(a); })[0]; if (!src) { return; }
      var t = nowDate(), hms = [t.getHours(), t.getMinutes(), t.getSeconds()].map(function (n) { return (n < 10 ? "0" : "") + n; }).join(":");
      var a = JSON.parse(JSON.stringify(src));
      a.id = "A-NEW"; a.time = hms; a.stamp = a.stamp.slice(0, 11) + hms; a.mission = (window.APRISM_MISSION ? APRISM_MISSION("m2") : "발전기실 설비 점검"); a.floor = "B3"; a.wp = "WP-11"; a.place = "배관 랙 통로"; a.robot = (window.APRISM_ROBOT ? APRISM_ROBOT("r05") : "Robot 05");
      ALERTS.push(a); NEWRISK.push(a.id); refresh();
    }, 3000);
  }

  /* Status Bar 의 Account · Signal 드롭다운 — app-shell.css 의 .status-menu 짜임이다. */
  function statusMenus() {
    var menus = $$("[data-status-menu]");

    function close(except) {
      menus.forEach(function (m) {
        if (m === except) { return; }
        $("[data-menu-trigger]", m).setAttribute("aria-expanded", "false");
        $(".dropdown-menu", m).hidden = true;
      });
    }

    menus.forEach(function (m) {
      var trigger = $("[data-menu-trigger]", m);
      var menu = $(".dropdown-menu", m);
      trigger.addEventListener("click", function (event) {
        event.stopPropagation();
        var open = trigger.getAttribute("aria-expanded") === "true";
        close(m);
        trigger.setAttribute("aria-expanded", open ? "false" : "true");
        menu.hidden = open;
      });
    });

    document.addEventListener("click", function () { close(); });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") { close(); }
    });
  }

  // ==================================================================
  wire();
  // [11/06] 관제 "오늘 확인된 알림" [전체보기]는 ?tab=done 으로 연다 — 조치 요청됨(완료) 탭부터.
  if (new URLSearchParams(location.search).get("tab") === "done") {
    state.tab = "done";
    $$("[data-ac-tab]").forEach(function (t) { t.setAttribute("aria-selected", t.getAttribute("data-ac-tab") === "done" ? "true" : "false"); });
  }
  renderHandover();
  bindProg();
  refresh();
})();
