(function() {
  "use strict";
  var ALERTS = [ {
    id: "A-1",
    slot: "CRITICAL.0",
    sev: "critical",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m1") : "정기 순회 점검",
    robot: 0,
    floor: "B4",
    wp: "WP-04",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl01") : "N₂ 배관 압력계",
    detect: "계기인식",
    label: "압력",
    value: "0.86 MPa",
    ch: "",
    time: "10:12:40",
    uv: [ 0.38, 0.34 ],
    monitor: {
      live: "ppe",
      where: (window.APRISM_AREA ? APRISM_AREA("a2") : "터빈 2 / Unit 03") + " · WP-04 " + (window.APRISM_PLACE ? APRISM_PLACE("pl01") : "N₂ 배관 압력계"),
      title: "지하발전소 터빈 2 NG 1건 발견",
      sum: "N₂ 배관 압력 0.86 MPa 로 정상 범위(0.60 ~ 0.80)를 넘었어요. 최근 3회 측정이 잇달아 올라 NG 로 판정했어요.",
      lead: "현장 점검부터 요청하세요.",
      fp: 8,
      fpLabel: "낮음",
      brief: [ "WP-04 압력계가 NG예요.", "현장 점검부터 요청하세요." ],
      acts: [ {
        t: "로봇 정지 · 현장 점검 요청",
        ai: true
      }, {
        t: "현장 무전 연락 · 작업 중지 요청",
        ai: true
      }, {
        t: "재측정 후 판단"
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl01") : "N₂ 압력계",
      phen: "기준 초과",
      mname: "압력",
      val: "0.86",
      std: "0.80",
      next: "현장 점검부터 요청하세요.",
      btn: "현장 점검 요청",
      trend: "최근 3회 측정 계속 오름",
      hist: [ "0.77", "0.79", "0.86" ],
      cause: [ "감압 밸브 설정 이상", "하류 밸브 닫힘", "주변 온도 상승" ],
      fixFirst: "감압 밸브 설정부터 보는 게 가장 빨라요.",
      fix: [ "감압 밸브 설정값 확인(기준 0.80)", "하류 밸브 열림 확인", "계속 오르면 공급 밸브 잠금" ]
    },
    center: {
      img: "safety/gauge_crit.jpg",
      why: [ "압력 0.86 MPa · 정상 범위 0.60 ~ 0.80 초과", "최근 3회 측정 0.77 → 0.79 → 0.86 으로 계속 오름", "감압 밸브 설정 이상 가능성이 가장 높음" ]
    }
  }, {
    id: "A-4",
    slot: "WARNINGS.0",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m1") : "정기 순회 점검",
    robot: 0,
    floor: "B4",
    wp: "WP-03",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl03") : "냉각수 배관 밸브",
    detect: "누출감지",
    label: "누출 의심도",
    value: "62%",
    ch: "",
    time: "10:11:19",
    uv: [ 0.3, 0.52 ],
    monitor: {
      live: "discharge",
      where: "APRO 4F · WP-03 " + (window.APRISM_PLACE ? APRISM_PLACE("pl03") : "냉각수 배관 밸브"),
      title: "누출감지 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl03") : "냉각수 배관 밸브"),
      sum: "밸브 이음부에서 누출 의심도 62% 로 기준 55% 를 넘었어요. 연속 2프레임에서 나왔어요.",
      lead: "구역 출입을 통제하고 설비팀에 밸브 확인을 요청하세요.",
      fp: 15,
      fpLabel: "낮음",
      acts: [ {
        t: "구역 출입 통제",
        ai: true
      }, {
        t: "설비팀 밸브 확인 요청",
        ai: true
      }, {
        t: "현장 확인"
      } ],
      eq: "냉각수 밸브",
      phen: "누출",
      btn: "구역 출입 통제"
    },
    center: {
      img: "alert/wp03-leak.webp",
      why: [ "누출 의심도 62% · 기준 55% 초과", "밸브 이음부 같은 자리에서 연속 2프레임 검출", "같은 냉각수 계통 WP-05 펌프 온도도 기준을 넘음" ]
    }
  }, {
    id: "A-9",
    slot: "WARNINGS.1",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m2") : "발전기실 설비 점검",
    robot: 4,
    floor: "B3",
    wp: "WP-06",
    place: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl04") : "수배전반",
    detect: "부분방전",
    label: "부분방전 점수",
    value: "9.41",
    ch: "",
    time: "09:36:42",
    uv: [ 0.62, 0.22 ],
    monitor: {
      live: "discharge",
      where: (window.APRISM_ROBOT ? APRISM_ROBOT("r05") : "Robot 05") + (" · WP-06 " + (window.APRISM_PLACE_S ? APRISM_PLACE_S("pl04") : "수배전반")),
      title: "부분방전 · 이상 점수 9.41",
      sum: "이상 점수 9.41 로 임계 9.23 을 넘었어요. PRPD 패턴이 코로나 방전 유형과 일치해요.",
      lead: "재진단을 예약해 PRPD 패턴을 다시 확인하세요.",
      fp: 22,
      fpLabel: "보통",
      acts: [ {
        t: "재진단 예약",
        ai: true
      }, {
        t: "현장 점검 요청"
      }, {
        t: "추이 관찰"
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl04") : "수배전반",
      phen: "부분방전",
      btn: "재진단 예약"
    },
    center: {
      img: "alert/wp06-pd-941.webp",
      why: [ "이상 점수 9.41 · 주의 기준 8.60 초과", "PRPD 패턴이 코로나 방전 유형과 일치", "같은 발전기 계통 WP-02 베어링 과열과 함께 나타날 수 있음" ]
    }
  }, {
    id: "A-10",
    slot: "WARNINGS.2",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m2") : "발전기실 설비 점검",
    robot: 4,
    floor: "B3",
    wp: "WP-12",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2",
    detect: "이상음향",
    label: "이상음향 점수",
    value: "21.6",
    ch: "",
    time: "09:56:05",
    uv: [ 0.64, 0.46 ],
    monitor: {
      live: "discharge",
      where: (window.APRISM_ROBOT ? APRISM_ROBOT("r05") : "Robot 05") + (" · WP-12 " + (window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2")),
      title: "이상음향 · 이상 점수 21.6",
      sum: "이상 점수 21.6 으로 기준 19.0 을 넘었어요. 저주파 대역 에너지가 늘어 베어링 마모 패턴과 비슷해요.",
      lead: "진동 정밀 측정을 요청하세요.",
      fp: 18,
      fpLabel: "낮음",
      acts: [ {
        t: "진동 정밀 측정 요청",
        ai: true
      }, {
        t: "설비 정지 검토 요청"
      }, {
        t: "추이 관찰"
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl02") : "냉각 펌프",
      phen: "이상음",
      btn: "진동 정밀 측정 요청"
    },
    center: {
      img: "alert/wp12-sound-216.webp",
      why: [ "이상 점수 21.6 · 기준 19.0 초과", "저주파 대역 에너지가 늘어 베어링 마모 패턴과 비슷함", "위험 기준 22.8 에 가까움" ]
    }
  }, {
    id: "A-8",
    slot: "WARNINGS.3",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m2") : "발전기실 설비 점검",
    robot: 4,
    floor: "B3",
    wp: "WP-02",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl07") : "발전기 베어링",
    detect: "온도감지",
    label: "최고 온도",
    value: "68.4 ℃",
    ch: "",
    time: "09:20:14",
    uv: [ 0.56, 0.24 ],
    monitor: {
      live: "ppe",
      where: (window.APRISM_ROBOT ? APRISM_ROBOT("r05") : "Robot 05") + (" · WP-02 " + (window.APRISM_PLACE ? APRISM_PLACE("pl07") : "발전기 베어링")),
      title: "과열 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl07") : "발전기 베어링") + " 68.4℃",
      sum: "베어링 표면 온도 68.4℃ 로 주의 기준 65℃ 를 넘었어요. 주변 온도보다 31℃ 높아요.",
      lead: "윤활 상태 점검을 요청하세요.",
      fp: 25,
      fpLabel: "보통",
      acts: [ {
        t: "윤활 상태 점검 요청",
        ai: true
      }, {
        t: "열화상 재촬영"
      }, {
        t: "추이 관찰"
      } ],
      eq: window.APRISM_PLACE ? APRISM_PLACE("pl07") : "발전기 베어링",
      phen: "과열",
      btn: "윤활 상태 점검 요청"
    },
    center: {
      img: "alert/wp02-temp-684-ir.png",
      why: [ "표면 온도 68.4 ℃ · 주의 기준 65 ℃ 초과", "주변 온도보다 31 ℃ 높음", "어제 09:00 에도 주의(66.1 ℃) — 부하 감소 뒤에도 다시 오름" ]
    }
  }, {
    id: "A-11",
    slot: "WARNINGS.4",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m2") : "발전기실 설비 점검",
    robot: 4,
    floor: "B4",
    wp: "WP-13",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl08") : "공기 압축기 C-1",
    detect: "계기인식",
    label: "압력",
    value: "7.9 bar",
    ch: "",
    time: "10:01:12",
    uv: [ 0.5, 0.74 ],
    monitor: {
      live: "discharge",
      where: (window.APRISM_ROBOT ? APRISM_ROBOT("r05") : "Robot 05") + (" · WP-13 " + (window.APRISM_PLACE ? APRISM_PLACE("pl08") : "공기 압축기 C-1")),
      title: "압력 편차 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl08") : "공기 압축기 C-1"),
      sum: "토출 압력 7.9 bar 로 정상 범위(8.2~8.8) 아래예요. 흡입 필터가 막혔을 가능성이 있어요.",
      lead: "흡입 필터 점검을 요청하세요.",
      fp: 30,
      fpLabel: "보통",
      acts: [ {
        t: "필터 점검 요청",
        ai: true
      }, {
        t: "재측정 예약"
      }, {
        t: "추이 관찰"
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl08") : "공기 압축기",
      phen: "압력 낮음",
      btn: "필터 점검 요청"
    },
    center: {
      img: "alert/wp13-gauge-comp.webp",
      why: [ "토출 압력 7.9 bar · 정상 범위 8.2 ~ 8.8 아래", "흡입 필터가 막혔을 가능성이 있음", "같은 압축기에서 오늘 다른 이상은 없음" ]
    }
  }, {
    id: "A-5",
    slot: "R01_MORE.0",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m1") : "정기 순회 점검",
    robot: 0,
    floor: "B4",
    wp: "WP-05",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2",
    detect: "이상음향",
    label: "이상음향 점수",
    value: "20.4",
    ch: "",
    time: "10:13:52",
    uv: [ 0.24, 0.66 ],
    monitor: {
      live: "discharge",
      where: "APRO 4F · WP-05 " + (window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2"),
      title: "이상음향 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2"),
      sum: "이상 점수 20.4 로 기준 19.0 을 넘었어요. 저주파 대역 에너지가 늘어 베어링 마모 패턴과 비슷해요.",
      lead: "진동 정밀 측정을 요청하세요.",
      fp: 20,
      fpLabel: "낮음",
      acts: [ {
        t: "진동 정밀 측정 요청",
        ai: true
      }, {
        t: "설비 정지 검토 요청"
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl02") : "냉각 펌프",
      phen: "이상음",
      btn: "진동 정밀 측정 요청"
    },
    center: {
      img: "alert/wp05-sound.webp",
      why: [ "이상 점수 20.4 · 기준 19.0 초과", "저주파 대역 에너지가 늘어 베어링 마모 패턴과 비슷함", "같은 펌프 P-2 하우징 온도도 기준 초과(48.6 ℃)" ]
    }
  }, {
    id: "A-6",
    slot: "R01_MORE.1",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m1") : "정기 순회 점검",
    robot: 0,
    floor: "B4",
    wp: "WP-05",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2",
    detect: "온도감지",
    label: "최고 온도",
    value: "48.6 ℃",
    ch: "",
    time: "10:14:10",
    uv: [ 0.24, 0.66 ],
    monitor: {
      live: "discharge",
      where: "APRO 4F · WP-05 " + (window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2"),
      title: "온도감지 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl02") : "냉각 펌프 P-2") + " 48.6℃",
      sum: (window.APRISM_PLACE ? APRISM_PLACE("pl13") : "펌프 하우징") + " 최고 48.6℃ 로 기준 40℃ 를 넘었어요. 평소 36.2℃ 보다 12.4℃ 높아요.",
      lead: "부하를 줄이고 점검을 요청하세요.",
      fp: 18,
      fpLabel: "낮음",
      acts: [ {
        t: "부하 감소 요청",
        ai: true
      }, {
        t: "설비 점검 요청",
        ai: true
      }, {
        t: "현장 확인"
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl02") : "냉각 펌프",
      phen: "과열",
      btn: "부하 감소 요청"
    },
    center: {
      img: "alert/wp05-temp-486.webp",
      why: [ "최고 48.6 ℃ · 기준 40 ℃ 초과", "평소 36.2 ℃ 보다 12.4 ℃ 높음", "같은 펌프 P-2 에서 이상음향이 함께 검출됨" ]
    }
  }, {
    id: "A-7",
    slot: "R01_MORE.2",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m1") : "정기 순회 점검",
    robot: 0,
    floor: "B4",
    wp: "WP-06",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl04") : "수배전반 MCC-1",
    detect: "부분방전",
    label: "부분방전 점수",
    value: "9.05",
    ch: "CH1",
    time: "10:15:31",
    uv: [ 0.3, 0.78 ],
    monitor: {
      live: "discharge",
      where: "APRO 4F · WP-06 " + (window.APRISM_PLACE ? APRISM_PLACE("pl04") : "수배전반 MCC-1"),
      title: "부분방전 · CH1 이상 점수 9.05",
      sum: "CH1 이상 점수 9.05 로 기준 8.60 을 넘었어요. CH2 · CH3 은 정상 범위예요.",
      lead: "절연 진단을 요청하세요.",
      fp: 22,
      fpLabel: "보통",
      acts: [ {
        t: "절연 진단 요청",
        ai: true
      }, {
        t: "감시 강화",
        ai: true
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl04") : "수배전반",
      phen: "부분방전",
      btn: "절연 진단 요청"
    },
    center: {
      img: "alert/wp06-pd-905.webp",
      why: [ "CH1 이상 점수 9.05 · 기준 8.60 초과", "CH2 · CH3 은 정상 범위", "WP-05 펌프 전원 계통 — 모터 발열로 이어질 수 있음" ]
    }
  }, {
    id: "A-2",
    slot: "R01_MORE.3",
    sev: "critical",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m1") : "정기 순회 점검",
    robot: 0,
    floor: "B4",
    wp: "WP-07",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl05") : "고소 작업 발판",
    detect: "안전감지",
    label: "안전모 미착용",
    value: "1명",
    ch: "",
    time: "10:16:48",
    uv: [ 0.4, 0.62 ],
    monitor: {
      live: "ppe",
      where: "APRO 4F · WP-07 " + (window.APRISM_PLACE ? APRISM_PLACE("pl05") : "고소 작업 발판"),
      title: "안전감지 · 안전모 미착용 1명",
      sum: (window.APRISM_PLACE ? APRISM_PLACE("pl05") : "고소 작업 발판") + "에서 안전모를 쓰지 않은 작업자 1명이 신뢰도 0.91 로 검출됐어요.",
      lead: "작업자에게 즉시 착용을 안내하세요.",
      fp: 6,
      fpLabel: "낮음",
      brief: [ "WP-07 작업자가 안전모 미착용이에요.", "즉시 착용부터 안내하세요." ],
      acts: [ {
        t: "작업자 즉시 착용 안내",
        ai: true
      }, {
        t: "고소 작업 일시 중지",
        ai: true
      }, {
        t: "안전관리팀 전달"
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl05") : "작업 발판",
      phen: "안전모 미착용",
      mname: "미착용",
      val: "1명",
      std: "0명",
      next: "즉시 착용부터 안내하세요.",
      btn: "작업자 착용 안내",
      trend: "연속 2프레임에서 검출",
      cause: [ "고소 작업 중 안전모 벗음", "착용 안내 누락" ],
      fixFirst: "작업자 위치부터 확인하는 게 가장 빨라요.",
      fix: [ "작업자 위치 확인", "안전모 착용 안내", "착용 확인 뒤 작업 재개" ]
    },
    center: {
      img: "alert/wp07-helmet.webp",
      why: [ (window.APRISM_PLACE ? APRISM_PLACE("pl05") : "고소 작업 발판") + "에서 안전모 미착용 1명 · 신뢰도 0.91", "연속 2프레임에서 검출", "고소 작업 중 — 착용 확인 전까지 작업을 멈추는 편이 안전함" ]
    }
  }, {
    id: "A-3",
    slot: "ROUTE_ALERTS.0",
    sev: "critical",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m3") : "전기실 열화상 점검",
    robot: 10,
    floor: "B3",
    wp: "WP-02",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl06") : "HEPA Filter 차압계",
    detect: "계기인식",
    label: "차압",
    value: "312 Pa",
    ch: "",
    time: "09:44:18",
    uv: [ 0.6, 0.5 ],
    monitor: {
      live: "ppe",
      where: (window.APRISM_ROBOT ? APRISM_ROBOT("r11") : "Robot 11") + (" · WP-02 " + (window.APRISM_PLACE ? APRISM_PLACE("pl06") : "HEPA Filter 차압계")),
      title: "차압 NG · " + (window.APRISM_PLACE ? APRISM_PLACE("pl06") : "HEPA Filter 차압계"),
      sum: "차압 312 Pa 로 교체 기준 250 Pa 를 넘었어요. 최근 3회 측정이 잇달아 올라 NG 로 판정했어요.",
      lead: "필터 교체와 현장 점검을 요청하세요.",
      fp: 9,
      fpLabel: "낮음",
      brief: [ "WP-02 차압계가 NG예요.", "필터 교체부터 요청하세요." ],
      acts: [ {
        t: "필터 교체 요청",
        ai: true
      }, {
        t: "현장 점검 요청",
        ai: true
      }, {
        t: "재측정 후 판단"
      } ],
      eq: "HEPA 차압계",
      phen: "기준 초과",
      mname: "차압",
      val: "312 Pa",
      std: "250 Pa",
      next: "필터 교체부터 요청하세요.",
      btn: "필터 교체 요청",
      trend: "최근 3회 측정 계속 오름",
      hist: [ "268 Pa", "291 Pa", "312 Pa" ],
      cause: [ "필터 막힘", "흡입구 이물질", "팬 풍량 설정 변경" ],
      fixFirst: "필터 오염 상태부터 보는 게 가장 빨라요.",
      fix: [ "필터 오염 상태 확인", "흡입구 이물질 제거", "기준을 넘으면 필터 교체" ]
    },
    center: {
      img: "alert/wp02-gauge-hepa.webp",
      why: [ "차압 312 Pa · 교체 기준 250 Pa 초과", "최근 3회 측정 268 → 291 → 312 Pa 로 계속 오름", "필터 막힘 가능성이 가장 높음" ]
    }
  }, {
    id: "A-12",
    slot: "ROUTE_ALERTS.1",
    sev: "warning",
    mission: window.APRISM_MISSION ? APRISM_MISSION("m3") : "전기실 열화상 점검",
    robot: 10,
    floor: "B3",
    wp: "WP-04",
    place: window.APRISM_PLACE ? APRISM_PLACE("pl01") : "N₂ 배관 압력계",
    detect: "계기인식",
    label: "압력",
    value: "0.62 MPa",
    ch: "",
    time: "10:15:52",
    uv: [ 0.7, 0.64 ],
    monitor: {
      live: "discharge",
      where: (window.APRISM_ROBOT ? APRISM_ROBOT("r11") : "Robot 11") + (" · WP-04 " + (window.APRISM_PLACE ? APRISM_PLACE("pl01") : "N₂ 배관 압력계")),
      title: "압력 편차 · " + (window.APRISM_PLACE ? APRISM_PLACE("pl01") : "N₂ 배관 압력계"),
      sum: "압력 0.62 MPa 로 정상 범위(0.65~0.75) 아래예요. 최근 2회 측정에서 조금씩 내려가고 있어요.",
      lead: "배관 연결부 누설 점검을 요청하세요.",
      fp: 20,
      fpLabel: "낮음",
      acts: [ {
        t: "누설 점검 요청",
        ai: true
      }, {
        t: "다음 순회 재측정"
      }, {
        t: "추이 관찰"
      } ],
      eq: window.APRISM_PLACE_S ? APRISM_PLACE_S("pl01") : "N₂ 압력계",
      phen: "압력 낮음",
      btn: "누설 점검 요청"
    },
    center: {
      img: "alert/wp04-gauge-n2.webp",
      why: [ "압력 0.62 MPa · 정상 범위 0.65 ~ 0.75 아래", "최근 2회 측정에서 조금씩 내려감", "배관 연결부 누설 가능성" ]
    }
  } ];
  var DAY = "2026-11-02 ";
  function copy(o) {
    return JSON.parse(JSON.stringify(o));
  }
  function robotName(i) {
    return window.APRISM_ROBOT_AT ? APRISM_ROBOT_AT(i + 1) : "Robot " + (i < 9 ? "0" : "") + (i + 1);
  }
  function robotLabel(x) {
    return window.APRISM_ROBOT_LABEL ? window.APRISM_ROBOT_LABEL(x) : typeof x === "number" ? robotName(x) : String(x || "");
  }
  function label6(a) {
    return a.label === a.detect + " 점수" ? "이상 점수" : a.label;
  }
  function text(a) {
    return a.label + " " + a.value;
  }
  function monitorObj(a) {
    var o = {
      sev: a.sev,
      robot: a.robot,
      floor: a.floor,
      wp: a.wp
    }, m = copy(a.monitor);
    Object.keys(m).forEach(function(k) {
      if (k === "title") {
        o.time = a.time;
        o.title = m.title;
        o.detect = a.detect;
      } else {
        o[k] = m[k];
      }
    });
    return o;
  }
  function forMonitor(routeRules) {
    var s = {
      CRITICAL: null,
      WARNINGS: [],
      R01_MORE: [],
      ROUTE_ALERTS: []
    };
    ALERTS.forEach(function(a) {
      var p = a.slot.split("."), o = monitorObj(a);
      if (p[0] === "CRITICAL") {
        s.CRITICAL = o;
      } else {
        s[p[0]][+p[1]] = o;
      }
    });
    if (!routeRules) {
      s.ROUTE_ALERTS = [];
    }
    return s;
  }
  function centerObj(a) {
    var c = a.center, m = a.monitor;
    var acts = c.acts || (m.acts || []).map(function(x) {
      return x.ai ? {
        t: x.t,
        delta: true
      } : {
        t: x.t
      };
    });
    var o = {
      id: a.id,
      sev: a.sev,
      day: c.day || "today",
      time: a.time,
      stamp: c.stamp || DAY + a.time,
      title: c.title || a.detect + " · " + label6(a) + " " + a.value,
      res: [ label6(a), a.value ],
      floor: a.floor,
      wp: a.wp,
      place: a.place,
      mission: a.mission,
      detect: a.detect,
      robot: robotName(a.robot),
      img: c.img,
      why: copy(c.why),
      lead: c.lead !== undefined ? c.lead : m.lead,
      fp: c.fp !== undefined ? c.fp : m.fp,
      fpLabel: c.fpLabel !== undefined ? c.fpLabel : m.fpLabel,
      acts: copy(acts)
    };
    if (a.ch) {
      o.ch = a.ch;
    }
    return o;
  }
  function buildingObj(a) {
    return {
      id: a.id,
      sev: a.sev,
      robot: a.robot + 1,
      floor: a.floor,
      where: a.monitor.where,
      time: a.time,
      title: a.monitor.title,
      uv: a.uv.slice()
    };
  }
  function safetyCell(a) {
    return [ a.sev === "critical" ? "crit" : "warn", text(a), a.wp + " " + a.place, a.time.slice(0, 5) ];
  }
  function of(title) {
    var t = String(title || "");
    for (var i = 0; i < ALERTS.length; i++) {
      var a = ALERTS[i];
      if (a.monitor.title === t || centerObj(a).title === t) {
        return [ a.detect, label6(a), a.value, a.ch ];
      }
    }
    return null;
  }
  (function() {
    var FK = "aprism-flow", q = null, cur = null;
    try {
      q = /[?&]flow=([ab])(?:&|$)/.exec(location.search) || (window.top !== window ? /[?&]flow=([ab])(?:&|$)/.exec(window.top.location.search) : null);
    } catch (e) {
      q = null;
    }
    try {
      cur = sessionStorage.getItem(FK);
    } catch (e) {
      cur = null;
    }
    if (q) {
      cur = q[1];
      try {
        sessionStorage.setItem(FK, cur);
      } catch (e) {}
    }
    var P72 = /(-v7-2[^\/]*|\/(?:mission-setup|mission-precheck|building|main|control|alert-center)-v8|\/safety-v6-2)\.html$/;
    var on72 = P72.test(location.pathname);
    try {
      on72 = on72 || window.top !== window && P72.test(window.top.location.pathname);
    } catch (e) {}
    window.APRISM_FLOW = on72 ? "a" : cur === "b" ? "b" : "a";
    window.APRISM_REQ72 = on72;
  })();
  var KEY = "aprism-v7-requested" + (window.APRISM_REQ72 ? "-72" : window.APRISM_FLOW === "b" ? "-b" : "");
  function seed72() {
    var NMx = function(id, d) {
      return window.APRISM_NAME ? APRISM_NAME(id) : d;
    }, me = NMx("op1", "홍길동");
    return {
      "A-5": {
        t: "10:15:10",
        how: [ "진동 정밀 측정 요청" ],
        memo: "",
        who: me,
        to: "설비팀 " + NMx("fe1", "김현우"),
        st: "work",
        t2: "10:17",
        src: "seed",
        contacts: [ {
          l: "진동 정밀 측정 요청",
          to: "설비팀, 내선 2310",
          mode: "phone",
          st: "done",
          t: "10:16",
          by: NMx("fe1", "김현우") + " 설비팀"
        } ],
        log: [ [ "10:15", "조치 요청, 연락 1곳" ], [ "10:16", "진동 정밀 측정 요청 전달함, " + NMx("fe1", "김현우") + " 설비팀" ], [ "10:17", "연락 끝, 현장 조치 중" ] ]
      },
      "A-6": {
        t: "10:14:40",
        how: [ "부하 감소 요청" ],
        memo: "",
        who: me,
        to: "설비팀 " + NMx("fe2", "박지훈"),
        st: "done",
        t2: "10:16",
        t3: "10:18",
        res: "수리함",
        src: "seed",
        contacts: [ {
          l: "부하 감소 요청",
          to: "운전원, 내선 2201",
          mode: "phone",
          st: "done",
          t: "10:15",
          by: NMx("wk1", "운전원") + " 운전원"
        } ],
        log: [ [ "10:14", "조치 요청, 연락 1곳" ], [ "10:15", "부하 감소 요청 전달함, " + NMx("wk1", "운전원") + " 운전원" ], [ "10:16", "연락 끝, 현장 조치 중" ], [ "10:18", "조치 완료 확인, 수리함" ] ]
      }
    };
  }
  function today() {
    var d = new Date;
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function loadReq() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      return s && s.day === today() && s.items ? s.items : window.APRISM_REQ72 ? seed72() : {};
    } catch (e) {
      return {};
    }
  }
  function saveReq(items) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        day: today(),
        items: items
      }));
    } catch (e) {}
  }
  function fire() {
    document.dispatchEvent(new CustomEvent("aprism:requested"));
  }
  window.addEventListener("storage", function(e) {
    if (e.key === KEY || e.key === null) {
      fire();
    }
  });
  window.addEventListener("pageshow", function(e) {
    if (e.persisted) {
      fire();
    }
  });
  var TO = {
    "계기인식": [ "설비팀", window.APRISM_NAME ? APRISM_NAME("fe1") : "김현우" ],
    "누출감지": [ "설비팀", window.APRISM_NAME ? APRISM_NAME("fe1") : "김현우" ],
    "온도감지": [ "설비팀", window.APRISM_NAME ? APRISM_NAME("fe2") : "박지훈" ],
    "이상음향": [ "설비팀", window.APRISM_NAME ? APRISM_NAME("fe2") : "박지훈" ],
    "부분방전": [ "전기팀", window.APRISM_NAME ? APRISM_NAME("el1") : "이도윤" ],
    "안전감지": [ "안전관리팀", window.APRISM_NAME ? APRISM_NAME("sa1") : "최서연" ]
  };
  function toOf(o) {
    var t = o && TO[o.detect] || [ "현장팀", "담당자" ];
    return {
      team: t[0],
      who: t[1],
      text: t[0] + " " + t[1]
    };
  }
  var req = {
    to: toOf,
    all: loadReq,
    set: function(id, r) {
      if (!id) {
        return;
      }
      var s = loadReq();
      s[id] = r;
      saveReq(s);
      fire();
    },
    clear: function(id) {
      var s = loadReq();
      if (id && s[id]) {
        delete s[id];
        saveReq(s);
        fire();
      }
    },
    reset: function() {
      saveReq({});
      fire();
    },
    idOf: function(o) {
      if (!o) {
        return null;
      }
      for (var i = 0; i < ALERTS.length; i++) {
        var a = ALERTS[i];
        if (a.robot === o.robot && a.wp === o.wp && a.detect === o.detect) {
          return a.id;
        }
      }
      return null;
    },
    find: function(mission, detect, wp) {
      for (var i = 0; i < ALERTS.length; i++) {
        var a = ALERTS[i];
        if (a.mission === mission && a.detect === detect && a.wp === wp) {
          return a.id;
        }
      }
      return null;
    }
  };
  var SUG = {
    "안전감지": [ "작업자에게 즉시 착용을 안내하고 고소 작업을 멈추세요.", [ [ "작업자 즉시 착용 안내", 1, "현장 작업자, 무전 2채널" ], [ "고소 작업 일시 중지", 0, "작업 감독자, 내선 2214" ], [ "안전관리팀 전달", 0, "안전관리팀, 업무 메신저" ] ] ],
    "누출감지": [ "구역 출입을 통제하고 설비팀에 밸브 확인을 요청하세요.", [ [ "구역 출입 통제", 1, "현장 작업자, 무전 2채널" ], [ "설비팀 밸브 확인 요청", 0, "설비팀, 내선 2310" ], [ "현장 확인", 0, "순회 근무자, 무전 1채널" ] ] ],
    "온도감지": [ "부하를 줄이고 점검을 요청하세요.", [ [ "부하 감소 요청", 1, "운전원, 내선 2201" ], [ "설비 점검 요청", 0, "설비팀, 내선 2310" ], [ "현장 확인", 0, "순회 근무자, 무전 1채널" ] ] ],
    "계기인식": [ "계측팀에 계기 교정을 요청하세요.", [ [ "계기 교정 요청", 1, "계측팀, 내선 2420" ], [ "운전원 수동 판독 요청", 0, "운전원, 내선 2201" ] ] ],
    "이상음향": [ "진동 정밀 측정을 요청하세요.", [ [ "진동 정밀 측정 요청", 1, "설비팀, 내선 2310" ], [ "설비 정지 검토 요청", 0, "운전원, 내선 2201" ] ] ],
    "부분방전": [ "절연 진단을 요청하고 전기팀에 알리세요.", [ [ "절연 진단 요청", 1, "전기팀, 내선 2405" ], [ "감시 강화", 0, "전기팀, 업무 메신저" ] ] ]
  };
  var SUG0 = {
    "계기인식": [ "현장 점검을 요청하세요.", [ [ "로봇 정지, 현장 점검 요청", 1, "설비팀, 내선 2310" ], [ "현장 무전 연락, 작업 중지 요청", 0, "현장 작업자, 무전 2채널" ], [ "재측정 후 판단", 0, "순회 근무자, 무전 1채널" ] ] ]
  };
  function sugOf(mission, detect) {
    return mission === (window.APRISM_MISSION ? APRISM_MISSION("m1") : "정기 순회 점검") && SUG0[detect] || SUG[detect] || null;
  }
  ALERTS.forEach(function(a) {
    var s = sugOf(a.mission, a.detect);
    if (!s || !a.monitor) {
      return;
    }
    a.monitor.lead = s[0];
    a.monitor.acts = s[1].map(function(r) {
      return r[1] ? {
        t: r[0],
        ai: true,
        to: r[2]
      } : {
        t: r[0],
        to: r[2]
      };
    });
  });
  var IMG7 = {
    "온도감지": "detect-v7/temp.webp",
    "이상음향": "detect-v7/sound.webp",
    "계기인식": "detect-v7/gauge.webp",
    "누출감지": "detect-v7/leak.webp"
  };
  function img7(detect) {
    return IMG7[detect] || null;
  }
  function doneBase() {
    if (window.APRISM_REQ72) {
      return [];
    }
    var to = "설비팀 " + (window.APRISM_NAME ? APRISM_NAME("fe2") : "박지훈"), me = window.APRISM_NAME ? APRISM_NAME("op1") : "홍길동", m1 = window.APRISM_MISSION ? APRISM_MISSION("m1") : "정기 순회 점검";
    var fb = window.APRISM_FLOW === "b" && document.body && document.body.classList.contains("ver-7-1");
    return [ {
      time: "10:08:30",
      title: "이상음향 점수 19.6",
      wp: "WP-02",
      how: "현장 점검 요청",
      who: me,
      st: fb ? "done" : "work",
      to: to,
      mission: m1
    }, fb ? {
      time: "10:05:12",
      title: "최고 온도 44.2 ℃",
      wp: "WP-01",
      how: "다음 순회 재측정",
      who: me,
      st: "done",
      to: to,
      mission: m1
    } : {
      time: "10:05:12",
      title: "최고 온도 44.2 ℃",
      wp: "WP-01",
      how: "다음 순회 재측정",
      who: me,
      st: "done",
      to: to,
      mission: m1,
      res: "정상"
    } ];
  }
  window.APRISM_ALERTS7 = {
    doneBase: doneBase,
    okv: {
      '안전감지': '0명',
      '누출감지': '9%',
      '온도감지': '31.0',
      '계기인식': '0.70',
      '이상음향': '7.9',
      '부분방전': '6.4'
    },
    oku: {
      '온도감지': ' ℃',
      '계기인식': ' MPa'
    },
    robotLabel: robotLabel,
    list: ALERTS,
    img: img7,
    sug: sugOf,
    req: req,
    text: text,
    of: of,
    forMonitor: forMonitor,
    forCenter: function() {
      return ALERTS.map(centerObj);
    },
    forBuilding: function() {
      return ALERTS.map(buildingObj);
    },
    forDelta: function() {
      return ALERTS.map(function(a) {
        var o = monitorObj(a);
        o.id = a.id;
        o.mission = a.mission;
        return o;
      });
    },
    forSafety: function() {
      return ALERTS.map(function(a) {
        return {
          mission: a.mission,
          detect: a.detect,
          label: a.label,
          value: a.value,
          cell: safetyCell(a)
        };
      });
    }
  };
})();
