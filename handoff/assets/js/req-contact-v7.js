(function() {
  "use strict";
  const CT_IC = {
    radio: '--ic-radio',
    phone: '--ic-phone',
    msg: '--ic-message'
  };
  const ctMode = to => /무전/.test(to) ? 'radio' : /내선|전화/.test(to) ? 'phone' : 'msg';
  const CT_WHO = {
    '작업 감독자': [ 'sv1', 'sv2' ],
    '운전원': [ 'wk1', 'wk2' ],
    '계측팀': [ 'ms1', 'ms2' ],
    '설비팀': [ 'fe1', 'fe2' ],
    '전기팀': [ 'el1', 'el2' ],
    '안전관리팀': [ 'sa1' ]
  };
  const NM = id => window.APRISM_NAME ? APRISM_NAME(id) : id;
  const CT_WHY = {
    phone: [ '받지 않음', '통화 중', '번호 틀림' ],
    radio: [ '응답 없음', '수신 불량' ],
    msg: [ '읽지 않음' ]
  };
  const esc61 = q => String(q == null ? '' : q).replace(/[<>&"]/g, c => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    '"': '&quot;'
  }[c]));
  const tAdd = (t, d) => {
    const mm = /(\d+):(\d+)/.exec(t || '10:17'), n = (mm ? +mm[1] * 60 + +mm[2] : 617) + d;
    return String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  };
  const tNext = R => tAdd(R.log && R.log.length ? R.log[R.log.length - 1][0] : R.t, 2);
  function row(c, i, lead, ui) {
    ui = ui || {};
    const ctType = ui.ctType, whyType = ui.whyType;
    const role = (c.to || '').split(',')[0].trim(), how = (c.to || '').split(',').slice(1).join(',').trim();
    const btn = (ca, l, main) => `<button type="button" class="btn ${main ? 'btn-accent' : 'btn-secondary'} is-xs" data-ct="${i}" data-ca="${ca}">${l}</button>`;
    const ic = `<span class="rq61-ic i i-16" style="--i:var(${CT_IC[c.mode] || CT_IC.msg})" aria-hidden="true"></span>`;
    if (c.st === 'done') return `<li class="rq61-ct is-done">${ic}<div class="rq61-cb"><span class="rq61-cl"><b>${esc61(c.l)}</b></span><span class="rq61-cs">전달함${c.by ? `, ${esc61(c.by)}` : `, ${esc61(how)}`}</span></div>${FIN() ? '' : `<time>${c.t || ''}</time>`}</li>`;
    if (c.st === 'fail') {
      const why = c.why ? '' : `<div class="rq61-pick rq61-why ds-chips">${(CT_WHY[c.mode] || CT_WHY.msg).map(w => `<button type="button" class="ds-chip${FIN() ? '' : ' is-line'}" data-ct="${i}" data-ca="why" data-who="${esc61(w)}">${esc61(w)}</button>`).join('')}${btn('retry', '다시 연락', lead)}` + (whyType === i ? `<input class="field-box is-sm rq61-in" data-whyin="${i}" placeholder="${FIN() ? '이유, Enter 저장' : 'Enter 저장, Esc 취소'}" aria-label="못 한 이유">` : `<button type="button" class="ds-chip${FIN() ? '' : ' is-line'}" data-ct="${i}" data-ca="whytype"><span class="i i-12" style="--i:var(--ic-plus)" aria-hidden="true"></span>직접 입력</button>`) + '</div>';
      return `<li class="rq61-ct is-fail${FIN() && ui.stuck ? ` is-open${lead ? ' is-lead' : ''} is-light-scope is-dark-scope` : ''}">${ic}<div class="rq61-cb"><span class="rq61-cl"><b>${esc61(c.l)}</b></span><span class="rq61-cs">${FIN() ? '<b class="rq61-failw">못 함</b>' : '못 함'}${c.why ? `, ${esc61(c.why)}` : ''}, ${esc61(how)}</span>${why || `<div class="rq61-ca is-btns">${btn('retry', '다시 연락', lead)}</div>`}</div>${FIN() ? '' : `<time>${c.t || ''}</time>`}</li>`;
    }
    let st, act;
    if (c.st === 'call') {
      st = `${esc61(role)}, ${esc61(how)} 거는 중`;
      act = btn('ok', '전달함', lead) + btn('fail', '못 함');
    } else if (c.st === 'pick') {
      const ids = CT_WHO[role] || [];
      st = FIN() ? `전달한 ${esc61(role)} 직원 입력` : `전달함, ${esc61(role)}`;
      act = `<div class="rq61-pick ds-chips">${FIN() ? '' : '<span class="rq61-pl">받은 사람</span>'}${ids.map((id, n) => `<button type="button" class="ds-chip${FIN() ? '' : ' is-line'}" data-ct="${i}" data-ca="who" data-who="${id}">${NM(id)}${n === 0 && ids.length > 1 ? '<span class="rq61-rc">최근 3회</span>' : ''}</button>`).join('')}` + (FIN() ? `<span class="rq61-tail${ctType === i ? ' is-in' : ''}">` : '') + (ctType === i ? `<input class="field-box is-sm rq61-in" data-ctin="${i}" placeholder="${FIN() ? '이름, Enter 저장' : 'Enter 저장, Esc 취소'}" aria-label="받은 사람 이름">` : `<button type="button" class="ds-chip${FIN() ? '' : ' is-line'}" data-ct="${i}" data-ca="type"><span class="i i-12" style="--i:var(--ic-plus)" aria-hidden="true"></span>직접 입력</button>`) + `<button type="button" class="btn btn-ghost is-xs" data-ct="${i}" data-ca="skip">건너뛰기</button>${FIN() ? '</span>' : ''}</div>`;
    } else {
      st = c.mode === 'phone' ? `${esc61(role)}, ${esc61(how).replace(/(\d[\d-]*)/, '<b class="rq61-no">$1</b>')}` : esc61(c.to);
      act = btn('ok', '전달함', lead) + btn('fail', '못 함');
    }
    return `<li class="rq61-ct is-open is-${c.st}${lead ? ' is-lead' : ''} is-light-scope is-dark-scope">${ic}<div class="rq61-cb"><span class="rq61-cl"><b>${esc61(c.l)}</b></span><span class="rq61-cs">${st}</span><div class="rq61-ca${act.indexOf('rq61-pick') < 0 ? ' is-btns' : ''}">${act}</div></div></li>`;
  }
  function apply(R, i, ca, who) {
    const c = R && R.contacts && R.contacts[i];
    if (!c) return false;
    R.log = R.log || [];
    const role = (c.to || '').split(',')[0].trim(), how = (c.to || '').split(',').slice(1).join(',').trim();
    if (ca === 'call') {
      c.st = 'call';
      R.log.push([ tNext(R), `${role}에 전화, ${how}` ]);
    } else if (ca === 'ok' && c.mode === 'phone') {
      c.st = 'pick';
      c.t = tNext(R);
    } else if (ca === 'ok') {
      c.st = 'done';
      c.t = tNext(R);
      c.by = '';
      R.log.push([ c.t, `${c.l} 전달함, ${how}` ]);
    } else if (ca === 'who' || ca === 'name' || ca === 'skip') {
      c.st = 'done';
      c.by = ca === 'skip' ? role : `${ca === 'who' ? NM(who) : who} ${role}`;
      R.log.push([ c.t || tNext(R), `${c.l} 전달함, ${c.by}` ]);
    } else if (ca === 'fail') {
      c.st = 'fail';
      c.t = tNext(R);
      c.li = R.log.length;
      R.log.push([ c.t, `${c.l} 연락 못 함, ${how}` ]);
    } else if (ca === 'why') {
      c.why = who;
      if (R.log[c.li]) R.log[c.li][1] = `${c.l} 연락 못 함, ${who}, ${how}`;
    } else if (ca === 'retry') {
      c.st = 'todo';
      delete c.t;
      delete c.why;
      delete c.li;
    } else return false;
    return true;
  }
  function settle(R) {
    if (!R || R.st !== 'wait') return false;
    const cts = R.contacts || [];
    if (cts.some(c => c.st === 'todo' || c.st === 'call' || c.st === 'pick') || !cts.some(c => c.st === 'done')) return false;
    R.st = 'work';
    R.t2 = tNext(R);
    R.tw = Date.now();
    (R.log = R.log || []).push([ R.t2, '연락 끝, 현장 조치 중' ]);
    return true;
  }
  function lead(R) {
    if (!R || R.st !== 'wait') return -1;
    const cts = R.contacts || [];
    let i = cts.findIndex(c => c.st === 'todo' || c.st === 'call' || c.st === 'pick');
    if (i < 0) i = cts.findIndex(c => c.st === 'fail');
    return i;
  }
  const stuck = R => !!R && R.st === 'wait' && (R.contacts || []).length > 0 && R.contacts.every(c => c.st === 'fail');
  function from(rows, acts, st) {
    return (acts || []).map(l => {
      const r = (rows || []).find(([l2]) => l2 === l) || [ l, 0, '현장 작업자, 무전 2채널' ];
      return {
        l: l,
        to: r[2],
        mode: ctMode(r[2]),
        st: st && st !== 'wait' ? 'done' : 'todo'
      };
    });
  }
  const WORD = {
    wait: '연락 중',
    work: '현장 조치 중',
    done: '조치 완료'
  };
  const FIN = () => !!(document.body && (document.body.classList.contains('ver-7-2') || document.body.classList.contains('ver-6-2')));
  const LAB = [ [ '연락', '연락 중', '연락 완료' ], [ '현장 조치', '현장 조치 중', '현장 조치 완료' ], [ '완료 확인', '조치 완료', '조치 완료' ] ];
  const lab = (n, cur) => LAB[n][n > cur ? 0 : n === cur ? 1 : 2];
  const RES = [ '수리함', '부품 교체함', '이상 없음' ];
  const NOTE = {};
  const rk = R => String(R.t || '') + '|' + (R.contacts || []).map(c => c.l).join(',');
  const noteOf = R => {
    const k = rk(R);
    return k in NOTE ? NOTE[k] : R.resNote || '';
  };
  document.addEventListener('input', e => {
    const t = e.target;
    if (t && t.matches && t.matches('[data-resnote]')) NOTE[t.dataset.resnote] = t.value;
  });
  const finBox = R => `<div class="rq61-fcard is-light-scope is-dark-scope"><b class="rq61-ft">현장 결과 입력</b><div class="rq61-pick rq61-res ds-chips">${RES.map(r => `<button type="button" class="ds-chip" data-ca="res" data-who="${r}" aria-pressed="${R.res === r}">${r}</button>`).join('')}</div>` + (FIN() ? `<textarea class="ds-memo rq61-note" rows="2" data-resnote="${esc61(rk(R))}" placeholder="현장에서 들은 내용 (선택)" aria-label="현장 결과 메모">${esc61(noteOf(R))}</textarea>` : '') + `<div class="rq61-fin"><button type="button" class="btn btn-accent is-xs" data-ca="fin"${FIN() && !R.res ? ' disabled' : ''}>조치 완료 확인</button></div></div>`;
  const finSub = (R, cur, nx) => cur === 2 ? [ R.res ? esc61(R.res) : '', R.resNote ? esc61(R.resNote) : '', nx ? `${nx} 재측정` : '' ].filter(Boolean).join(', ') : '';
  function finish(R, ca, v) {
    if (!R || R.st !== 'work') return false;
    if (ca === 'res') {
      R.res = R.res === v ? '' : v;
      return true;
    }
    if (ca === 'fin' && FIN() && !R.res) return false;
    if (ca === 'fin') {
      const k = rk(R), n = String(k in NOTE ? NOTE[k] : R.resNote || '').trim();
      delete NOTE[k];
      if (n) R.resNote = n; else delete R.resNote;
      R.st = 'done';
      R.t3 = tNext(R);
      (R.log = R.log || []).push([ R.t3, `조치 완료 확인${R.res ? `, ${R.res}` : ''}${n ? `, ${n}` : ''}` ]);
      return true;
    }
    return false;
  }
  function steps(R, ui) {
    if (!R) return '';
    const st = WORD[R.st] ? R.st : 'wait', ord = [ 'wait', 'work', 'done' ], cur = ord.indexOf(st), cl = n => n < cur ? 'is-past' : n === cur ? 'is-now' : '';
    const cts = R.contacts || [], ld = lead(R), nx = String(R.next || '').replace(/^오늘\s*/, ''), me = R.who || NM('op1') || '홍길동';
    const li = (cls, name, t, sub, inner) => `<li${cls ? ` class="${cls}"` : ''}${cls === 'is-now' ? ' aria-current="step"' : ''}><i aria-hidden="true"></i><div><span class="ms-l">${name}</span>${sub ? `<span class="ms-s">${sub}</span>` : ''}${inner || ''}</div>${FIN() ? '' : `<time class="ms-t">${t || ''}</time>`}</li>`;
    return `<ol class="mwp-steps is-full is-${st} ct-steps">` + li('is-past', '조치 요청', String(R.t || '').slice(0, 5), `${esc61(me)}${FIN() ? '' : `, 고른 조치 ${(R.how || cts).length}건`}${R.memo ? `, 전할 말 "${esc61(R.memo)}"` : ''}`) + li(cl(0), FIN() ? lab(0, cur) : WORD.wait, cur > 0 ? R.t2 : '', '', cts.length ? `<ol class="rq61-cts">${cts.map((c, i) => row(c, i, i === ld, Object.assign({
      stuck: stuck(R)
    }, ui))).join('')}</ol>` : '') + (FIN() ? li(cl(1), lab(1, cur), cur > 1 ? '' : '', '', cur === 1 ? finBox(R) : '') + li(cl(2), lab(2, cur), cur === 2 ? R.t3 : '', finSub(R, cur, nx)) : li(cl(1), WORD.work, '', cur === 1 ? `현장에서 조치${nx ? `, ${nx} 재측정으로 확인` : ''}` : cur > 1 ? '현장 조치' : '연락이 끝나면 시작') + li(cl(2), WORD.done, cur === 2 ? R.t3 : '', cur === 2 ? '재측정 정상으로 닫힘' : `${nx ? nx + ' ' : '다음 '}재측정이 정상이면 자동으로 닫힘`)) + '</ol>';
  }
  function bind(root, o) {
    if (!root || root._ctBound) return;
    root._ctBound = true;
    const ui = root._ctui = {
      ctType: null,
      whyType: null
    };
    const focusIn = sel => {
      const q = root.querySelector(sel);
      if (q) q.focus();
    };
    root.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-ca]');
      if (!b || !root.contains(b)) return;
      const g = o.get();
      if (!g || !g.R) return;
      e.stopPropagation();
      const i = +b.dataset.ct, ca = b.dataset.ca;
      if (ca === 'type') {
        ui.ctType = i;
        ui.whyType = null;
        o.render();
        focusIn('[data-ctin]');
        return;
      }
      if (ca === 'whytype') {
        ui.whyType = i;
        ui.ctType = null;
        o.render();
        focusIn('[data-whyin]');
        return;
      }
      ui.ctType = ui.whyType = null;
      if (ca === 'res' || ca === 'fin') {
        if (finish(g.R, ca, b.dataset.who)) {
          o.save(g);
          o.render();
          if (ca === 'fin' && o.done) o.done();
        } else o.render();
        return;
      }
      if (apply(g.R, i, ca, b.dataset.who)) {
        settle(g.R);
        o.save(g);
      }
      o.render();
    });
    root.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('[data-ctin], [data-whyin]');
      if (!t) return;
      e.stopPropagation();
      if (e.key === 'Escape') {
        ui.ctType = ui.whyType = null;
        o.render();
        return;
      }
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      const q = t.value.trim(), g = o.get();
      ui.ctType = ui.whyType = null;
      if (q && g && g.R) {
        apply(g.R, +(t.dataset.ctin || t.dataset.whyin), t.dataset.whyin != null ? 'why' : 'name', q);
        settle(g.R);
        o.save(g);
      }
      o.render();
    });
  }
  function autoClose(el, cb, ms) {
    if (!el) return;
    ms = ms || window.ds && window.ds.TOAST_MS || 3000;
    if (el._acOff) el._acOff();
    let t = 0;
    let bar = el.querySelector(':scope > .ct-close-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'ct-close-bar';
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<i></i>';
      el.appendChild(bar);
    }
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    bar.style.setProperty('--ct-close-ms', ms + 'ms');
    const run = on => {
      bar.classList.remove('is-run');
      if (on) {
        void bar.offsetWidth;
        bar.classList.add('is-run');
      }
    };
    const off = () => {
      clearTimeout(t);
      el._acOff = null;
      bar.remove();
    };
    const fire = () => {
      off();
      if (el.isConnected && !el.hidden) cb();
    };
    const go = () => {
      clearTimeout(t);
      t = setTimeout(fire, ms);
      run(true);
    };
    el._acOff = off;
    go();
  }
  window.APRISM_CT = {
    stuck: stuck,
    row: row,
    apply: apply,
    settle: settle,
    lead: lead,
    from: from,
    steps: steps,
    bind: bind,
    mode: ctMode,
    tNext: tNext,
    tAdd: tAdd,
    esc: esc61,
    NM: NM,
    FIN: FIN,
    lab: lab,
    finBox: finBox,
    finSub: finSub,
    finish: finish,
    autoClose: autoClose
  };
})();
