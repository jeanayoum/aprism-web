/*
 * [12/15 디자이너] 조치 연락 줄 공통 부품 — 안전진단 v6.1 DELTA 조치 진행(safety.js)과 관제 v7.1 알림 팝오버(monitor.js, A 흐름)가 같이 씀.
 *   기록은 조치 요청 한 곳(alert-data-v7.js S7.req 의 contacts, log) — 어느 화면에서 [전달함], [못 함]을 남겨도 두 화면에 같게 보임
 *   한 줄 = {l 조치, to "받는 곳, 수단", mode radio|phone|msg, st todo|call|pick|done|fail, t, by 받은 사람, why 못 한 이유}
 *   APRISM_CT.row(c, i, lead, {ctType, whyType}) 줄 HTML, .apply(R, i, ca, who) 동작 반영, .settle(R) 연락이 끝나면 현장 조치 중, .from(sugRows, acts, st) 고른 조치 → 연락 줄
 *   스타일은 components-v7.css "조치 연락 줄"
 */
(function () {
  "use strict";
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
  function row(c, i, lead, ui){
    ui = ui || {}; const ctType = ui.ctType, whyType = ui.whyType;
    const role = (c.to || '').split(',')[0].trim(), how = (c.to || '').split(',').slice(1).join(',').trim();
    const btn = (ca, l, main) => `<button type="button" class="btn ${main ? 'btn-accent' : 'btn-secondary'} is-xs" data-ct="${i}" data-ca="${ca}">${l}</button>`;
    const ic = `<span class="rq61-ic i i-16" style="--i:var(${CT_IC[c.mode] || CT_IC.msg})" aria-hidden="true"></span>`;
    if(c.st === 'done') return `<li class="rq61-ct is-done">${ic}<div class="rq61-cb"><span class="rq61-cl"><b>${esc61(c.l)}</b></span><span class="rq61-cs">전달함${c.by ? `, ${esc61(c.by)}` : `, ${esc61(how)}`}</span></div>${FIN() ? '' : `<time>${c.t || ''}</time>`}</li>`;
    if(c.st === 'fail'){   /* [12/22 v7.2 디자이너] 남은 길이 [다시 연락]뿐이면(ui.stuck, 모든 줄이 못 함) 못 함 줄 모두 할 일 줄과 같은 흰 카드, 파랑은 첫 줄(lead) 하나. 다른 줄이 아직 연락 전이면 끝난 줄(어두운 카드) */ /* [12/14 디자이너] 못 함 뒤 줄 안에 이유 칩 — 고르면 보조 줄과 기록에 남고 칩은 사라짐, 안 골라도 [다시 연락] 그대로 */
      /* [12/14 디자이너] 한 줄: 이유 테 칩(.is-line, 선택 값) → [다시 연락] 버튼(행동, 이 줄 말고 할 일이 없으면 파랑) → [+ 직접 입력](누르면 칸이 줄 오른쪽 끝까지). 이유를 고르면 칩은 사라지고 [다시 연락]만 */
      const why = c.why ? '' : `<div class="rq61-pick rq61-why ds-chips">${(CT_WHY[c.mode] || CT_WHY.msg).map(w => `<button type="button" class="ds-chip${FIN() ? '' : ' is-line'}" data-ct="${i}" data-ca="why" data-who="${esc61(w)}">${esc61(w)}</button>`).join('')}${btn('retry', '다시 연락', lead)}`
        + (whyType === i ? `<input class="field-box is-sm rq61-in" data-whyin="${i}" placeholder="${FIN() ? '이유, Enter 저장' : 'Enter 저장, Esc 취소'}" aria-label="못 한 이유">` : `<button type="button" class="ds-chip${FIN() ? '' : ' is-line'}" data-ct="${i}" data-ca="whytype"><span class="i i-12" style="--i:var(--ic-plus)" aria-hidden="true"></span>직접 입력</button>`) + '</div>';
      return `<li class="rq61-ct is-fail${FIN() && ui.stuck ? ` is-open${lead ? ' is-lead' : ''} is-light-scope is-dark-scope` : ''}">${ic}<div class="rq61-cb"><span class="rq61-cl"><b>${esc61(c.l)}</b></span><span class="rq61-cs">${FIN() ? '<b class="rq61-failw">못 함</b>' : '못 함'}${c.why ? `, ${esc61(c.why)}` : ''}, ${esc61(how)}</span>${why || `<div class="rq61-ca is-btns">${btn('retry', '다시 연락', lead)}</div>`}</div>${FIN() ? '' : `<time>${c.t || ''}</time>`}</li>`;
    }
    let st, act;
    if(c.st === 'call'){ st = `${esc61(role)}, ${esc61(how)} 거는 중`; act = btn('ok', '전달함', lead) + btn('fail', '못 함'); }
    else if(c.st === 'pick'){
      const ids = CT_WHO[role] || [];
      st = FIN() ? `전달한 ${esc61(role)} 직원 입력` : `전달함, ${esc61(role)}`;   /* [12/14] 고르기는 아래 칩 줄 이름 "받은 사람"이 말함. [12/21 v7.2 디자이너] 한 줄로 — 위 줄이 할 일을 말하고 칩 줄 이름표는 뺌 */
      act = `<div class="rq61-pick ds-chips">${FIN() ? '' : '<span class="rq61-pl">받은 사람</span>'}${ids.map((id, n) => `<button type="button" class="ds-chip${FIN() ? '' : ' is-line'}" data-ct="${i}" data-ca="who" data-who="${id}">${NM(id)}${n === 0 && ids.length > 1 ? '<span class="rq61-rc">최근 3회</span>' : ''}</button>`).join('')}`
        + (FIN() ? `<span class="rq61-tail${ctType === i ? ' is-in' : ''}">` : '') + (ctType === i ? `<input class="field-box is-sm rq61-in" data-ctin="${i}" placeholder="${FIN() ? '이름, Enter 저장' : 'Enter 저장, Esc 취소'}" aria-label="받은 사람 이름">` : `<button type="button" class="ds-chip${FIN() ? '' : ' is-line'}" data-ct="${i}" data-ca="type"><span class="i i-12" style="--i:var(--ic-plus)" aria-hidden="true"></span>직접 입력</button>`)
        + `<button type="button" class="btn btn-ghost is-xs" data-ct="${i}" data-ca="skip">건너뛰기</button>${FIN() ? '</span>' : ''}</div>`;   /* [12/21 v7.2 디자이너] [직접 입력]과 [건너뛰기]는 한 묶음(.rq61-tail) — 줄이 바뀌어도 같이 움직임 */
    }
    else {   /* [12/14 디자이너] 내선도 [전달함] [못 함] 바로 — 화면이 전화를 걸지 않고 관제사가 책상 전화로 직접 걺. [전화 걸기] 단계를 빼고 번호를 굵게(Mono) 보여 수화기를 들고 바로 읽게. 전달함 뒤 받은 사람 고르기는 그대로 */
      st = c.mode === 'phone' ? `${esc61(role)}, ${esc61(how).replace(/(\d[\d-]*)/, '<b class="rq61-no">$1</b>')}` : esc61(c.to);
      act = btn('ok', '전달함', lead) + btn('fail', '못 함');
    }
    return `<li class="rq61-ct is-open is-${c.st}${lead ? ' is-lead' : ''} is-light-scope is-dark-scope">${ic}<div class="rq61-cb"><span class="rq61-cl"><b>${esc61(c.l)}</b></span><span class="rq61-cs">${st}</span><div class="rq61-ca${act.indexOf('rq61-pick') < 0 ? ' is-btns' : ''}">${act}</div></div></li>`;
  }
  // 줄 하나의 동작 반영(그리기, 저장은 부르는 화면이) — ok 전달함, who 받은 사람, name 직접 입력한 이름, skip 건너뛰기, fail 못 함, why 못 한 이유, retry 다시 연락, call 거는 중(예전 기록만)
  function apply(R, i, ca, who){
    const c = R && R.contacts && R.contacts[i]; if(!c) return false;
    R.log = R.log || [];
    const role = (c.to || '').split(',')[0].trim(), how = (c.to || '').split(',').slice(1).join(',').trim();
    if(ca === 'call'){ c.st = 'call'; R.log.push([tNext(R), `${role}에 전화, ${how}`]); }
    else if(ca === 'ok' && c.mode === 'phone'){ c.st = 'pick'; c.t = tNext(R); }
    else if(ca === 'ok'){ c.st = 'done'; c.t = tNext(R); c.by = ''; R.log.push([c.t, `${c.l} 전달함, ${how}`]); }
    else if(ca === 'who' || ca === 'name' || ca === 'skip'){ c.st = 'done'; c.by = ca === 'skip' ? role : `${ca === 'who' ? NM(who) : who} ${role}`; R.log.push([c.t || tNext(R), `${c.l} 전달함, ${c.by}`]); }
    else if(ca === 'fail'){ c.st = 'fail'; c.t = tNext(R); c.li = R.log.length; R.log.push([c.t, `${c.l} 연락 못 함, ${how}`]); }
    else if(ca === 'why'){ c.why = who; if(R.log[c.li]) R.log[c.li][1] = `${c.l} 연락 못 함, ${who}, ${how}`; }
    else if(ca === 'retry'){ c.st = 'todo'; delete c.t; delete c.why; delete c.li; }
    else return false;
    return true;
  }
  // 연락할 줄이 다 끝나고 전달함이 하나 이상이면 현장 조치 중 — 넘어가면 true
  function settle(R){
    if(!R || R.st !== 'wait') return false;
    const cts = R.contacts || [];
    if(cts.some(c => c.st === 'todo' || c.st === 'call' || c.st === 'pick') || !cts.some(c => c.st === 'done')) return false;
    R.st = 'work'; R.t2 = tNext(R); R.tw = Date.now(); (R.log = R.log || []).push([R.t2, '연락 끝, 현장 조치 중']);
    return true;
  }
  // 할 일이 남은 첫 줄(주요 버튼 파랑을 받을 줄). 남은 길이 [다시 연락]뿐이면 그 줄
  function lead(R){
    if(!R || R.st !== 'wait') return -1;
    const cts = R.contacts || []; let i = cts.findIndex(c => c.st === 'todo' || c.st === 'call' || c.st === 'pick');
    if(i < 0) i = cts.findIndex(c => c.st === 'fail');
    return i;
  }
  // [12/22] 남은 길이 다시 연락뿐(연락 중인데 모든 줄이 못 함) — 못 함 줄을 흰 카드로
  const stuck = R => !!R && R.st === 'wait' && (R.contacts || []).length > 0 && R.contacts.every(c => c.st === 'fail');
  // 고른 조치 → 연락 줄(받는 곳, 수단은 조치 제안 표 셋째 칸)
  function from(rows, acts, st){
    return (acts || []).map(l => { const r = (rows || []).find(([l2]) => l2 === l) || [l, 0, '현장 작업자, 무전 2채널']; return {l, to:r[2], mode:ctMode(r[2]), st: st && st !== 'wait' ? 'done' : 'todo'}; });
  }
  /*
   * [12/15 디자이너] 관제 쪽 조치 진행 단계(알림 팝오버, 지도 지점 팝오버) — 안전진단 상세와 같은 네 단계 + 연락 줄.
   *   조치 요청 → 연락 중(연락 줄 [전달함] [못 함]) → 현장 조치 중 → 조치 완료(재측정 정상으로 자동). R = S7.req 기록 한 건
   */
  const WORD = {wait:'연락 중', work:'현장 조치 중', done:'조치 완료'};
  /*
   * [12/21 v7.2] 12/18 클라이언트 회신 "관제사가 결과와 완료 여부까지 확인" — 관제 v7.2, 안전진단 v6.2 는 재측정 자동 닫힘 대신
   *   현장 조치 중에 관제사가 현장 결과를 듣고 결과 칩(고르지 않아도 됨) + [조치 완료 확인]으로 닫음. 닫은 뒤 다음 재측정에서 다시 넘으면 알림이 다시 표시됨. v7.1, v6.1 은 그대로
   */
  const FIN = () => !!(document.body && (document.body.classList.contains('ver-7-2') || document.body.classList.contains('ver-6-2')));
  // [12/21 v7.2, v6.2 디자이너] 단계 이름 = 아직 전은 이름만, 지금은 ~ 중, 지나가면 ~ 완료(마지막 단계는 아직 전 '완료 확인')
  const LAB = [['연락', '연락 중', '연락 완료'], ['현장 조치', '현장 조치 중', '현장 조치 완료'], ['완료 확인', '조치 완료', '조치 완료']];
  const lab = (n, cur) => LAB[n][n > cur ? 0 : n === cur ? 1 : 2];
  const RES = ['수리함', '부품 교체함', '이상 없음'];
  /* [12/22 클라이언트 피드백] 현장 결과 메모 칸 — 결과 칩 아래, 고르지 않아도 됨. 쓰는 동안은 이 파일의 초안(NOTE, 요청마다)에 두고 [조치 완료 확인] 때 R.resNote 로 저장(칩을 눌러 다시 그려도 글이 남음, 쓰는 중 저장, 다시 그리기 없음) */
  const NOTE = {};
  const rk = R => String(R.t || '') + '|' + (R.contacts || []).map(c => c.l).join(',');
  const noteOf = R => { const k = rk(R); return k in NOTE ? NOTE[k] : (R.resNote || ''); };
  document.addEventListener('input', e => { const t = e.target; if(t && t.matches && t.matches('[data-resnote]')) NOTE[t.dataset.resnote] = t.value; });
  const finBox = R => `<div class="rq61-fcard is-light-scope is-dark-scope"><b class="rq61-ft">현장 결과 입력</b><div class="rq61-pick rq61-res ds-chips">${RES.map(r => `<button type="button" class="ds-chip" data-ca="res" data-who="${r}" aria-pressed="${R.res === r}">${r}</button>`).join('')}</div>`
    + (FIN() ? `<textarea class="ds-memo rq61-note" rows="2" data-resnote="${esc61(rk(R))}" placeholder="현장에서 들은 내용 (선택)" aria-label="현장 결과 메모">${esc61(noteOf(R))}</textarea>` : '')
    + `<div class="rq61-fin"><button type="button" class="btn btn-accent is-xs" data-ca="fin"${FIN() && !R.res ? ' disabled' : ''}>조치 완료 확인</button></div></div>`;
  const finSub = (R, cur, nx) => cur === 2 ? [R.res ? esc61(R.res) : '', R.resNote ? esc61(R.resNote) : '', nx ? `${nx} 재측정` : ''].filter(Boolean).join(', ') : '';   // [12/22 디자이너] 짧게: 결과, 메모, 다음 재측정. 아직 전엔 보조 글 없음
  function finish(R, ca, v){
    if(!R || R.st !== 'work') return false;
    if(ca === 'res'){ R.res = R.res === v ? '' : v; return true; }
    if(ca === 'fin' && FIN() && !R.res) return false;   // [12/23 디자이너] v7.2, v6.2: 결과 칩을 하나 골라야 완료(건을 닫는 동작이라 결과가 빈 기록 막음, 이상 없음이 있어 막히지 않음), 메모는 선택, 보조 문구 없음
    if(ca === 'fin'){ const k = rk(R), n = String(k in NOTE ? NOTE[k] : (R.resNote || '')).trim(); delete NOTE[k]; if(n) R.resNote = n; else delete R.resNote; R.st = 'done'; R.t3 = tNext(R); (R.log = R.log || []).push([R.t3, `조치 완료 확인${R.res ? `, ${R.res}` : ''}${n ? `, ${n}` : ''}`]); return true; }
    return false;
  }
  function steps(R, ui){
    if(!R) return '';
    const st = WORD[R.st] ? R.st : 'wait', ord = ['wait', 'work', 'done'], cur = ord.indexOf(st), cl = n => n < cur ? 'is-past' : n === cur ? 'is-now' : '';
    const cts = R.contacts || [], ld = lead(R), nx = String(R.next || '').replace(/^오늘\s*/, ''), me = R.who || NM('op1') || '홍길동';
    const li = (cls, name, t, sub, inner) => `<li${cls ? ` class="${cls}"` : ''}${cls === 'is-now' ? ' aria-current="step"' : ''}><i aria-hidden="true"></i><div><span class="ms-l">${name}</span>${sub ? `<span class="ms-s">${sub}</span>` : ''}${inner || ''}</div>${FIN() ? '' : `<time class="ms-t">${t || ''}</time>`}</li>`;
    return `<ol class="mwp-steps is-full is-${st} ct-steps">`
      + li('is-past', '조치 요청', String(R.t || '').slice(0, 5), `${esc61(me)}${FIN() ? '' : `, 고른 조치 ${(R.how || cts).length}건`}${R.memo ? `, 전할 말 "${esc61(R.memo)}"` : ''}`)
      + li(cl(0), FIN() ? lab(0, cur) : WORD.wait, cur > 0 ? R.t2 : '', '', cts.length ? `<ol class="rq61-cts">${cts.map((c, i) => row(c, i, i === ld, Object.assign({stuck: stuck(R)}, ui))).join('')}</ol>` : '')
      + (FIN()
        ? li(cl(1), lab(1, cur), cur > 1 ? '' : '', '', cur === 1 ? finBox(R) : '')
          + li(cl(2), lab(2, cur), cur === 2 ? R.t3 : '', finSub(R, cur, nx))
        : li(cl(1), WORD.work, '', cur === 1 ? `현장에서 조치${nx ? `, ${nx} 재측정으로 확인` : ''}` : cur > 1 ? '현장 조치' : '연락이 끝나면 시작')
          + li(cl(2), WORD.done, cur === 2 ? R.t3 : '', cur === 2 ? '재측정 정상으로 닫힘' : `${nx ? nx + ' ' : '다음 '}재측정이 정상이면 자동으로 닫힘`))
      + '</ol>';
  }
  /*
   * 연락 줄 동작 묶기 — root 안의 [전달함] 등 버튼, 직접 입력 칸(Enter 저장, Esc 취소). o.get() → {id, R}, o.save(g) 기록 저장, o.render() 다시 그리기
   *   ui(직접 입력 중인 줄)는 root 에 둠: root._ctui
   */
  function bind(root, o){
    if(!root || root._ctBound) return; root._ctBound = true;
    const ui = root._ctui = {ctType:null, whyType:null};
    const focusIn = sel => { const q = root.querySelector(sel); if(q) q.focus(); };
    root.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-ca]'); if(!b || !root.contains(b)) return;
      const g = o.get(); if(!g || !g.R) return;
      e.stopPropagation();
      const i = +b.dataset.ct, ca = b.dataset.ca;
      if(ca === 'type'){ ui.ctType = i; ui.whyType = null; o.render(); focusIn('[data-ctin]'); return; }
      if(ca === 'whytype'){ ui.whyType = i; ui.ctType = null; o.render(); focusIn('[data-whyin]'); return; }
      ui.ctType = ui.whyType = null;
      if(ca === 'res' || ca === 'fin'){ if(finish(g.R, ca, b.dataset.who)){ o.save(g); o.render(); if(ca === 'fin' && o.done) o.done(); } else o.render(); return; }   // [12/21 v7.2] 완료 뒤 o.done(팝오버 자동 닫기)
      if(apply(g.R, i, ca, b.dataset.who)){ settle(g.R); o.save(g); }
      o.render();
    });
    root.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('[data-ctin], [data-whyin]'); if(!t) return;
      e.stopPropagation();
      if(e.key === 'Escape'){ ui.ctType = ui.whyType = null; o.render(); return; }
      if(e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      const q = t.value.trim(), g = o.get(); ui.ctType = ui.whyType = null;
      if(q && g && g.R){ apply(g.R, +(t.dataset.ctin || t.dataset.whyin), t.dataset.whyin != null ? 'why' : 'name', q); settle(g.R); o.save(g); }
      o.render();
    });
  }
  /*
   * [12/21 v7.2 디자이너] 팝오버에서 [조치 완료 확인] 뒤 결과를 읽을 시간만 주고 저절로 닫음 — 3초(토스트 알리기 ds.TOAST_MS 와 같은 박자).
   *   마우스가 팝오버 위에 있으면 멈추고, 나가면 처음부터 다시 셈. 그 사이 사용자가 닫거나 다른 것을 열면(el 이 숨거나 문서에서 빠짐) 아무것도 안 함
   */
  function autoClose(el, cb, ms){
    if(!el) return; ms = ms || (window.ds && window.ds.TOAST_MS) || 3000;
    if(el._acOff) el._acOff();
    let t = 0;
    /* [12/22 v7.2 디자이너] 닫힐 때까지 남은 시간 = 팝오버 아래 끝 줄 막대(로봇 질문 남은 시간 막대와 같은 꼴), 올려 두어도 멈추지 않음(12/22) */
    let bar = el.querySelector(':scope > .ct-close-bar');
    if(!bar){ bar = document.createElement('div'); bar.className = 'ct-close-bar'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<i></i>'; el.appendChild(bar); }
    if(getComputedStyle(el).position === 'static') el.style.position = 'relative';
    bar.style.setProperty('--ct-close-ms', ms + 'ms');
    const run = on => { bar.classList.remove('is-run'); if(on){ void bar.offsetWidth; bar.classList.add('is-run'); } };
    const off = () => { clearTimeout(t); el._acOff = null; bar.remove(); };
    const fire = () => { off(); if(el.isConnected && !el.hidden) cb(); };
    const go = () => { clearTimeout(t); t = setTimeout(fire, ms); run(true); };   // [12/22 디자이너] 마우스를 올려도 멈추지 않음
    el._acOff = off;
    go();
  }
  window.APRISM_CT = { stuck, row, apply, settle, lead, from, steps, bind, mode: ctMode, tNext, tAdd, esc: esc61, NM, FIN, lab, finBox, finSub, finish, autoClose};
})();
