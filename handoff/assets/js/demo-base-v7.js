(function() {
  "use strict";
  var B = {
    me: "op1",
    people: {
      op1: {
        name: "홍길동",
        team: "관제"
      },
      op2: {
        name: "김현대",
        team: "관제"
      },
      op3: {
        name: "이수진",
        team: "관제"
      },
      fe1: {
        name: "김현우",
        team: "설비팀"
      },
      fe2: {
        name: "박지훈",
        team: "설비팀"
      },
      el1: {
        name: "이도윤",
        team: "전기팀"
      },
      sa1: {
        name: "최서연",
        team: "안전관리팀"
      },
      sv1: {
        name: "정민호",
        team: "작업 감독자"
      },
      sv2: {
        name: "한지수",
        team: "작업 감독자"
      },
      wk1: {
        name: "오승현",
        team: "운전원"
      },
      wk2: {
        name: "강유진",
        team: "운전원"
      },
      ms1: {
        name: "윤태호",
        team: "계측팀"
      },
      ms2: {
        name: "서하늘",
        team: "계측팀"
      },
      el2: {
        name: "문가영",
        team: "전기팀"
      }
    },
    robots: {
      r00: "Robot 00",
      r01: "Robot 01",
      r02: "Robot 02",
      r03: "Robot 03",
      r04: "Robot 04",
      r05: "Robot 05",
      r06: "Robot 06",
      r07: "Robot 07",
      r08: "Robot 08",
      r09: "Robot 09",
      r10: "Robot 10",
      r11: "Robot 11",
      r12: "Robot 12"
    },
    places: {
      pl01: {
        name: "N₂ 배관 압력계",
        short: "N₂ 압력계"
      },
      pl02: {
        name: "냉각 펌프 P-2",
        short: "냉각 펌프"
      },
      pl03: {
        name: "냉각수 배관 밸브"
      },
      pl04: {
        name: "수배전반 MCC-1",
        short: "수배전반"
      },
      pl05: {
        name: "고소 작업 발판",
        short: "작업 발판"
      },
      pl06: {
        name: "HEPA Filter 차압계"
      },
      pl07: {
        name: "발전기 베어링"
      },
      pl08: {
        name: "공기 압축기 C-1",
        short: "공기 압축기"
      },
      pl09: {
        name: "냉각수 열교환기 HX-1"
      },
      pl10: {
        name: "변압기 TR-1"
      },
      pl11: {
        name: "변압기 TR-2"
      },
      pl12: {
        name: "냉각수 펌프 P-3"
      },
      pl13: {
        name: "펌프 하우징"
      },
      pl14: {
        name: "유압 유닛 HU-2"
      },
      pl15: {
        name: "배전반실 출입문"
      },
      pl16: {
        name: "급수 배관 분기부"
      },
      pl17: {
        name: "AHU-2 필터 차압계"
      },
      pl18: {
        name: "송풍기 FAN-3"
      }
    },
    areas: {
      a1: "터빈 1 / Unit 01",
      a2: "터빈 2 / Unit 03",
      a3: "터빈 3 / Unit 05"
    },
    missions: {
      m1: "정기 순회 점검",
      m2: "발전기실 설비 점검",
      m3: "전기실 열화상 점검",
      m4: "소방 설비 점검",
      m5: "주간 설비 점검",
      m6: "야간 순회 점검",
      m7: "공조 설비 순회",
      m8: "유틸리티 순회",
      m9: "통합 순회"
    }
  };
  B.name = function(id, fallback) {
    var p = B.people[id];
    return p ? p.name : fallback || "";
  };
  B.team = function(id, fallback) {
    var p = B.people[id];
    return p ? p.team : fallback || "";
  };
  B.robot = function(id, fallback) {
    return B.robots[id] || fallback || "";
  };
  B.mission = function(id, fallback) {
    return B.missions[id] || fallback || "";
  };
  B.place = function(id, fallback) {
    var p = B.places[id];
    return p ? p.name : fallback || "";
  };
  B.placeShort = function(id, fallback) {
    var p = B.places[id];
    return p ? p.short || p.name : fallback || "";
  };
  B.area = function(id, fallback) {
    return B.areas[id] || fallback || "";
  };
  B.copy = function(s) {
    return s == null ? s : String(s).replace(/\s*·\s*/g, ", ");
  };
  B.robotAt = function(n) {
    var id = "r" + (n < 10 ? "0" : "") + n;
    return B.robots[id] || "Robot " + (n < 10 ? "0" : "") + n;
  };
  B.fill = function(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll("[data-base]"), function(el) {
      var k = el.getAttribute("data-base"), v = k === "me" ? B.name(B.me) : k.indexOf("person.") === 0 ? B.name(k.slice(7)) : k.indexOf("robot.") === 0 ? B.robot(k.slice(6)) : k.indexOf("mission.") === 0 ? B.mission(k.slice(8)) : k.indexOf("place.") === 0 ? B.place(k.slice(6)) : k.indexOf("area.") === 0 ? B.area(k.slice(5)) : "";
      if (!v) {
        return;
      }
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        if (el.value !== v) {
          el.value = v;
          el.setAttribute("value", v);
        }
      } else if (el.textContent !== v) {
        el.textContent = v;
      }
    });
  };
  window.APRISM_BASE = B;
  window.APRISM_NAME = function(id) {
    return B.name(id);
  };
  window.APRISM_ROBOT = function(id) {
    return B.robot(id);
  };
  window.APRISM_ROBOT_AT = B.robotAt;
  window.APRISM_MISSION = function(id) {
    return B.mission(id);
  };
  window.APRISM_PLACE = function(id) {
    return B.place(id);
  };
  window.APRISM_PLACE_S = function(id) {
    return B.placeShort(id);
  };
  window.APRISM_AREA = function(id) {
    return B.area(id);
  };
  window.APRISM_COPY = B.copy;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function() {
      B.fill();
    });
  } else {
    B.fill();
  }
})();
