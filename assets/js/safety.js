/*
 * 안전진단(GNB [안전진단]) — v5 · 10/29 디자이너 와이어프레임 "UI_전주기 안전진단 탭"(artifact 56NnnFUgW1c1Wn2Nm2ZxPE)을 옮겼다.
 *
 * 화면 논리(감지 6종 카드 · 표 · 자세히 보기 · 미션 레일 · 2D 지도)는 시안 그대로다. 바꾼 것:
 *   · 1920 판을 화면에 맞춰 줄이던 무대(__fit)를 걷고 v5 앱 틀(상태바 · GNB · 본문 판)에 넣었다
 *   · 상단 경로는 관제와 같은 상태바 부품(.sb-overview › .scope-trigger · .dropdown-menu)으로 그린다
 *   · 시안 조작 단추(시연 · 미션 고르기 시안 · 라이트/다크)는 뺐다 — 테마는 상태바 단추(theme.js), 레일은 확정안(세로 레일)
 *     시연(다른 미션에 새 위험)은 콘솔에서 APRISM_SAFETY.fire() · reset()
 *   · 2D 지도 · 카드 안 인라인 색을 지우고 CSS(토큰)가 칠한다 — 라이트 · 다크가 토큰으로 따라간다
 *   · 돌아가기 · 현장 조치 요청은 .btn, AI 추천 · 라이브는 .badge, 메모는 실제 입력칸
 * 색 · 글자 · 간격은 assets/css/safety.css 맨 위에 적었다.
 */
