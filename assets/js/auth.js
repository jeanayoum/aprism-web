// 진입 화면 동작 — 스플래시 자동 진행, 비밀번호 보기, 로그인 · 비밀번호 변경 제출.
// 세 화면이 같은 파일을 쓴다. 해당 요소가 없는 화면에서는 아무 일도 하지 않는다.
(function () {
  "use strict";

  // ---------- 스플래시 → 로그인 ----------
  //
  // 로고를 읽을 만큼만 머문다. 기다리기 싫으면 아무 데나 누르거나 키를 치면 바로 넘어간다.
  // ?hold=0 으로 열면 멈춰 있는다 — 화면을 캡처하거나 들여다볼 때 쓴다.
  var splash = document.querySelector("[data-splash]");
  var V2 = /-v2\.html$/.test(location.pathname);
  var SIGNED = "aprism.signedIn";   // [11/20 정의서 CM-01 Q1] 로그인 유지 표시 — 브라우저를 닫으면 사라진다(sessionStorage)
  if (splash) {
    var HOLD = 2000;
    var m = /[?&]hold=(\d+)/.exec(location.search);
    var hold = m ? parseInt(m[1], 10) : HOLD;
    var gone = false;
    // [11/20 정의서 CM-01] v2 — 서버 연결을 확인한 뒤에만 넘어간다(Q2). 2초가 지나도 확인이 안 끝났으면 끝날 때까지 기다린다.
    //   로그인이 유지되어 있으면 로그인을 건너뛰고 통합 관제 메인으로(Q1). ?server=fail 로 열면 연결 실패를 보인다(시연)
    var ready = !V2, timeUp = false;
    var next = V2 ? "./login-v2.html" : "./login.html";
    if (V2) {
      var signed = false;
      try { signed = sessionStorage.getItem(SIGNED) === "1" || Number(localStorage.getItem(SIGNED) || 0) > Date.now(); } catch (e) { signed = false; }
      if (signed) { next = "./control-v8.html"; }   // [12/21] [12/28] 최신 관제 v8, 예전 v7.2(예전 [12/07] v7.1)
    }

    var leave = function () {
      if (gone || !ready) { return; }
      gone = true;
      splash.classList.add("is-leaving");
      // 빠지는 동안만 기다렸다 넘어간다. 애니메이션이 꺼진 환경이면 곧바로 끝난다.
      window.setTimeout(function () { location.href = (window.aprismHref || String)(next); }, 240);
    };

    var fail = null;
    var check = function (failing) {
      window.setTimeout(function () {
        if (failing) {
          if (!fail) {
            fail = document.createElement("div");
            fail.className = "splash-error";
            fail.setAttribute("role", "alert");
            fail.innerHTML = '<p class="splash-error-text">서버에 연결할 수 없어요</p><button type="button" class="btn btn-secondary splash-retry">다시 시도</button>';
            splash.querySelector(".brand-block").appendChild(fail);
            fail.querySelector(".splash-retry").addEventListener("click", function () {
              fail.remove(); fail = null; check(false);   // 시연 — 다시 시도는 붙는다
            });
          }
          return;
        }
        ready = true;
        if (timeUp) { leave(); }
      }, failing ? 1200 : 600);
    };
    if (V2) { check(/[?&]server=fail/.test(location.search)); }

    if (hold > 0) {
      window.setTimeout(function () { timeUp = true; leave(); }, hold);
      document.addEventListener("pointerdown", function (e) { if (!e.target.closest(".splash-error")) { leave(); } });
      document.addEventListener("keydown", function () { leave(); });
    }
  }
  // [11/20 정의서 CM-06 Q4] 자동 로그아웃으로 왔으면 3초 토스트(UI_01 흐름의 로그아웃 완료 토스트와 같은 자리)
  // [11/20 정의서 CM-13] 직접 로그아웃(reason=logout)도 같은 토스트 자리 — "로그아웃됐어요"
  if (V2 && document.querySelector("[data-login-form]") && /[?&]reason=(idle|logout)/.test(location.search)) {
    var by = ""; try { by = sessionStorage.getItem("aprism.logoutBy") || ""; sessionStorage.removeItem("aprism.logoutBy"); } catch (e) { by = ""; }
    if (/reason=logout/.test(location.search)) { by = "user"; }
    var toast = document.createElement("div");
    toast.className = "auth-toast"; toast.setAttribute("role", "status");
    toast.textContent = by === "user" ? "로그아웃됨" : "사용 기록이 없어 로그아웃됨";   // [12/10] 토스트 문구 명사형
    document.body.appendChild(toast);
    window.setTimeout(function () { toast.classList.add("is-out"); window.setTimeout(function () { toast.remove(); }, 300); }, 3000);
    try { history.replaceState(null, "", location.pathname); } catch (e) { /* 막힘 */ }
  }
  // 로그인 화면에 오면 로그인 유지가 풀린다(로그아웃 · 자동 로그아웃 뒤에 오는 곳)
  if (V2 && document.querySelector("[data-login-form]")) {
    try { sessionStorage.removeItem(SIGNED); localStorage.removeItem(SIGNED); sessionStorage.removeItem("aprism.who"); } catch (e) { /* 막힘 */ }
  }

  // ---------- 비밀번호 보기 ----------
  //
  // 칸마다 하나씩 붙는다 — 비밀번호 변경 화면에는 셋이다.
  // (예전에는 querySelector 로 첫 하나만 잡아서 나머지 눈 아이콘이 죽어 있었다.)
  Array.prototype.slice.call(document.querySelectorAll("[data-pw-toggle]")).forEach(function (toggle) {
    var input = document.getElementById(toggle.getAttribute("aria-controls"));
    toggle.addEventListener("click", function () {
      var shown = toggle.getAttribute("aria-pressed") === "true";
      toggle.setAttribute("aria-pressed", shown ? "false" : "true");
      toggle.setAttribute("aria-label", shown ? "비밀번호 보기" : "비밀번호 숨기기");
      if (input) {
        input.type = shown ? "password" : "text";
        input.focus();
      }
    });
  });

  // ---------- 로그인 ----------
  //
  /*
   * 들어간 뒤 어느 화면으로 가는가.
   *
   * 기본은 미션 설정이다 — 들어오면 바로 미션을 짜는 흐름이다.
   * 다만 나가기 전에 로봇이 돌고 있었으면 모니터링으로 간다(screen.js 가 적어 둔다).
   * 교대나 잠깐 자리를 비운 사이에도 임무는 돌고 있어서, 다시 들어온 사람이
   * 먼저 볼 것은 설정 화면이 아니라 돌고 있는 로봇이다(디자이너 피드백).
   *
   * 붙일 인증이 없는 퍼블리싱 화면이라 값을 확인하지 않고 넘긴다.
   * 서버가 붙으면 이 자리가 요청으로 바뀐다.
   */
  function landing() {
    // [11/20 v2 디자이너] v2 화면(로그인 · 비밀번호 변경)은 통합 관제 메인(control-v7, 인덱스 Screen 04.1)으로 들어간다
    if (/-v2\.html$/.test(location.pathname)) { return "./control-v8.html"; }   // [12/21] [12/28] 최신 관제 v8, 예전 v7.2(예전 [12/07] v7.1)
    var running = "0";
    try { running = window.sessionStorage.getItem("aprism.running") || "0"; } catch (e) { running = "0"; }
    // [11/03] v6 화면으로 — 돌고 있으면 v6 관제(main-v6), 아니면 v6 미션 설정
    // [11/06] 한글판은 v7 로(작업판), 영문판은 *-v6-en(내용은 v7) — 영문판 주소는 aprismHref 가 -en 으로 바꾼다
    var v = /-en\.html$/.test(location.pathname) ? "v6" : "v8";   // [12/21] 한글판은 [12/28] 최신 관제 v8, 예전 v7.2
    return running === "1" ? "./main-" + v + ".html" : "./mission-setup-" + v + ".html";
  }
  var form = document.querySelector("[data-login-form]");
  if (form) {
    // [11/20 정의서 CM-02] v2 — 빈 칸이면 요청하지 않고 첫 빈 칸으로(Q1), 요청 중에는 버튼 안 로딩 · 다시 못 누름(Q2),
    //   자동 로그인 켜면 마지막 접속부터 72시간(기존 기획 UI_04), 끄면 시스템을 닫을 때까지 로그인 유지(Q3)
    var EMPTY = { "login-id": "아이디를 입력하세요", "login-pw": "비밀번호를 입력하세요" };
    var setErr = function (input, on) {
      var field = input.closest(".field"); if (!field) { return; }
      field.classList.toggle("is-error", on);
      input.setAttribute("aria-invalid", on ? "true" : "false");
      var help = field.querySelector(".field-helper");
      if (on && !help) {
        help = document.createElement("p"); help.className = "field-helper t-caption"; help.setAttribute("role", "alert");
        help.id = input.id + "-help"; input.setAttribute("aria-describedby", help.id); field.appendChild(help);
      }
      if (help) { help.textContent = on ? EMPTY[input.id] : ""; help.hidden = !on; }
    };
    // [11/20 정의서 CM-03] v2 — 인증 실패 · 계정 잠금. 시연: 비밀번호 "wrong" 이면 실패, 같은 아이디로 5번 실패하면 잠김.
    //   주소 ?demo=fail · ?demo=lock 으로 바로 그 상태를 연다(캡처용). 남은 횟수 · 잠금은 서버가 정하는 값의 자리
    var MAX = 5, FAILS = "aprism.fails";
    var idIn = document.getElementById("login-id"), pwIn = document.getElementById("login-pw");
    var fails = function () { try { return JSON.parse(sessionStorage.getItem(FAILS) || "{}"); } catch (e) { return {}; } };
    var saveFails = function (o) { try { sessionStorage.setItem(FAILS, JSON.stringify(o)); } catch (e) { /* 막힘 */ } };
    var authErr = function (msg) {
      [idIn, pwIn].forEach(function (el) { if (el) { setErr(el, false); el.closest(".field").classList.toggle("is-error", !!msg); el.setAttribute("aria-invalid", msg ? "true" : "false"); } });
      if (!msg || !pwIn) { return; }
      var field = pwIn.closest(".field"), help = field.querySelector(".field-helper");
      if (!help) { help = document.createElement("p"); help.className = "field-helper t-caption"; help.setAttribute("role", "alert"); help.id = "login-pw-help"; pwIn.setAttribute("aria-describedby", help.id); field.appendChild(help); }
      help.textContent = msg; help.hidden = false;
    };
    var lockBox = null;
    var setLock = function (on) {
      var btn0 = form.querySelector(".login-submit");
      if (on && !lockBox) {
        lockBox = document.createElement("div");
        lockBox.className = "login-alert ds-notice is-critical"; lockBox.setAttribute("role", "alert");   // [11/20] 공통 안내 상자(.ds-notice) 위험 (login-v2 body.ds-auth)
        lockBox.innerHTML = '<span class="i i-16" style="--i:var(--ic-error)" aria-hidden="true"></span><span class="body"><p class="login-alert-title title">계정이 잠겼어요</p>' +
          '<p class="login-alert-text desc">비밀번호를 ' + MAX + '회 잘못 입력했어요. 설비운영팀(내선 2400)에 잠금 해제를 요청하세요.</p></span>';
        form.querySelector(".login-head").insertAdjacentElement("afterend", lockBox);
      } else if (!on && lockBox) { lockBox.remove(); lockBox = null; }
      if (btn0) { btn0.disabled = on; }
      if (pwIn) { pwIn.disabled = on; }
      if (on) { authErr(null); }
    };
    var isLocked = function () { var id0 = idIn ? idIn.value.trim() : ""; return (fails()[id0] || 0) >= MAX; };
    if (V2 && idIn) {
      idIn.addEventListener("input", function () { setLock(isLocked()); if (!lockBox) { authErr(null); } });
      // 비밀번호 변경 화면에서 잠겨 돌아오면 그 아이디로 잠금 안내(CM-04 Q4)
      var lastUser = ""; try { lastUser = sessionStorage.getItem("aprism.user") || ""; } catch (e) { lastUser = ""; }
      if (lastUser && (fails()[lastUser] || 0) >= MAX) { idIn.value = lastUser; setLock(true); }
      var demo = (/[?&]demo=(fail|lock)/.exec(location.search) || [])[1];
      if (demo) {
        idIn.value = "hong.gd";
        var o = {}; o["hong.gd"] = demo === "lock" ? MAX : 2; saveFails(o);
        if (demo === "lock") { setLock(true); } else { authErr("아이디 또는 비밀번호가 맞지 않아요 (남은 시도 " + (MAX - 2) + "회)"); }
      }
    }
    if (V2) {
      Object.keys(EMPTY).forEach(function (k) {
        var el = document.getElementById(k);
        if (el) { el.addEventListener("input", function () { if (el.value.trim()) { setErr(el, false); } }); }
      });
    }
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var btn = form.querySelector(".login-submit");
      if (V2) {
        if (btn && btn.disabled) { return; }
        var first = null;
        Object.keys(EMPTY).forEach(function (k) {
          var el = document.getElementById(k); if (!el) { return; }
          var empty = !el.value.trim(); setErr(el, empty);
          if (empty && !first) { first = el; }
        });
        if (first) { first.focus(); return; }
        if (isLocked()) { setLock(true); return; }
      }
      // 친 아이디만 남긴다. 비밀번호 변경 화면의 "아이디와 3자 이상 연속 일치 금지" 가
      // 이 값을 본다 — 그 화면에는 아이디 칸이 없다. 비밀번호는 남기지 않는다.
      var id = form.querySelector("#login-id");
      try {
        sessionStorage.setItem("aprism.user", id ? id.value.trim() : "");
      } catch (e) {
        // 사파리 프라이빗 모드처럼 막힌 곳에서는 그냥 넘어간다 — 규칙 3 이 통과로 잡힌다.
      }
      if (V2) {
        // [11/20 정의서 CM-07] 로그인으로 들어오면 첫 화면(전체 미션) Delta 가 인계 알림부터 알린다 — 자동 로그인 재접속은 같은 사람이라 없음
        try { sessionStorage.setItem("aprism.handover", "1"); } catch (e) { /* 막힘 */ }
        var keep = form.querySelector('input[name="remember"]');
        try {
          if (keep && keep.checked) { localStorage.setItem(SIGNED, String(Date.now() + 72 * 3600 * 1000)); }
          else { sessionStorage.setItem(SIGNED, "1"); }
        } catch (e) { /* 막힘 */ }
        if (btn) {
          btn.disabled = true; btn.classList.add("is-loading"); btn.setAttribute("aria-busy", "true");
          btn.innerHTML = '<span class="i i-20 login-spin" aria-hidden="true"></span><span class="sr-only">로그인 중</span>';
        }
        var uid = idIn ? idIn.value.trim() : "", bad = pwIn && pwIn.value === "wrong";
        window.setTimeout(function () {   // 시연 — 서버 응답 자리
          if (!bad) {
            var o2 = fails(); delete o2[uid]; saveFails(o2);
            location.href = (window.aprismHref || String)(landing()); return;
          }
          try { sessionStorage.removeItem(SIGNED); localStorage.removeItem(SIGNED); sessionStorage.removeItem("aprism.who"); } catch (e) { /* 막힘 */ }
          var o3 = fails(); o3[uid] = (o3[uid] || 0) + 1; saveFails(o3);
          if (btn) { btn.classList.remove("is-loading"); btn.removeAttribute("aria-busy"); btn.textContent = "로그인"; btn.disabled = false; }
          if (o3[uid] >= MAX) { setLock(true); return; }
          pwIn.value = ""; pwIn.focus();
          authErr("아이디 또는 비밀번호가 맞지 않아요 (남은 시도 " + (MAX - o3[uid]) + "회)");
        }, 700);
        return;
      }
      location.href = (window.aprismHref || String)(landing());
    });
  }

  // ---------- 비밀번호 변경 강제 (677:7468) ----------
  //
  // Figma 는 규칙 네 줄의 체크를 두 색으로 그려 뒀다 — 첫 줄만 status/normal/fg(초록)이고
  // 나머지 셋은 fg/disabled(회색)다. 채워진 줄과 아닌 줄을 색으로 가르는 화면이라는 뜻이라
  // 친 값에 따라 네 줄을 실시간으로 켜고 끈다. 버튼(State=Disabled 로 그려져 있다)은
  // 네 줄이 다 켜지고 새 비밀번호 두 번이 같아야 열린다.
  var pwForm = document.querySelector("[data-password-form]");
  if (pwForm) {
    var current = pwForm.querySelector("[data-pwx-current]");
    var next = pwForm.querySelector("[data-pwx-new]");
    var confirm = pwForm.querySelector("[data-pwx-confirm]");
    var submit = pwForm.querySelector("[data-pwx-submit]");
    var confirmField = pwForm.querySelector("[data-pwx-confirm-field]");
    var confirmHelp = pwForm.querySelector("[data-pwx-confirm-help]");

    // 확인 칸을 한 번 떠난 적이 있는지. 치는 도중에 "다르다"고 하면 첫 글자부터 빨개진다 —
    // 한 번 떠난 뒤부터만 말하고, 그다음부터는 고치는 대로 실시간으로 따라간다.
    var confirmTouched = false;

    // 로그인에서 넘어왔으면 그때 친 아이디가 남아 있다. 없으면 견줄 것이 없다.
    var userId = "";
    try {
      userId = (sessionStorage.getItem("aprism.user") || "").toLowerCase();
    } catch (e) {
      userId = "";
    }

    var RULES = {
      // 4자 이상
      length: function (pw) { return pw.length >= (V2 ? 8 : 4); },   // [11/20 정의서 CM-04 Q1] v2 는 8자

      // 영문 · 숫자 · 특수문자 중 2종 이상
      kinds: function (pw) {
        var n = 0;
        if (/[A-Za-z]/.test(pw)) { n += 1; }
        if (/[0-9]/.test(pw)) { n += 1; }
        if (/[^A-Za-z0-9]/.test(pw)) { n += 1; }
        return n >= 2;
      },

      // 아이디와 3자 이상 연속 일치 금지. 아이디의 3글자 창을 훑어 하나라도 들어 있으면 걸린다.
      // 아이디를 모르면(바로 이 주소로 들어온 경우) 어길 것이 없어 통과로 본다.
      notid: function (pw) {
        if (!pw) { return false; }
        if (userId.length < 3) { return true; }
        var low = pw.toLowerCase();
        for (var i = 0; i + 3 <= userId.length; i += 1) {
          if (low.indexOf(userId.slice(i, i + 3)) !== -1) { return false; }
        }
        return true;
      },

      // 최근 비밀번호와 중복 금지. 이 화면이 아는 "최근"은 위 칸에 친 현재 비밀번호뿐이다 —
      // 그 이전 이력은 서버가 볼 자리다.
      notreused: function (pw) { return pw.length > 0 && pw !== current.value; }
    };

    var rows = Array.prototype.slice.call(pwForm.querySelectorAll("[data-rule]"));

    var check = function () {
      var pw = next.value;
      var all = true;
      rows.forEach(function (row) {
        var test = RULES[row.getAttribute("data-rule")];
        var met = !!test && test(pw);
        row.classList.toggle("is-met", met);
        if (!met) { all = false; }
      });

      var matched = pw === confirm.value;
      var showError = confirmTouched && confirm.value.length > 0 && !matched;
      confirmField.classList.toggle("is-error", showError);
      confirmHelp.hidden = !showError;
      confirm.setAttribute("aria-invalid", showError ? "true" : "false");

      submit.disabled = !(all && current.value.length > 0 && matched);
    };

    [current, next, confirm].forEach(function (input) {
      input.addEventListener("input", check);
    });

    // 확인 칸을 떠나는 순간부터 어긋난 것을 말한다. 새 비밀번호 쪽을 고쳐도 다시 본다.
    confirm.addEventListener("blur", function () {
      confirmTouched = true;
      check();
    });

    check();

    // 붙일 서버가 없는 퍼블리싱 화면이라 값을 보내지 않고 다음 화면으로 넘긴다.
    // 비밀번호를 바꾸고 나면 그대로 들어가는 흐름이라 로그인과 같은 자리로 간다.
    // [11/20 정의서 CM-04 Q4] v2 — 현재 비밀번호가 틀리면(시연: wrong) 현재 칸 오류 + 남은 시도. 로그인 실패와 같이 세고 5회면 잠금 → 로그인 화면(잠금 안내)
    var curErr = function (msg) {
      var field = current.closest(".field"), help = field.querySelector(".field-helper");
      field.classList.toggle("is-error", !!msg); current.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg && !help) { help = document.createElement("p"); help.className = "field-helper t-caption"; help.setAttribute("role", "alert"); help.id = "pwx-current-help"; current.setAttribute("aria-describedby", help.id); field.appendChild(help); }
      if (help) { help.textContent = msg || ""; help.hidden = !msg; }
    };
    if (V2) { current.addEventListener("input", function () { curErr(null); }); }
    pwForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (submit.disabled) { return; }
      if (V2) {
        var label = submit.textContent, bad = current.value === "wrong";
        submit.disabled = true; submit.classList.add("is-loading"); submit.setAttribute("aria-busy", "true");
        submit.innerHTML = '<span class="i i-20 login-spin" aria-hidden="true"></span><span class="sr-only">변경 중</span>';
        window.setTimeout(function () {   // 시연 — 서버 응답 자리
          if (!bad) {
            try { sessionStorage.setItem(SIGNED, "1"); } catch (e) { /* 막힘 */ }
            location.href = (window.aprismHref || String)(landing()); return;
          }
          var uid = "", o = {};
          try { uid = sessionStorage.getItem("aprism.user") || ""; } catch (e) { uid = ""; }
          try { o = JSON.parse(sessionStorage.getItem("aprism.fails") || "{}"); } catch (e) { o = {}; }
          o[uid] = (o[uid] || 0) + 1;
          try { sessionStorage.setItem("aprism.fails", JSON.stringify(o)); } catch (e) { /* 막힘 */ }
          if (o[uid] >= 5) { location.href = (window.aprismHref || String)("./login-v2.html"); return; }
          submit.classList.remove("is-loading"); submit.removeAttribute("aria-busy"); submit.textContent = label;
          current.value = ""; current.focus(); check();
          curErr("현재 비밀번호가 맞지 않아요 (남은 시도 " + (5 - o[uid]) + "회)");
        }, 700);
        return;
      }
      location.href = (window.aprismHref || String)(landing());
    });
  }
})();
