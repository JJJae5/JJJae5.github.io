// 오목·체스·장기의 '배우기'와 '문제'가 같이 쓰는 화면과 기록. 판을 그리고 두는 일은 게임마다 다름 (chess-learn.js, omok-learn.js, janggi-learn.js)
// 저장 키 (이 기기에 저장. 기기를 이으면 study/sync.js 가 합침)
//   게임-learn  { done: { 과: 끝낸 날 }, days: [배운 날], of: 과 수, next: 다음 과 이름 }
//   게임-puzzle { r: 실력 점수, n: 푼 문제 수, ok: 한 번에 맞힌 수, days: { 날짜: { ids, res: [1|0], from } }, miss: { 문제: 다시 볼 날 }, seen: [최근 문제], t: 저장한 때 }
// 주소: #게임 대국, #게임-learn 배우기, #게임-puzzle 문제, #게임-daily 오늘의 문제를 바로 시작. tabs 에 넣은 화면은 #게임-이름
//
// GameStudy(o) 의 o
//   size { cell 한 칸 크기가 든 CSS 변수, rows 판의 세로 칸 수, min·low PC·폰에서 가장 작은 칸 }
//   id 주소에 쓰는 이름, key 저장 키 앞부분, p 화면 요소 id 의 앞글자({p}nav 메뉴, {p}learn 이 화면이 그려질 칸, {p}play 대국)
//   lessons [{ id, part, name, steps }], lesson(L, k) 과의 k 번째 장면을 시작
//   bank 문제 파일, parse(한 줄) → { id, r: 난이도 점수, … }, solve(P, o) 문제를 시작
//   ask 수준을 물어보는 말, levels [[이름, 설명, 시작 점수]], note() 문제 화면 맨 아래의 글(출처 등)
//   tabs { 이름: 그리는 함수 } 게임만의 화면
window.GameStudy = o => {
  const $ = id => document.getElementById(id), LESSONS = o.lessons, DAILY = 3;  // 하루 문제 수
  const nav = $(o.p + 'nav'), root = $(o.p + 'learn'), play = $(o.p + 'play');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, go) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', go); return b; };
  const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? a : b);  // 받침이 있으면 a

  // ---------- 화면 ----------
  let screen = 0;  // 화면이 바뀌면 늘어남. 앞 화면에서 기다리던 움직임을 버리는 용도
  const later = (fn, ms) => { const s = screen; setTimeout(() => { if (s === screen) fn(); }, ms); };
  // 판 위의 안내 한 칸. 맞고 틀린 말도 여기에 나오고, text 를 비우면 원래 안내로 돌아감
  function guide(text) { const e = el('p'); e.dataset.base = text; e.setAttribute('aria-live', 'polite'); say(e, ''); return e; }
  function say(e, text, cls) { e.textContent = text || e.dataset.base; e.className = 'clsay' + (cls ? ' ' + cls : ''); }
  function topBar(title, count, part, close) {
    const t = el('div', 'cltop'), r = el('div'); r.append(btn('ghost', '닫기', close), el('b', null, title), el('span', null, count)); t.appendChild(r);
    if (part != null) { const b = el('div', 'clbar'), i = el('i'); i.style.width = part * 100 + '%'; b.appendChild(i); t.appendChild(b); }
    return t;
  }
  const fill = (top, part) => { top.querySelector('.clbar i').style.width = part * 100 + '%'; };
  function show(...nodes) { screen++; nav.classList.remove('off'); root.replaceChildren(...nodes); }
  // 과나 문제를 푸는 동안: 판과 안내가 한 화면에 들어오게 메뉴를 감추고, 페이지를 이 칸의 처음으로 맞춤. nodes 는 위 줄, 안내, 판, 버튼 줄 순서
  function run(...nodes) {
    show(...nodes); nav.classList.add('off');
    nodes[1].style.minHeight = nodes[1].offsetHeight + 'px';  // 안내가 짧은 말로 바뀌어도 판이 움직이지 않게
    let high = innerHeight, wide = innerWidth; try { high = parent.innerHeight; wide = parent.innerWidth; } catch (_) {}
    const over = nodes[3].getBoundingClientRect().bottom - root.getBoundingClientRect().top - high + 80;  // 80: 바깥 페이지의 메뉴 자리
    if (over > 0) {  // 버튼까지 한 화면에 들어오게 판을 줄임
      const cell = parseFloat(getComputedStyle(nodes[2]).getPropertyValue(o.size.cell));
      nodes[2].style.setProperty(o.size.cell, Math.max(wide > 720 ? o.size.min : o.size.low, Math.min(cell, Math.floor(cell - over / o.size.rows))) + 'px');
    }
    if (parent !== window) later(() => parent.postMessage({ briefingGameTop: Math.ceil(root.getBoundingClientRect().bottom) }, '*'), 60);  // 바뀐 높이가 바깥 페이지에 먼저 전해진 뒤에
  }

  // ---------- 배우기 ----------
  const LK = o.key + '-learn', PK = o.key + '-puzzle';
  function lessonList() {
    const done = read(LK, {}).done || {}, next = LESSONS.find(l => !done[l.id]), n = LESSONS.filter(l => done[l.id]).length;
    const head = el('div', 'clhead');
    head.appendChild(el('h2', null, next ? (n ? '이어서 배우기' : '룰부터 하나씩 직접 둬 봐요') : '모든 과를 마쳤어요'));
    head.appendChild(el('p', 'clsub', `${LESSONS.length}과 가운데 ${n}과를 끝냈어요`));
    const bar = el('div', 'clbar'); const i = el('i'); i.style.width = n / LESSONS.length * 100 + '%'; bar.appendChild(i); head.appendChild(bar);
    head.appendChild(next ? btn('restart', `${LESSONS.indexOf(next) + 1}. ${next.name} 시작`, () => o.lesson(next, 0)) : btn('restart', '문제 풀러 가기', () => go('puzzle')));
    const out = [head];
    for (const part of [...new Set(LESSONS.map(l => l.part))]) {
      out.push(el('h3', 'clpart', part));
      const ul = el('div', 'cllist');
      LESSONS.filter(l => l.part === part).forEach(l => {
        const b = btn('clitem' + (done[l.id] ? ' done' : l === next ? ' next' : ''), '', () => o.lesson(l, 0));
        b.append(el('span', 'no', done[l.id] ? '✓' : LESSONS.indexOf(l) + 1), el('span', null, l.name)); if (done[l.id]) b.setAttribute('aria-label', l.name + ' 끝냄');
        ul.appendChild(b);
      });
      out.push(ul);
    }
    show(...out);
  }
  const lessonTop = (L, k) => topBar(`${LESSONS.indexOf(L) + 1}. ${L.name}`, `${k + 1} / ${L.steps.length}`, k / L.steps.length, () => go('learn'));
  function lessonFoot(L, k) {
    const foot = el('div', 'clfoot'); if (k) foot.appendChild(btn('ghost', '이전', () => o.lesson(L, k - 1)));
    foot.appendChild(btn('ghost', '처음부터', () => o.lesson(L, k))); return foot;
  }
  // 장면 하나를 해냄: 칭찬하고 다음으로 가는 버튼을 놓음. 마지막 장면이면 그 과를 끝낸 것으로 적음
  function passed(L, k, top, msg, foot) {
    say(msg, L.steps[k].ok, 'win');
    const end = k === L.steps.length - 1, next = LESSONS[LESSONS.indexOf(L) + 1];
    if (end) {
      const s = read(LK, {}); s.done = { ...s.done, [L.id]: s.done && s.done[L.id] || day() }; s.of = LESSONS.length; s.next = (LESSONS.find(l => !s.done[l.id]) || L).name;
      s.days = [...new Set([...(s.days || []), day()])].slice(-400); write(LK, s); fill(top, 1);
    }
    foot.replaceChildren(btn('ghost', end ? '목록' : '다시', () => end ? go('learn') : o.lesson(L, k)),
      end ? next ? btn('restart', `다음 과 · ${next.name}`, () => o.lesson(next, 0)) : btn('restart', '문제 풀러 가기', () => go('puzzle')) : btn('restart', '다음', () => o.lesson(L, k + 1)));
    foot.lastChild.focus({ preventScroll: true });
  }

  // ---------- 문제 ----------
  let bank = null, loading = null;
  const loadBank = () => loading || (loading = fetch(o.bank).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => {
    bank = d.puzzles.map(o.parse); bank.by = new Map(bank.map(p => [p.id, p])); return bank;
  }).catch(e => { loading = null; throw e; }));
  const state = () => read(PK, {});
  const save = s => { s.t = Date.now(); write(PK, s); };
  const dueMiss = s => Object.keys(s.miss || {}).filter(id => s.miss[id] <= day() && bank.by.has(id));
  // 목표 점수에 가까운 것 가운데 아직 안 본 문제
  function pick(s, target, not = []) {
    const skip = new Set([...(s.seen || []), ...not, ...Object.keys(s.miss || {})]);
    let pool = bank.filter(p => !skip.has(p.id)); if (pool.length < 30) pool = bank.filter(p => !not.includes(p.id));
    pool.sort((a, b) => Math.abs(a.r - target) - Math.abs(b.r - target));
    return pool[Math.floor(Math.random() * Math.min(24, pool.length))];
  }
  function today(s) {  // 오늘의 문제: 조금 쉬운 것, 알맞은 것, 조금 어려운 것. 처음 열 때 정해 둠
    const d = (s.days || (s.days = {}))[day()];
    if (d && d.ids.every(id => bank.by.has(id))) return d;
    const ids = []; for (let k = 0; k < DAILY; k++) ids.push(pick(s, s.r + (k - 1) * 100, ids).id);
    s.days[day()] = { ids, res: [], from: s.r }; Object.keys(s.days).sort().slice(0, -400).forEach(k => delete s.days[k]);
    save(s); return s.days[day()];
  }
  async function puzzleHome(start) {
    const s0 = state();
    if (!s0.r) { askLevel(); return; }
    if (!bank) { show(el('p', 'clsub', '문제를 불러오고 있어요…')); const n = screen; try { await loadBank(); } catch (_) { if (n === screen) show(el('p', 'clsay', '문제를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'), btn('restart', '다시 불러오기', () => puzzleHome(start))); return; } if (n !== screen) return; }
    const s = state(), d = today(s), left = d.ids.length - d.res.length, miss = dueMiss(s);
    if (start && left) { solveDay(); return; }
    const card = el('div', 'clhead');
    card.appendChild(el('h2', null, left ? `오늘의 문제 ${d.ids.length}개` : '오늘의 문제를 다 풀었어요'));
    const dots = el('div', 'cldots'); dots.setAttribute('role', 'img'); dots.setAttribute('aria-label', `${d.ids.length}개 중 ${d.res.length}개 풀었고 ${d.res.filter(Boolean).length}개를 한 번에 맞힘`);
    d.ids.forEach((_, i) => dots.appendChild(el('span', d.res[i] == null ? '' : d.res[i] ? 'ok' : 'no', d.res[i] == null ? i + 1 : d.res[i] ? '✓' : '✕'))); card.appendChild(dots);
    card.appendChild(left ? btn('restart', d.res.length ? '이어서 풀기' : '시작', solveDay) : btn('restart', '더 풀기', solveFree));
    const row = el('div', 'clnums');
    const days = Object.keys(s.days).filter(k => s.days[k].res.length).sort(), first = days.length ? s.days[days[Math.max(0, days.length - 7)]].from : s.r;
    [['실력 점수', s.r, s.r !== first ? `${s.r > first ? '+' : ''}${s.r - first} (최근 ${Math.min(7, days.length)}일)` : '풀수록 맞춰져요'], ['푼 문제', s.n || 0, s.n ? `한 번에 맞힘 ${Math.round((s.ok || 0) / s.n * 100)}%` : '아직 없어요']].forEach(([a, b, c]) => { const x = el('div'); x.append(el('small', null, a), el('b', null, b), el('small', null, c)); row.appendChild(x); });
    const acts = el('div', 'clacts');
    if (miss.length) acts.appendChild(btn('ghost', `틀린 문제 다시 풀기 ${miss.length}개`, solveMiss));
    if (left) acts.appendChild(btn('ghost', '실력에 맞는 문제 더 풀기', solveFree));
    acts.appendChild(btn('linkbtn', '시작 수준 다시 고르기', askLevel));
    const note = el('p', 'hint'); note.append('틀리거나 힌트를 본 문제는 다음 날 다시 나와요. 실력 점수는 이 페이지에서만 쓰는 어림값이에요. ', ...o.note());
    show(card, row, acts, note);
  }
  function askLevel() {
    const box = el('div', 'clhead'); box.append(el('h2', null, o.ask), el('p', 'clsub', '여기에 맞춰 문제를 고르고, 풀수록 알맞게 바뀌어요.'));
    const l = el('div', 'cllevels');
    o.levels.forEach(([a, b, r]) => { const x = btn('cllevel', '', () => { const s = state(); s.r = r; s.k = 0; if (s.days && s.days[day()] && !s.days[day()].res.length) delete s.days[day()]; save(s); puzzleHome(); }); x.append(el('b', null, a), el('span', null, b)); l.appendChild(x); });
    box.appendChild(l); const p = el('p', 'hint', '룰이 아직 헷갈리면 '); p.append(btn('linkbtn', '배우기부터 해 보세요', () => go('learn'))); show(box, p);
  }
  const solveDay = () => { const d = today(state()), i = d.res.length; if (i >= d.ids.length) { puzzleHome(); return; } o.solve(bank.by.get(d.ids[i]), { kind: 'day', title: '오늘의 문제', at: i, of: d.ids.length, next: i + 1 < d.ids.length ? solveDay : null }); };
  const solveFree = () => { const s = state(); o.solve(pick(s, s.r, (s.days[day()] || { ids: [] }).ids), { kind: 'free', title: '더 풀기', next: solveFree }); };
  const solveMiss = () => { const m = dueMiss(state()); if (!m.length) { puzzleHome(); return; } o.solve(bank.by.get(m[0]), { kind: 'miss', title: `다시 풀기 · ${m.length}개 남음`, next: m.length > 1 ? solveMiss : null }); };
  const puzzleTop = w => topBar(w.title, w.of ? `${w.at + 1} / ${w.of}` : '', w.of ? w.at / w.of : null, () => go('puzzle'));
  function score(P, w, clean) {  // 처음에 힌트 없이 맞혔는지로 점수를 매김. 다시 풀기는 점수에 넣지 않음
    const s = state(), was = s.r; s.miss = s.miss || {};
    if (clean) delete s.miss[P.id]; else s.miss[P.id] = day(1);
    if (w.kind !== 'miss') {
      s.k = (s.k || 0) + 1; s.n = (s.n || 0) + 1; if (clean) s.ok = (s.ok || 0) + 1;
      s.r = Math.max(400, Math.min(2400, Math.round(s.r + (s.k <= 20 ? 40 : 20) * ((clean ? 1 : 0) - 1 / (1 + 10 ** ((P.r - s.r) / 400))))));
      s.seen = [...(s.seen || []), P.id].slice(-1500);
      const d = (s.days || (s.days = {}))[day()] || (s.days[day()] = { ids: [], res: [], from: was });
      if (w.kind === 'day' && d.ids[d.res.length] === P.id) d.res.push(clean ? 1 : 0);
    }
    save(s); return s.r - was;
  }
  // 문제를 풀어냄: 점수를 매기고, 왜 좋은 수였는지(why) 한 줄과 다음 버튼을 놓음. again 은 정답 다시 보기
  function solved(P, w, clean, top, msg, foot, why, again) {
    const diff = score(P, w, clean);
    say(msg, clean ? '한 번에 맞혔어요!' + (diff ? ` 실력 점수 ${state().r} (${diff > 0 ? '+' : ''}${diff})` : '') : '풀었어요. 내일 한 번 더 나와요.' + (diff ? ` 실력 점수 ${state().r} (${diff})` : ''), 'win');
    msg.appendChild(el('small', null, why));
    foot.replaceChildren(btn('ghost', '다시 보기', again), w.next ? btn('restart', '다음 문제', w.next) : btn('restart', w.kind === 'day' ? '오늘 결과 보기' : '끝내기', () => go('puzzle')));
    foot.lastChild.focus({ preventScroll: true }); if (w.of) fill(top, (w.at + 1) / w.of);
  }
  // 정답을 한 수씩 넘겨 봄. draw(k, 앞으로 가는 중) 는 k수까지 둔 판을 그리고 그 수를 말로 돌려줌
  function replay(w, n, board, draw) {
    let k = 0; const top = topBar('정답 다시 보기', '', null, () => go('puzzle')), text = guide(' '), foot = el('div', 'clfoot');
    const to = (v, fwd) => { k = v; text.textContent = draw(k, fwd) || '문제가 시작되기 전이에요.'; back.disabled = !k; next.textContent = k < n ? '다음 수' : w.next ? '다음 문제' : '끝내기'; };
    const back = btn('ghost', '이전 수', () => to(k - 1)), next = btn('restart', '다음 수', () => { if (k < n) to(k + 1, true); else if (w.next) w.next(); else go('puzzle'); });
    foot.append(back, next); run(top, text, board.box, foot); to(0);
  }

  // ---------- 메뉴 ----------
  const TABS = { play: null, learn: lessonList, puzzle: puzzleHome, ...o.tabs };
  let cur = 'play';
  function open(tab, start) {
    cur = tab; play.hidden = tab !== 'play'; root.hidden = tab === 'play';
    nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    if (TABS[tab]) TABS[tab](start); else show();
    dispatchEvent(new Event('resize'));
  }
  function go(tab, start) { try { history.replaceState(history.state, '', location.pathname + location.search + '#' + o.id + (tab === 'play' ? '' : '-' + tab)); } catch (_) {} open(tab, start); }
  nav.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
  function route() {
    const [id, tab] = location.hash.slice(1).split('-');
    if (id !== o.id) return;
    if (tab === 'daily') go('puzzle', true); else if (tab in TABS) open(tab); else if (cur !== 'play') open('play');
  }
  return {
    calm, el, btn, josa, later, guide, say, topBar, show, run, go, screen: () => screen,
    lessonTop, lessonFoot, passed, puzzleTop, solved, replay,
    start() { addEventListener('hashchange', route); route(); },
  };
};