(function(){
  /* 상태바 계정 · 통신 드롭다운 — app-shell.css 의 .status-menu 짜임(알림 센터와 같다) */
  (function statusMenus(){
    const menus = Array.from(document.querySelectorAll('[data-status-menu]'));
    const close = except => menus.forEach(m => { if(m === except) return; m.querySelector('[data-menu-trigger]').setAttribute('aria-expanded', 'false'); m.querySelector('.dropdown-menu').hidden = true; });
    menus.forEach(m => { const t = m.querySelector('[data-menu-trigger]'), d = m.querySelector('.dropdown-menu');
      t.addEventListener('click', e => { e.stopPropagation(); const open = t.getAttribute('aria-expanded') === 'true'; close(m); t.setAttribute('aria-expanded', open ? 'false' : 'true'); d.hidden = open; }); });
    document.addEventListener('click', () => close());
    document.addEventListener('keydown', e => { if(e.key === 'Escape') close(); });
  })();

  // 확정 C 화면 기준: 미션이 여럿이면 인덱스가 늘 있음(펼침/접힘은 관제사가 고름). 상단 바와 인덱스는 같은 선택
  const K = ['안전감지','누출감지','온도감지','계기인식','이상음향','부분방전'];
  // [10/30] 감지 사진 — 다른 작업자가 준 프로토타입 이미지(assets/source/프로토타입용 이미지, 1280×720 16:9). 감지마다 정상 · 주의 · 위험 세 장.
  //   열화상 색 · 음향 히트맵 · PRPD 그래프 · 감지 상자 · 얼굴 모자이크가 그림에 이미 들어 있어 CSS 필터 · 상자 · 스펙트로그램 캔버스를 걷었다.
  //   요청됨(done)은 주의 사진, 예정 · 판정 안 함은 정상 사진.
  const MDF = {'안전감지':'safety_%.jpg','누출감지':'leak_%.jpg','온도감지':'temp_%.jpg','계기인식':'gauge_%.jpg','이상음향':'sound_%.jpg','부분방전':'pd_%.png'};
  // [10/30] 미션마다 다른 사진 — 같은 감지 · 같은 판정이 두 미션에 있으면 뒤 미션은 제 사진(MV, 키 '미션 번호|감지|판정').
  //   0 정기 순회 점검은 기본(MDF), 1 전기실 열화상 점검 · 2 발전기실 설비 점검에서 겹치던 칸만 새로 만든 그림을 쓴다.
  const MV = {'1|부분방전|warn':'m1_pd_warn.png', '2|온도감지|warn':'m2_temp_warn.jpg', '2|이상음향|ok':'m2_sound_ok.jpg', '2|안전감지|ok':'m2_safety_na.jpg'};
  const MD = (k, st, mi) => { const s3 = st==='crit' ? 'crit' : st==='warn' || st==='done' ? 'warn' : 'ok';
    if (String(mi) === '2' && k === '온도감지' && s3 === 'warn' && document.body.classList.contains('ver-6')) { return ['', '<img src="../assets/img/alert/wp02-temp-684-ir.png" alt="">']; }   // [12/08] 공동작업자 11/23 edit/inspect-arc-beam 옮김 — 발전기 베어링 68.4 ℃ 새 열화상
    // [11/23 v7] 위험 · 주의는 감지별 한 장(alert-data-v7.js img) — 관제 팝오버, 알림 센터와 같은 사진
    const i7 = s3 !== 'ok' && document.body.classList.contains('ver-7') && window.APRISM_ALERTS7 && window.APRISM_ALERTS7.img(k);
    if(i7) return ['', `<img src="../assets/img/${i7}" alt="">`];
    return ['', `<img src="../assets/img/safety/${MV[mi + '|' + k + '|' + s3] || MDF[k].replace('%', s3)}" alt="">`]; };

  // 연관 감지 근거(시안용 예시): 계통 정보와 함께 움직이는 감지 짝. [원인 쪽 감지, 영향 쪽 감지, 근거, 가능성]
  const LINKS = {0:[
    ['이상음향', '온도감지', '같은 펌프 P-2. 베어링 이상음이 발열로 이어질 수 있다', '높음'],
    ['온도감지', '누출감지', '같은 냉각수 계통. WP-05 펌프 온도가 오르면 WP-03 밸브 이음부 압력이 오른다', '높음'],
    ['부분방전', '온도감지', ('같은 펌프 전원. WP-06 ' + (window.APRISM_PLACE_S ? APRISM_PLACE_S('pl04') : '수배전반') + ' 방전이 WP-05 펌프 모터 발열로 이어질 수 있다'), '보통']],
    2:[['온도감지', '누출감지', '같은 급수 계통. WP-B09 펌프 모터 과열이 분기부 압력 변동으로 이어질 수 있다', '보통']]};
  const BASE = [
    // [10/30] 관제 v5 와 같은 데이터 — Robot 01 · 지하 4층 · WP-01~20 중 7곳 측정(WP-08 로 가는 중). 감지 6종 = 관제 최신 알림 6건(monitor.js R01_MORE)
    {mis:(window.APRISM_MISSION ? APRISM_MISSION('m1') : '정기 순회 점검'), fl:'지하 4층', ab:'B4', robot:(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01'), done:7, total:20, r:{
      '안전감지':['crit','안전벨트 미착용 1명',('WP-07 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl05') : '고소 작업 발판')),'10:16'],
      '누출감지':['warn','누출 의심 1곳',('WP-03 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl03') : '냉각수 배관 밸브')),'10:11'],
      '온도감지':['warn','최고 48.6 ℃',('WP-05 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl02') : '냉각 펌프 P-2')),'10:14'],
      '계기인식':['crit','압력 0.86 MPa',('WP-04 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl01') : 'N₂ 배관 압력계')),'10:12'],
      '이상음향':['warn','이상 점수 20.4',('WP-05 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl02') : '냉각 펌프 P-2')),'10:13'],
      '부분방전':['warn','CH1 이상 점수 9.05',('WP-06 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl04') : '수배전반 MCC-1')),'10:15']}},
    // [10/30] 미션 이름 · 로봇 · 층 · 진행을 관제(screen.js · building.js)의 수행중 미션에 맞췄다 — 예전 '설비 순회 · 1층 · Robot 02', '배관 순회 · Robot 03'.
    //   전기실 열화상 점검 = Robot 11 · 지하 3층 · 3/20(WP-03 → WP-04 가는 중). 지점 번호도 진행에 맞춰 WP-102 · 103(새 결과 104)으로 당겼다.
    {mis:(window.APRISM_MISSION ? APRISM_MISSION('m3') : '전기실 열화상 점검'), fl:'지하 3층', ab:'B3', robot:(window.APRISM_ROBOT ? APRISM_ROBOT('r11') : 'Robot 11'), done:3, total:20, r:{
      '안전감지':['ok','정상 범위','측정 3곳'], '누출감지':['ok','정상 범위','측정 2곳'], '온도감지':['ok','정상 범위','측정 3곳'],
      '계기인식':['warn','압력 0.84 MPa','WP-102 압력계 PG-A3','10:01'],
      '이상음향':['ok','정상 범위','측정 2곳'],
      '부분방전':['warn','CH1 이상 점수 9.05',('WP-103 ' + (window.APRISM_PLACE_S ? APRISM_PLACE_S('pl04') : '수배전반')),'09:58']}},
    //   발전기실 설비 점검 = Robot 05 · 지하 3층(WP-01~12) → 계단 → 지하 4층(WP-13~20) · 13/20, 지금 지하 4층(관제 지도 층 건너기 예시).
    {mis:(window.APRISM_MISSION ? APRISM_MISSION('m2') : '발전기실 설비 점검'), fl:'지하 3층, 지하 4층', ab:'B3', fls:[['B3','지하 3층',12],['B4','지하 4층',20]], robot:(window.APRISM_ROBOT ? APRISM_ROBOT('r05') : 'Robot 05'), done:13, total:20, na:{'안전감지':'scope','부분방전':'sensor'}, r:{
      '안전감지':null, '누출감지':['crit','누출 의심도 81%',('WP-B04 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl16') : '급수 배관 분기부')),'09:21'],
      '온도감지':['warn','최고 41.8 ℃','WP-B09 급수 펌프 모터','10:09'], '계기인식':['ok','정상 범위','측정 3곳'], '이상음향':['ok','정상 범위','측정 4곳'], '부분방전':null}}
  ];
  /*
   * [10/30 v6] 위험 · 주의는 관제 알림 기준(디자이너) — 미션 판정을 관제 최신 알림(monitor.js WARNINGS · R01_MORE · ROUTE_ALERTS)과 1:1 로.
   *   정기 순회 점검은 이미 같다. 전기실 열화상 점검 = 계기인식 위험(WP-02 HEPA 차압) · 주의(WP-04 N₂ 압력) 두 건, 나머지 정상.
   *   발전기실 설비 점검 = 주의 넷(부분방전 WP-06 · 온도 WP-02 · 계기 WP-13 · 이상음향 WP-12 — 관제의 "진동 상승"을 6종의 이상음향으로 바꿨다).
   *   완료한 미션 셋(야간 순회 · 공조 설비 순회 · 유틸리티 순회 — 관제 탭과 같은 여섯)도 넣는다. 알림이 없어 모두 정상 범위.
   *   v5 화면은 그대로다.
   */
  const V6 = document.body.classList.contains('ver-6');
  if(V6){
    const ok = n => ['ok','정상 범위','측정 ' + n + '곳'];
    BASE[1].r = {'안전감지':ok(3), '누출감지':ok(2), '온도감지':ok(3), '계기인식':['crit','차압 312 Pa',('WP-02 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl06') : 'HEPA Filter 차압계')),'09:44'], '이상음향':ok(2), '부분방전':ok(2)};
    BASE[1].rs = {'계기인식':[['crit','차압 312 Pa',('WP-02 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl06') : 'HEPA Filter 차압계')),'09:44'], ['warn','압력 0.62 MPa',('WP-04 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl01') : 'N₂ 배관 압력계')),'10:15']]};
    BASE[2].na = {'안전감지':'scope'};
    BASE[2].r = {'안전감지':null, '누출감지':ok(4), '온도감지':['warn','최고 68.4 ℃',('WP-02 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl07') : '발전기 베어링')),'09:20'], '계기인식':['warn','압력 7.9 bar',('WP-13 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl08') : '공기 압축기 C-1')),'10:01'],
      '이상음향':['warn','이상 점수 21.6',('WP-12 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl02') : '냉각 펌프 P-2')),'09:56'], '부분방전':['warn','이상 점수 9.41',('WP-06 ' + (window.APRISM_PLACE_S ? APRISM_PLACE_S('pl04') : '수배전반')),'09:36']};   // 이상음향 = 관제 "진동 상승"을 6종으로 옮긴 것(10/30)
    MV['2|이상음향|warn'] = 'm2_sound_warn.jpg';
    LINKS[2] = [['부분방전', '온도감지', ('같은 발전기 계통. WP-06 ' + (window.APRISM_PLACE_S ? APRISM_PLACE_S('pl04') : '수배전반') + ' 방전과 WP-02 베어링 과열이 함께 나타날 수 있다'), '보통']];
    BASE.push(
      {mis:(window.APRISM_MISSION ? APRISM_MISSION('m6') : '야간 순회 점검'), fl:'지하 4층', ab:'B4', robot:(window.APRISM_ROBOT ? APRISM_ROBOT('r04') : 'Robot 04'), done:20, total:20, r:{'안전감지':ok(4),'누출감지':ok(5),'온도감지':ok(6),'계기인식':ok(4),'이상음향':ok(5),'부분방전':ok(3)}},
      {mis:(window.APRISM_MISSION ? APRISM_MISSION('m7') : '공조 설비 순회'), fl:'지하 3층', ab:'B3', robot:(window.APRISM_ROBOT ? APRISM_ROBOT('r07') : 'Robot 07'), done:20, total:20, r:{'안전감지':ok(3),'누출감지':ok(4),'온도감지':ok(6),'계기인식':ok(5),'이상음향':ok(6),'부분방전':ok(2)}},
      {mis:(window.APRISM_MISSION ? APRISM_MISSION('m8') : '유틸리티 순회'), fl:'지하 4층', ab:'B4', robot:(window.APRISM_ROBOT ? APRISM_ROBOT('r09') : 'Robot 09'), done:20, total:20, r:{'안전감지':ok(3),'누출감지':ok(6),'온도감지':ok(5),'계기인식':ok(6),'이상음향':ok(4),'부분방전':ok(3)}});
  }
  /*
   * [11/10 v7] 위험 · 주의 칸은 알림 데이터 한 곳(alert-data-v7.js)에서 — 관제 · 알림 센터 · 전체 미션과 같은 12건, 문장도 관제 메인과 같다
   *   ("이상음향 점수 20.4" · "누출 의심도 62%"). 위에 적은 넘은 칸은 지우고 다시 채운다. 정상 범위 칸 · 판정 안 함(null)은 그대로.
   *   그 파일이 없는 화면(v6 · 영문판 · v5)은 위 데이터 그대로다.
   */
  const S7 = window.APRISM_ALERTS7;
  const LAB7 = {};   // 감지마다 고정인 항목 이름(누출 의심도 · 최고 온도 · 이상음향 점수 · 부분방전 점수) — 아래 MLAB 을 대신한다
  if(S7){
    BASE.forEach(m => { delete m.rs; K.forEach(k => { const x = m.r[k]; if(x && x[0] !== 'ok') m.r[k] = ['ok', '정상 범위', '측정 1곳']; }); });
    const got = {};
    S7.forSafety().forEach(s => {
      const mi = BASE.findIndex(m => m.mis === s.mission), m = BASE[mi];
      if(!m || !m.r[s.detect]) return;   // 이 화면에 없는 미션 · 판정하지 않는 감지
      (got[mi + '|' + s.detect] = got[mi + '|' + s.detect] || []).push(s.cell);
      if(['누출감지', '온도감지', '이상음향', '부분방전'].includes(s.detect)) LAB7[s.detect] = s.label;
      if(s.detect === '안전감지' && s.label === '안전모 미착용') MV[mi + '|안전감지|' + s.cell[0]] = '../alert/wp07-helmet.webp';   // [11/13] M1 WP-07 안전모 사진 — 관제 팝오버와 같은 사진
    });
    Object.keys(got).forEach(key => { const [mi, k] = key.split('|'), m = BASE[+mi], cs = got[key];
      m.r[k] = cs[0].slice(); if(cs.length > 1){ m.rs = m.rs || {}; m.rs[k] = cs; } });   // 한 감지에 여럿이면 rs(대표는 init 의 sync 가 고른다)
  }
  // [11/10 v7] 말 통일(디자이너 "조치 요청, 요청됨으로 통일") — 관제 · 알림 센터 단추 [조치 요청] · 상태 "요청됨"과 같게. v6 · v5 는 예전 말
  const RQ_BTN = S7 ? '조치 요청' : '현장 조치 요청', RQ_DONE = S7 ? '요청됨' : '현장 조치 요청됨';
  const NEWR = [1, '온도감지', ['crit','최고 71.2 ℃',('WP-104 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl10') : '변압기 TR-1')),'10:15']];
  const RANK = {crit:3, warn:2, done:1, ok:0};
  // [12/08] v6.1(body.ver-7 ver-6-1) — 레이아웃은 v6, 공용 CSS 와 알림 데이터(사진, 조치 제안 표, 조치 요청 기록)는 v7 과 같게. V7 은 레이아웃, D7 은 데이터
  const V61 = document.body.classList.contains('ver-6-1');
  const FIN72 = document.body.classList.contains('ver-6-2');
  /* [12/23 디자이너] v6.2 화면 글에서 WP-nn 대신 번호 원 + 지점 이름. 글만 들어가는 자리(마우스 설명, 낭독 이름)는 "7번 고소 작업 발판" */
  const wpT = (i, w) => { const n = (String(w || '').match(/\d+/) || [])[0]; if(!n) return w; const nm = i == null ? '' : wpName61(i, w); return `${+n}번${nm ? ' ' + nm : ''}`; };
  const wpIn = s => String(s || '').replace(/WP-(\d+)\s*/g, (a, n) => (window.ds ? window.ds.wp(+n, { small: true }) : `${+n}번`) + ' ');   // [12/21 v6.2] 12/18 클라이언트 회신: 관제사가 결과를 듣고 [조치 완료 확인]으로 닫음(재측정 자동 닫힘 없음)
  const V7 = document.body.classList.contains('ver-7') && !V61;
  const D7 = V7 || V61;
  // [12/09 디자이너] v6.1 — 미션 이름 앞에 상단 탭과 같은 미션 번호(M1). 번호 표는 mission-tabs-v6.js 가 뒤에 읽혀 aprism:mission-no 때 다시 그린다
  const MNO = n => { const no = V61 && window.APRISM_MISSION_NO && window.APRISM_MISSION_NO(n); return no ? `<span class="ds-mno">${no}</span> ` : ''; };
  let histPer = '14D';   // [12/09] v6.1 감지 상세 측정 이력 그래프 기간(공통 APRISM_HIST, ds-v7.js)
  const WORD = {crit:'위험', warn:'주의', done:'요청됨', ok:D7 ? '정상' : '정상 범위', plan:'예정'};   // [11/23 v7] 판정 칩은 정상, 주의, 위험 셋(정상 범위 → 정상)
  const COLR = {crit:'var(--status-critical-icon)', warn:'var(--status-warning-icon)', done:'var(--text-tertiary)', ok:'var(--text-disabled)'};
  let M, scope, menu, fired, toasts, drawer, newSeen, lay = 'card', dt = null, bigD = false;
  /*
   * [11/10 v7] 현장 조치 요청 뒤 피드백 — 누른 뒤 버튼만 그대로 살아 있어 보냈는지 알 수 없었다.
   *   요청 하나 = REQ['미션|감지|지점'] { st: wait(응답 대기) → work(현장 조치 중) → done(조치 완료), 시각 셋, 보낸 조치 · 메모 · 받는 사람 }
   *   응답 대기 → 현장 조치 중: 시안에서는 5초 뒤 현장 수신 확인으로 넘긴다(현장 단말 연동 전).
   *   현장 조치 중 → 조치 완료: 현장에서 완료를 보내는 길이 없어 관제사가 통화로 듣고 [조치 완료 확인]으로 기록한다.
   *   요청 · 단계가 바뀔 때마다 DS 토스트(app-shell .toast, 관제 조치 요청과 같은 부품) — 요청 직후에만 [되돌리기].
   */
    let REQ = {}, reqT = {};
  // [12/10 v6.1 Figma 3332:2601] 첫 단계는 관제사가 직접 연락하는 동안 — "연락 중"(현장 단말이 없어 응답을 기다리는 단계가 아님)
  /* [12/15 디자이너] 클라이언트 제안용 조치 흐름 두 벌 — 주소 ?flow=a|b(alert-data-v7.js 가 기억, APRISM_FLOW)
   *   A(기본): 조치 요청 → 연락 중 → 현장 조치 중 → 조치 완료(재측정 정상으로 자동 닫힘)
   *   B: 조치 요청 → 고른 조치를 현장 담당자에게 문자 발송 → 관제에서는 바로 "조치 요청 완료"로 닫힘. 현장 조치 결과는 기록하지 않음 */
  const FB = V61 && window.APRISM_FLOW === 'b';
  const RQ_WORD = {wait: V61 ? '연락 중' : '현장 응답 대기', work:'현장 조치 중', done: FB ? '조치 요청 완료' : '조치 완료'};
  const RQ_BADGE = {wait:'', work:'badge-info', done:'badge-normal'};   // Figma Badge-미션 566:19149 — 대기 · 진행 · 완료
  // [11/10 v7] 요청한 감지는 판정 칩 대신 진행 배지(판정 카드 · 목록 카드 · 측정 이력 오늘 줄 같은 꼴), 처리 줄은 그 단계의 시각 + 이름
  const rqBadge = R => `<span class="badge badge-mode ${RQ_BADGE[R.st]} jrq${D7 && window.ds ? ' ' + window.ds.statusCls(R.st, { face: true }) : ''}"><span class="badge-dot"></span>${RQ_WORD[R.st]}</span>`;
  const rqLine = R => `${R.st==='done' ? R.t3 : R.st==='work' ? R.t2 : R.t} ${RQ_WORD[R.st]}`;
  // 요청 뒤 오른쪽 칸 — 보낸 내용은 잠그고(체크 · 메모 바꿀 수 없음), 버튼은 꺼진 '요청 전송됨', 아래에 조치 진행 세 단계
  function reqSide(sug, R, nextM){
    const ord = ['wait','work','done'], cur = ord.indexOf(R.st);
    const sub = {
      wait: cur > 0 ? `${R.who} 수신 확인` : `${R.who}에게 전송, 수신 확인 대기`,
      work: cur > 1 ? '관제사가 통화로 결과 확인' : cur === 1 ? '현장에서 조치 진행, 결과는 통화로 확인' : '현장에서 요청을 확인하면 시작',
      done: cur === 2 ? `재측정 ${nextM}, 다시 넘으면 다시 표시` : '관제사가 결과를 확인하면 기록'};
    const tm = {wait:R.t, work:cur > 0 ? R.t2 : '', done:cur > 1 ? R.t3 : ''};
    const steps = ord.map((s, n) => `<li class="${n < cur ? 'is-past' : n === cur ? 'is-now' : ''}"${n === cur ? ' aria-current="step"' : ''}><i aria-hidden="true"></i><div><b>${RQ_WORD[s]}</b><span>${sub[s]}</span></div><time>${tm[s]}</time></li>`).join('');
    return `<div class="dl is-light-scope is-dark-scope is-sent${D7 ? ' ds-delta-card' : ''}"><div class="hh${D7 ? ' ds-delta-head' : ''}"><span${D7 ? ' class="ds-delta-mark"' : ''}><span class="dlogo" aria-hidden="true"></span>DELTA 조치 제안</span></div><div class="ti ds-delta-lead">${sug[0]}</div>
        ${D7 && window.ds ? `<div class="cks ds-acts" role="list">${sug[1].filter(([l]) => R.acts.includes(l)).map(([l, a2, to]) => window.ds.act(l, { result: true, ai: a2 })).join('')}</div>` : `<div class="cks">${sug[1].map(([l, a2, to]) => `<label class="c1x"><input type="checkbox" disabled ${R.acts.includes(l) ? 'checked' : ''}><span><b>${l}</b><small>${to}</small></span>${a2 ? '<em class="ma-check-tag">AI 추천</em>' : ''}</label>`).join('')}</div>`}
        ${R.memo ? `<span class="mm">메모</span><p class="fd rq-memo">${R.memo.replace(/[<>&]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;'})[c])}</p>` : ''}</div>
      <button type="button" class="btn btn-accent rqx" disabled><span class="i i-16" style="--i:var(--ic-check)" aria-hidden="true"></span>${R.t} ${S7 ? '요청됨' : '요청 전송됨'}</button>
      <section class="rqp" aria-label="조치 진행"><div class="rqp-h"><b>조치 진행</b><span class="badge badge-mode ${RQ_BADGE[R.st]} rqp-b${D7 && window.ds ? ' ' + window.ds.statusCls(R.st, { face: true }) : ''}"><span class="badge-dot"></span>${RQ_WORD[R.st]}</span></div>
        <ol class="rqp-st is-${R.st}">${steps}</ol>
        ${R.st === 'work' ? '<button type="button" class="btn btn-secondary rqd" data-reqdone="1">조치 완료 확인</button>' : ''}</section>`;
  }
  /*
   * [12/10 v6.1 Figma 3332:2601 "조치 시작 → 직접 연락 → 재측정으로 자동 완료"] 요청 뒤 오른쪽 칸 = DELTA 조치 진행.
   *   현장 단말이 없어 관제사가 고른 조치를 직접 연락(무전, 내선, 메신저)하고 줄마다 [전달함] 또는 [못 함]을 남긴다.
   *   연락할 줄이 다 끝나고 전달함이 하나 이상이면 현장 조치 중. 조치 완료는 다음 재측정이 정상일 때만(관제사 [조치 완료 확인] 없음)
   *   한 줄 = {l 조치, to "받는 곳, 수단", mode radio|phone|msg, st todo|call|pick|done|fail, t, by 받은 사람}. 기록 log = [[시각, 글]]
   */
  const CT_IC = {radio:'--ic-radio', phone:'--ic-phone', msg:'--ic-message'};
  const ctMode = to => /무전/.test(to) ? 'radio' : /내선|전화/.test(to) ? 'phone' : 'msg';
  // 받은 사람 고르기 후보 — 받는 곳(역할) → 기준 목록 번호(첫째가 최근에 자주 받은 사람)
  const CT_WHO = {'작업 감독자':['sv1','sv2'], '운전원':['wk1','wk2'], '계측팀':['ms1','ms2'], '설비팀':['fe1','fe2'], '전기팀':['el1','el2'], '안전관리팀':['sa1']};
  const NM = id => window.APRISM_NAME ? APRISM_NAME(id) : id;
  // [12/14 디자이너] 못 함 이유 — 수단마다 시안 칩(고르지 않아도 됨, 끝에 직접 입력). 실제 사유 목록은 정의서 확인 필요
  const CT_WHY = {phone:['받지 않음', '통화 중', '번호 틀림'], radio:['응답 없음', '수신 불량'], msg:['읽지 않음']};
  const esc61 = q => String(q == null ? '' : q).replace(/[<>&"]/g, c => ({'<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;'})[c]);
  // 시안 시계: 일이 하나 생길 때마다 앞 기록 + 2분
  const tAdd = (t, d) => { const mm = /(\d+):(\d+)/.exec(t || '10:17'), n = (mm ? +mm[1] * 60 + +mm[2] : 617) + d; return String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
  const tNext = R => tAdd((R.log && R.log.length ? R.log[R.log.length - 1][0] : R.t), 2);
  let logEdit = null, ctType = null, whyType = null;   // 기록 추가 입력 중인 요청 열쇠, 받은 사람 직접 입력 중인 줄 번호
  // 연락 줄 하나. 할 일이 남은 줄(open)만 면, 주의 띠, 버튼으로 강조하고 끝난 줄은 글 한 줄로 낮춤. lead = 화면에서 단 하나의 주요 버튼(파랑)을 받을 줄
  // [12/15] 연락 줄은 공통 부품(req-contact-v7.js, 관제 팝오버와 같이 씀)
  const ctRow = (c, i, lead, stuck) => window.APRISM_CT.row(c, i, lead, {ctType, whyType, stuck});
  /*
   * [12/10 디자이너] 조치 진행은 단계가 보이는 꼴(공통 처리 단계 .mwp-steps.is-full) — 조치 시작 → 연락 중 → 현장 조치 중 → 조치 완료.
   *   판은 반대색(흰 판) 대신 놓인 화면 색(.ds-delta-card 의 bg/raised). 지금 고를 것(연락 줄 버튼, 연락이 끝나면 아래 버튼)만 강조하고 나머지는 회색 글
   */
  // [12/15] B 흐름 받는 사람 — 관제 팝오버와 같은 표(S7.req.to: 감지 종류로 정한 팀, 담당자)
  function smsTo(mi, k, w){ const id = S7 && S7.req.find(M[mi].mis, k, w), a = id && S7.list.find(x => x.id === id); return a && S7.req.to ? S7.req.to(a).text : '현장 담당자'; }
  /* [12/15 디자이너] B 흐름 요청 뒤 오른쪽 칸 — 조치 요청 → 조치 요청 완료(두 단계, 완료 아래 "받는 사람에게 문자 발송"). 연락 줄, 조치 추가, 기록 없음 */
  function reqSideB(sug, R, nextM, k, key){
    const me = NM('op1') || '홍길동', mi = +key.split('|')[0], others = preList(mi, key), nx = String(nextM).replace(/^오늘\s*/, '');
    const step = (cls, name, t, sub, body) => `<li class="${cls}"${cls === 'is-now' ? ' aria-current="step"' : ''}><i aria-hidden="true"></i><div><span class="ms-l">${name}</span>${sub ? `<span class="ms-s">${sub}</span>` : ''}${body || ''}</div><time class="ms-t">${t || ''}</time></li>`;
    const steps = step('is-past', '조치 요청', R.t, `${esc61(me)}, 고른 조치 ${R.acts.length}건`, `<ul class="ms-acts">${R.acts.map(l => `<li>${esc61(l)}</li>`).join('')}</ul>`)
      + step('is-now', RQ_WORD.done, R.t3 || R.t, `${esc61(R.who)}에게 문자 발송${R.memo ? `, 전할 말 "${esc61(R.memo)}"` : ''}`);   // [12/15 디자이너] 문자 발송 단계를 빼고 완료 아래 한 줄로 — 두 단계
    const badge = `<span class="badge badge-mode ${RQ_BADGE.done} rqp-b${window.ds ? ' ' + window.ds.statusCls('done', { face: true }) : ''}"><span class="badge-dot"></span>${RQ_WORD.done}</span>`;
    return `<div class="dl ds-delta-card is-sent61 rq61 is-flow-b"><div class="hh ds-delta-head"><span class="ds-delta-mark"><span class="dlogo" aria-hidden="true"></span>DELTA 조치 진행</span>${badge}</div>
        <p class="rq61-lead">${sug[0]}</p>
        <ol class="mwp-steps is-full is-done">${steps}</ol>
      <div class="rq61-foot"><div class="rq61-btns">${others.length ? '<button type="button" class="btn btn-secondary is-md" data-other="1">다음 알림 조치하기</button>' : ''}<a class="btn btn-accent is-md" data-toctl="1" href="${ctlUrl(mi)}">관제로 돌아가기</a></div><p class="rq61-help">${others.length ? `조치 전 ${others.length}건 남음` : '이 미션의 조치 전 알림 없음'}</p></div></div>`;
  }
  function reqSide61(sug, R, nextM, k, key){
    if(FB) return reqSideB(sug, R, nextM, k, key);
    const me = NM('op1') || '홍길동', cts = R.contacts || [];
    let lead = R.st === 'wait' ? cts.findIndex(c => c.st === 'todo' || c.st === 'call' || c.st === 'pick') : -1;
    if(R.st === 'wait' && lead < 0) lead = cts.findIndex(c => c.st === 'fail');   /* [12/14] 남은 길이 [다시 연락]뿐이면 그 버튼이 주요(파랑) */
    const rest = sug[1].filter(([l]) => !cts.some(c => c.l === l));
    const ord = ['wait', 'work', 'done'], cur = ord.indexOf(R.st), cl = n => n < cur ? 'is-past' : n === cur ? 'is-now' : '';
    const nx = String(nextM).replace(/^오늘\s*/, ''), mi = +key.split('|')[0];
    const others = R.st !== 'wait' ? preList(mi, key) : [];
    const step = (cls, name, t, sub, body) => `<li${cls ? ` class="${cls}"` : ''}${cls === 'is-now' ? ' aria-current="step"' : ''}><i aria-hidden="true"></i><div><span class="ms-l">${name}</span>${sub ? `<span class="ms-s">${sub}</span>` : ''}${body || ''}</div>${FIN72 ? (t === 'UNDO' ? undoBtn72() : '') : `<time class="ms-t">${t || ''}</time>`}</li>`;   /* [12/21 v6.2 디자이너] 시각은 기록에만(단계 줄과 겹침) */
    const add = rest.length && R.st !== 'done' ? `<div class="rq61-add">${FIN72 ? '' : '<span class="rq61-al">조치 추가</span>'}<div class="ds-chips">${rest.map(([l]) => `<button type="button" class="ds-chip" data-ctadd="${esc61(l)}"><span class="i i-12" style="--i:var(--ic-plus)" aria-hidden="true"></span>${esc61(l)}</button>`).join('')}</div></div>` : '';
    const undoBtn72 = () => `<button type="button" class="btn btn-ghost is-xs rq61-undo is-drain" data-rqundo="${esc61(key)}" style="--drain-at:-${Math.max(0, 5000 - (undo72.until - Date.now()))}ms">되돌리기</button>`;   // [12/21 v6.2] 다시 그려도 남은 시간부터 줄어듦
    const steps = step('is-past', '조치 요청', FIN72 ? (undo72 && undo72.key === key && undo72.until > Date.now() && R.st === 'wait' ? 'UNDO' : '') : R.t, `${esc61(me)}${FIN72 ? '' : `, 고른 조치 ${cts.length}건`}${R.memo ? `, 전할 말 "${esc61(R.memo)}"` : ''}`, FIN72 ? add : '')   /* [12/21 v6.2 디자이너] 조치 추가는 단계를 따라다니지 않고 조치 요청 아래 한 곳(고른 조치에 더함, 더하면 연락 중으로) */
      + step(cl(0), FIN72 ? window.APRISM_CT.lab(0, cur) : RQ_WORD.wait, cur > 0 ? R.t2 : '', '', `<ol class="rq61-cts">${cts.map((c, i) => ctRow(c, i, i === lead, window.APRISM_CT.stuck && window.APRISM_CT.stuck(R))).join('')}</ol>${R.st === 'wait' && !FIN72 ? add : ''}`)
      + (FIN72   /* [12/21 v6.2] 관제사가 현장 결과를 듣고 [조치 완료 확인](req-contact-v7.js FIN, 관제 팝오버와 같은 부품) */
        ? step(cl(1), window.APRISM_CT.lab(1, cur), '', '', cur === 1 ? window.APRISM_CT.finBox(R) : '')
          + step(cl(2), window.APRISM_CT.lab(2, cur), cur === 2 ? R.t3 : '', window.APRISM_CT.finSub(R, cur, nx))
        : step(cl(1), RQ_WORD.work, '', cur === 1 ? `현장에서 조치, ${nx} 재측정으로 확인` : cur > 1 ? '현장 조치' : '연락이 끝나면 시작', cur === 1 ? add : '')
          + step(cl(2), RQ_WORD.done, cur === 2 ? R.t3 : '', cur === 2 ? '재측정 정상으로 닫힘' : `${nx} 재측정이 정상이면 자동으로 닫힘`));
    const log = (R.log || []).map(([t, q]) => `<li><time>${t}</time><span>${esc61(q)}</span></li>`).join('');
    const badge = `<span class="badge badge-mode ${RQ_BADGE[R.st]} rqp-b${window.ds ? ' ' + window.ds.statusCls(R.st, { face: true }) : ''}"><span class="badge-dot"></span>${RQ_WORD[R.st]}${R.st !== 'done' ? `<time class="rq61-bt" data-el0="${(R.st === 'work' && R.tw) || R.t0 || Date.now()}">${elT((R.st === 'work' && R.tw) || R.t0)}</time>` : ''}</span>`;   // [12/10 디자이너] 경과 시간은 진행 배지 안, 지금 단계가 시작된 때부터
    const help = FIN72   /* [12/21 v6.2 디자이너] 버튼 아래 글은 짧게: 닫힘, 재측정 안내는 조치 완료 단계 줄이 이미 말함 */
      ? (R.st === 'wait' ? '돌아가도 연락 중으로 남음' : others.length ? `조치 전 ${others.length}건 남음` : '')
      : R.st === 'wait' ? '연락 중에 돌아가도 관제에 "연락 중"으로 남음'
      : (others.length ? `조치 전 ${others.length}건 남음, ` : '') + (FIN72 ? (R.st === 'done' ? `${R.t3 || ''} 관제사 확인으로 닫힘, ${nx} 재측정에서 다시 넘으면 다시 표시` : '이 건은 현장 결과를 듣고 [조치 완료 확인]') : R.st === 'done' ? `${R.t3 || ''} 재측정 정상으로 닫힘` : `이 건은 ${nx} 재측정이 정상이면 자동으로 닫힘`);
    const main = R.st === 'wait' || (FIN72 && R.st === 'work') ? 'btn-secondary' : 'btn-accent';   // [12/21 v6.2] 현장 조치 중에는 [조치 완료 확인]이 주요 행동(파랑 하나)   // 연락 중에는 연락 줄 버튼이 주요 행동, 연락이 끝나면 아래 버튼
    return `<div class="dl ds-delta-card is-sent61 rq61"><div class="hh ds-delta-head"><span class="ds-delta-mark"><span class="dlogo" aria-hidden="true"></span>DELTA 조치 진행</span>${badge}</div>
        ${FIN72 ? '' : `<p class="rq61-lead">${sug[0]}</p>`}
        <ol class="mwp-steps is-full is-${R.st}">${steps}</ol>
        <details class="rq61-logd"${logEdit === key ? ' open' : ''}><summary>기록 ${(R.log || []).length}건</summary>
          <ol class="rq61-log">${log}</ol>
          ${logEdit === key ? '<input class="field-box rq61-in" data-login="1" placeholder="기록할 내용, Enter 저장, Esc 취소" aria-label="기록 추가">' : '<button type="button" class="btn btn-ghost is-xs ds-bleed rq61-la" data-logadd="1"><span class="i i-12" style="--i:var(--ic-plus)" aria-hidden="true"></span>기록 추가</button>'}</details>
      <div class="rq61-foot"><div class="rq61-btns">${others.length ? '<button type="button" class="btn btn-secondary is-md" data-other="1">다음 알림 조치하기</button>' : ''}<a class="btn ${main} is-md" data-toctl="1" href="${ctlUrl(mi)}">관제로 돌아가기</a></div>${help ? `<p class="rq61-help">${help}</p>` : ''}</div></div>`;
  }
  // 같은 미션의 조치 전 감지(위험 먼저, 감지 순서) — [다음 알림 조치하기], 도움말 "조치 전 N건"
  function preList(mi, skip){
    const out = [];
    K.forEach(k2 => { if(!M[mi].r[k2]) return; itemsOf(mi, k2).forEach(it => { const w2 = wpOf(it), key = mi + '|' + k2 + '|' + w2;
      if((it[0] === 'crit' || it[0] === 'warn') && !it[4] && !REQ[key] && key !== skip) out.push({k:k2, w:w2, s:it[0]}); }); });
    return out.sort((a, b) => (a.s === 'crit' ? 0 : 1) - (b.s === 'crit' ? 0 : 1));
  }
  // 관제로 — GNB [관제]와 같은 주소(v6-1.js aprismHref 가 관제 v7.1 로 바꿈)
  function ctlUrl(mi){ const vf = viewF(mi); return (window.aprismHref || String)('./control-v6.html?mission=' + encodeURIComponent(M[mi].mis) + '&floor=' + (PLANOF[vf.cur] || vf.cur)); }
  // 연락 줄이 다 끝나면(전달함 하나 이상) 현장 조치 중
  function ctSettle(key){
    if(window.APRISM_CT.settle(REQ[key])) toast(`${reqName(key)} 현장 조치 중`);
  }
  // 경과 시간 — 1초마다 글만 바꿈(다시 그리지 않음)
  function elT(t0){ const s = Math.max(0, Math.floor((Date.now() - (+t0 || Date.now())) / 1000)), h = Math.floor(s / 3600), mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0'); return h ? h + ':' + mm + ':' + ss : mm + ':' + ss; }
  if(V61) setInterval(() => { document.querySelectorAll('[data-el0]').forEach(n => { const q = elT(n.dataset.el0); if(n.textContent !== q) n.textContent = q; }); }, 1000);
  // DS 토스트 하나를 페이지에 둔다 — 감지 결과 칸(#sfv) 아래 가운데
  let tst = null, tstTimer = null, tstUndo = null;
  function toast(msg, undo, label){   // [12/10] label = 버튼 글(기본 되돌리기, v6.1 [안전감지 보기] 등 열기)
    if(!tst){ tst = document.createElement('div'); tst.className = 'toast sf-toast'; tst.hidden = true; tst.setAttribute('role', 'status'); tst.setAttribute('aria-live', 'polite');
      tst.innerHTML = '<span class="toast-msg t-label-2"></span><button type="button" class="btn btn-ghost is-xs toast-undo">되돌리기</button>';
      tst.querySelector('.toast-undo').addEventListener('click', () => { const f = tstUndo; hideToast(); if(f) f(); });
      document.body.appendChild(tst); }
    const box = document.getElementById('sfv'), r = box && box.getBoundingClientRect();
    if(V61 && window.ds && ds.toastPlace){ tst.classList.remove('is-out'); ds.toastPlace(tst, box); }   // [12/10] 최신판 토스트 하나로(작업 영역 아래 20, 높이 34)
    else if(r) tst.style.left = (r.left + r.width / 2) + 'px';
    tst.querySelector('.toast-msg').textContent = msg;
    tstUndo = undo || null; tst.querySelector('.toast-undo').hidden = !undo; tst.querySelector('.toast-undo').textContent = label || '되돌리기';
    tst.hidden = false; clearTimeout(tstTimer); tstTimer = setTimeout(hideToast, V61 && window.ds && ds.TOAST_MS ? (undo ? ds.TOAST_ACT_MS : ds.TOAST_MS) : undo ? 5000 : 4000);
  }
  function hideToast(){ clearTimeout(tstTimer); tstUndo = null; if(tst){ if(V61 && window.ds && ds.toastHide) ds.toastHide(tst); else tst.hidden = true; } }
  const reqName = key => { const [, k, w] = key.split('|'); return `${w} ${k}`; };
  /*
   * [11/10 v7] 처리 기록을 관제와 나눈다(sessionStorage 'aprism-handled', monitor.js 와 같은 열쇠 · 꼴).
   *   관제에서 확인 처리한 알림은 여기서 '현장 응답 대기'로 시작하고, 여기서 보낸 요청은 관제 알림 목록에서 빠진다.
   *   미션 이름은 관제가 '지하 4층 정기 순회 점검', 여기가 '정기 순회 점검' — 한쪽이 다른 쪽을 품으면 같은 미션.
   */
  const HKEY = 'aprism-handled';
  const hRead = () => { try { return JSON.parse(sessionStorage.getItem(HKEY) || '[]') || []; } catch(e){ return []; } };
  const hWrite = l => { try { sessionStorage.setItem(HKEY, JSON.stringify(l)); } catch(e){ /* 저장 막힘 — 이 화면에서만 */ } };
  const hMis = (a, b) => !!a && !!b && (a.includes(b) || b.includes(a));
  const hSame = (e, key) => { const [mi, k, w] = key.split('|'); return e.k===k && e.wp===w && hMis(e.mis, M[+mi].mis); };
  /*
   * [11/10 PR #21 + #22 합침] v7 은 조치 요청 기록 한 곳(alert-data-v7.js S7.req, 알림 번호 열쇠)에 둔다 — 관제 · 알림 센터 · 전체 미션도 같은 기록을 본다.
   *   한 건 = { t 요청 시각, how 보낸 조치, memo, who 요청한 사람, to 받는 사람, st 진행 단계(wait · work · done), t2 · t3 단계 시각, src }
   *   S7 이 없는 화면(v6 · 영문판 · v5)은 예전처럼 sessionStorage 'aprism-handled'.
   */
  const key7 = id => { const a = S7 && S7.list.find(x => x.id === id); if(!a) return null; const mi = M.findIndex(m => m.mis === a.mission); return mi >= 0 && M[mi].r[a.detect] ? mi + '|' + a.detect + '|' + a.wp : null; };
  function hPut(key){ if(!D7) return; const R = REQ[key], [mi, k, w] = key.split('|');
    if(S7){ const id = S7.req.find(M[+mi].mis, k, w); if(!id) return;
      if(R) S7.req.set(id, Object.assign({t:R.t, how:R.acts, memo:R.memo, who:(window.APRISM_NAME ? APRISM_NAME('op1') : '홍길동'), to:R.who, st:R.st, t2:R.t2, t3:R.t3, src:R.src || 'sf'}, V61 && R.contacts ? {contacts:R.contacts, log:R.log, t0:R.t0, tw:R.tw, next:R.next, res:R.res, resNote:R.resNote} : {})); else S7.req.clear(id);   // [12/10 v6.1] 직접 연락 줄, 기록, 시작 시각(경과)도
      return; }
    const l = hRead().filter(e => !hSame(e, key));
    if(R) l.push({mis:M[+mi].mis, k, wp:w, t:R.t, t2:R.t2, t3:R.t3, acts:R.acts, memo:R.memo, who:R.who, st:R.st, src:R.src || 'sf'}); hWrite(l); }
  // 처음 그리기 전 — 기록에 있는 요청을 이 화면 자료(요청 시각 x[4] · REQ)에 얹는다
  function hLoad(){
    if(!D7) return;
    if(S7){   // 기록 → 이 화면 자료(요청 시각 x[4] · REQ). 다른 화면에서 지운(되돌린) 요청은 여기서도 요청 전으로. 여러 번 불러도 같다
      const all = S7.req.all(), seen = {};
      const setT = (mi, k, w, t) => { const m = M[mi]; if(m.rs && m.rs[k]){ const it = m.rs[k].find(y => wpOf(y)===w); if(it) it[4] = t; sync(m, mi); } else if(m.r[k]) m.r[k][4] = t; };
      Object.keys(all).forEach(id => { const key = key7(id); if(!key) return; const [mi0, k, w] = key.split('|'), mi = +mi0, e = all[id];
        if(!itemsOf(mi, k).find(y => wpOf(y)===w && y[0] !== 'ok')) return;
        const t = (e.t || '').slice(0, 5); seen[key] = 1; setT(mi, k, w, t);
        REQ[key] = {st:e.st || 'wait', t, t2:e.t2, t3:e.t3, acts:e.how || [], memo:e.memo || '', who:e.to || '현장 작업자', src:e.src};
        if(V61){ const R = REQ[key];   // [12/10 v6.1] 연락 줄이 없는 기록(관제에서 요청)은 고른 조치에서 만든다. 5초 자동 넘김 없음(직접 연락)
          R.contacts = e.contacts || (FB ? [] : ctFrom(mi, k, R.acts, R.st)); R.log = e.log || (FB ? [] : [[t, `조치 요청, 연락 ${R.contacts.length}곳`]]); R.t0 = e.t0 || Date.now(); R.tw = e.tw; R.next = e.next; R.res = e.res; R.resNote = e.resNote; }
        else if(REQ[key].st === 'wait'){ if(!reqT[key]) reqT[key] = setTimeout(() => reqStep(key, 'work'), 5000); }
        else if(reqT[key]){ clearTimeout(reqT[key]); delete reqT[key]; } });
      Object.keys(REQ).forEach(key => { if(seen[key]) return; const [mi0, k, w] = key.split('|'); clearTimeout(reqT[key]); delete reqT[key]; delete REQ[key]; setT(+mi0, k, w, undefined); });
      return;
    }
    hRead().forEach(e => M.forEach((m, mi) => {
      if(!hMis(e.mis, m.mis) || !m.r[e.k]) return;
      const it = itemsOf(mi, e.k).find(y => wpOf(y)===e.wp && y[0] !== 'ok'); if(!it) return;
      if(m.rs && m.rs[e.k]){ const src = m.rs[e.k].find(y => wpOf(y)===e.wp); if(src) src[4] = e.t; sync(m, mi); } else m.r[e.k][4] = e.t;
      const key = mi + '|' + e.k + '|' + e.wp;
      REQ[key] = {st:e.st || 'wait', t:e.t, t2:e.t2, t3:e.t3, acts:e.acts || [], memo:e.memo || '', who:e.who || '현장 작업자', src:e.src};
      if(REQ[key].st === 'wait') reqT[key] = setTimeout(() => reqStep(key, 'work'), 5000);
    }));
  }
  // [12/10 v6.1] 고른 조치 → 연락 줄(받는 곳, 수단은 조치 제안 표 셋째 칸)
  function ctFrom(mi, k, acts, st){
    const SG = (window.APRISM_ALERTS7 && APRISM_ALERTS7.sug && APRISM_ALERTS7.sug(M[mi].mis, k)) || SUG[k] || ['', []];
    return window.APRISM_CT.from(SG[1], acts, st);
  }
  let undo72 = null, undo72T = 0;   // [12/21 v6.2] 요청 직후 5초 되돌리기 {key, until}
  function reqSend(mi, k, w, info){
    const key = mi + '|' + k + '|' + w;
    REQ[key] = Object.assign({st:'wait', t:'10:17'}, info);
    if(FB){ const R = REQ[key]; R.st = 'done'; R.t3 = R.t; R.t0 = Date.now(); R.who = smsTo(mi, k, w); R.contacts = []; R.log = [];   // [12/15] B: 문자 발송과 함께 관제에서는 조치 요청 완료
      hPut(key); toast(`${reqName(key)} 조치 요청 완료, ${R.who}에게 문자 발송`, () => reqUndo(key)); return; }
    if(V61){ const R = REQ[key]; R.t0 = Date.now(); R.contacts = ctFrom(mi, k, R.acts, 'wait'); R.log = [[R.t, `조치 요청, 연락 ${R.contacts.length}곳`]];
      if(FIN72){ undo72 = {key, until: Date.now() + 5000}; clearTimeout(undo72T); undo72T = setTimeout(() => { undo72 = null; render(); }, 5000); hPut(key); toast(`${reqName(key)} 조치 요청됨, 연락 ${R.contacts.length}곳`); return; }   // [12/21 v6.2 디자이너] 되돌리기는 토스트 대신 조치 요청 단계 줄 오른쪽(관제 팝오버와 같은 자리)
      hPut(key); toast(`${reqName(key)} 조치 요청됨, 연락 ${R.contacts.length}곳`, () => reqUndo(key)); return; }
    hPut(key);
    toast(`${reqName(key)} ${S7 ? '조치 요청됨' : '현장 조치 요청 전송됨'}`, () => reqUndo(key));
    clearTimeout(reqT[key]); reqT[key] = setTimeout(() => reqStep(key, 'work'), 5000);   // 시안: 현장 수신 확인
  }
  function reqStep(key, st){
    const R = REQ[key]; if(!R) return;
    clearTimeout(reqT[key]); R.st = st;
    if(st === 'work'){ R.t2 = '10:18'; toast(`${reqName(key)} 현장 조치 시작됨`); }
    if(st === 'done'){ R.t3 = '10:24'; toast(`${reqName(key)} 조치 완료 기록됨`); }
    hPut(key);
    if(!dt || (dt.mi + '|' + dt.k + '|' + dt.wp) === key) render();   // 목록이거나 그 상세를 보고 있을 때만 다시 그린다
  }
  // [12/10 v6.1] 연락 줄 하나의 동작 — why 못 한 이유(12/14), whytype 이유 직접 입력, call 전화 걸기(12/14 버튼 뺌, 예전에 저장된 "거는 중" 줄만), ok 전달함, fail 못 함, retry 다시 연락, who 받은 사람, type 직접 입력, skip 건너뛰기
  function ctAct(key, i, ca, who){
    if(ca === 'res' || ca === 'fin'){ const R = REQ[key]; if(window.APRISM_CT.finish(R, ca, who)){ hPut(key); if(ca === 'fin') toast(`${reqName(key)} 조치 완료 확인됨`); } render(); return; }   // [12/21 v6.2]
    const R = REQ[key], c = R && R.contacts[i]; if(!c) return;
    const role = (c.to || '').split(',')[0].trim(), how = (c.to || '').split(',').slice(1).join(',').trim();
    if(ca === 'type'){ ctType = i; render(); const q = v.querySelector('[data-ctin]'); if(q) q.focus(); return; }
    if(ca === 'whytype'){ whyType = i; render(); const q = v.querySelector('[data-whyin]'); if(q) q.focus(); return; }
    ctType = whyType = null;
    window.APRISM_CT.apply(R, i, ca, who);
    ctSettle(key); hPut(key);
  }
  // [12/14 디자이너] 빈 칸에서 다른 곳을 누르면 닫힘(마우스로 취소). 글이 있으면 열어 둠(쓰던 글 보존). 카드 안 버튼으로 옮겨 가면 그 버튼 동작이 다시 그리므로 여기선 그리지 않음(누른 버튼이 사라지지 않게)
  document.addEventListener('focusout', e => { if(!V61 || !dt) return;
    const lin = e.target.closest && e.target.closest('[data-login], [data-ctin], [data-whyin]'); if(!lin || lin.value.trim()) return;
    const to = e.relatedTarget;
    if(to && to.closest && to.closest('.rq61') && to.matches('button, a')) return;
    logEdit = ctType = whyType = null; render(); });
  // 기록 추가, 받은 사람 직접 입력 — Enter 로 넣고 Esc 로 닫음
  document.addEventListener('keydown', e => { if(!V61 || !dt) return;
    const lin = e.target.closest && e.target.closest('[data-login], [data-ctin], [data-whyin]'); if(!lin) return;
    const key = dt.mi + '|' + dt.k + '|' + dt.wp, R = REQ[key]; if(!R) return;
    if(e.key === 'Escape'){ logEdit = ctType = whyType = null; render(); return; }
    if(e.key !== 'Enter' || e.isComposing) return;
    const q = lin.value.trim(); e.preventDefault();
    if(lin.dataset.login){ logEdit = null; if(q){ R.log.push([tNext(R), q]); hPut(key); } else render(); return; }
    if(lin.dataset.whyin){ if(q) ctAct(key, +lin.dataset.whyin, 'why', q); else { whyType = null; render(); } return; }
    if(q) ctAct(key, +lin.dataset.ctin, 'name', q); else { ctType = null; render(); } });
  // 되돌리기 — 요청 시각(x[4])까지 지워 '요청 전'으로
  function reqUndo(key){
    const [mi0, k, w] = key.split('|'), mi = +mi0, m = M[mi];
    if(undo72 && undo72.key === key){ undo72 = null; clearTimeout(undo72T); }
    clearTimeout(reqT[key]); delete REQ[key];
    hPut(key);
    if(m.rs && m.rs[k]){ const it = m.rs[k].find(y => wpOf(y)===w); if(it) it[4] = undefined; sync(m, mi); }
    else if(m.r[k]) m.r[k][4] = undefined;
    render();
  }
  // 다른 화면(관제 · 알림 센터 · 다른 탭)에서 요청하거나 되돌리면 다시 얹고 다시 그린다
  document.addEventListener('aprism:requested', () => { if(!M) return; hLoad(); render(); });
  if(V61) document.addEventListener('aprism:mission-no', () => { if(M) render(); });
  const COND = {'안전감지':null,'누출감지':[0,100,55,70,'%'],'온도감지':[18,90,40,55,' ℃'],'계기인식':null,'이상음향':[0,30,19,22.8,''],'부분방전':[0,10,8.6,9.23,'']};
  // [11/02 v6] 판정 막대에 위험 기준까지 세우니 v6 값(관제 알림 기준 주의 — 발전기 베어링 68.4 ℃ · 수배전반 9.41)이 위험 기준(55 ℃ · 9.23)을 넘어 판정과 어긋났다.
  //   시안 값이라 판정(관제 알림)을 그대로 두고 위험 기준을 올린다 — 온도 70 ℃(변압기 71.2 ℃ 위험은 그대로 위험), 부분방전 9.60.
  if(V6){ COND['온도감지'] = [18, 90, 40, 70, ' ℃']; COND['부분방전'] = [0, 12, 8.6, 9.6, '']; }   // 부분방전 범위 0~12 — 위험 9.6 이 오른쪽 끝(값 자리)에 붙지 않게
  // [12/10] v6.1 은 주의, 위험 기준을 verdict-v6.js 기준 한 곳(APRISM_VERDICT.limits)에서 읽음 — 관제 알림 팝업 구간 막대, 판정 글과 같은 값. 그래프 범위(앞 두 칸)는 그대로
  if(V61 && window.APRISM_VERDICT && APRISM_VERDICT.limits){ Object.keys(APRISM_VERDICT.limits).forEach(k => { if(COND[k]){ COND[k][2] = APRISM_VERDICT.limits[k][0]; COND[k][3] = APRISM_VERDICT.limits[k][1]; } }); }
  const SUG = {'안전감지':['작업자에게 즉시 착용을 안내하고 고소 작업을 멈춰야 함',[['작업자 즉시 착용 안내',1,'현장 작업자, 무전 2채널'],['고소 작업 일시 중지',1,'작업 감독자, 내선 2214'],['안전관리팀 전달',0,'안전관리팀, 업무 메신저']]],
    '누출감지':['구역 출입을 통제하고 설비팀에 밸브 확인을 요청해야 함',[['구역 출입 통제',1,'현장 작업자, 무전 2채널'],['설비팀 밸브 확인 요청',1,'설비팀, 내선 2310'],['현장 확인',0,'순회 근무자, 무전 1채널']]],
    '온도감지':['부하를 줄이고 점검을 요청해야 함',[['부하 감소 요청',1,'운전원, 내선 2201'],['설비 점검 요청',1,'설비팀, 내선 2310'],['현장 확인',0,'순회 근무자, 무전 1채널']]],
    '계기인식':['계측팀에 계기 교정을 요청해야 함',[['계기 교정 요청',1,'계측팀, 내선 2420'],['운전원 수동 판독 요청',0,'운전원, 내선 2201']]],
    '이상음향':['진동 정밀 측정을 요청해야 함',[['진동 정밀 측정 요청',1,'설비팀, 내선 2310'],['설비 정지 검토 요청',0,'운전원, 내선 2201']]],
    '부분방전':['절연 진단을 요청하고 전기팀에 알려야 함',[['절연 진단 요청',1,'전기팀, 내선 2405'],['감시 강화',1,'전기팀, 업무 메신저']]]};
  // [10/30] 정기 순회 점검 계기인식은 위험(NG) — 관제 알림의 AI 추천과 같은 조치. [11/06] 결론 · 첫 줄은 현장 점검(Delta "현장 점검부터 요청하세요"와 같게)
  const SUG0 = {'계기인식':['현장 점검을 요청해야 함',[['로봇 정지, 현장 점검 요청',1,'설비팀, 내선 2310'],['현장 무전 연락, 작업 중지 요청',1,'현장 작업자, 무전 2채널'],['재측정 후 판단',0,'순회 근무자, 무전 1채널']]]};
  // 자세히 보기: 좌측 지도 + 지점 × 6종, 가운데 판정과 근거, 오른쪽 조치
  function detail(){
    const {mi, k} = dt, m = M[mi], x0 = m.r[k], {sp, now, rows} = eData(mi);
    const cellOf = (k2, w) => { const r = rows.find(r2 => r2.n===k2); return r ? r.c[w] : undefined; };
    const hitWp = x0[0] !== 'ok' ? x0[2].split(' ')[0] : null;
    const wp = dt.w || hitWp || (sp.find(p => { const c = cellOf(k, p[0]); return c && c[0]==='ok'; }) || sp[0])[0];
    const its = itemsOf(mi, k).filter(it => it[0] !== 'ok'), hx = its.find(it => wpOf(it)===wp);
    const isHit = !!hx, here = cellOf(k, wp), spi = sp.find(p => p[0]===wp) || [wp, ''];
    const x = isHit ? hx : [here && here[0]==='plan' ? 'plan' : 'ok', here && here[1] ? here[1] : '정상 범위', wp, spi[1]];
    const st = x[0];
    // [11/10 v7] 넘은 지점이 모두 조치 완료면 탭의 단계 표식(삼각형)을 뺀다
    const allDone = k2 => (V7 || V61) && (() => { const hs = itemsOf(mi, k2).filter(it => it[0]==='crit' || it[0]==='warn'); return hs.length > 0 && hs.every(it => (REQ[mi + '|' + k2 + '|' + wpOf(it)] || {}).st === 'done'); })();
    const tabs = K.map(k2 => { const y = m.r[k2]; if(!y) return `<span class="tb na">${k2}</span>`; const s2 = y[0]==='ok' || allDone(k2) ? '' : y[0];
      // [12/10 v6.1 Figma 3387:2474] 연락 중, 현장 조치 중인 감지는 탭에 진행 표식(단계 세모 대신)
      const R2 = V61 && Object.keys(REQ).filter(q => q.startsWith(mi + '|' + k2 + '|')).map(q => REQ[q]).find(r => r.st === 'wait' || r.st === 'work');
      if(R2) return `<button type="button" class="tb ds-tab ${k2===k ? 'on' : ''}" data-dk="${k2}" aria-label="${k2}, ${RQ_WORD[R2.st]}">${k2}<span class="rq61-tic i i-16 is-${R2.st}" style="--i:var(${R2.st === 'done' ? '--ic-check' : '--ic-spinner'})" aria-hidden="true"></span></button>`;
      // [12/10 Figma DS 2367:2940 v7/Seg 가로] v6.1 감지 탭 = 구간 전환 꼴, 단계 아이콘 16(위험 error, 주의 warning)
      if(V61) return `<button type="button" class="tb ds-tab ${k2===k ? 'on' : ''}" data-dk="${k2}" aria-pressed="${k2===k}">${k2}${s2 === 'crit' || s2 === 'warn' ? `<span class="dtab-ic i i-16 is-${s2}" style="--i:var(${s2 === 'crit' ? '--ic-error' : '--ic-warning'})" role="img" aria-label="${WORD[s2]}"></span>` : ''}</button>`;
      return `<button type="button" class="tb${D7 ? ' ds-tab' : ''} ${k2===k ? 'on' : ''}" data-dk="${k2}">${k2}<i class="d ${s2}"></i></button>`; }).join('');
    // [10/30] 안전감지(안전모 · 안전벨트 착용)는 히트맵 칸이 없다 — 원본만 크게
    const md = MD(k, st, mi), canBig = !md[1].includes('canvas'), heat = k !== '안전감지';
    // [12/10 디자이너] v6.1 [원본 크게]는 칸을 넓히지 않고 팝업(모달)으로 — 상세 배치는 그대로
    // [12/24 디자이너] v6.2 원본, 히트맵 꼬리표 = 지도 위 배지(.ds-badge.is-onmap.is-strong)
    const DLAB = FIN72 ? 'dlab ds-badge is-onmap is-strong' : 'dlab';
    const bigIn = `<div class="dmw ${heat ? 'two' : ''}"><div class="md ${md[0]}">${md[1]}<span class="${DLAB}">원본</span></div>${heat ? `<div class="md hm ${md[0]}">${md[1].replace(/<span class="bx"[^>]*><\/span>/, '')}<span class="heat"></span><span class="${DLAB}">히트맵</span></div>` : ''}</div>`;
    const media = bigD && canBig && !V61 ? `<div class="dmw ${heat ? 'two' : ''}"><div class="md ${md[0]}">${md[1]}<span class="dlab">원본</span></div>${heat ? `<div class="md hm ${md[0]}">${md[1].replace(/<span class="bx"[^>]*><\/span>/, '')}<span class="heat"></span><span class="dlab">히트맵</span></div>` : ''}<button type="button" class="bigb on" data-bigd="1">원본 크게 끄기</button></div>`
      : `<div class="dmw"><div class="md ${md[0]}">${md[1]}</div>${canBig ? `<button type="button" class="bigb" data-bigd="1">${heat ? '원본과 히트맵 크게' : '원본 크게'}</button>` : ''}</div>`;
    const cd = COND[k], num = parseFloat(SHORT[x[1]] || x[1]);
    const cond = !isHit ? `<span class="why1">기준: ${STD[k]}</span>` : cd && !isNaN(num) ? (() => { const [lo, hi, w2, c2, u] = cd, p = q => Math.max(0, Math.min(100, (q - lo) / (hi - lo) * 100)).toFixed(1);
        return `<span class="sm2 ${st}">${x[1].includes(String(num)) ? '' : num + u + ', '}${num >= c2 ? '위험 기준 ' + c2 + u + ' 초과' : '주의 기준 ' + w2 + u + ' 초과'}</span><div class="trk"><span class="f ${st}" style="width:${p(num)}%"></span><span class="m w" style="left:${p(w2)}%"><span>주의 ${w2}${u}</span></span><span class="m c" style="left:${p(c2)}%"><span>위험 ${c2}${u}</span></span></div><span class="why1">기준: ${STD[k]}</span>`; })()
      : `<span class="why1">기준: ${STD[k]}</span>`;
    const SG = (D7 && window.APRISM_ALERTS7 && window.APRISM_ALERTS7.sug && window.APRISM_ALERTS7.sug(m.mis, k)) || (mi===0 && SUG0[k]) || SUG[k];   // [11/23] v7 은 공용 표(alert-data-v7.js)
    const prevAct = (SG ? SG[1][0][0] : '현장 조치').replace(/ 요청$/, '') + ' 요청';
    const nowAct = !isHit ? (st==='plan' ? '' : '조치 없음') : st==='done' ? (x[4] || '10:17') + ' ' + RQ_DONE : '';
    // [11/02 v6] 지난 순회 날짜 — 상태바 시계(2026-11-02 = 오늘)보다 앞(예전 10/22 · 10/23 은 오늘보다 뒤였다)
    const D6 = V6 ? ['10/31','10/31','11/01'] : ['10/22','10/22','10/23'];
    const hist0 = !isHit ? [['10/22 09:00','정상 범위','ok','조치 없음'],['10/22 14:00','정상 범위','ok','조치 없음'],['10/23 09:00','정상 범위','ok','조치 없음'],['오늘 ' + (x[3] || ''), st==='plan' ? '측정 전' : x[1], st, nowAct]] : [['10/22 09:00','정상 범위','ok','조치 없음'],['10/22 14:00','정상 범위','ok','조치 없음'],['10/23 09:00', st==='warn' ? '주의' : '정상 범위', st==='warn' ? 'warn' : 'ok', st==='warn' ? '09:14 ' + prevAct : '조치 없음'],['오늘 ' + x[3], SHORT[x[1]] || x[1], st, nowAct]];
    const hist = hist0.map((h, n) => n < 3 ? [h[0].replace(/^\d\d\/\d\d/, D6[n])].concat(h.slice(1)) : h);
    const again = '';
    /*
     * [10/30 v6] 재발 여부 — 지난 3회가 모두 정상이면(처음 넘음 · 정상) 한 줄 요약 + 오늘 줄, 지난 기록은 접는다.
     * [11/02] 요약 줄은 결론(처음 넘음)만 — "최근 3회(날짜 ~ 날짜) 모두 정상 범위" 는 접힌 줄 이름이 대신 말하고 날짜는 펼치면 보인다(디자이너).
     * 지난 회에도 넘었으면(반복) 예전처럼 네 줄을 다 보인다 — 반복일 때 판단이 달라진다(디자이너 10/30).
     * 연관 감지는 근거가 있을 때만 카드를 둔다(아래 dBc). [11/23 v7] 연관 감지, 원인 후보 카드는 v7 에서 뺌(디자이너)
     */
    const tSplit = t => { const i = t.lastIndexOf(' '); return i < 0 ? t : `<span class="hdt">${t.slice(0, i)}</span><span class="htm">${t.slice(i + 1)}</span>`; };   // 날짜 | 시각 — 시각이 줄마다 같은 선에
    // [12/14 디자이너] v6.1 측정 이력 칩 칸은 판정만(정상, 주의, 위험, 예정). 오늘 줄의 처리 상태(연락 중, 현장 조치 중)는 오른쪽 조치 칸에만 — 칩 글이 모두 두 글자라 폭이 같아짐
    const hiRow = ([t, val, s2, a], n) => `<div class="hi ${n===3 ? 'now' : ''}"><span class="t">${V6 ? tSplit(t) : t}</span><span>${val}</span><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${V61 && s2 === 'done' ? 'crit' : s2}">${WORD[V61 && s2 === 'done' ? 'crit' : s2]}</span><span class="hia ${a && a !== '조치 없음' ? 'on' : ''}">${a}</span></div>`;
    const rep3 = hist.slice(0, 3).some(h => h[2] !== 'ok');
    const histHtml = !V6 || rep3 ? `${V6 ? '<p class="hsum is-rep"><b>반복</b> 지난 순회에서도 기준을 넘었음</p>' : ''}<div class="hist">${hist.map(hiRow).join('')}</div>`
      : `<p class="hsum"><b>${isHit ? '처음 넘음' : '계속 정상 범위'}</b></p><div class="hist">${hiRow(hist[3], 3)}</div>
        <details class="hmore"><summary>지난 3회 모두 정상 범위<span class="i i-14" style="--i:var(--ic-chevron-down)" aria-hidden="true"></span></summary><div class="hist">${hist.slice(0, 3).map(hiRow).join('')}</div></details>`;
    const rel = K.filter(k2 => k2 !== k && m.r[k2] && (m.r[k2][0]==='crit' || m.r[k2][0]==='warn'));
    const sug = SG;
    const side = !isHit ? `<div class="donec"><b>${st==='plan' ? '아직 측정 전' : '조치 필요 없음'}</b><span>${st==='plan' ? '로봇이 도착하면 결과가 표시됨' : '정상 범위의 측정값'}</span></div>` : st==='done' ? `<div class="donec"><b>${x[4] || '10:17'} ${RQ_DONE}</b><span>재측정에서 다시 넘으면 다시 표시</span></div>`
      : `<div class="dl${V6 && !V61 ? ' is-light-scope is-dark-scope' : ''}${D7 ? ' ds-delta-card' : ''}"><div class="hh${D7 ? ' ds-delta-head' : ''}"><span${D7 ? ' class="ds-delta-mark"' : ''}><span class="dlogo" aria-hidden="true"></span>DELTA 조치 제안</span>${V7 || FIN72 ? "" : "<span>오탐 가능성 <b>낮음</b></span>"}</div><div class="ti ds-delta-lead">${sug[0]}</div>
        <div class="cks${D7 ? ' ds-acts' : ''}${V61 ? ' is-light-scope is-dark-scope' : ''}">${sug[1].map(([l, a2, to]) => `<label class="c1x${D7 ? ' ds-act' : ''}"><input type="checkbox"${D7 ? ' class="ds-act-box"' : ''} ${a2 ? 'checked' : ''}><span${D7 ? ' class="ds-act-text"' : ''}><b>${l}</b>${V7 ? '' : `<small>${to}</small>`}</span>${a2 ? (V6 ? (D7 ? '<em class="ma-check-tag ds-badge is-neutral ds-i-delta">AI 추천</em>' : '<em class="ma-check-tag">AI 추천</em>') : '<em class="badge badge-mode badge-info t-caption">AI 추천</em>') : ''}</label>`).join('')}</div>
        ${V61 ? '<label class="mm" for="sfMemo">전할 말 (선택)</label><textarea class="fd ds-memo" id="sfMemo" rows="2" placeholder="' + (FB ? '문자에 함께 보낼 말' : '연락할 때 전할 말, 기록에 남음') + '"></textarea><div class="rq61-foot"><button type="button" class="btn btn-accent is-md rqx" data-req="1">조치 요청</button><p class="rq61-help">' + (FB ? `누르면 고른 조치가 ${smsTo(dt.mi, k, wp)}에게 문자로 발송됨` : '누르면 고른 조치가 연락 목록이 됨, 내선 번호는 연락 줄에 표시') + '</p></div></div>'
          : `<label class="mm" for="sfMemo">메모 (선택)</label><textarea class="fd" id="sfMemo" rows="2" placeholder="현장에 전달할 내용"></textarea></div><button type="button" class="btn btn-accent rqx" data-req="1">${RQ_BTN}</button>`}`;
    const step = q => `<div class="sth"><b>${q}</b></div>`;   // [v5 점검] 번호 원을 뺐다 — 배치가 동시에 보는 격자라 순서를 강요하지 않는다(위계는 판 밝기가 말한다)
    const lks = (LINKS[dt.mi] || []).filter(l => l[0]===k || l[1]===k).map(l => { const k2 = l[0]===k ? l[1] : l[0], y = m.r[k2]; return y && (y[0]==='crit' || y[0]==='warn') ? {k2, y, w2:y[2].split(' ')[0], role:l[0]===k ? '영향 후보' : '원인 후보', why:l[2], p:l[3]} : null; }).filter(Boolean);
    const rest = rel.filter(k2 => !lks.some(l => l.k2===k2));
    // [11/02 v6] 연관 감지 줄 — 한 줄에 다섯 덩어리가 이어져 어색했다(디자이너). 덩어리를 둘로 가른다:
    //   왼쪽 = 그 감지(단계 배지 · 감지 이름 + 지점 · 값), 오른쪽 = 이 판정과의 관계(원인/영향 후보 · 가능성). 근거 문장은 아래 줄
    const lkRow = V6 ? (l => `<button type="button" class="rlx lk" data-dk="${l.k2}" data-dw="${l.w2}" data-rel="1"><span class="rlt"><span class="rlw"><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${l.y[0]}">${WORD[l.y[0]]}</span><b>${l.k2}</b>${V7 ? `<span class="rmi" title="${m.mis}">같은 미션</span>` : `<span class="rwv"><span class="rwp">${l.w2}</span><span class="rv">${(V61 && (res6(l.k2, l.y) || [])[1]) || SHORT[l.y[1]] || l.y[1]}</span></span>`}</span><span class="rlr"><em class="rr r0">${l.role}</em><small class="lp">가능성 ${l.p}</small></span></span><span class="rwhy">${l.why}</span></button>`)
      : (l => `<button type="button" class="rlx lk" data-dk="${l.k2}" data-dw="${l.w2}" data-rel="1"><span class="rlt"><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${l.y[0]}">${WORD[l.y[0]]}</span><b>${l.k2}</b><span>${l.w2}</span><em class="rr r0">${l.role}</em><small class="lp">가능성 ${l.p}</small><span class="t">${SHORT[l.y[1]] || l.y[1]}</span></span><span class="rwhy">${l.why}</span></button>`);
    const restRow = k2 => { const y = m.r[k2], w2 = y[2].split(' ')[0]; return `<button type="button" class="rlx" data-dk="${k2}" data-dw="${w2}" data-rel="1"><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${y[0]}">${WORD[y[0]]}</span><b>${k2}</b><span>${w2}</span><span class="t">${SHORT[y[1]] || y[1]}</span></button>`; };
    const relB = (lks.length ? `<div class="rl b">${lks.map(lkRow).join('')}</div>` : '<span class="why1">연관 근거가 있는 감지 없음</span>');
    const relHead = `<div class="sth"><b>연관 감지</b><span class="qt" tabindex="0" role="button" aria-label="연관 감지 설명">?<span class="tip" role="tooltip">DELTA가 같은 계통 정보와 함께 움직이는 감지 짝으로 고른 연관 후보다. 확정된 원인이 아니라 판단을 돕는 참고용 가설이다. 시안의 계통 정보는 예시 값이다.</span></span></div>`;
    dt.wp = wp; dt.lk = lks.map(l => l.w2);   // 왼쪽 패널 지도가 이 지점과 연관 지점을 표시한다(sideHtml)
    const loc = `<p class="loc"><b>${wp}</b>${isHit ? '<span>' + x[2].split(' ').slice(1).join(' ') + '</span>' : ''}<span class="lm">${m.fl}, ${m.robot}${x[3] ? ' 측정 ' + x[3] : ''}</span></p>`;
    /*
     * [11/02 v6] 판정 카드 — Figma DS 1469:8820. 머리 이름(이상 판정) · 왼쪽 단계 띠 없이 배지 → 제목 18 + 위치 · 시각 한 줄 → 값 36 + 막대(주의 · 위험 기준 표식).
     *   막대는 측정 범위(COND) 위에 값 채움, 주의 · 위험 기준 자리에 표식 둘(11/02 디자이너 — 둘 다 표시). 수치 막대가 없는 감지(안전 · 계기)는 값과 기준 글만.
     */
    /*
     * [11/02 v6] 판정 카드 2차(Figma DS 1552:10188) — 1줄 배지 + 감지 이름, 2줄 무엇이(왼쪽 큰 글) · 얼마(오른쪽 끝 단계색), 그 아래 막대.
     *   무엇이 = 판정 문구에서 값을 뺀 것(누출 의심 1곳 · 안전벨트 미착용). 문구가 값뿐이면(최고 68.4 ℃ · 이상 점수 9.41) 측정 이름(최고 온도 · 이상 점수)
     */
    /*
     * [11/02] 결과 글 규칙 하나 — "측정 항목 + 값(단위)"(디자이너: 어떤 건 항목 + 단위, 어떤 건 장소, 어떤 건 항목만으로 읽혔다).
     *   항목  무엇을 쟀나 — 감지마다 고정(최고 온도 · 누출 의심도 · 이상 점수). 계기는 판정 글의 숫자 앞 말(압력 · 차압),
     *         안전은 위반 항목(안전벨트 미착용 · 안전모 미착용). 위치 · 채널(CH1)은 정보 칸 발생위치가 맡는다.
     *   값    숫자 + 단위를 붙여 단계색으로(48.6 ℃ · 62% · 0.86 MPa · 1명).
     */
    const MLAB = {'누출감지':'누출 의심도','온도감지':'최고 온도','이상음향':'이상 점수','부분방전':'이상 점수'};
    const numU = (x[1] || '').match(/(-?\d+(?:\.\d+)?)\s*(℃|%|MPa|kPa|Pa|bar|명|곳|건)?/);
    const jvalT = !isHit ? '' : cd && !isNaN(num) ? `${num}${cd[4]==='%' ? '%' : cd[4]}` : k==='계기인식' && numU ? numU[1] + (numU[2] ? ' ' + numU[2] : '') : (SHORT[x[1]] || x[1]);
    let jwhat = !isHit ? (st==='plan' ? '측정 전' : '정상 범위')
      : (LAB7[k] || MLAB[k]) ? (LAB7[k] || MLAB[k])   // [11/10 v7] 항목 이름은 알림 데이터 한 곳(관제 메인과 같은 말)
      : k==='계기인식' ? ((x[1] || '').split(/\s*-?\d/)[0].trim() || '측정값')
      : (x[1] || '').replace(jvalT, '').trim() || '미착용 인원';
    /*
     * [12/09 디자이너] v6.1 — 기준 막대를 공통 구간 막대(ds.zone, v8 스터디 이상음향 꼴)로. 안전감지 빼고 다섯 종.
     *   계기는 계기마다 범위(verdict-v6.js gaugeRange — 기준 줄과 같은 범위). 켜지는 칸은 데이터 판정(st)
     */
    const zv = k==='계기인식' && numU ? parseFloat(numU[1]) : num;
    const gr = k==='계기인식' && window.APRISM_VERDICT && APRISM_VERDICT.gaugeRange ? APRISM_VERDICT.gaugeRange(jvalT) : null;
    const zg = k==='계기인식' ? (gr && (gr[0]===null ? {c:gr[1]} : {lo:gr[0], hi:gr[1]})) : cd && {w:cd[2], c:cd[3]};
    const zd = k==='계기인식' ? ({MPa:2, bar:1}[numU && numU[2]] || 0) : (((STD[k] || '').match(/\d+\.(\d+)/) || [, ''])[1].length);   // 기준 숫자 자릿수 = 기준 글(8.60, 19.0, 0.60)
    const jtrk61 = V61 && isHit && k !== '안전감지' && zg && !isNaN(zv) && window.ds && ds.zone
      ? ds.zone(Object.assign({v:zv, st:st, fmt:q => q ? q.toFixed(zd) : "0", label:`${jwhat} ${jvalT}`}, zg)) : '';
    // [12/09 디자이너] 안전감지는 구간 막대 자리에 장비 셋(ds.equip) — 데이터는 위반 항목 하나라 그 장비만 인원, 나머지 0명(시안). 셋에 없는 장비(안전벨트 등)는 셋째 칸을 대신함
    const eqv = V61 && isHit && k==='안전감지' && window.ds && ds.equip ? (() => {
      const it = [['안전모', 0, 'helmet'], ['안전조끼', 0, 'vest'], ['안전화', 0, 'boot']], bad = (jwhat || '').replace(/\s*미착용.*$/, '').trim(), n = parseInt(jvalT, 10) || 1;
      const hit = it.find(t => t[0]===bad); if(hit) hit[1] = n; else if(bad) it[2] = [bad, n, ''];
      return ds.equip(it, {label:`장비별 미착용 인원, ${jwhat} ${jvalT}`}); })() : '';
    const jtrk = V61 ? (jtrk61 || eqv) : isHit && cd && !isNaN(num) ? (() => { const [lo, hi, w2, c2, u] = cd, p = q => Math.max(0, Math.min(100, (q - lo) / (hi - lo) * 100)).toFixed(1);
      return `<div class="jtrk"><span class="f ${st}" style="width:${p(num)}%"></span><span class="jm w" style="left:${p(w2)}%"><span>주의 ${w2}${u}</span></span><span class="jm c" style="left:${p(c2)}%"><span>위험 ${c2}${u}</span></span></div>`; })() : '';
    // [11/02] 세부 묘사(누출 의심 1곳 등) — 판정 글에 값이 안 들어 있으면 결과 옆에 흐린 글로(디자이너 1번). 항목 + 값 규칙은 그대로
    const jdet = !V7 && isHit && x[1] && !x[1].includes(jvalT) && x[1] !== jwhat ? `<span class="jdt">${x[1]}</span>` : '';
    // [11/02] 계기 기준은 값의 단위를 따른다 — 같은 계기인식이라도 차압(Pa) · 압력(bar · MPa) 계기가 섞여 있다(디자이너 2번 "아무거나" → 화면끼리 데이터는 그대로 두고 기준을 맞춤)
    const stdK = k==='계기인식' && isHit && window.APRISM_VERDICT && window.APRISM_VERDICT.gaugeStd(jvalT) ? window.APRISM_VERDICT.gaugeStd(jvalT)   // [11/06] 계기마다 범위(verdict-v6.js)
      : k==='계기인식' && numU && numU[2]==='Pa' ? '250 Pa 미만' : k==='계기인식' && numU && numU[2]==='bar' ? '6.0 ~ 7.5 bar' : STD[k];
    /*
     * [11/06 v6] 값 뒤에 판정 — "압력 0.86 MPa" 숫자만으론 "그래서 어쨌다는 건지" 안 읽혔다(디자이너). 값 바로 뒤에 "기준 초과 +0.06",
     *   기준 줄엔 근거(기준 범위 · 측정 이력 추세)를 붙인다. 차이는 정상 한계(주의 기준 · 범위 끝)에서 잰다, 자릿수는 값을 따른다
     */
    const vNum = cd && !isNaN(num) ? num : numU ? parseFloat(numU[1]) : NaN;
    const stdNs = (stdK.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), isRange = /~/.test(stdK) && stdNs.length > 1;
    const limHi = cd ? cd[2] : stdNs.length ? stdNs[stdNs.length - 1] : NaN, limLo = isRange ? stdNs[0] : null;
    const vUnit = cd ? (cd[4]==='%' ? '%' : cd[4]) : numU && numU[2] ? ' ' + numU[2] : '';   // 차이에도 단위 — "+7" 은 무엇의 7인지 안 읽힌다
    const decs = (String(jvalT).match(/\.(\d+)/) || ['', ''])[1].length;
    const verdict = !isHit ? '' : window.APRISM_VERDICT ? window.APRISM_VERDICT(k, jvalT) || '기준 초과'   // [11/06] 관제 팝오버와 같은 셈(verdict-v6.js)
      : k==='안전감지' ? '기준 위반'
      : isNaN(vNum) || isNaN(limHi) ? '기준 초과'
      : (limLo !== null && vNum < limLo ? `기준 미달 −${(limLo - vNum).toFixed(decs)}` : `기준 초과 +${Math.max(0, vNum - limHi).toFixed(decs)}`) + vUnit;
    // 지난 3회 값 — 시안 값. 범위 계기는 상한으로 다가가며 오름(알림 근거 "최근 3회 계속 오름"과 같은 수), 그 밖은 정상 안에서 오르내림
    const pastV = n => { if(k==='안전감지') return '0명'; if(isNaN(vNum) || isNaN(limHi)) return '정상 범위';
      const below = isRange && vNum < limLo;   // 범위 아래로 내려간 계기(0.62 · 정상 0.65~0.75)는 하한으로 다가가며 내려옴
      const v = below ? limLo + (limHi - limLo) * [0.30, 0.15, 0.05][n] : isRange ? limHi - (limHi - limLo) * [0.30, 0.15, 0.05][n] : limHi * [0.86, 0.80, 0.90][n];
      // 지난 회도 주의였으면(셋째 줄 '주의') 그 값도 기준 밖 — 오늘 값과 기준 한계의 가운데
      return (n===2 && st==='warn' ? (below ? limLo - (limLo - vNum) * 0.5 : limHi + (vNum - limHi) * 0.5) : v).toFixed(decs) + (cd && cd[4]==='%' ? '%' : ''); };
    const histN = [pastV(0), pastV(1), pastV(2), String(jvalT)].map(parseFloat);
    const rising = isHit && histN.every(q => !isNaN(q)) && histN.slice(1).every((q, n) => q > histN[n]);
    const falling = isHit && histN.every(q => !isNaN(q)) && histN.slice(1).every((q, n) => q < histN[n]);
    const why6 = V61 ? (rising || falling ? `<span class="why1">${rising ? '최근 3회 계속 오름' : '최근 3회 계속 내림'}</span>` : '')   // [12/09 v6.1] 기준은 맨 위 줄로 옮김
      : `<span class="why1">기준 ${stdK}${rising ? ' · 최근 3회 계속 오름' : falling ? ' · 최근 3회 계속 내림' : ''}</span>`;
    const jv = V61 ? `<div class="jmain"><h5>${jwhat}</h5>${isHit ? `<b class="jn ${st}">${jvalT}</b><span class="jvd ${st}">${verdict}</span>${jdet}` : ''}</div>${FIN72 ? '' : `<span class="jstd">기준 ${stdK}${rising ? ', 최근 3회 계속 오름' : falling ? ', 최근 3회 계속 내림' : ''}</span>`}${jtrk}`   /* [12/22 v6.2 디자이너] 기준 줄 뺌(구간 막대, 보호구 칸, 측정 이력 그래프 기준선이 같은 말) */   // [12/10 디자이너] 기준은 결과 값 아래(맨 위 줄은 발생위치)
      : V6 && isHit
      ? `<div class="jmain"><h5>${jwhat}</h5><b class="jn ${st}">${jvalT}</b><span class="jvd ${st}">${verdict}</span>${jdet}</div>${jtrk}${!jtrk || rising || falling ? why6 : ''}`
      : `<div class="jmain"><h5>${jwhat}</h5>${isHit ? `<b class="jn ${st}">${jvalT}</b>${jdet}` : `<span class="why1">기준: ${stdK}</span>`}</div>${jtrk}${isHit && !jtrk ? `<span class="why1">기준: ${stdK}</span>` : ''}`;
    // [11/06 v6] 측정 이력 지난 3회에 숫자를 — "정상 범위 · 정상 범위" 로 말만 두 번 나와 오늘 값과 견줄 수 없었다
    if(V6 && isHit) hist.forEach((h, n) => { if(n < 3 && h[2] !== 'plan') h[1] = pastV(n); });
    /*
     * [11/02] 정보 넷(디자이너) — 미션 · 로봇은 화면에 이미 있어(상단 탭 · 왼쪽 패널) 빼고, 이 화면 어디에도 없는 둘로 채운다.
     *   조치 상태  이 감지 하나에 누가 손댔나 — 요청 전 / HH:MM 요청됨([현장 조치 요청]을 누르면 바로 바뀐다). 왼쪽 패널 "요청 전 N건"은 미션 전체 수
     *   다음 측정  로봇이 이 지점을 언제 다시 재나 — 지켜볼지 지금 조치할지의 근거. 시안 값: 순회 간격(09:00 · 14:00)을 따라 다음 순회 시각
     */
    const tm = (x[3] || '').match(/(\d+):(\d+)/), mins = tm ? +tm[1] * 60 + +tm[2] : null;
    const nextM = st==='plan' ? '이번 순회 중' : mins === null ? '—' : mins < 14 * 60 ? '오늘 14:00' : '내일 09:00';
    if(V61) dt.next = nextM;   // [12/10] 조치 시작 때 요청에 남김(관제 돌아간 뒤 "14:00 재측정" 글)
    const RQ = (V7 || V61) && isHit && st !== 'done' ? REQ[dt.mi + '|' + k + '|' + wp] : null;   // [12/10] v6.1 도 요청 뒤 칸(reqSide61)
    const DN = FIN72 && RQ && RQ.st === 'done';   // [12/21 v6.2 디자이너] 조치 완료 = 측정 사실(값, 판정)은 남기고 끄는 힘만 낮춤: 번호 회색, 판정 면 → 테, 이력 줄 면 뺌
    // [11/10 v7] 넘은 지점이 둘 이상이면(목록 카드 '위험 1 외 1곳') 판정 카드 머리 오른쪽에 지점 고르기 — 상세가 한 곳만 보여 나머지를 찾을 수 없었다
    const spots = V7 && its.length > 1 ? `<div class="jsp" role="group" aria-label="기준을 넘은 지점 ${its.length}곳">${its.map(it => { const w2 = wpOf(it), on = w2===wp, R2 = REQ[dt.mi + '|' + k + '|' + w2];
      return `<button type="button" class="jsp-b${on ? ' on' : ''}" data-dk="${k}" data-dw="${w2}" aria-pressed="${on}">${R2 ? rqBadge(R2) : `<span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${it[0]}">${WORD[it[0]]}</span>`}${FIN72 && window.ds ? window.ds.wp(+(String(w2).match(/\d+/) || [0])[0], { small: true }) : `<b>${w2}</b>`}<span>${it[2].split(' ').slice(1).join(' ')}</span></button>`; }).join('')}</div>` : '';
    const actS = RQ ? (V61 ? rqLine(RQ) : RQ_WORD[RQ.st]) : !isHit ? (st==='plan' ? '—' : '필요 없음') : st==='done' || x[4] ? `${x[4] || '10:17'} 요청됨` : '요청 전';   // 요청 시각은 x[4](data-req 가 적는다)
    const wpNm = isHit ? x[2].split(' ').slice(1).join(' ') : '', wpNo = /^WP-(\d+)/.exec(wp);
    const jloc = V61 ? `<span class="jloc">${wpNo && window.ds ? window.ds.wp(parseInt(wpNo[1], 10), { tone: !DN && (st === 'crit' || st === 'warn') ? st : '', cls: 'jloc-wp', attrs: `role="img" aria-label="${FIN72 ? wpT(dt.mi, wp) : wp}"` }) : `<b>${wp}</b>`}${wpNm ? `<span>${wpNm}</span>` : ''}${FIN72 ? '' : `<time class="jloc-t">${DN ? '' : x[3] ? `<span class="ds-meas">${x[3]}</span> 측정` : st === 'plan' ? '이번 순회 중' : ''}</time>`}</span>` : '';   // 발생시간은 위치 줄 오른쪽(정보 줄에서 옮김)   // [12/10 디자이너] 발생위치는 판정 머리 맨 위(아래 정보 줄에서 뺌)
    const jinfo = [['발생위치', `${wp}${isHit ? ' ' + x[2].split(' ').slice(1).join(' ') : ''}`, ''], [isHit ? '발생시간' : '측정 시간', x[3] || '—', ''], ['조치 상태', actS, ''], ['다음 측정', nextM, '']]
      .filter(([l]) => !(V61 && l === '발생위치')).map(([l, v, c], n) => {
        // [11/23 디자이너] v7 발생위치는 WP-nn 대신 웨이포인트 번호 원(알림 센터 · 관제 알림 목록과 같은 .ds-wp.is-s)
        const m = n === 0 && D7 && window.ds && /^WP-(\d+)\s*(.*)$/.exec(v);
        const h = m ? `<span class="sf-wpv">${window.ds.wp(parseInt(m[1], 10), { small: true, cls: 'sf-wp', attrs: `role="img" aria-label="WP-${m[1]}"` })}<span>${m[2]}</span></span>` : v;
        return `<div><span>${l}</span><b class="${c}" title="${v}">${h}</b></div>`; }).join('');
    /* [12/22 v6.2 클라이언트 피드백] 판정+영상 칸은 라이브 — 조치 완료(관제사 확인) 뒤에는 조치되어 정상인 지금 값으로(값, 구간 막대, 보호구 칸, 영상 모두 정상).
     *   넘었던 측정 사실은 측정 이력 목록과 그래프에 남음. 지금 값은 시안 값(지난 회 정상 값과 같은 셈) */
    const jv62 = !DN ? jv : (() => { const pv = k === '안전감지' ? '0' : isRange ? String((limLo + limHi) / 2) : OKV[k] || pastV(0), lvN = parseFloat(pv);   // 개요 카드, 표의 정상 값(OKV)과 같은 값. 범위 계기는 범위 가운데(정상 사진 바늘 0.70)
      const lv = k === '안전감지' ? '0명' : isNaN(lvN) ? pv : cd ? `${lvN.toFixed(decs)}${cd[4] === '%' ? '%' : cd[4]}` : `${lvN.toFixed(decs)}${vUnit}`;
      const trk = k === '안전감지' ? (window.ds && ds.equip ? ds.equip([['안전모', 0, 'helmet'], ['안전조끼', 0, 'vest'], ['안전화', 0, 'boot']], {label: '장비별 미착용 인원, 모두 0명, 정상'}) : '')
        : zg && !isNaN(lvN) && window.ds && ds.zone ? ds.zone(Object.assign({v: lvN, st: 'ok', cls: 'is-mono', fmt: q => q ? q.toFixed(zd) : '0', label: `${jwhat} ${lv}, 정상`}, zg)) : '';
      return `<div class="jmain"><h5>${k === '안전감지' ? '보호구 미착용' : jwhat}</h5><b class="jn ok">${lv}</b></div>${trk}`; })();
    const judge = V6 ? `<div class="lvA s1 jx ${DN ? 'ok is-closed is-live-ok' : st}"><div class="jtop"><div class="jrow">${V61 ? jloc : RQ ? rqBadge(RQ) :`<span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${st}">${WORD[st]}</span>`}${V7 || V61 ? '' : `<span class="jk">${k}</span>`}${spots}</div>${FIN72 ? `<div class="jlv"><span class="lvh ds-badge is-plain ds-i-dot is-live jlive" title="영상과 센서를 실시간으로 받는 중">라이브</span>${DN ? '' : x[3] ? `<time class="jlv-t"><span class="ds-meas">${x[3]}</span> 측정</time>` : st === 'plan' ? '<time class="jlv-t">이번 순회 중</time>' : ''}</div>` : ''}${jv62}</div>${V61 ? '' : `<div class="jinfo">${jinfo}</div>`}</div>`   // [12/10 디자이너] v6.1 정보 줄 없음(발생시간 → 위치 줄, 조치 상태 → 오른쪽 칸과 측정 이력, 다음 측정 → 측정 이력 예정 줄)
      : `<div class="lvA s1 ${st}">${step('이상 판정')}<div class="tt"><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${st}">${WORD[st]}</span><h5>${k}, ${isHit ? x[1] : st==='plan' ? '측정 전' : '정상 범위 ' + x[1]}</h5></div>${loc}${cond}</div>`;
    // [11/02 v6] 측정 이력(11/02 "재발 여부" 에서 이름 바꿈 — 관제에서 익숙한 말, 반복 판단은 꼬리표가 한다) — Figma 처럼 네 줄을 다 보이고(줄 32 라 접을 만큼 길지 않다), 결론(처음 넘음 · 반복)은 머리 오른쪽 꼬리표로
    // [12/09 디자이너] v6.1 — 측정 이력은 표 대신 꺾은선 그래프(공통 .ds-history + APRISM_HIST, 안전진단 v8 과 같은 그림, 같은 데이터 규칙). 머리 줄(처음 넘음, 반복)은 그대로
    const H8 = V61 && window.APRISM_HIST ? (() => { const cd = COND[k], numOf = q => { const mm = String(q || '').match(/-?\d+(?:\.\d+)?/); return mm ? +mm[0] : NaN; };
      const o = {k, wp, mono: FIN72, st: st === 'done' ? 'crit' : st, t: x[3] || '', hist: hist.slice(0, 3), todayAct: RQ ? rqLine(RQ) : st === 'done' ? RQ_DONE : '요청 전'};
      if(k === '안전감지') Object.assign(o, {g:'count', v: st === 'ok' || st === 'plan' ? 0 : 1});
      else if(k === '계기인식') Object.assign(o, {range:[.6, .8], c:.85, v: isNaN(numOf(x[1])) ? .7 : numOf(x[1])});
      else if(cd) Object.assign(o, {w:cd[2], c:cd[3], u:cd[4], v: isNaN(numOf(x[1])) ? (cd[2] * .8) : numOf(x[1])});
      else return '';
      if(RQ) o.req = Object.assign({t: DN ? RQ.t3 : RQ.t, lab: FB ? '요청' : DN ? '완료' : '시작', next: String(nextM).replace(/^오늘\s*/, '')}, FB ? {nlab: '다음 측정'} : {});
      else if(/\d:\d\d/.test(nextM)) o.req = {nlab: '다음 측정', next: String(nextM).replace(/^오늘\s*/, '')};   // [12/10 디자이너] 조치 전에도 다음 측정 자리(정보 줄에서 옮김)   // [12/10] 그래프에 요청 시각과 다음 측정 자리
      return `<div class="h61-g">${APRISM_HIST.html(o, histPer, {compact: true, head: FIN72, note: histPer === '6M' ? '발생 지점 주 최고값' : '발생 지점 하루 최고값'})}</div>`;   /* [12/10 디자이너] 무엇을 찍었는지는 제목이 아니라 기간 아래 정보 글 */ })() : '';
    // [12/10 디자이너] v6.1 측정 이력 = 위 목록(v6 표, 최근 4회) + 아래 그래프(꺾은선, 기간 고르기) 둘 다. 칸은 상세 아래 끝까지 늘고 그래프가 남는 높이를 채움
    /* [12/15 디자이너] 맨 아래 예정 줄은 측정값 칸을 비우고 조치 칸에 "다음 측정 예정"(값 칸에 긴 글이 혼자 튀어 보였음)
     * [12/15 디자이너] v6.1 측정 이력 목록 = 알림센터 알림 표 줄과 같은 꼴(공통 .ds-table-head, .ds-table-row + .ac-stripe 띠, .ds-table-mark 단계 아이콘)
     *   판정 칩 칸 없음 — 위험, 주의는 왼쪽 띠와 아이콘(위험 줄은 면 색까지), 정상과 예정은 아이콘 없음. 오늘 줄 처리 상태는 조치 칸
 *   [12/15 디자이너] 맨 앞 아이콘 칸 뺌(정상 줄이 많아 빈칸으로 보였음) — 아이콘은 측정값 앞에 붙임 */
    const t61 = (() => { if(!V61) return '';
      const SEV = {crit:'critical', warn:'warning', done:'critical'}, ICO = {critical:'--ic-error', warning:'--ic-warning'}, LB = {crit:'위험', warn:'주의', done:'위험', ok:'정상', plan:'예정'};
      const row = ([t, val, s2, a], n) => { const sv = SEV[s2] || s2, act = n === 3 && RQ ? rqLine(RQ) : a;
        return `<div class="ds-table-row h61-row${DN && n === 3 ? ' is-closed' : ''}" role="row" data-sev="${sv}"><span class="ac-stripe" aria-hidden="true"></span><span class="h61-t" role="gridcell">${FIN72 ? String(t).replace(/^(.*?)\s*(\d{1,2}:\d\d)$/, '<span class="h61-d">$1</span><span class="h61-hm">$2</span>') : t}</span><span class="h61-v" role="gridcell" aria-label="${LB[s2] || ''} ${val}">${ICO[sv] ? `<span class="i i-16 h61-ic" style="--i:var(${ICO[sv]})" title="${LB[s2]}" aria-hidden="true"></span>` : ''}${val}</span><span class="h61-a${act && act !== '조치 없음' && s2 !== 'plan' ? ' on' : ''}" role="gridcell" title="${act || ''}">${act || ''}</span></div>`; };
      const rows = hist.map(row).join('') + (/\d:\d\d/.test(nextM) ? row([nextM, '', 'plan', '다음 측정 예정'], 4).replace('h61-row"', DN ? 'h61-row is-next is-up"' : 'h61-row is-next"') : '');
      return `<div class="sth"><b>측정 이력</b>${V7 ? '' : `<span class="hfl ${rep3 ? 'is-rep' : ''}">${rep3 ? '반복' : isHit ? '처음 넘음' : '계속 정상 범위'}</span>`}</div><div class="h61-tb" role="grid"><div class="ds-table-head h61-row" role="row"><span class="h61-t" role="columnheader">측정 시각</span><span class="h61-v" role="columnheader">측정값</span><span class="h61-a" role="columnheader">조치</span></div><div class="h61-body ds-scroll">${rows}</div></div>` + H8; })();
    const histV6 = t61 || (V61 ? '' : H8) || `<div class="sth"><b>측정 이력</b>${V7 ? '' : `<span class="hfl ${rep3 ? 'is-rep' : ''}">${rep3 ? '반복' : isHit ? '처음 넘음' : '계속 정상 범위'}</span>`}</div>${V61 ? '<div class="hist-hd" aria-hidden="true"><span>측정 시각</span><span>측정값</span><span>판정</span><span>조치</span></div>' : ''}<div class="hist${V61 ? ' ds-scroll' : ''}">${hist.map((h, n) => n===3 && RQ ? (V61 ? hiRow(h, n) : hiRow(h, n).replace(/<span class="verdict-chip [^"]*">[^<]*<\/span>/, rqBadge(RQ))).replace(/<span class="hia[^"]*">[^<]*<\/span>/, `<span class="hia on">${rqLine(RQ)}</span>`) : hiRow(h, n)).join('')}${V61 && /\d:\d\d/.test(nextM) ? hiRow([nextM, '다음 측정', 'plan', ''], 4).replace('class="hi ', 'class="hi is-next ') : ''}</div>` + (V61 ? H8 : '');
    // [12/10 v6.1] 돌아가기 → 갈 곳 이름(들어온 범위: 전체 미션, M번호). 전체 미션에서 들어오면 상세 동안 상단 탭은 그 미션이라 [돌아가기]가 어디로 가는지 안 보였음
    const backTo = V61 ? (scope==='all' ? '전체 미션' : ((window.APRISM_MISSION_NO && APRISM_MISSION_NO(M[scope].mis)) || M[scope].mis)) : '';
    // [12/22 v6.2 클라이언트 피드백] 상세 3칸: 판정+영상(라이브라 '영상 확인' 제목 뺌, 한 판) | 측정 이력(상세 위 끝부터 아래 끝까지) | 조치 진행
    return `<div class="dtop"><button type="button" class="btn btn-secondary bkx" data-dback="1"${backTo ? ` aria-label="${backTo}${scope==='all' ? '으로' : '로'} 돌아가기"` : ''}><span class="i i-16" style="--i:var(--ic-chevron-left)" aria-hidden="true"></span>${backTo || '돌아가기'}</button><div class="tbs${V61 ? ' ds-seg dtab61' : D7 ? ' ds-tab-chip is-fill' : ''}">${tabs}</div></div>
      <div class="dB${FIN72 ? ' is-3c' : ''}">${FIN72 ? `
        <div class="dBm is-one">${judge}<div class="lvA s2">${!isHit ? '<span class="why1">시안용 예시 이미지(같은 감지의 사진)</span>' : ''}${DN ? media.replace(md[1], MD(k, 'ok', mi)[1]) : media}</div></div>
        <div class="dBc"><div class="lvB${H8 ? ' is-h61' : ''}">${histV6}${again}</div></div>` : `
        <div class="dBm">
          ${judge}
          <div class="dBr2${V6 && bigD && canBig && !V61 ? ' is-big' : ''}">
            <div class="lvA s2">${step('영상 확인')}${!isHit ? '<span class="why1">시안용 예시 이미지(같은 감지의 사진)</span>' : ''}${media}</div>
            <div class="dBc"><div class="lvB${V61 && H8 ? ' is-h61' : ''}">${V6 ? histV6 : step('재발 여부') + histHtml}${again}</div>
              ${V7 || V61 || (V6 && !lks.length) ? '' : `<div class="lvB s4 ref">${relHead}${relB}</div>`}</div>
          </div>
        </div>`}
        <div class="lvD">${V6 ? '' : step('조치 결정')}${RQ ? (V61 ? reqSide61(sug, RQ, nextM, k, dt.mi + '|' + k + '|' + wp) : reqSide(sug, RQ, nextM)) : side}</div>
      </div>${dt.from ? `<div class="rtbar" role="group" aria-label="동시 발생에서 이동함"><span class="ri" aria-hidden="true">↩</span><button type="button" class="rtb" data-dret="1">${dt.from.k}로 돌아가기</button><button type="button" class="rtx" data-dretx="1" aria-label="돌아가기 닫기">✕</button></div>` : ''}${V61 && bigD && canBig ? `<div class="modal-scrim sf-big" data-bigx="1"><div class="modal sf-big-m" role="dialog" aria-modal="true" aria-labelledby="sfBigT">
        <div class="modal-head"><div class="modal-titles is-stacked"><h2 class="t-heading-3" id="sfBigT">${k} ${heat ? '원본과 히트맵' : '원본'}</h2><p class="t-body-2 modal-sub">${wp}${isHit ? ' ' + x[2].split(' ').slice(1).join(' ') : ''}, ${DN ? (RQ.t3 || '') + ' 조치 완료, ' : x[3] ? x[3] + ' 측정, ' : ''}${m.robot}</p></div>
        <button type="button" class="icon-button modal-close" data-bigd="1" aria-label="닫기"><span class="i i-16" style="--i:var(--ic-close)" aria-hidden="true"></span></button></div>${DN ? bigIn.split(md[1]).join(MD(k, 'ok', mi)[1]).replace(/<span class="heat"><\/span>/, '') : bigIn}</div></div>` : ''}`;
  }
  const STD = {'안전감지':'미착용 0명','누출감지':'55% 미만','온도감지':'40 ℃ 미만','계기인식':'0.60 ~ 0.80 MPa','이상음향':'19.0 미만','부분방전':'8.60 미만'};
  const SHORT = {'안전벨트 미착용 1명':'1명','안전모 미착용 1명':'1명','누출 의심 1곳':'62%','최고 48.6 ℃':'48.6','압력 편차 1건':'0.79','압력 0.86 MPa':'0.86','이상 점수 20.4':'20.4','CH1 이상 점수 9.05':'9.05','압력 0.84 MPa':'0.84','누출 의심도 81%':'81%','최고 41.8 ℃':'41.8','최고 71.2 ℃':'71.2'};
  const cellV = x => `<span class="tv ${x[0]}">${SHORT[x[1]] || x[1]}</span>`;
  // 표: 미션 하나 = 행 감지 × 열 지점(위 E 표와 같은 축), 전체 = 행 감지 × 열 미션
  // 미션의 지점(시안용): 넘은 지점 + 나머지 측정 지점 + 예정 지점, 지점 번호 순
  function spotsOne(i){
    const m = M[i], fl = {};
    K.forEach(k => { itemsOf(i, k).forEach(x => { if(x && x[0] !== 'ok'){ const wp = x[2].split(' ')[0]; (fl[wp] = fl[wp] || {t:x[3], ks:{}}).ks[k] = x; } }); });   // 한 감지에 여러 곳(rs)이면 모두
    const any = Object.keys(fl)[0] || 'WP-01', pre = any.slice(0, -2);   // 넘은 곳이 없는 미션(완료 · 모두 정상)도 WP-01 꼴로
    const id = n => pre + String(n).padStart(2, '0');
    const meas = new Set(Object.keys(fl)); let n = 1;
    while(meas.size < m.done){ if(!fl[id(n)]) meas.add(id(n)); n++; }
    const plan = []; while(plan.length < m.total - m.done){ if(!meas.has(id(n))) plan.push(id(n)); n++; }
    const list = [...meas].sort().map(w => ({w, t:fl[w] ? fl[w].t : '', ks:fl[w] ? fl[w].ks : {}, plan:false})).concat(plan.map(w => ({w, t:'', ks:{}, plan:true})));
    return list;
  }
  // 미션 하나의 표 = 위 확정 E 표와 같은 모양(행 감지, 열 순회 순서의 지점, 지금 지점 강조, DELTA 메모)
  const E_SP0 = [['WP-01','09:31',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01')],['WP-02','09:52',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01')],['WP-03','10:11',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01')],['WP-04','10:12',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01')],['WP-05','10:14',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01')],['WP-06','10:15',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01')],['WP-07','10:16',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01')],['WP-08','10:20',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01'),1],['WP-09','10:24',(window.APRISM_ROBOT ? APRISM_ROBOT('r01') : 'Robot 01'),1]], E_NOW0 = 'WP-07', E_ROWS0 = [
    {n:'안전감지', src:'영상', s:'crit', rep:'1명', wp:'WP-07', std:'미착용 0명', memo:('WP-07 ' + (window.APRISM_PLACE ? APRISM_PLACE('pl05') : '고소 작업 발판') + ' 안전벨트 미착용'), c:{'WP-01':['ok','0명'],'WP-04':['ok','0명'],'WP-07':['crit','1명']}},
    {n:'누출감지', src:'영상 + 열화상', s:'warn', rep:'62%', wp:'WP-03', std:'55% 미만', memo:'같은 냉각수 계통 WP-05 온도, 음향도 기준 초과', c:{'WP-03':['warn','62%'],'WP-04':['ok','9%'],'WP-05':['ok','12%'],'WP-09':['plan']}},
    {n:'온도감지', src:'열화상', s:'warn', rep:'48.6 ℃', wp:'WP-05', std:'40 ℃ 미만', memo:'평소 36.2 ℃ 대비 +12.4 ℃', c:{'WP-01':['ok','29.8'],'WP-02':['ok','31.4'],'WP-03':['ok','30.2'],'WP-04':['ok','32.1'],'WP-05':['warn','48.6'],'WP-06':['ok','33.0'],'WP-08':['plan']}},
    {n:'계기인식', src:'영상', s:'crit', rep:'0.86 MPa', wp:'WP-04', std:'0.60 ~ 0.80', memo:'N₂ 배관 압력 상한 초과, 최근 3회 잇달아 오름', c:{'WP-02':['ok','0.71'],'WP-04':['crit','0.86'],'WP-09':['plan']}},
    {n:'이상음향', src:'마이크', s:'warn', rep:'20.4', wp:'WP-05', std:'19.0 미만', memo:'저주파 대역 에너지 증가, 베어링 마모 패턴과 비슷', c:{'WP-01':['ok','8.2'],'WP-05':['warn','20.4'],'WP-06':['ok','7.6'],'WP-08':['plan']}},
    {n:'부분방전', src:'PD 센서', s:'warn', rep:'9.05', wp:'WP-06', std:'8.60 미만', memo:'CH1만 주의, CH2와 CH3은 정상 범위', c:{'WP-06':['warn','9.05']}},
  ];
  const SRC = {'안전감지':'영상','누출감지':'영상 + 열화상','온도감지':'열화상','계기인식':'영상','이상음향':'마이크','부분방전':'PD 센서'};
  const OKV = (window.APRISM_ALERTS7 && window.APRISM_ALERTS7.okv) || {'안전감지':'0명','누출감지':'9%','온도감지':'31.0','계기인식':'0.70','이상음향':'7.9','부분방전':'6.4'};   // [12/23] 값 한 곳 = alert-data-v7.js okv(관제 지점 팝오버도 읽음)
  const MEMO = {'1|온도감지':'10:15 새로 넘음, 직전 순회보다 +18.9 ℃','1|계기인식':'PG-A3 상한 초과, 계기 점검 필요','1|부분방전':'CH1만 주의, 같은 전기 계통 변압기 과열','2|누출감지':'지하 3층 순회 끝, 13:00 전까지 다시 못 잼. CCTV 사각 구간','2|온도감지':'지하 3층에서 측정, 평소보다 +6.3 ℃'};
  // [11/10 v7] 알림 데이터 한 곳의 문장 → 표 칸 짧은 값(62% · 1명은 그대로, 나머지는 숫자만 — 위 SHORT 와 같은 꼴)
  if(S7) S7.forSafety().forEach(s => { SHORT[s.cell[1]] = /%|명$/.test(s.value) ? s.value : s.value.split(' ')[0]; });
  if(V6){   // [10/30 v6] 관제 알림 값 — 표 칸 짧은 값 · 메모
    Object.assign(SHORT, {'이상 점수 21.6':'21.6', '차압 312 Pa':'312', '압력 0.62 MPa':'0.62', '최고 68.4 ℃':'68.4', '압력 7.9 bar':'7.9', '이상 점수 9.41':'9.41'});
    Object.assign(MEMO, {'1|계기인식':'HEPA 필터 차압이 교체 기준을 넘음, 최근 3회 잇달아 오름. WP-04 N₂ 압력도 정상 범위 아래',
      '2|온도감지':'베어링 표면 68.4 ℃, 주변보다 31 ℃ 높음', '2|계기인식':'토출 압력이 정상 범위(8.2 ~ 8.8) 아래, 흡입 필터 막힘 가능성', '2|부분방전':'PRPD 패턴이 코로나 방전 유형과 같음', '2|이상음향':'저주파 대역 에너지 증가, 베어링 마모 패턴과 비슷'});
  }
  function eData(i){
    if(i===0){ const m = M[0];
      const rows = E_ROWS0.map(r => { const x = m.r[r.n], c = Object.assign({}, r.c);
        if(m.rs && m.rs[r.n]) m.rs[r.n].forEach(it => { c[wpOf(it)] = [it[0], SHORT[it[1]] || it[1]]; });
        else if(x && x[0] !== 'ok' && c[wpOf(x)]) c[wpOf(x)] = [x[0], c[wpOf(x)][1]];
        return Object.assign({}, r, {s:x ? x[0] : r.s, c}); });
      return {sp:E_SP0, now:E_NOW0, rows}; }
    const m = M[i], list = spotsOne(i);
    let tt = 9 * 60 + 50; const sp = list.map(p => { const t = p.t || (String(Math.floor(tt / 60)).padStart(2, '0') + ':' + String(tt % 60).padStart(2, '0')); tt += 4; return [p.w, t, m.robot, p.plan ? 1 : 0]; });
    sp.sort((x, y) => x[3] - y[3] || (x[1] < y[1] ? -1 : 1));
    if(V6){   // [10/30 v6] 시각을 지점 번호 차례로 — 넘은 곳의 시각(관제 알림)은 그대로, 나머지 측정 지점은 그 사이를 4분씩, 예정은 마지막 측정 뒤로. 예전엔 WP-02 09:44 → WP-01 09:50 처럼 거꾸로 섰다
      const mn = t => parseInt(t.slice(0, 2)) * 60 + parseInt(t.slice(3)), hh = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
      const ms = sp.filter(x => !x[3]).sort((x, y) => x[0] < y[0] ? -1 : 1), hit = new Set(list.filter(p => p.t).map(p => p.w));
      const fi = ms.findIndex(x => hit.has(x[0]));
      let t = fi < 0 ? 9 * 60 + 50 : mn(ms[fi][1]) - 4 * fi;
      ms.forEach(x => { if(hit.has(x[0])) t = Math.max(t, mn(x[1])); else x[1] = hh(t); t += 4; });
      sp.filter(x => x[3]).forEach(x => { x[1] = hh(t); t += 4; });
      sp.sort((x, y) => x[3] - y[3] || (x[0] < y[0] ? -1 : 1));
    }
    const meas = sp.filter(x => !x[3]), now = m.done < m.total && meas.length ? meas[meas.length - 1][0] : '';
    const rows = K.map((k, ki) => { const x = m.r[k]; if(!x){ const why = naOf(i, k); return {n:k, src:SRC[k], s:'na', na:why, std:STD[k], memo:why==='sensor' ? m.robot + '에 센서가 달려 있지 않음' : '이 미션에서 판정하지 않음', c:{}}; }
      const c = {}, cnt = x[0]==='ok' ? (parseInt(x[2].replace(/\D/g, '')) || 3) : 3; let n = 0;
      const hits = itemsOf(i, k).filter(y => y && y[0] !== 'ok');
      sp.forEach(([w, , , pl], si) => { const hx = hits.find(y => y[2].startsWith(w + ' '));
        if(hx){ c[w] = [hx[0], SHORT[hx[1]] || hx[1]]; n++; return; }
        if((si + ki) % 2) return;
        if(pl){ c[w] = ['plan']; return; }
        if(n < cnt){ c[w] = ['ok', OKV[k]]; n++; } });
      return {n:k, src:SRC[k], s:x[0], std:STD[k], memo:x[0]==='ok' ? '모두 정상 범위' : (MEMO[i + '|' + k] || ''), c}; }).filter(Boolean);
    return {sp, now, rows};
  }
  /*
   * [12/09 디자이너] v6.1 미션 표 — 행과 열을 바꿈: 행 = 지점(로봇이 지나는 순서, 예정은 아래), 열 = 감지 6종(폭 고정이라 가로 스크롤 없음).
   *   열 머리는 카드 보기 머리 줄과 같음(감지 아이콘 + 이름 + 기준) + 그 감지의 판정 배지. 줄 높이 40. DELTA 메모는 표 맨 아래 줄(감지 열마다)
   *   지점 이름은 넘은 곳 데이터에만 있어 그 지점만 이름을 붙임
   */
  function tableOne61(i){
    const {sp, now, rows} = eData(i), nm = {};
    K.forEach(k => itemsOf(i, k).forEach(y => { if(y && y[2]){ const w = y[2].split(' ')[0]; if(/^WP-?\d/.test(w)) nm[w] = y[2].slice(w.length).trim(); } }));
    const ic = k => window.ds && ds.detectIcon ? ds.detectIcon(k) : '';
    /* [12/14 디자이너] 열 머리 판정 뱃지는 뺌(칸 타일이 이미 단계를 말함, 전체 미션 표와 같은 꼴). 판정 안 하는 열만 기준 자리에 회색 글 */
    const head = `<tr><th class="c-wp">지점</th><th class="c-t">측정 시각</th>${rows.map(r => `<th class="c-k r-${r.s}"><span class="kh"><b>${ic(r.n)}${r.n}</b></span><small>${r.s==='na' ? NAW[r.na] : r.std}</small></th>`).join('')}</tr>`;
    const body = sp.map(([w, t, , pl]) => `<tr class="${w===now ? 'now' : ''}${pl ? ' plan' : ''}"><td class="c-wp">${window.ds ? `<span class="cw61">${ds.wp(+(String(w).match(/\d+/) || [0])[0], { small: true })}<span>${FIN72 ? (nm[w] || '') : (nm[w] || w)}</span></span>` : `<b>${w}</b>${nm[w] ? `<span>${nm[w]}</span>` : ''}`}</td><td class="c-t">${pl ? '예정 ' : ''}${t}</td>${rows.map(r => { const v = r.c[w];
        if(r.s==='na') return '<td class="c-k na"></td>';
        if(!v) return '<td class="c-k"><i class="nil"></i></td>';
        /* [12/14 디자이너] 전체 미션 표와 같은 꼴: 경보 칸은 옅은 단계 바탕 타일 + ▲ 12 + 값 굵게 단계 글자색, 정상은 값만 회색 글, 예정은 회색 글. 칸 전체를 누름 */
        if(v[0]==='plan') return '<td class="c-k tc61 is-plan"><div class="t61b"><span class="t61-ok">예정</span></div></td>';
        const lab = `${r.n} ${WORD[v[0]] || ''} ${v[1]}, ${FIN72 ? wpT(i, w) : w}`;
        if(FIN72 && (v[0]==='crit' || v[0]==='warn') && (REQ[i + '|' + r.n + '|' + w] || {}).st === 'done' && OKV[r.n]) return `<td class="c-k tc61 is-ok" data-dk="${r.n}" data-dm="${i}" data-dw="${w}" data-val="${OKV[r.n]}" tabindex="0" role="button" aria-label="${r.n} 정상 ${OKV[r.n]}, ${FIN72 ? wpT(i, w) : w}, 조치 완료"><div class="t61b"><span class="t61-ok ds-meas">${OKV[r.n]}</span></div></td>`;   // [12/22 v6.2 클라이언트 피드백] 표도 라이브 — 조치 완료면 정상인 지금 값(카드, 상세와 같은 OKV)
        if(v[0]==='ok') return `<td class="c-k tc61 is-ok" data-dk="${r.n}" data-dm="${i}" data-dw="${w}" data-val="${v[1]}" tabindex="0" role="button" aria-label="${lab}"><div class="t61b"><span class="t61-ok ds-meas">${v[1]}</span></div></td>`;
        return `<td class="c-k tc61 is-${v[0]}" data-dk="${r.n}" data-dm="${i}" data-dw="${w}" data-val="${v[1]}" tabindex="0" role="button" aria-label="${lab}"><div class="t61b"><span class="t61-v"><span class="i i-12" style="--i:var(--ic-${v[0] === 'crit' ? 'error' : 'warning'})" aria-hidden="true"></span><span class="t61-n"><b class="ds-meas">${v[1]}</b></span></span></div></td>`; }).join('')}</tr>`).join('');
    const memo = `<tr class="memo"><td class="c-m0" colspan="2"><span class="dlogo"><i></i><i></i><i></i></span>DELTA 메모</td>${rows.map(r => `<td class="c-k"><div class="mm61" title="${String(r.memo || '').replace(/<[^>]*>/g, '').replace(/WP-(\d+)/g, (a, n) => FIN72 ? `${+n}번` : a).replace(/"/g, '&quot;')}">${FIN72 ? wpIn(r.memo) : r.memo}</div></td>`).join('')}</tr>`;
    /* [12/14 디자이너] DELTA 메모 줄은 머리 바로 아래(판정 → 왜 → 지점 값 순서). 고정은 안 함, 칸 글은 두 줄까지(넘치면 … + 올리면 전체) */
    return `<div class="ewrap is-t61"><table class="mx2">${head}${memo}${body}</table></div>`;
  }
  function tableOne(i){
    if(V61) return tableOne61(i);
    const {sp, now, rows} = eData(i);
    const head = `<tr><th class="c-n">감지</th><th>판정</th><th>기준</th>${sp.map(([w, t, r, p]) => `<th class="c-wp ${w===now ? 'now' : ''} ${p ? 'plan' : ''}" data-col="${w}"><b>${w}</b><span>${p ? '예정 ' : ''}${t}</span><span class="rb">${r}</span></th>`).join('')}<th class="c-m dmh"><span class="dlogo"><i></i><i></i><i></i></span>DELTA 메모</th></tr>`;
    const body = rows.map(r => `<tr class="r-${r.s}"><td class="c-n"><span class="bar"></span><b>${r.n}</b><span class="src">${r.src}</span></td>
      <td><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${r.s}">${r.s==='na' ? NAW[r.na] : WORD[r.s]}</span></td><td class="c-std">${r.std}</td>
      ${sp.map(([w]) => { const v = r.c[w], cls = `c-wp ${w===now ? 'now' : ''}`;
        if(!v) return `<td class="${cls}" data-col="${w}"><i class="nil"></i></td>`;
        if(v[0]==='plan') return `<td class="${cls}" data-col="${w}"><span class="cv plan${D7 ? ' ds-badge is-plan' : ''}">예정</span></td>`;
        return `<td class="${cls}" data-col="${w}"><span class="cv ${v[0]}${D7 ? ' ds-badge is-' + v[0] : ''}" data-dk="${r.n}" data-dm="${i}" data-dw="${w}">${D7 ? '' : '<i></i>'}${v[1]}</span></td>`; }).join('')}
      <td class="c-m">${r.s==='na' ? r.memo : '<span class="dmm"><span class="dlogo"><i></i><i></i><i></i></span><span>' + r.memo + '</span></span>'}</td></tr>`).join('');
    return `<div class="ewrap"><table class="mx">${head}${body}</table></div>`;
  }


  /* [12/14 디자이너] v6.1 전체 미션 표 — 위치 표시를 관제 알림 목록과 같은 꼴로: 층 꼬리표(.ds-floor) + 번호 원(.ds-wp.is-s 16) + 지점 이름.
     미션 칸: 이름 → 위치 줄(층 꼬리표 + 마지막으로 지난 지점 번호 원 + 이름) → 글 한 줄(Robot 01 수행 중, 측정 7/20곳). 감지 칸: 값 크게 → 단계 색 번호 원 + 지점 이름 → 시각(+ 외 n곳), 옅은 단계 바탕 */
  const wpNo = w => +(String(w).match(/\d+/) || [0])[0];
  function wpName61(i, w){ for(const k of K) for(const y of itemsOf(i, k)) if(y && y[2] && y[2].split(' ')[0] === w) return y[2].slice(w.length).trim(); return ''; }
  /* [12/14 디자이너] 조치 전 개수는 미션 제목 줄 오른쪽(할 일 수라 회색 줄에 묻지 않음), 로봇과 측정은 전체 미션 표와 같은 회색 글 한 줄(지금/다음 아래).
     안전진단 v6.1 지도 판 아래 요약 맨 위 — 지금(로봇이 마지막으로 지난 지점) / 다음(첫 예정 지점 + 예정 시각). 카드, 표 어느 보기에서도 같은 자리 */
  function atLine61(i){
    const m = M[i], sp = eData(i).sp || [], nw = nowOf(i), nx = sp.find(p => p[3]);
    const pt = w => `${ds.wp(wpNo(w), { small: true })}<span class="sfx-an">${wpName61(i, w) || (FIN72 ? '' : w)}</span>`;
    if(m.done >= m.total || !nw) return `<div class="sfx-at"><span class="sfx-ar"><span class="k">지금</span><span class="sfx-an">순회 끝</span></span></div>`;
    return `<div class="sfx-at"><span class="sfx-ar"><span class="k">지금</span>${pt(nw)}</span>${nx ? `<span class="sfx-ar"><span class="k">다음</span>${pt(nx[0])}<span class="sfx-atm">${nx[1]}</span></span>` : ''}</div>`;
  }
  function row61(m, i, w){
    const fl = (m.fls ? m.fls.map(f => f[0]) : [m.ab]).map(a => ds.floor(a)).join('');
    const nw = nowOf(i), nn = nw ? wpName61(i, nw) : '';
    const rb = `<small class="trb61">${m.robot} ${m.done >= m.total ? '완료' : '수행 중'}, 측정 ${m.done}/${m.total}곳</small>`;   /* [12/14 디자이너] 로봇, 상태, 측정 수는 회색 글 한 줄(태그, 막대를 넣어 보니 줄마다 꼴이 달라 울퉁불퉁 — 그림 꼴은 위치 줄 하나만) */
    const at = `<span class="tfl">${fl}${nw ? `${ds.wp(wpNo(nw), { small: true })}${nn ? `<span class="trn">${nn}</span>` : ''}` : ''}</span>`;   /* 관제 알림 목록 위치 줄과 같은 꼴: [B4] ⑦ 지점 이름(로봇이 마지막으로 지난 지점) */
    return `<tr class="${w}"><td class="tn"><span class="bar"></span><div class="tnw"><div class="tnt"><b class="fl2">${m.mis}</b>${rb}${at}${i===1 && !newSeen ? '<em class="nwm">새로</em>' : ''}</div></div></td>
        ${K.map(k => { const x = m.r[k]; if(!x) return '<td class="tc tc61 is-na"><div class="t61b"><span class="nat">' + NAW[naOf(i, k)] + '</span></div></td>';
          if(x[0]==='ok') return `<td class="tc tc61 is-ok" data-dk="${k}" data-dm="${i}" data-val="정상" tabindex="0" role="button" aria-label="${k} 정상"><div class="t61b"><span class="t61-ok">정상</span></div></td>`;
          /* [12/14 디자이너] 감지 칸 = 값(크게, 단계 글자색 + ▲ 12) → 단계 색 번호 원 + 지점 이름 → 시각(+ 외 n곳), 칸 면은 옅은 단계 바탕, 칸 전체를 누름 */
          const ww = x[2].split(' ')[0], nm = x[2].slice(ww.length).trim(), v = SHORT[x[1]] || x[1];
          if(FIN72 && (REQ[i + '|' + k + '|' + ww] || {}).st === 'done' && !moreTxt(i, k)) return `<td class="tc tc61 is-ok" data-dk="${k}" data-dm="${i}" data-val="정상" tabindex="0" role="button" aria-label="${k} 정상, 조치 완료"><div class="t61b"><span class="t61-ok">정상</span></div></td>`;   // [12/22 v6.2 클라이언트 피드백] 표 칸도 라이브 — 조치 완료(다른 넘은 지점 없음)면 정상 칸
          const mm = String(v).match(/^([\d.]+)\s*(.*)$/), num = mm ? mm[1] : v, unit = (mm && mm[2]) || ((String(x[1]).match(/[\d.]+\s*(MPa|℃)/) || [])[1] || '');
          const ic = `<span class="i i-12" style="--i:var(--ic-${x[0] === 'crit' ? 'error' : 'warning'})" aria-hidden="true"></span>`;
          return `<td class="tc tc61 is-${x[0]}" data-dk="${k}" data-dm="${i}" data-val="${v}" tabindex="0" role="button" aria-label="${k} ${x[0] === 'crit' ? '위험' : '주의'} ${v}, ${FIN72 ? wpT(i, ww) : ww}"><div class="t61b"><span class="t61-v">${ic}<span class="t61-n"><b class="ds-meas">${num}</b>${unit ? `<small>${unit}</small>` : ''}</span></span><span class="t61-w">${ds.wp(wpNo(ww), { small: true, tone: FIN72 && (REQ[i + '|' + k + '|' + ww] || {}).st === 'done' ? '' : x[0] })}<span>${nm || ww}</span></span><small class="t61-t"><time class="ds-meas">${x[3]}</time>${moreTxt(i, k) ? `, ${moreTxt(i, k).trim()}` : ''}</small></div></td>`; }).join('')}</tr>`;
  }
  function tableAll(){
    // 행 = 층(미션), 열 = 감지 6종. 카드 전체 보기와 같은 축
    const head = `<tr><th class="tn">미션, 층</th>${K.map(k => `<th class="tw"><b>${V61 && window.ds && ds.detectIcon ? ds.detectIcon(k) : ''}${k}</b><span>${STD[k]}</span></th>`).join('')}</tr>`;
    const body = M.map((m, i) => { const w = worst(i);
      if(V61 && window.ds) return row61(m, i, w);
      return `<tr class="${w}"><td class="tn"><span class="bar"></span><div class="tnw"><div class="tnt"><b class="fl2">${m.mis}</b><small>${flN(m)}</small><span class="trb"><i></i>${m.robot}${nowOf(i) ? ', ' + nowOf(i) + ' 지나 이동 중' : V6 ? '' : ', 순회 끝'}</span><small>측정 ${m.done}/${m.total}곳</small>${i===1 && !newSeen ? '<em class="nwm">새로</em>' : ''}</div></div></td>
        ${K.map(k => { const x = m.r[k]; if(!x) return '<td class="tc"><span class="nat">' + NAW[naOf(i, k)] + '</span></td>';
          if(x[0]==='ok') return `<td class="tc"><span class="cv ok${D7 ? ' ds-badge is-ok' : ''}" data-dk="${k}" data-dm="${i}">${D7 ? '' : '<i></i>'}${D7 ? '정상' : '정상 범위'}</span></td>`;
          return `<td class="tc"><span class="cv ${x[0]}${D7 ? ' ds-badge is-' + x[0] : ''}" data-dk="${k}" data-dm="${i}">${D7 ? '' : '<i></i>'}${SHORT[x[1]] || x[1]}</span><small class="twp">${x[2].split(' ')[0]}${moreTxt(i, k)}, ${x[3]}</small></td>`; }).join('')}</tr>`; }).join('');
    return `<div class="mtbw"><table class="mtb">${head}${body}</table></div>`;
  }

  const LAYB = () => `<span class="lyseg${D7 ? ' ds-seg' : ''}"><button type="button" data-lay="card" class="${D7 ? 'ds-tab ' : ''}${lay==='card' ? 'on' : ''}">카드</button><button type="button" data-lay="table" class="${D7 ? 'ds-tab ' : ''}${lay==='table' ? 'on' : ''}">표</button></span>`;   // [11/19 v7] 공통 CSS 구간 전환
  // 한 감지의 결과 목록. 넘은 것 먼저(위험 > 주의 > 요청됨), 같으면 최근 것 먼저. 맨 앞이 대표
  const isOpen = it => (it[0]==='crit' || it[0]==='warn') && !it[4];
  const wpOf = it => it[2].split(' ')[0];
  // [10/29] 전체 목록은 미션이 제목, 층은 보조 — 한 미션이 여러 층을 지나고 한 층에 미션이 여럿일 수 있어 층은 열쇠가 못 된다. 여러 층은 지나는 순서로
  const flN = m => m.fls ? m.fls.map(f => f[1]).join(' → ') : m.fl;
  function itemsOf(i, k){ const m = M[i]; if(m.rs && m.rs[k]) return m.rs[k].slice().sort((a, b) => (RANK[b[0]] - RANK[a[0]]) || (b[3] > a[3] ? 1 : -1)); return m.r[k] ? [m.r[k]] : []; }
  function sync(m, i){ if(!m.rs) return; Object.keys(m.rs).forEach(k => { m.r[k] = itemsOf(i, k)[0].slice(); }); }
  const moreTxt = (i, k) => { const n = itemsOf(i, k).length - 1; return n > 0 ? ' 외 ' + n + '곳' : ''; };
  const flOf = (m, w) => { if(!m.fls) return m.ab; const n = parseInt(w.slice(-2)); return (m.fls.find(f => n <= f[2]) || m.fls[m.fls.length - 1])[0]; };

  // 2D 탑뷰 지도: 관제 2D 지도 시안의 평면(B3, B4). 3F, 1F 평면은 아직 없어 B4, B3 평면을 대신 쓴다
  // [11/20] 평면 데이터(PLAN2)와 선 셈(tour2, pos2, cut2)은 mini-plan.js 한 곳에서 빌려 씀(예전엔 여기와 두 벌). 화면에 mini-plan.js 가 safety.js 보다 먼저 있어야 함
  const { PLAN2, tour2, pos2, cut2 } = window.APRISM_MINI;
  const PLANOF = {'3F':'B4', '1F':'B3', 'B4':'B4', 'B3':'B3'};
  let mapF = {}, mapT = null;
  // 지금 지점: 여러 층 미션은 순회 순서(층 순, 번호 순)의 마지막 측정 지점
  const nowOf = i => { const m = M[i], ed = eData(i); if(m.done >= m.total) return ''; if(!m.fls) return ed.now; const ms = ed.sp.filter(p => !p[3]).map(p => p[0]).sort(); return ms[ms.length - 1] || ''; };
  /*
   * [11/02 v6] 큰 지도(rich)의 로봇 = 관제 지도 3D 로봇(robot-spot.js)을 위에서 렌더한 그림(디자이너 "3D 탑뷰로").
   *   assets/img/safety/robot-top-spot.png · robot-top-wheel.png — 코가 위(-y). 지도에서는 가는 방향(+x)으로 90° 돌린다.
   *   휠 로봇은 Robot 05(모베드). 바닥 그림자는 지도에서 따로 깐다.
   */
  const robotTop = (m, u) => { const kind = robotKind(m), S = +u(30), h = (S / 2).toFixed(1);
    return `<ellipse class="${D7 ? 'ds-map-robot-sh' : 'rsh'}" cx="${u(1)}" cy="${u(1.5)}" rx="${u(13)}" ry="${u(8)}" filter="url(#m2bl)"/><image href="../assets/img/safety/robot-top-${kind}.png" x="-${h}" y="-${h}" width="${S}" height="${S}" transform="rotate(90)"/>`; };
  // 한 층 그림. big = 크게 보기(벽, 계단, 지점 번호, 방 이름까지)
  function svg2(i, ab, big, w, sel, lk){
    const m = M[i], ed = eData(i), sp = ed.sp, rows = ed.rows, pf = PLANOF[ab] || 'B4', P = PLAN2[pf];
    const list = sp.filter(p => flOf(m, p[0])===ab); if(m.fls) list.sort((p, q) => p[0] < q[0] ? -1 : 1);
    // [11/02] 미션별 실제 길(관제 지도와 같은 길 — mini-plan.js routeL · mini-routes.js). 없으면 층 공통 시안 선
    const L = (V6 && window.APRISM_MINI && window.APRISM_MINI.routeL(m.mis, pf, list.length)) || tour2(pf, list.length);
    // [12/10 v6.1] 큰 지도는 관제 v7.1 웨이포인트 [지도]와 같은 그림 — 경로 둘레로 확대(mini-plan.js hqView), 번호 원과 이름표(hqTags)
    const HQ = V61 && !big && (w || 220) >= 200, HV = HQ ? window.APRISM_MINI.hqView(L, w, Math.round(w * 1418 / 888)) : null;
    const px = HQ ? HV.px : big ? 888 / 560 : 888 / (w || 220), u = v => (v * px).toFixed(1);
    const stOf = w => rows.reduce((a, r) => { const c = r.c[w], s0 = c && FIN72 && (c[0] === 'crit' || c[0] === 'warn') && (REQ[i + '|' + r.n + '|' + w] || {}).st === 'done' ? 'done' : c && c[0]; return c && RANK[s0] !== undefined && RANK[s0] > RANK[a] ? s0 : a; }, 'ok');   // [12/21 v6.2] 조치 완료한 감지는 번호 색에서 뺌
    const ksOf = w => rows.filter(r => r.c[w] && r.c[w][0] !== 'plan').map(r => r.n).join(',');
    const now = nowOf(i), nowF = now ? flOf(m, now) : '';
    const idx = list.findIndex(p => p[0]===now), next = list.find(p => p[3]);
    // 로봇은 지금 지점과 다음 지점 사이, 지나온 길은 로봇 자리까지
    let sR = null; if(ab===nowF && idx >= 0) sR = idx < list.length - 1 ? L.sAt[idx] + (L.sAt[idx + 1] - L.sAt[idx]) * .35 : L.sAt[idx];
    const allDone = list.length && list.every(p => !p[3]), noneDone = list.every(p => p[3]);
    const sCut = sR !== null ? sR : allDone ? L.len : noneDone ? 0 : L.sAt[list.filter(p => !p[3]).length - 1];
    let g = `<svg class="m2v${HQ ? ' mp-hq' : ''}" viewBox="${HQ ? [HV.vx, HV.vy, HV.vw, HV.vh].map(v => v.toFixed(1)).join(' ') : '-24 -24 888 1418'}" role="img" aria-label="${m.mis} ${ab} 평면, 지점 ${list.length}곳">`;
    g += '<rect class="bg" x="-24" y="-24" width="888" height="1418"/>';
    /*
     * [11/02 v6] 왼쪽 패널 큰 지도(rich)를 "완성된 지도"로 — 디자이너 레퍼런스(차량 호출 앱 지도)에서 가져온 넷.
     *   1 바닥 층위   로봇이 다니는 길(순회 경로 전체)을 넓은 한 단 밝은 면으로 깔고(도로), 설비는 그 위 덩이, 벽은 옅은 선
     *   2 경로 테      지나온 길 아래 어두운 테(casing)를 둘러 바닥 위에 뜨게 · 끝은 둥글게
     *   3 사진 말풍선  자세히 보기의 그 지점에 영상 확인 사진 썸네일 — 누르면 영상 카드로
     *   4 로봇         화살표 대신 3D 로봇 탑뷰 그림(robotTop) + 옅은 그림자, 가는 방향으로 돈다
     * 목록의 작은 지도(썸네일)는 그대로 — 작아서 층위가 뭉갠다.
     */
    const rich = V6 && !big && (w || 220) >= 200;
    if(rich){
      g += '<defs><filter id="m2sh" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity=".55"/></filter><filter id="m2bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>';
      g += (V7 || HQ) ? window.APRISM_MINI.road(L, u) : `<polyline class="road" points="${cut2(L, 0, L.len)}" stroke-width="${u(13)}"/>`;   // [11/20 v7] 2D 지도 공통(mini-plan.js road, 공통 CSS .ds-map-road)
    }
    // [11/20 v7] 바닥 C안: 설비, 벽은 관제 오른쪽 [지도]와 같은 그림(mini-plan.js eqRects, wallRect). hover 용 .eqr, data-e 는 그대로 붙임
    if(rich && (V7 || HQ)){ P.equipment.forEach((r, ei) => { if(r[2] >= 12 && r[3] >= 12) g += window.APRISM_MINI.eqRects(r, u, {cls:'eqr', data:` data-e="${ei}"`}); });
      P.wall.forEach(r => { g += window.APRISM_MINI.wallRect(r); }); }
    else P.equipment.forEach((r, ei) => { if(rich && (r[2] < 12 || r[3] < 12)) return;   // 3px 띠 같은 조각은 덩이가 아니다
      g += `<rect class="${big ? 'eqb' : 'eq'}${rich ? ' eqr' : ''}"${rich ? ` data-e="${ei}"` : ''} x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}"${rich ? ' rx="4"' : ''}/>`; });
    if(rich && !V7 && !HQ) P.wall.forEach(r => { g += `<rect class="wlr" x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}"/>`; });
    if(big){ P.stairs.forEach(r => { g += `<rect class="stz" x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" stroke-width=".6"/>`; });
      P.wall.forEach(r => { g += `<rect class="wl" x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}"/>`; }); }
    const sw = big ? 1 : 1.15;
    /*
     * [11/02 v6] 큰 지도(rich) 경로 = 관제 지도(map-v6 rrStyle · rrForm)와 같은 규칙(디자이너).
     *   지나온 길  파란 동그란 점선(80%)        지금 구간(로봇 → 다음 지점)  진한 파란 실선
     *   앞으로 갈 길  옅은 파랑 실선 띠(파랑 38% + 바닥) · 얇은 밝은 테
     * 목록의 작은 지도(썸네일)는 예전 그대로(지나온 실선 · 앞길 점선) — 작아서 점이 안 읽힌다.
     */
    // [11/20 v7] 네 구간 경로는 관제 오른쪽 [지도]와 같은 함수(mini-plan.js route), 굵기와 색은 공통 CSS --ds-map-*, .ds-map-*
    if(rich && (V7 || HQ)){ const ni = next ? list.indexOf(next) : -1, sNext = sR !== null && ni >= 0 ? Math.max(sCut, L.sAt[ni]) : sCut;
      g += window.APRISM_MINI.route(L, sCut, sNext, u, list.map((p, j) => pos2(L, L.sAt[j])));
    } else if(rich){ const ni = next ? list.indexOf(next) : -1, sNext = sR !== null && ni >= 0 ? Math.max(sCut, L.sAt[ni]) : sCut;
      g += `<polyline class="ra6c" points="${cut2(L, sNext, L.len)}" stroke-width="${u(3.4 + 1.6)}"/><polyline class="ra6" points="${cut2(L, sNext, L.len)}" stroke-width="${u(3.4)}"/>`;
      // 6 진행 방향 꺾쇠 — 앞으로 갈 길 띠 위에 간격을 두고. 지점 표식 근처는 비운다
      { const gapS = +u(34), marks = list.map((p, j) => pos2(L, L.sAt[j]));
        for(let sv = sNext + gapS * .6; sv < L.len - gapS * .3; sv += gapS){ const q = pos2(L, sv);
        if(marks.some(mq => Math.hypot(mq.x - q.x, mq.y - q.y) < +u(9))) continue;
        g += `<path class="dir" transform="translate(${q.x.toFixed(1)},${q.y.toFixed(1)}) rotate(${(q.ang * 180 / Math.PI).toFixed(1)})" d="M${u(-2.2)} ${u(-2.6)} ${u(1)} 0 ${u(-2.2)} ${u(2.6)}" stroke-width="${u(1.3)}"/>`; } }
      g += `<polyline class="rp6" points="${cut2(L, 0, sCut)}" stroke-width="${u(2.6)}" stroke-dasharray="0 ${u(5.2)}"/>`;
      if(sNext > sCut) g += `<polyline class="rc6" points="${cut2(L, sCut, sNext)}" stroke-width="${u(3.4)}"/>`;
    } else {
      g += `<polyline class="ra" points="${cut2(L, sCut, L.len)}" stroke-width="${u(1.4 * sw)}" stroke-dasharray="${u(1.5)} ${u(4)}" vector-effect="none"/>`;
      g += `<polyline class="rd" points="${cut2(L, 0, sCut)}" stroke-width="${u(2.4 * sw)}"/>`;
    }
    if(sel && lk && lk.length){ const at2 = w2 => { const j = list.findIndex(p => p[0]===w2); return j < 0 ? null : pos2(L, L.sAt[j]); }, q0 = at2(sel);
      if(q0) lk.forEach(w2 => { const q1 = at2(w2); if(q1 && w2 !== sel) g += `<line x1="${q1.x.toFixed(1)}" y1="${q1.y.toFixed(1)}" x2="${q0.x.toFixed(1)}" y2="${q0.y.toFixed(1)}" class="lkl" stroke-width="${u(1.6)}" stroke-dasharray="${u(3)} ${u(2.5)}"/><circle class="lkc" cx="${q1.x.toFixed(1)}" cy="${q1.y.toFixed(1)}" r="${u(6)}" fill="none" stroke-width="${u(1.2)}"/>`; }); }
    list.forEach((p, j) => { const w = p[0], q = pos2(L, L.sAt[j]), s2 = p[3] ? 'plan' : stOf(w), isNext = next && next[0]===w && ab===nowF;
      let mk;
      if(HQ) mk = '';   // [12/10 v6.1] 세모, 점 대신 번호 원(아래 hqTags)
      else if(s2==='plan') mk = `<circle r="${u(isNext ? 3.4 : 2.6)}" class="mk-p ${isNext ? 'nx' : ''}" stroke-width="${u(isNext ? 1.6 : 1)}"/>`;
      // [11/02 v6] 큰 지도(rich)는 위험 · 주의 = 세모 — 관제 지도 · 타임라인 · 범례와 같은 기호(점은 정상 · 상태 몫). 점과 같은 무게로 작게(약 8×7). 목록 썸네일은 작아 점 그대로
      else if(s2==='crit' || s2==='warn') mk = rich
        ? `<path d="M0 ${u(-4.4)} ${u(4.2)} ${u(2.8)} ${u(-4.2)} ${u(2.8)}Z" class="mk-${s2==='crit' ? 'c' : 'w'} mk-tri" stroke-width="${u(.9)}" stroke-linejoin="round"/>`
        : `<circle r="${u(3.6)}" class="mk-${s2==='crit' ? 'c' : 'w'}" stroke-width="${u(.8)}"/>`;
      else if(s2==='done') mk = `<circle r="${u(3)}" class="mk-d" fill="none" stroke-width="${u(1.4)}"/>`;
      else mk = `<circle r="${u(2.4)}" class="mk-o"/>`;
      const nm = HQ ? '' : sel===w ? `<circle class="mk-sel" r="${u(6.5)}" fill="none" stroke-width="${u(1.4)}"/><text class="wpn" x="${q.x > 420 ? -u(9) : u(9)}" text-anchor="${q.x > 420 ? 'end' : 'start'}" y="${u(-7)}" font-size="${u(12)}" font-weight="800" stroke-width="${u(3)}">${w}</text>` : big ? `<text class="wpn" x="${u(7)}" y="${u(-6)}" font-size="${u(11)}" stroke-width="${u(3)}">${w}</text>` : '';
      g += `<g class="wpm" data-w="${w}" data-ks="${ksOf(w)}" transform="translate(${q.x.toFixed(1)},${q.y.toFixed(1)})"><title>${FIN72 ? wpT(i, w) : w}, ${s2==='plan' ? '예정' : WORD[s2]}</title><circle r="${u(9)}" fill="transparent"/><circle class="hlr" r="${u(8)}" fill="none" stroke-width="${u(2.4)}"/>${sel && sel !== w ? `<text class="wpn hlr" x="${q.x > 420 ? -u(10) : u(10)}" text-anchor="${q.x > 420 ? 'end' : 'start'}" y="${u(4)}" font-size="${u(12)}" font-weight="800" stroke-width="${u(3)}">${w}</text>` : ''}${mk}${nm}</g>`; });
    if(sR !== null){ const q = pos2(L, sR);
      g += rich
        ? `<g class="rbx" transform="translate(${q.x.toFixed(1)},${q.y.toFixed(1)}) rotate(${(q.ang * 180 / Math.PI).toFixed(1)})"><title>${m.robot} 이동 중</title>${robotTop(m, u)}</g>`
        : `<g transform="translate(${q.x.toFixed(1)},${q.y.toFixed(1)}) rotate(${(q.ang * 180 / Math.PI).toFixed(1)}) scale(${(px * (big ? 1 : .62)).toFixed(3)})"><title>${m.robot} 이동 중</title><path class="rbt" d="M10 0-7.5 8.5-3.6 0-7.5-8.5Z" stroke-width="1.6" stroke-linejoin="round"/></g>`; }
    // 사진 말풍선 — 자세히 보기에서 고른 지점(sel) 옆. 판 가운데 쪽으로 펴서 가장자리에 잘리지 않게
    if(rich && sel && dt && dt.mi===i){ const j = list.findIndex(p => p[0]===sel);
      if(j >= 0){ const q = pos2(L, L.sAt[j]), src = (MD(dt.k, stOf(sel), i)[1].match(/src="([^"]+)"/) || [])[1];
        if(src){ const tw = +u(64), th = +u(46), gap = +u(12), r2 = +u(6), bd = +u(2);
          const right = q.x < 420, down = q.y < 260;
          const x0 = right ? q.x + gap : q.x - gap - tw, y0 = down ? q.y + gap * .4 : q.y - gap * .4 - th;
          const cx = right ? x0 : x0 + tw, cy = down ? y0 + r2 : y0 + th - r2;
          g += `<g class="thb" data-thumb="1" role="button" tabindex="0" aria-label="${FIN72 ? wpT(i, sel) : sel} 영상 확인으로"><title>${FIN72 ? wpT(i, sel) : sel} 영상 확인 보기</title>`
            + `<line class="thl" x1="${q.x.toFixed(1)}" y1="${q.y.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke-width="${u(1.4)}"/>`
            + `<clipPath id="m2clip${i}"><rect x="${(x0 + bd).toFixed(1)}" y="${(y0 + bd).toFixed(1)}" width="${(tw - bd * 2).toFixed(1)}" height="${(th - bd * 2).toFixed(1)}" rx="${(r2 - bd).toFixed(1)}"/></clipPath>`
            + `<rect class="thf" x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${tw}" height="${th}" rx="${r2}" filter="url(#m2sh)"/>`
            + `<image href="${src}" x="${(x0 + bd).toFixed(1)}" y="${(y0 + bd).toFixed(1)}" width="${(tw - bd * 2).toFixed(1)}" height="${(th - bd * 2).toFixed(1)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#m2clip${i})"/></g>`; } } }
    /*
     * 5 설비 이름 — 설비 덩이에 마우스를 올리면만 뜬다(디자이너). 모델에 설비 이름이 없어, 가까운 측정 지점의 설비 이름
     * (알림 · 판정 데이터 "WP-05 냉각 펌프 P-2" 의 뒷부분)을 덩이에 붙이고, 모르면 관제 지도처럼 "설비 NN".
     * 이름표는 맨 위 층에 따로 둬 경로 · 표식에 덮이지 않게 하고, 덩이 hover 를 safety.js 가 이어 준다(data-e).
     */
    if(rich){ const nm = {}; K.forEach(k => itemsOf(i, k).forEach(x => { if(x && x[2]){ const a = x[2].split(' '); if(a.length > 1) nm[a[0]] = a.slice(1).join(' '); } }));
      const marks = list.map((p, j) => ({w:p[0], q:pos2(L, L.sAt[j])}));
      let no = 0;
      P.equipment.forEach((r, ei) => { if(r[2] < 12 || r[3] < 12) return; no += 1;
        const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
        const near = marks.filter(mk => nm[mk.w]).map(mk => ({w:mk.w, d:Math.max(0, Math.abs(mk.q.x - cx) - r[2] / 2) + Math.max(0, Math.abs(mk.q.y - cy) - r[3] / 2)})).sort((a, b) => a.d - b.d)[0];
        const name = near && near.d < 70 ? `${near.w} ${nm[near.w]}` : `설비 ${String(no).padStart(2, '0')}`;
        // [12/10 v6.1] 이름은 설비 덩이 가운데(관제 v7.1 지도 그림). v6, v7 은 덩이 위나 아래
        const above = r[1] > 60, ty = HQ ? cy : above ? r[1] - +u(5) : r[1] + r[3] + +u(13);
        g += `<text class="eql" data-e="${ei}" x="${cx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle"${HQ ? ' dominant-baseline="central"' : ''} font-size="${u(11)}" stroke-width="${u(3.2)}">${name}</text>`; }); }
    g += '</svg>';
    if(HQ){ const place = w2 => { let t = ''; K.some(k => itemsOf(i, k).some(x => { if(x && x[2] && x[2].split(' ')[0]===w2){ t = x[2].split(' ').slice(1).join(' '); } return !!t; })); return t || w2; };
      const cj = sel ? list.findIndex(p => p[0]===sel) : ab===nowF ? idx : -1;
      const tags = window.APRISM_MINI.hqTags(L, { n:list.length, done:list.filter(p => !p[3]).length, cur:cj,
        marks:list.map(p => { const s2 = p[3] ? 'plan' : stOf(p[0]); return s2==='crit' || s2==='warn' ? s2 : ''; }),
        names:list.map(p => place(p[0])), nos:list.map(p => parseInt(p[0].replace(/\D/g, ''), 10) || ''), ws:list.map(p => p[0]) }, HV);
      return `<div class="mp-hq-box">${g}<div class="mp-hq-tags">${tags}</div></div>`; }
    return g;
  }
  function viewF(i){ const m = M[i], fls = m.fls ? m.fls.map(f => f[0]) : [m.ab], ed = eData(i), meas = ed.sp.filter(p => !p[3]).map(p => p[0]);
    const nw = nowOf(i), robotF = m.fls ? (nw ? flOf(m, nw) : fls[0]) : m.ab;
    return {fls, robotF, cur:mapF[i] && fls.includes(mapF[i]) ? mapF[i] : robotF}; }
  function floorBar(i, big){ const {fls, robotF, cur} = viewF(i);
    if(fls.length < 2 && !V7) return `<span class="m2f"><span>${fls[0]}</span></span>`;   // [11/20 v7] 층이 하나여도 여러 층 미션과 같은 층 구간 전환(단추 하나)
    return `<span class="m2f${D7 ? ' ds-seg' : ''}" role="group" aria-label="층">${fls.map(f => `<button type="button" data-mf="${f}" data-mi="${i}" class="${D7 ? 'ds-tab ' : ''}${f===cur ? 'on' : ''}" aria-pressed="${f===cur}"${V7 && f===robotF ? ` aria-label="${f}, 로봇 있는 층"` : ''}>${f}${f===robotF ? (V7 ? '<i class="ds-dot is-info" title="로봇 있는 층"></i>' : '<i title="로봇 있는 층"></i>') : ''}</button>`).join('')}</span>`; }
  const LEG = '<div class="mlg"><span class="mli"><i class="c"></i>위험</span> <span class="mli"><i class="w"></i>주의</span> <span class="mli"><i class="o"></i>' + (D7 ? '정상' : '정상 범위') + '</span> <span class="mli"><i class="p"></i>예정</span> <span class="mli"><svg viewBox="-9 -9 20 18" width="11" height="10"><path class="rbt" d="M10 0-7.5 8.5-3.6 0-7.5-8.5Z" stroke="none"/></svg>로봇</span></div>';
  // [11/02 v6] 범례 로봇도 지도와 같은 3D 탑뷰 그림(코가 오른쪽)
  //   그림은 그 미션 로봇과 같게(휠 로봇 Robot 05 면 모베드) — 지도의 robotTop 과 같은 규칙
  const robotKind = m => /Robot 05/.test(m.robot) ? 'wheel' : 'spot';
  const LEG6 = m => LEG.replace(/<svg[^]*?<\/svg>/, `<img class="mlg-rb" src="../assets/img/safety/robot-top-${robotKind(m)}.png" alt="" width="16" height="16">`);
  // [v5 점검] 왼쪽 패널(관제 · 보고서와 같은 340) 본문 — 미션 하나: 요약 + 2D 지도(자세히 보기에서는 그 지점 · 연관 지점 표시), 전체: 미션별 작은 지도 목록
  // [10/29] 왼쪽 패널은 깊이와 상관없이 늘 미션 목록(보고서 목록과 같은 짜임) — 지금 어디인지는 고른 줄이 말한다.
  // 맨 위 [전체], 아래 미션 줄. 고른 미션은 줄 아래로 2D 지도가 펼쳐지고(자세히 보기에서는 그 지점 · 연관 지점), 나머지는 작은 지도 줄
  // [10/30 GUI · Figma 1467:8482] 목록은 한 덩이(모서리 8) — 맨 위 [미션 전체] 줄 + 안으로 꺼진 칸(bg/map-chip 50%) 안의 미션 줄.
  // 미션 줄의 단계는 이름 앞 ⓧ/△ 가 말하고(왼쪽 선은 10/30 뺐다), 글은 위치 · 측정 · 로봇 · 요청 전 키-값이다. 범례는 패널 맨 아래.
  function sideHtml(){
    const allN = M.reduce((a, m, i) => a + hits(i), 0);
    const nOf = w => M.filter((m, i) => worst(i)===w).length, nc = nOf('crit'), nw0 = nOf('warn');   // 단계별 미션 수
    const kv = (k, v) => `<span class="sf-kv"><span class="k">${k}</span><span class="v">${v}</span></span>`;
    // [10/30 A안] [미션 전체]도 목록의 한 줄 — 미션 줄과 같은 칸 · 여백 · 썸네일 자리(72) · 키-값. 썸네일 자리는 단계별 미션 수를 쌓은 블록,
    // 왼쪽 선은 중립(전체 단계를 빨강으로 칠하면 바로 아래 위험 미션과 빨강이 겹친다). 고른 줄은 어느 깊이에서나 bg/selected 면 하나로 말한다
    const cnt = (w, n, t) => `<span class="sf-cnt ${w} ${n ? '' : 'zero'}" title="${t} 미션 ${n}개"><span class="l">${t}</span><b>${n}</b></span>`;   // 한 칸 — 단계 이름(왼쪽 위) + 숫자(오른쪽 아래). 기호는 목록 · 카드에 이미 많아 글로 쓴다(10/30)
    const sumD = M.reduce((a, m) => a + m.done, 0), sumT = M.reduce((a, m) => a + m.total, 0);
    // [10/30] 줄 꼴 — 제목 줄이 맨 위(썸네일 위까지 한 줄), 그 아래 썸네일 | 키-값. 고른 미션(제목 줄 + 테 안 정보 · 지도)과 제목 자리가 같아 깊이가 바뀌어도 줄이 흔들리지 않는다
    const top = `<button type="button" class="sf-mrow sf-all ${scope==='all' ? 'on' : ''}" data-sc="all" aria-current="${scope==='all'}"><span class="sf-mt1"><b>${V6 ? '전체 미션' : '미션 전체'}</b></span><span class="sf-mbody"><span class="sf-mmap sf-allsum" aria-hidden="true">${cnt('crit', nc, '위험')}${cnt('warn', nw0, '주의')}${cnt('ok', M.length - nc - nw0, '정상')}</span><span class="sf-meta">${kv('미션', M.length + '개')}${kv('측정', sumD + '/' + sumT + '곳')}${kv('요청 전', allN + '건')}</span></span></button>`;
    const rows = M.map((m, i) => { const w = worst(i), h = hits(i), nw = i===1 && !newSeen, on = scope===i;
      const t1 = `<span class="sf-mt1"><i class="ixd ${w} ${nw ? 'blink' : ''}"></i><b>${MNO(m.mis)}${m.mis}</b>${nw ? '<em class="nwm">새로</em>' : ''}</span>`;
      const meta = `<span class="sf-meta">${kv('층', flN(m))}${kv('측정', `${m.done}/${m.total}곳${m.done===m.total ? ', 순회 끝' : ''}`)}${kv('로봇', m.robot)}${kv('요청 전', h + '건')}</span>`;
      if(!on && V6) return '';   // [10/30 v6] 다른 미션 줄은 상단 탭이 맡는다 — 패널은 고른 미션 하나(또는 전체 미션 요약)만
      if(!on) return `<button type="button" class="sf-mrow ${w}" data-sc="${i}">${t1}<span class="sf-mbody"><span class="sf-mmap">${svg2(i, viewF(i).robotF, false, 96)}</span>${meta}</span></button>`;
      const cur = dt && dt.wp ? flOf(m, dt.wp) : viewF(i).cur, sel = dt ? dt.wp : undefined, lk = dt ? dt.lk : undefined;
      // [10/30] 고른 미션 — 제목 줄(+ [관제에서 보기])은 테 밖, 테(border/default) 하나 안에 정보 + 지도. 면은 깔지 않는다.
      // 층 표시는 층이 여럿일 때만(고르는 단추) 지도 위에 남긴다
      const multi = !!(m.fls && m.fls.length > 1);
      return `<div class="sf-mon ${w}"><div class="sf-monh">${V6 ? `<div class="sf-mrow on">${t1}</div>` : `<button type="button" class="sf-mrow on" data-sc="${i}" aria-current="true">${t1}</button>`}</div>
        <div class="sf-monb">${meta}<div class="m2"><div class="m2b">${multi ? floorBar(i) : ''}<span class="sp"></span><a class="m2go" href="${mainUrl(i, cur)}" title="관제 3D 지도에서 이 미션과 층을 연다" aria-label="관제에서 보기">관제<span class="i i-14" style="--i:var(--ic-chevron-right)" aria-hidden="true"></span></a></div><div class="m2rot">${svg2(i, cur, false, 316, sel, lk)}</div></div></div></div>`; }).join('');
    /*
     * [10/30 v6] 상단 미션 탭이 미션 고르기 · 단계 기호를 맡아 패널을 줄였다(디자이너). 패널 = 지금 보는 범위의 현황만.
     *   전체 미션 — 단계별 미션 수 · 미션 · 측정 · 요청 전 합계(누를 것 없음). 미션 하나 — 그 미션의 진행 · 로봇 · 요청 전 + 지도 · 층 · [관제].
     *   다른 미션의 새 위험 표시(점 깜빡임 · 새로)는 탭으로 옮겼다(crumb 의 data-new → mission-tabs-v6.js).
     *   범례 줄(위험 · 주의 · 정상 범위 · 예정 · 로봇)도 뺐다(10/30 디자이너).
     */
    if(V6){
      /*
       * [10/30 v6] 좌측 패널 = 디자이너 시안 "안전진단 한 화면 흐름"(artifact 5uJoxgMfRJzwP6xouav8RS)의 왼쪽 판 레이아웃.
       *   제목(미션) → 지도 판(안 위 층 · [관제에서 보기], 가운데 세로 지도, 안 아래 로봇 · 측정 · 요청 전 3칸) → 범례.
       *   시안 맨 왼쪽의 세로 미션 인덱스(전체 · 3F · 1F …)는 상단 미션 탭과 같은 일이라 뺐다. 시안의 파란 링크는 이동이라 무채색(색 위계).
       *   전체 미션은 지도 대신 단계별 미션 수.
       */
      const sub = (...a) => `<span class="sfx-s">${a.filter(Boolean).join(', ')}</span>`;
      if(scope==='all'){
        return `<div class="sfx"><div class="sfx-h"><b class="sfx-t">전체 미션</b>${sub('미션 ' + M.length + '개', '측정 ' + sumD + '/' + sumT + '곳', (V61 ? '조치 전 ' : '요청 전 ') + allN + '건')}</div>
          <div class="sfx-rows">${[['crit', 'error', '위험', nc], ['warn', 'warning', '주의', nw0], ['ok', '', '정상', M.length - nc - nw0]].map(([w, ic, t, n]) =>
            `<div class="sfx-row${V61 ? ' ds-list-item is-m' : ''} ${w} ${n ? '' : 'zero'}"><span class="sfx-rl">${ic ? `<span class="i i-16" style="--i:var(--ic-${ic})" aria-hidden="true"></span>` : '<i class="sfx-dot" aria-hidden="true"></i>'}${t}</span><b>${n}<small>개 미션</small></b></div>`).join('')}</div></div>`;   // [10/30] 단계별 미션 수를 한 줄씩(디자이너)
      }
      const i = scope, m = M[i], h = hits(i);
      const cur = dt && dt.wp ? flOf(m, dt.wp) : viewF(i).cur, sel = dt ? dt.wp : undefined, lk = dt ? dt.lk : undefined;
      const fl = (m.fls && m.fls.length > 1) || V7 ? floorBar(i) : `<span class="sfx-fl${D7 ? ' ds-floor' : ''}">${m.ab}</span>`;   // [11/20 v7] 한 층 미션도 층 구간 전환 꼴
      // [10/30] 층 · [관제에서 보기]는 지도 판 안 위로, 로봇 · 측정 · 요청 전은 판 안 아래 3칸 한 줄로(디자이너)
      const kv3 = (k, v) => `<span class="sfx-kv"><span class="k">${k}</span><span class="v">${v}</span></span>`;
      return `<div class="sfx"><div class="sfx-h${V61 ? ' is-cnt' : ''}"><b class="sfx-t">${MNO(m.mis)}${m.mis}</b>${V61 ? `<span class="sfx-cnt">${h ? `조치 전 <b>${h}</b>건` : '조치 전 없음'}</span>` : ''}</div>
        <div class="sfx-map ds-map-panel"><div class="sfx-f">${fl}<a class="sfx-go" href="${mainUrl(i, cur)}" title="관제 3D 지도에서 이 미션과 층을 연다">관제에서 보기<span class="i i-14" style="--i:var(--ic-chevron-right)" aria-hidden="true"></span></a></div>
        <div class="sfx-plan">${svg2(i, cur, false, 316, sel, lk)}</div>
        <div class="sfx-info">${V61 && window.ds ? `<small class="sfx-rb">${m.robot} ${m.done >= m.total ? '완료' : '수행 중'}, 측정 ${m.done}/${m.total}곳</small>${atLine61(i)}` : `${kv3('로봇', m.robot)}${kv3('측정', m.done + '/' + m.total + '곳')}${kv3('요청 전', h + '건')}`}</div></div>${V61 ? '' : LEG6(m)}</div>`;   /* [12/14 디자이너] v6.1 은 범례 뺌 — 핀 단계는 색, 모양, 번호로, 로봇 위치는 지금/다음 줄로 읽힘. 핀과 로봇은 올리면 이름(title) */
    }
    return `${LEG}<div class="sf-mwrap"><div class="sf-mlist"><div class="sf-mwell">${top}${rows}</div></div><span class="sf-mthumb" aria-hidden="true"></span></div>`;   // 범례는 목록 위(10/30) — 기호를 먼저 읽고 목록으로
  }
  // [10/30] v6 는 v6 화면끼리 — V6 는 위(BASE 아래)에서 정한다
  const gnbMain = document.querySelector(V6 ? '.gnb-item[href*="control-v6"]' : '.gnb-item[href^="./main-v5.html"]');
  const MAINV3 = V6 ? "./main-v6.html" : "./main-v5.html";   // [v5] 같은 판의 관제로
  function mainUrl(i, ab){ const m = M[i], q = new URLSearchParams({mission:m.mis, floor:PLANOF[ab] || ab}); const nw = nowOf(i); if(nw) q.set("wp", nw); return MAINV3 + "?" + q.toString(); }
  function pickF(i, f){ const {robotF} = viewF(i); mapF[i] = f; clearTimeout(mapT);
    if(f !== robotF) mapT = setTimeout(() => { delete mapF[i]; if(!dt) render(); }, 10000); render(); }
  // 판정하지 않는 감지 카드. scope = 이 미션 대상 아님(카메라는 송출 중), sensor = 이 로봇에 센서 없음
  const NAW = {scope:'대상 아님', sensor:'센서 없음'};
  function naOf(i, k){ const m = M[i]; return (m.na && m.na[k]) || 'scope'; }
  // 정상 범위 카드: 측정 곳 수 대신 가장 최근에 잰 지점(시안용 설비 이름)
  const OKN = {'안전감지':'작업 구역 출입구','누출감지':'배관 이음부','온도감지':'펌프 모터','계기인식':'압력계','이상음향':'펌프 베어링','부분방전':(window.APRISM_PLACE_S ? APRISM_PLACE_S('pl04') : '수배전반')};
  function okLatest(i, k){ const ed = eData(i), r = ed.rows.find(r2 => r2.n===k); if(!r) return '';
    const hit = ed.sp.filter(p => !p[3] && r.c[p[0]] && r.c[p[0]][0]==='ok').sort((p, q) => p[1] < q[1] ? -1 : 1).pop();
    return hit ? hit[0] + ' ' + OKN[k] + ', ' + hit[1] : ''; }
  function cardNA(i, k){ const m = M[i], why = naOf(i, k), md = MD(k, 'ok', i);
    const judged = K.filter(k2 => m.r[k2]).map(k2 => k2.replace('감지', '').replace('인식', '')).join(', ');
    if(V61){   // [12/09] v6.1 글 칸 두 줄 — 설명 줄은 카드 title 로
      const tip = why==='sensor' ? `${m.robot}에 ${k==='부분방전' ? 'PD' : k} 센서가 달려 있지 않음` : `${m.mis}는 ${judged}만 판정`;
      return why==='sensor'
        ? `<div class="kd ds-card is-press na" data-n="${k}" title="${tip}"><div class="rw"><span class="nm">${k}</span><span class="verdict-chip ds-badge is-na">센서 없음</span></div><div class="big">센서 없음</div><div class="md naempty"><span><b>송출할 센서 없음</b>센서를 단 로봇이 순회하면 표시</span></div></div>`
        : `<div class="kd ds-card is-press na" data-n="${k}" title="${tip}"><div class="rw"><span class="nm">${k}</span><span class="verdict-chip ds-badge is-na">대상 아님</span></div><div class="big">판정하지 않음</div><div class="md nadim ${md[0]}">${md[1].replace(/<span class="bx"[^>]*><\/span>/, '')}</div></div>`;
    }
    if(why==='sensor') return `<div class="kd${D7 ? ' ds-card is-press' : ''} na" data-n="${k}"><div class="rw"><span class="nm">${k}</span><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-na">센서 없음</span></div><div class="big">센서 없음</div><span class="sm">${m.robot}에 ${k==='부분방전' ? 'PD' : k} 센서가 달려 있지 않음</span><div class="md naempty"><span><b>송출할 센서 없음</b>센서를 단 로봇이 순회하면 표시</span></div></div>`;
    return `<div class="kd${D7 ? ' ds-card is-press' : ''} na" data-n="${k}"><div class="rw"><span class="nm">${k}</span><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-na">대상 아님</span></div><div class="big">판정하지 않음</div><span class="sm">${m.mis}는 ${judged}만 판정</span><div class="md nadim ${md[0]}">${md[1].replace(/<span class="bx"[^>]*><\/span>/, '')}</div></div>`;
  }
  function cardM(i, k){
    const m = M[i], x = m.r[k];
    if(!x) return cardNA(i, k);
    if(x[0]==='ok') return cardC(k, ['ok', x[1], okLatest(i, k) || x[2]], '', i);
    if(!m.rs || !m.rs[k]) return cardC(k, x, '', i);
    const its = itemsOf(i, k), dn = its.filter(it => it[4] && it !== its[0]);
    const extra = dn.length ? `<span class="req">${dn.map(wpOf).join(', ')} ${dn[0][4]} ${RQ_DONE}</span>` : '';
    const html = cardC(k, [x[0], x[1], x[2], x[3], x[4]], extra, i);
    // [10/30 v6] 단계가 섞이면 "위험 1 외 1곳" — 배지 숫자는 그 단계 수만, 나머지는 곳 수로(예전 "위험 2"는 위험이 둘로 읽혔다). ·뒤 = 같은 단계 수
    const same = its.filter(it => it[0]===x[0]).length;
    return its.length > 1 ? html.replace(`<span class="nm">${k}</span>`, `<span class="nm">${k} ${its.length}개${V6 ? '·' + same : ''}</span>`) : html;
  }
  function init(){ Object.values(reqT).forEach(clearTimeout); REQ = {}; reqT = {}; hideToast(); M = JSON.parse(JSON.stringify(BASE)); scope = 0; menu = false; fired = false; toasts = []; drawer = null; newSeen = true; M.forEach(sync); hLoad(); }
  init();
  const scr = document.querySelector('.app'), sf = document.querySelector('[data-sf]'), v = document.getElementById('sfv'), bc = document.querySelector('[data-sf-crumb]'), side = document.querySelector('[data-sf-sb]');
  if(!sf || !v || !bc || !side) return;
  const hits = i => K.reduce((a, k) => a + itemsOf(i, k).filter(isOpen).length, 0);
  // [11/10 v7] 조치 완료한 지점은 미션 단계(상단 미션 탭 · 왼쪽 목록 표식)에서 뺀다 — 남은 것 중 가장 높은 단계
  const worst = i => K.reduce((a, k) => {
    if(V7){ const s = itemsOf(i, k).filter(y => (REQ[i + '|' + k + '|' + wpOf(y)] || {}).st !== 'done').reduce((b, y) => RANK[y[0]] > RANK[b] ? y[0] : b, 'ok'); return RANK[s] > RANK[a] ? s : a; }
    const x = M[i].r[k]; return x && RANK[x[0]] > RANK[a] ? x[0] : a; }, 'ok');
  const worstAll = () => M.reduce((a, m, i) => RANK[worst(i)] > RANK[a] ? worst(i) : a, 'ok');
  /*
   * [11/02 v6] 판정 결과 글 — 카드 · 상세 · 관제 알림이 같은 규칙("측정 항목 + 값", 세부 묘사는 따로). 상세(detail)와 같은 셈.
   *   돌려줌 [항목, 값, 세부 묘사] — 값이 없으면 null
   */
  const MLAB6 = {'누출감지':'누출 의심도','온도감지':'최고 온도','이상음향':'이상 점수','부분방전':'이상 점수'};
  function res6(k, x){
    if(!x || !x[1] || x[0]==='ok' || x[0]==='plan') return null;
    const cd = COND[k], num = parseFloat(SHORT[x[1]] || x[1]), numU = (x[1] || '').match(/(-?\d+(?:\.\d+)?)\s*(℃|%|MPa|kPa|Pa|bar|명|곳|건)?/);
    const val = cd && !isNaN(num) ? `${num}${cd[4]==='%' ? '%' : cd[4]}` : k==='계기인식' && numU ? numU[1] + (numU[2] ? ' ' + numU[2] : '') : (SHORT[x[1]] || x[1]);
    const lab = LAB7[k] || MLAB6[k] || (k==='계기인식' ? ((x[1] || '').split(/\s*-?\d/)[0].trim() || '측정값') : (x[1] || '').replace(val, '').trim() || '미착용 인원');
    const det = !x[1].includes(val) && x[1] !== lab ? x[1] : '';
    return [lab, val, det];
  }
  const KD_SEEN = new Set();
  /*
   * [12/09 디자이너] v6.1 카드 글 칸은 늘 두 줄(배지 줄 + 제목 줄) — 줄이 붙거나 빠져 글 칸 높이가 바뀌지 않게.
   *   정상 카드도 회색 정상 배지 + 잰 값(숫자 없는 "정상" 대신), 요청한 카드는 "HH:MM 요청됨" 줄 대신 배지 줄에 조치 진행 배지(시각은 상세 조치 상태 칸)
   *   정상 값은 표 보기 정상 값(OKV, 시안 값) — 데이터에 정상 잰 값이 아직 없음
   */
  const OKV61 = {'안전감지':'안전모 미착용','누출감지':'누출 의심도','온도감지':'최고 온도','계기인식':'압력','이상음향':'이상음향 점수','부분방전':'부분방전 점수'}, OKU = {'온도감지':' ℃','계기인식':' MPa'};   // 값은 표 보기 정상 값(OKV)과 같게
  const okVal = k => OKV61[k] && OKV[k] ? `${LAB7[k] || OKV61[k]} <b class="ds-val">${OKV[k]}${OKU[k] || ''}</b>` : WORD.ok;
  function cardC(k, x, extra, mi){
    if(!x) return `<div class="kd${D7 ? ' ds-card is-press' : ''} ok" data-n="${k}"><div class="rw"><span class="nm">${k}</span></div><div class="big">재지 않음</div></div>`;
    const [s, sent, loc, t, rq] = x, md = MD(k, s, mi);
    if(s==='ok') return `<div class="kd${D7 ? ' ds-card is-press' : ''} ok" data-n="${k}" tabindex="0" role="button"><div class="rw"><span class="nm">${k}</span><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-ok">${WORD.ok}</span></div><div class="big">${V61 ? okVal(k) : WORD.ok}</div><span class="sm">${loc}</span>${extra || ''}<div class="md ${md[0]}">${md[1].replace(/<span class="bx"[^>]*><\/span>/, '')}</div><span class="more">자세히 보기 →</span></div>`;
    /*
     * [11/02 v6] 조치 전 위험 카드 — 테두리가 숨 쉰다(디자이너 "빨리 눌러 조치하라"). 위험이면서 현장 조치 요청 전(rq 없음)만.
     * 요청하면 멈춘다(rq 가 생긴다). 처음 보이는 카드만 두 번 또렷하게(is-new) — 다시 그릴 때마다 되풀이하지 않게 본 카드를 기억한다(KD_SEEN).
     */
    const todo = V6 && s==='crit' && !rq, seenK = mi + '|' + k, fresh = todo && !KD_SEEN.has(seenK);
    if(todo) KD_SEEN.add(seenK);
    const R = V7 && s !== 'done' ? REQ[mi + '|' + k + '|' + wpOf(x)] : null;   // [11/10 v7] 요청한 감지 — 칩 · 처리 줄을 진행 단계로
    const R72 = FIN72 && s !== 'done' ? REQ[mi + '|' + k + '|' + wpOf(x)] : null, cls72 = R72 && R72.st === 'done' ? ' is-closed' : '';   // [12/21 v6.2] 카드 배지 = 상세 조치 진행과 같은 단계(연락 중, 현장 조치 중, 조치 완료), 완료면 번호 회색
    /* [12/22 v6.2 클라이언트 피드백] 카드는 라이브 — 조치 완료 뒤에는 조치되어 정상인 지금 값과 정상 사진(정상 카드 꼴 + 조치 완료 배지), 상세 판정+영상 칸과 같은 값(OKV) */
    if(R72 && R72.st === 'done'){ const mo = MD(k, 'ok', mi); return `<div class="kd${D7 ? ' ds-card is-press' : ''} ok is-closed" data-n="${k}" tabindex="0" role="button"><div class="rw"><span class="nm">${k}</span><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-ok">${WORD.ok}</span>${rqBadge(R72)}</div><div class="big">${okVal(k)}</div><span class="sm">${loc}, ${R72.t3 || t}</span><div class="md ${mo[0]}">${mo[1].replace(/<span class="bx"[^>]*><\/span>/, '')}</div><span class="more">자세히 보기 →</span></div>`; }
    return `<div class="kd${D7 ? ' ds-card is-press' : ''} ${s} ${s==='done' ? 'dim' : ''}${todo ? ' is-todo' : ''}${fresh ? ' is-new' : ''}${cls72}" data-n="${k}" tabindex="0" role="button"><div class="rw"><span class="nm">${k}</span>${R ? rqBadge(R) : `<span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${s}">${WORD[s]}</span>`}${R72 ? rqBadge(R72) : V61 && rq && s !== 'done' ? rqBadge({st:'wait'}) : ''}</div>
      <div class="big">${(() => { const r6 = V6 && res6(k, x); return r6 ? `${r6[0]} ${V61 && (s==='crit' || s==='warn') ? `<b class="ds-val is-${s}">${r6[1]}</b>` : r6[1]}${r6[2] ? `<span class="kdt">${r6[2]}</span>` : ''}` : sent; })()}</div><span class="sm">${loc}, ${t}</span>${R ? `<span class="req">${rqLine(R)}</span>` : rq && !V61 ? `<span class="req">${rq} ${RQ_DONE}</span>` : ''}${V61 ? '' : extra || ''}<div class="md ${md[0]}">${md[1]}</div><span class="more">자세히 보기 →</span></div>`;
  }
  function head(title, done, total, n){
    // [10/30] 'n건 현장 조치 요청 전'은 뺐다 — 왼쪽 목록의 '요청 전'(전체 · 고른 미션)과 같은 숫자다. 요청을 보내면 목록 값이 줄어 피드백이 된다
    if(V7) return '';   // [11/20 v7] 라이브 표시와 카드/표 전환을 뺌(표 보기 삭제) → 머리 줄 없음
    return `<div class="hd">${V61 ? '<span class="lvh ds-badge is-plain ds-i-dot is-live" title="6종 영상과 센서를 실시간으로 받는 중">라이브</span>' : '<span class="lvh t-caption" title="6종 영상과 센서를 실시간으로 받는 중"><span class="lvd" aria-hidden="true"></span>라이브</span>'}<span class="sp"></span>${LAYB()}</div>`;
  }
  function crumb(){
    const isAll = scope==='all';
    // [10/30] 미션 메뉴는 관제(mission-scope.js buildMenu)와 같은 표 — 머리(수행 · 미션 · 층 · 로봇) + 줄마다 수행 점 · 이름 뒤 알림 기호 · 층 꼬리표 · 로봇 번호.
    //   미션 전체는 왼쪽 "통합 순회 현황" 단추가 맡아 메뉴 줄에서 뺐다(관제 메뉴에도 없다)
    const SEV = {crit:['critical','error','위험'], warn:['warning','warning','주의']};
    const head = '<div class="scope-head t-caption" aria-hidden="true"><span>수행</span><span>미션</span><span>층</span><span>로봇</span></div>';
    // 줄 차례도 관제와 같게 — 로봇 번호 순
    const ord = M.map((m, i) => i).sort((x, y) => parseInt(M[x].robot.replace(/\D+/g, '')) - parseInt(M[y].robot.replace(/\D+/g, '')));
    const items = head + ord.map(i => [M[i], i]).map(([m, i]) => { const w = worst(i), on = String(scope)===String(i), sv = SEV[w], run = m.done < m.total ? 'run' : 'done';
      const fls = (m.fls ? m.fls.map(f => f[0]) : [m.ab]).map(f => `<span class="floor-tag num${D7 ? ' ds-floor' : ''}">${f}</span>`).join('');
      return `<button type="button" class="menu-item scope-item is-${run}" role="menuitemradio" aria-checked="${on}" data-sc="${i}"${i===1 && !newSeen ? ' data-new="1"' : ''}><span class="scope-run" data-run="${run}" title="${run==='run' ? '수행중' : '완료'}"></span><span class="scope-name"><span class="t-label-2">${m.mis}</span>${sv ? `<span class="i i-16 scope-sev" data-sev="${sv[0]}" style="--i:var(--ic-${sv[1]})" title="${sv[2]} 알림 있음"></span>` : ''}${i===1 && !newSeen ? '<em class="nwm">새 위험</em>' : ''}</span><span class="scope-floors">${fls}</span><span class="scope-robots num">${m.robot.replace(/\D+/g, '')}</span></button>`; }).join('');
    return `<button type="button" class="sb-overview t-title-2 ${isAll ? 'is-on' : ''}" data-sc="all">통합 순회 현황</button><span class="status-bar-sep t-title-2" aria-hidden="true">›</span>
      <div class="scope-menu-box"><button type="button" class="scope-trigger" data-menu="1" aria-haspopup="true" aria-expanded="${menu}"><span class="t-title-2">${isAll ? '미션 고르기' : M[scope].mis}</span><span class="i i-16" style="--i:var(--ic-chevron-down)" aria-hidden="true"></span></button><div class="dropdown-menu scope-menu sf-scope" role="menu" aria-label="미션"${menu ? '' : ' hidden'}>${items}</div></div>${dt ? `<span class="status-bar-sep t-title-2" aria-hidden="true">›</span><span class="t-title-2 sf-crumb-k">${dt.k}</span>` : ''}`;
  }
  // 전체 카드: 미션(위치)마다 한 줄, 그 미션에서 넘은 결과만 C 카드로
  // [10/30 GUI · Figma 1494:14581] 카드 꼴 — 미션 전체 · 미션 하나 같은 꼴(.cx). 건수는 단계 배지 안으로(위험 2), 위치 · 시각 두 줄, 현장 조치 요청은 시각 줄 오른쪽.
  // named: 감지 이름 줄을 남긴다(미션 하나 — 감지 열 머리가 없다). 미션 전체는 머리 줄이 감지 이름을 말해 뺀다
  function cardX(h, k, named){
    let c = h.replace(/<span class="nm">([^<]*)<\/span>(<span class="verdict-chip(?: ds-badge)? is-([a-z]+)">([^<]*)<\/span>)?/, (a, t, pl, st, w) => { const mm = t.match(/(\d+)개(?:·(\d+))?/) || [], n = mm[1], sm = mm[2];
      const cnt = sm && +sm < +n ? ' ' + sm + ' 외 ' + (n - sm) + '곳' : n ? ' ' + n : '';   // v6 — 단계가 섞이면 "위험 1 외 1곳"
      // [10/30] 정상 카드는 배지를 뺀다 — 큰 제목이 같은 말(정상 범위)을 한다. 주의 · 위험 · 대상 아님 · 센서 없음은 그대로
      return '<span class="nm"></span>' + (pl && (st !== 'ok' || V61) ? `<span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${st}">${w}${cnt}</span>` : ''); });
    if(named) c = c.replace('</div>', `</div><span class="knm">${k}</span>`);   // 첫 </div> = 배지 줄 끝
    if(V61 && window.ds && ds.wpStamp){
      // [12/09 디자이너] v6.1 — 지점, 시각은 사진 아래쪽 위치 알약(관제 알림 팝업과 같은 ds.wpStamp, 번호 원은 카드 단계 색). 글 칸에는 배지, 결과, 요청 줄만
      const lc = (c.match(/<span class="sm">([^<]*), (\d\d:\d\d)<\/span>/) || []), wp = (lc[1] || '').match(/^(WP-?\d+)\s*(.*)$/), tone = /class="kd[^"]*\bis-closed\b/.test(c) ? '' : (c.match(/class="kd[^"]*\b(crit|warn)\b/) || [])[1];
      if(lc[0]){
        const pill = `<p class="ma-stamp t-caption ma-stamp6">${ds.wpStamp(wp ? wp[1] : null, wp ? wp[2] : lc[1], lc[2], tone)}</p>`;
        c = c.replace(lc[0], '').replace(/<div class="md( [^"]*)?">/, m => m + pill);
      }
      c = c.replace(/(<span class="req">[^<]*<\/span>)/, '<span class="mt trow">$1</span>');   // 현장 조치 요청 줄은 글 칸에 그대로
      return c;
    }
    return c.replace(/<span class="sm">([^<]*), (\d\d:\d\d)<\/span>/, '<span class="mt lc">$1</span><span class="mt tm">$2</span>')
      .replace(/<span class="mt tm">([^<]*)<\/span>(<span class="req">[^<]*<\/span>)?/, (q, t, r) => `<span class="mt trow"><span class="tm">${V7 ? '<span class="tm-k">발생 시간</span>' : ''}${t}</span>${r || ''}</span>`);
  }
  function secsAll(){
    const mh = `<div class="mhead" aria-hidden="true">${K.map(k => `<span${V61 ? ' class="ds-sec-head is-s"' : ''}><b>${V61 && window.ds && ds.detectIcon ? ds.detectIcon(k) : ''}${k}</b>${V7 ? '' : `<small>${STD[k]}</small>`}</span>`).join('')}</div>`;   // 감지 이름은 머리 줄이 말한다(스크롤해도 붙어 있다)
    return '<div class="msecs">' + mh + M.map((m, i) => { const fl = K;   // [10/29] 열 고정 — 표 · 미션 하나(3×2) · 감지 탭과 같은 순서. 급한 것은 ⓧ/△ 기호와 위험 글자색이 알린다
      const w = worst(i);
      // [10/30 GUI · Figma 1467:8854] 카드 — 배지 왼쪽 · 건수 오른쪽, 위치(핀) · 시각(시계) 두 줄, 아래 사진은 카드 안 4 만 띄워 꽉 채운다
      // [10/30] 묶음 제목 앞 단계 기호는 뺐다 — 바로 아래 카드 배지와 왼쪽 목록이 같은 말을 한다(한 화면에 세 번)
      // [10/30] 제목 옆 층 · 로봇 · 측정(왼쪽 목록과 같다)과 오른쪽 정상 범위 n종(카드가 보여 준다)도 뺐다 — 제목은 미션 이름만
      return `<section class="msec ${w}" data-mi="${i}"><div class="msh2">${V6 ? `<button type="button" class="msh-go${V61 ? ' ds-bleed' : ''}" data-sc="${i}" aria-label="${m.mis} 미션 보기"><b>${MNO(m.mis)}${m.mis}</b><span class="i i-16" style="--i:var(--ic-chevron-right)" aria-hidden="true"></span></button>` : `<b>${m.mis}</b>`}${i===1 && !newSeen ? '<em class="nwm">새로</em>' : ''}</div>
        <div class="mrow cx vC">${fl.map(k => cardX(cardM(i, k), k, false)).join('')}</div></section>`; }).join('') + '</div>';
  }
  function cardsAll(){
    return K.map(k => { const has = M.map((m, i) => [i, m.r[k]]).filter(([, x]) => x);
      if(!has.length) return cardC(k, null);
      const top = has.reduce((a, b) => RANK[b[1][0]] > RANK[a[1][0]] ? b : a), others = has.filter(([i, x]) => i !== top[0] && x[0] !== 'ok').length;
      return cardC(k, top[1], top[1][0]==='ok' ? '' : `<span class="mchip"><b>${M[top[0]].mis} ${M[top[0]].fl}</b>${others ? ` 외 ${others}개 미션` : ''}</span>`, top[0]); }).join('');
  }
  function view(){
    if(dt) return detail();
    if(scope==='all'){ const done = M.reduce((a, m) => a + m.done, 0), total = M.reduce((a, m) => a + m.total, 0), n = M.reduce((a, m, i) => a + hits(i), 0);
      return head(((window.APRISM_MISSION ? APRISM_MISSION('m9') : '통합 순회') + ' 현황'), done, total, n) + (lay==='table' ? tableAll() : secsAll()); }
    const m = M[scope];
    // [10/30 Figma 1468:8819] 미션 하나 — 칸마다 위에 감지 이름 · 기준, 아래 카드
    return head(m.mis, m.done, m.total, hits(scope)) + (lay==='table' ? tableOne(scope) : `<div class="g6 cx vC mmg">${K.map(k => `<div class="mcell"><div class="mch${V61 ? ' ds-sec-head is-s' : ''}"><b>${V61 && window.ds && ds.detectIcon ? ds.detectIcon(k) : ''}${k}</b>${V7 ? '' : `<small>${STD[k]}</small>`}</div>${cardX(cardM(M.indexOf(m), k), k, false)}</div>`).join('')}</div>`);
  }
  function spec3(cv){ const W = cv.clientWidth || 400, H = cv.clientHeight || 160; cv.width = W; cv.height = H; let seed = 7; const R = () => { seed = seed + 0x6D2B79F5 | 0; let q = Math.imul(seed ^ seed >>> 15, 1 | seed); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; const c = cv.getContext('2d'); for(let x = 0; x < 40; x++) for(let y = 0; y < 18; y++){ const vv = .25 + (y / 18) * .35 + R() * .3, h = x / 40 > .6 && x / 40 < .78 && y / 18 > .5 && y / 18 < .85; c.fillStyle = h ? `rgb(250,${190 + R() * 50 | 0},60)` : `rgb(${30 + 50 * vv | 0},${70 + 110 * vv | 0},${150 + 90 * vv | 0})`; c.fillRect(x * W / 40, y * H / 18, W / 40 + .6, H / 18 + .6); } }
  const pv = document.createElement('div'); pv.className = 'pvx'; pv.hidden = true; sf.appendChild(pv);
  function showPv(el){
    const k = el.dataset.dk, mi = +el.dataset.dm, m = M[mi], x = m.r[k]; if(!x) return;
    const wp = el.dataset.dw || (x[0] !== 'ok' ? wpOf(x) : ''), hx = el.dataset.dw ? itemsOf(mi, k).find(y => y[0] !== 'ok' && wpOf(y)===el.dataset.dw) : (x[0] !== 'ok' ? x : null), hit = !!hx;
    const st = hit ? hx[0] : (el.classList.contains('plan') ? 'plan' : 'ok'), val = el.dataset.val || el.textContent.trim(), md = MD(k, st, mi);
    pv.innerHTML = `<div class="pvh"><b>${k}</b><span>${m.mis} ${m.fl}${wp ? ', ' + wp : ''}${hit ? ', ' + hx[3] : ''}</span></div><div class="pvm md ${md[0]}">${md[1]}</div>
      <div class="pvf"><span class="verdict-chip${D7 ? ' ds-badge' : ''} is-${st}">${WORD[st]}</span><b>${val}</b><span>기준 ${STD[k]}</span></div><span class="pvn">${hit ? '누르면 자세히 보기' : '시안용 예시 이미지(같은 감지의 사진), 누르면 자세히 보기'}</span>`;
    pv.querySelectorAll('canvas[data-spec3]').forEach(spec3);
    const sr = sf.getBoundingClientRect(), cr = el.getBoundingClientRect();
    let px = cr.right - sr.left + 12, py = cr.top - sr.top - 40;
    if(px + 300 > sr.width) px = cr.left - sr.left - 312;
    py = Math.max(12, Math.min(py, sf.offsetHeight - 290));
    pv.style.left = px + 'px'; pv.style.top = py + 'px'; pv.hidden = false;
  }
  scr.addEventListener('keydown', e => { const c = e.target.closest && e.target.closest('.tc61[data-dk]'); if(c && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); c.click(); } });   /* [12/14] 칸 전체 누르기 — 키보드도 */
  scr.addEventListener('mouseover', e => { if(dt) return; const c = e.target.closest('.cv[data-dk][data-dm], .tc61[data-dk][data-dm]'); if(c) showPv(c); });
  scr.addEventListener('mouseout', e => { const c = e.target.closest('.cv[data-dk][data-dm], .tc61[data-dk][data-dm]'); if(c && !c.contains(e.relatedTarget)) pv.hidden = true; });
  const RM2 = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frEl = () => sf;
  function relR(el){ const a = el.getBoundingClientRect(), b = frEl().getBoundingClientRect(); return {l:a.left - b.left, t:a.top - b.top, w:a.width, h:a.height}; }
  function ghostR(from, to, done){
    const g = document.createElement('div'); g.className = 'gx';
    const put = r => Object.assign(g.style, {left:r.l + 'px', top:r.t + 'px', width:r.w + 'px', height:r.h + 'px'});
    put(from); frEl().appendChild(g); g.getBoundingClientRect();
    g.style.transition = ['left','top','width','height'].map(p => p + ' 260ms cubic-bezier(.2,.7,.2,1)').join(',');
    put(to); setTimeout(() => { g.remove(); done(); }, 270);
  }
  function zoomIn(el, run){
    if(RM2){ run(); return; }
    const from = relR(el), to = relR(v); v.classList.add('xfade');
    ghostR(from, to, () => { run(); v.classList.add('xin'); requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('xfade', 'xin'))); });
  }
  function zoomOut(el, done){
    if(RM2){ done(); return; }
    const to = relR(el), from = relR(v); v.classList.add('xfade');
    ghostR(from, to, () => { v.classList.remove('xfade'); done(); });
  }
  // 표: 마우스가 있는 열(지점)과 행(감지)을 함께 강조
  scr.addEventListener('mouseover', e => { scr.querySelectorAll('.colhi').forEach(x => x.classList.remove('colhi')); if(dt) return; const c = e.target.closest('.mx [data-col]'); if(c) scr.querySelectorAll(`.mx [data-col="${c.dataset.col}"]`).forEach(x => x.classList.add('colhi')); });
  scr.addEventListener('mouseover', e => { const kd = e.target.closest('.kd[data-n]'); side.querySelectorAll('.m2v').forEach(sv => { sv.classList.toggle('dimk', !!kd); sv.querySelectorAll('.wpm').forEach(g => g.classList.toggle('hit', !!kd && g.dataset.ks.split(',').includes(kd.dataset.n))); }); });
  scr.addEventListener('mouseleave', () => scr.querySelectorAll('.colhi').forEach(x => x.classList.remove('colhi')));
  // [12/10] 감지 탭의 미끄러지는 바탕은 공통 구간 전환(ds-v7.js segSlide)으로 옮김
  function render(){
    pv.hidden = true;
    v.innerHTML = view();   // 자세히 보기가 dt.wp · dt.lk 를 정하므로 본문을 먼저 그린다
    if(V61 && dt && window.APRISM_HIST) requestAnimationFrame(() => APRISM_HIST.draw(v));
    if(V61){ const hl = v.querySelector('.lvB > .hist'); if(hl) hl.scrollTop = hl.scrollHeight; }   // [12/10] 측정 이력 목록이 넘치면 맨 아래(오늘, 다음 측정)부터 보임   // [12/09] 측정 이력 그래프(자리가 잡힌 뒤 그림)
    // [10/30] 스크롤은 머리 아래만 — 머리(.hd)와 감지 머리 줄(.mhead)은 .sftop 에 남기고 나머지를 .sfsc 로 감싼다
    const top = document.createElement('div'), sc = document.createElement('div'), hd = v.querySelector(':scope > .hd'), mh = v.querySelector('.mhead');
    top.className = 'sftop'; sc.className = 'sfsc';
    if(hd){ top.appendChild(hd); if(mh) top.appendChild(mh); }
    while(v.firstChild) sc.appendChild(v.firstChild);
    if(hd) v.appendChild(top);
    v.appendChild(sc);
    // [10/30 v6] 자세히 보기는 그 미션의 것 — 상단 탭 · 왼쪽 판도 그 미션으로(전체 미션에서 카드를 눌러 들어와도). 돌아가기는 원래 범위로
    const sc0 = scope; if(V6 && dt) scope = dt.mi;
    bc.innerHTML = crumb();
    side.innerHTML = sideHtml();
    scope = sc0;
    bindThumb();
    // [10/30] GNB [관제] — 미션 전체를 보고 있으면 통합 순회 현황, 미션 하나면 그 미션의 관제(관제에서 보기와 같은 주소)
    // [11/05] v6 는 관제 껍데기(control-v6)로 — 탭을 오갈 때 페이지를 새로 열지 않는다
    if(gnbMain && V6) gnbMain.href = (window.aprismHref || String)('./control-v6.html' + (scope==='all' ? '?view=building' : '?mission=' + encodeURIComponent(M[scope].mis) + '&floor=' + (PLANOF[viewF(scope).cur] || viewF(scope).cur)));
    else if(gnbMain) gnbMain.href = scope==='all' ? './building-v5.html' : mainUrl(scope, viewF(scope).cur);
    // [12/09 v6.1] 보던 범위를 주소에 남김 — 새로고침하면 늘 M1 로 돌아갔다. 미션 하나 ?mission=이름(자세히 보기면 &detect=감지), 전체 #all(아래 주소 읽기와 같은 꼴)
    if(V61) try {
      const u = new URL(location.href), mi = dt ? dt.mi : scope;
      u.searchParams.delete('detect');
      if(mi==='all'){ u.searchParams.delete('mission'); u.hash = 'all'; }
      else { u.searchParams.set('mission', M[mi].mis); if(dt) u.searchParams.set('detect', dt.k); u.hash = ''; }
      if(u.href !== location.href) history.replaceState(null, '', u.href);
    } catch(e) { /* 주소 막힘 */ }
    requestAnimationFrame(() => v.querySelectorAll('canvas[data-spec3]').forEach(spec3));
  }
  /*
   * [10/30] 왼쪽 목록 스크롤 막대 — 목록이 본문 판에 닿아 감싸는 꼴이라 막대 자리(12)를 비우면 고른 줄과 판 사이가 끊긴다.
   * 그래서 브라우저 막대는 숨기고, 공통 스크롤바와 같은 꼴(막대 4 · border/default · pill)의 얇은 막대를 목록 위에 띄운다.
   * 막대는 목록에 마우스를 올렸을 때만 보이고, 아래에 더 있으면 목록 아래 끝을 흐린다. 휠 · 키보드 스크롤은 그대로, 막대를 끌어 내릴 수도 있다.
   */
  function bindThumb(){
    const wrap = side.querySelector('.sf-mwrap'), l = wrap && wrap.querySelector('.sf-mlist'), t = wrap && wrap.querySelector('.sf-mthumb');
    if(!l || !t) return;
    const upd = () => { const h = l.clientHeight, sh = l.scrollHeight, over = sh > h + 1;
      wrap.classList.toggle('can', over); wrap.classList.toggle('more', over && l.scrollTop + h < sh - 1);
      if(!over) return; const th = Math.max(24, h * h / sh); t.style.height = th + 'px'; t.style.transform = `translateY(${(h - th) * l.scrollTop / (sh - h)}px)`; };
    l.addEventListener('scroll', upd, {passive:true});
    t.addEventListener('pointerdown', e => { e.preventDefault(); const y0 = e.clientY, s0 = l.scrollTop, k = l.scrollHeight / l.clientHeight; t.setPointerCapture(e.pointerId); wrap.classList.add('drag');
      const mv = ev => { l.scrollTop = s0 + (ev.clientY - y0) * k; }, up = () => { t.removeEventListener('pointermove', mv); t.removeEventListener('pointerup', up); wrap.classList.remove('drag'); };
      t.addEventListener('pointermove', mv); t.addEventListener('pointerup', up); });
    upd(); requestAnimationFrame(upd);
  }
  window.addEventListener('resize', () => bindThumb && side.querySelector('.sf-mlist') && side.querySelector('.sf-mlist').dispatchEvent(new Event('scroll')));
  function go(id){
    const to = id==='all' ? 'all' : +id, from = scope, wasDt = !!dt;
    const apply = () => { mapF = {}; dt = null; menu = false; drawer = null; scope = to; if(scope===1){ newSeen = true; toasts = toasts.filter(t => t.mi !== 1); } render(); };
    if(to===from && !wasDt){ menu = false; return render(); }
    // [10/30] 전체 → 미션: 그 미션의 카드 여섯 장이 1행 6열에서 2행 3열 자리로 옮겨 앉는다(FLIP). 머리 · 칸 이름은 옅게 들어온다
    const sec = from==='all' && to !== 'all' && !wasDt ? v.querySelector(`.msec[data-mi="${to}"]`) : null;
    if(sec){ if(RM2) return apply(); const prev = cardRects(sec); apply(); return flipCards(prev, v); }
    // 미션 → 전체: 반대로 2행 3열에서 그 미션 묶음의 1행 6열로 돌아가고, 묶음 테가 잠깐 빛난다
    if(to==='all' && from !== 'all' && !wasDt && !RM2){ const prev = cardRects(v); apply(); const back = v.querySelector(`.msec[data-mi="${from}"]`);
      if(back){ back.scrollIntoView({block:'nearest'}); flipCards(prev, back); if(!V7){ back.classList.add('ring'); setTimeout(() => back.classList.remove('ring'), 1500); } } return; }
    apply();
    if(to==='all' && from !== 'all'){ const back = v.querySelector(`.msec[data-mi="${from}"]`);
      if(back){ back.scrollIntoView({block:'nearest'}); zoomOut(back, () => { if(!V7){ back.classList.add('ring'); setTimeout(() => back.classList.remove('ring'), 1500); } }); } }
  }
  // 카드 자리 재기 — 감지 이름(data-n)으로 짝을 짓는다
  function cardRects(root){ const o = {}; root.querySelectorAll('.kd[data-n]').forEach(k => { o[k.dataset.n] = k.getBoundingClientRect(); }); return o; }
  // 새로 그린 카드를 예전 자리 · 크기에서 출발시켜 제자리로(360ms). 크기는 가로 · 세로를 따로 줄였다 늘린다
  function flipCards(prev, root){
    const ks = [...root.querySelectorAll('.kd[data-n]')].filter(k => prev[k.dataset.n]);
    ks.forEach(k => { const a = prev[k.dataset.n], b = k.getBoundingClientRect(); if(!b.width || !b.height) return;
      k.style.transition = 'none'; k.style.transformOrigin = '0 0'; k.style.zIndex = '3';
      k.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`; });
    v.classList.add('flip');
    v.getBoundingClientRect();
    requestAnimationFrame(() => {
      ks.forEach(k => { k.style.transition = 'transform 360ms cubic-bezier(.2,.7,.2,1)'; k.style.transform = ''; });
      setTimeout(() => { ks.forEach(k => { k.style.transition = k.style.transformOrigin = k.style.zIndex = ''; }); v.classList.remove('flip'); }, 400);
    });
  }
  // [11/02 v6] 큰 지도 설비 hover → 그 덩이 이름표(맨 위 층) 켜기
  scr.addEventListener('pointerover', e => { const svg = e.target.closest && e.target.closest('.sfx-plan .m2v'); if(!svg) return;
    const r = e.target.closest('.eqr[data-e]');
    svg.querySelectorAll('.eql.on, .eqr.on').forEach(n => n.classList.remove('on'));
    if(r){ r.classList.add('on'); const t = svg.querySelector(`.eql[data-e="${r.dataset.e}"]`); if(t) t.classList.add('on'); } });
  scr.addEventListener('pointerout', e => { const svg = e.target.closest && e.target.closest('.sfx-plan .m2v'); if(svg && !svg.contains(e.relatedTarget)) svg.querySelectorAll('.eql.on, .eqr.on').forEach(n => n.classList.remove('on')); });
  scr.addEventListener('click', e => {
    const hpb = e.target.closest('[data-hpp]'); if(hpb && V61){ histPer = hpb.dataset.hpp; return render(); }   // [12/09] 측정 이력 기간
    const mfb = e.target.closest('[data-mf]'); if(mfb){ return pickF(+mfb.dataset.mi, mfb.dataset.mf); }
    // [11/02 v6] 지도 사진 말풍선 → 영상 확인 카드로(잠깐 테두리)
    if(e.target.closest('[data-thumb]')){ const c = v.querySelector('.lvA.s2'); if(c){ c.scrollIntoView({block:'nearest', behavior:'smooth'}); c.classList.add('ring'); setTimeout(() => c.classList.remove('ring'), 1200); } return; }
    if(e.target.closest('[data-menu]')){ menu = !menu; bc.innerHTML = crumb(); return; }
    if(dt){
      if(e.target.closest('[data-dback]')){ const k = dt.k, w = dt.w, mi = dt.mi; dt = null; render(); const c = v.querySelector(`.kd[data-n="${k}"]`) || v.querySelector(`[data-dk="${k}"][data-dm="${mi}"]${w ? `[data-dw="${w}"]` : ''}`) || v.querySelector(`[data-dk="${k}"][data-dm="${mi}"]`); if(c){ const t = c.closest('td') || c; zoomOut(t, () => { if(!V7){ t.classList.add('ring'); setTimeout(() => t.classList.remove('ring'), 1500); } });   /* [11/23] v7: 돌아온 감지 카드 파란 테(.ring) 안 보임 */ } return; }
      if(e.target.closest('[data-bigd]') || (e.target.matches && e.target.matches('[data-bigx]'))){ bigD = !bigD; return render(); }
      if(e.target.closest('[data-req]')){ const m = M[dt.mi];
        // [11/10 v7] 보낸 조치 · 메모를 요청에 남긴다(그리기 전에 읽어야 한다)
        const acts = [...v.querySelectorAll('.lvD .c1x')].filter(l => l.querySelector('input:checked')).map(l => l.querySelector('b').textContent);
        const c0 = v.querySelector('.lvD .c1x input:checked'), to0 = c0 ? c0.closest('.c1x').querySelector('small').textContent : '현장 작업자';
        const memo = (v.querySelector('#sfMemo') || {}).value || '';
        if(V61 && !acts.length){ toast('고른 조치 없음, 하나 이상 고름'); return; }
        if(m.rs && m.rs[dt.k]){ const w = dt.w || wpOf(m.r[dt.k]), it = m.rs[dt.k].find(y => wpOf(y)===w); if(it){ it[4] = '10:17'; } sync(m, dt.mi); dt.w = w; }
        else { m.r[dt.k][4] = '10:17'; }
        if(D7) reqSend(dt.mi, dt.k, dt.wp, Object.assign({acts, memo:memo.trim(), who:to0.split(',')[0].trim()}, V61 ? {next:dt.next} : {}));
        return render(); }
      // [12/10 v6.1] 직접 연락 줄, 조치 추가, 기록 추가, 다음 알림 조치하기, 관제로 돌아가기
      const dkey = dt.mi + '|' + dt.k + '|' + dt.wp, R61 = V61 && REQ[dkey];
      const ctb = R61 && e.target.closest('[data-ca]'); if(ctb){ return ctAct(dkey, +ctb.dataset.ct, ctb.dataset.ca, ctb.dataset.who); }
      const cta = R61 && e.target.closest('[data-ctadd]'); if(cta){ const l = cta.dataset.ctadd, c = ctFrom(dt.mi, dt.k, [l], 'wait')[0];
        R61.contacts.push(c); if(!R61.acts.includes(l)) R61.acts.push(l); if(R61.st === 'work'){ R61.st = 'wait'; }   // 연락할 줄이 다시 생기면 연락 중으로
        R61.log.push([tNext(R61), `조치 추가: ${l}`]); hPut(dkey); return; }
      if(R61 && e.target.closest('[data-logadd]')){ logEdit = dkey; render(); const q = v.querySelector('[data-login]'); if(q) q.focus(); return; }
      if(R61 && e.target.closest('[data-other]')){ const nx = preList(dt.mi, dkey)[0]; if(!nx) return;
        const from = {mi:dt.mi, k:dt.k, w:dt.wp};
        dt = {mi:dt.mi, k:nx.k, w:nx.w}; render();
        toast(`${from.k} ${RQ_WORD[R61.st]}, 다음 조치 전: ${nx.k}(${WORD[nx.s]})`, () => { dt = from; render(); }, `${from.k} 보기`); return; }
      if(R61 && e.target.closest('[data-toctl]')){   // 관제가 돌아온 뒤 토스트로 이 건을 알림(main-v7-1 monitor.js)
        try { sessionStorage.setItem('aprism-sf-back', JSON.stringify({wp:dt.wp, nm:wpName61(dt.mi, dt.wp), k:dt.k, st:R61.st, next:String(R61.next || '').replace(/^오늘\s*/, ''), url:location.pathname + '?mission=' + encodeURIComponent(M[dt.mi].mis) + '&detect=' + encodeURIComponent(dt.k)})); } catch(x){ /* 저장 막힘 */ }
        return; }
      { const ub = e.target.closest('[data-rqundo]'); if(ub){ reqUndo(ub.dataset.rqundo); return; } }   // [12/21 v6.2] 조치 요청 줄 [되돌리기]
      if(e.target.closest('[data-reqdone]')){ reqStep(dt.mi + '|' + dt.k + '|' + dt.wp, 'done'); return; }
      if(e.target.closest('[data-dret]')){ dt = {mi:dt.mi, k:dt.from.k, w:dt.from.w}; return render(); }
      if(e.target.closest('[data-dretx]')){ delete dt.from; return render(); }
      const dk2 = e.target.closest('[data-dk]'); if(dk2){ const from = dk2.dataset.rel ? (dt.from || {k:dt.k, w:dt.w}) : null; dt = {mi:dt.mi, k:dk2.dataset.dk, w:dk2.dataset.dw}; if(from) dt.from = from; return render(); }
    }
    // 왼쪽 패널 접기(보고서와 같다)
    if(e.target.closest('[data-sf-fold]')){ const f = sf.classList.toggle('is-fold'), t = e.target.closest('[data-sf-fold]'); t.setAttribute('aria-expanded', String(!f)); t.setAttribute('aria-label', f ? '안전진단 패널 펼치기' : '안전진단 패널 접기'); return; }
    const kd = e.target.closest('.kd[data-n][role="button"]');
    if(kd && !dt){ const sec = kd.closest('[data-mi]'); const mi = sec ? +sec.dataset.mi : scope==='all' ? null : scope; if(mi !== null){ return zoomIn(kd, () => { dt = {mi, k:kd.dataset.n}; render(); }); } }
    const tdc = e.target.closest('[data-dk][data-dm]'); if(tdc && !dt){ pv.hidden = true; const cell = tdc.closest('td') || tdc; return zoomIn(cell, () => { dt = {mi:+tdc.dataset.dm, k:tdc.dataset.dk, w:tdc.dataset.dw}; render(); }); }
    const ly = !V7 && e.target.closest('[data-lay]'); if(ly){ lay = ly.dataset.lay; if(V61){ try { localStorage.setItem('aprism-sf-lay', lay); } catch(x){ /* 저장 막힘 */ } } return render(); }   /* [12/14] v6.1 카드/표 고른 것을 기억(새로고침해도 유지) */
    const sc = e.target.closest('[data-sc]'); if(sc) return go(sc.dataset.sc);
    if(menu){ menu = false; bc.innerHTML = crumb(); }
  });
  // 시연 — 다른 미션에 새 위험이 들어온 상태(레일 점 깜빡임 · 새로 표시). 화면에는 단추를 두지 않고 콘솔에서 부른다(APRISM_SAFETY.fire · reset)
  //   [11/10 v7] v7 에서는 뺐다 — 관제에 없는 알림(WP-104 변압기)이라 네 화면이 같은 알림을 본다는 규칙과 어긋난다(디자이너). v6 · v5 는 그대로
  // [12/10 v6.1 Figma 3332:2601 7] 재측정 정상 → 조치 완료(시연: 콘솔 APRISM_SAFETY.remeasure() 또는 주소 ?remeasure=1). 현장 조치 중인 건만
  function remeasure(){ if(FIN72) return; Object.keys(REQ).forEach(key => { const R = REQ[key]; if(!R || R.st !== 'work') return;   // [12/21 v6.2] 관제사 확인으로만 닫음
    R.st = 'done'; R.t3 = String(R.next || '오늘 14:00').replace(/^오늘\s*/, ''); (R.log = R.log || []).push([R.t3, '재측정 정상, 조치 완료']); hPut(key); toast(`${reqName(key)} 재측정 정상, 조치 완료`); }); }
  window.APRISM_SAFETY = S7 ? { reset(){ mapF = {}; init(); dt = null; render(); }, remeasure } : {
    fire(){ if(fired) return; fired = true; newSeen = false; if(scope===1) scope = 0; M[NEWR[0]].r[NEWR[1]] = NEWR[2].slice(); toasts.unshift({mi:NEWR[0], k:NEWR[1]}); render(); },
    reset(){ mapF = {}; init(); dt = null; render(); }
  };
  // 연관 감지에 올리면 왼쪽 지도의 그 지점이 노랗게
  const hlSet = b => { side.querySelectorAll('.wpm.hl').forEach(x => x.classList.remove('hl')); if(!b) return; const g = side.querySelector(`.wpm[data-w="${b.dataset.dw}"]`); if(g) g.classList.add('hl'); };
  ['mouseover', 'focusin'].forEach(ev => document.addEventListener(ev, e => { const b = e.target.closest && e.target.closest('[data-sf] .lvB.ref .rlx'); if(b) hlSet(b); }));
  ['mouseout', 'focusout'].forEach(ev => document.addEventListener(ev, e => { const b = e.target.closest && e.target.closest('[data-sf] .lvB.ref .rlx'); if(b && !(e.relatedTarget && b.contains(e.relatedTarget))) hlSet(null); }));
  // 메뉴 밖을 누르면 닫는다(상태바 메뉴와 같다)
  document.addEventListener('keydown', e => { if(e.key==='Escape' && menu){ menu = false; bc.innerHTML = crumb(); } if(e.key==='Escape' && V61 && bigD && dt){ bigD = false; render(); } });
  // 주소로 장면을 바로 연다(인덱스 링크) — #table 표 · #all 전체 미션 · #detail 자세히 보기(정기 순회 점검 안전감지)
  const h = location.hash.slice(1);
  if(V61){ try { const sl = localStorage.getItem('aprism-sf-lay'); if(sl==='table' || sl==='card') lay = sl; } catch(x){ /* 저장 막힘 */ } }
  if(h==='table' && !V7) lay = 'table'; else if(h==='all') scope = 'all'; else if(h==='detail') dt = {mi:0, k:'안전감지'};
  // 관제 최신 알림의 [안전진단](10/30) — ?mission=관제 미션 이름&detect=감지 종류. 그 미션의 그 감지 카드 자세히 보기를 연다.
  //   관제 미션(screen.js)과 이 화면 미션은 아직 임시 값이라 이름이 어긋날 수 있다 — 같은 이름, 이름 포함 순으로 찾고 못 찾으면 미션 전체.
  //   감지 종류가 이 화면 여섯에 없거나(진동감지) 그 미션이 판정하지 않으면 미션 카드 화면까지만 간다.
  const qs = new URLSearchParams(location.search), qm = qs.get('mission'), qk = qs.get('detect');
  if(V61 && qs.get('remeasure') === '1') setTimeout(remeasure, 800);
  if(qm || qk){
    let mi = qm ? M.findIndex(m => m.mis===qm) : -1;
    if(mi < 0 && qm) mi = M.findIndex(m => qm.includes(m.mis) || m.mis.includes(qm));
    if(mi < 0) scope = 'all';
    else { scope = mi; if(mi===1){ newSeen = true; toasts = toasts.filter(t => t.mi !== 1); } if(K.includes(qk) && M[mi].r[qk]) dt = {mi, k:qk}; }
  }
  render();
})();
