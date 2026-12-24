// 체스 화면의 '배우기'와 '문제', 메뉴. 대국(games.html 의 체스 스크립트)과는 판을 따로 씀
//   배우기: chess-lessons.js 의 과를 하나씩 직접 둬 봄. 끝낸 날은 저장 키 chess-learn { done: { 과: 날짜 }, days: [배운 날], of, next }
//   문제:   chess-puzzles.json (Lichess 공개 문제에서 고른 것). 저장 키 chess-puzzle
//           { r: 실력 점수, n: 푼 문제 수, days: { 날짜: { ids, res: [1|0], from } }, miss: { 문제: 다시 볼 날 }, seen: [최근 문제] }
//   주소:   #chess 대국, #chess-learn 배우기, #chess-puzzle 문제, #chess-daily 오늘의 문제를 바로 시작, #chess-review 복기(chess-review.js)
(() => {
  const $ = id => document.getElementById(id);
  const LESSONS = window.CHESS_LESSONS, DAILY = 3;  // 하루 문제 수
  const nav = $('cnav'), root = $('clearn'), play = $('cplay');
  if (typeof window.Chess !== 'function' || !LESSONS) { nav.hidden = true; return; }
  const FILES = 'abcdefgh', GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, PNAME = { k: '킹', q: '퀸', r: '룩', b: '비숍', n: '나이트', p: '폰' }, CNAME = { w: '백', b: '흑' };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (_) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, go) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', go); return b; };
  const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? a : b);  // 받침이 있으면 a

  // ---------- 판 하나 ----------
  let screen = 0;  // 화면이 바뀌면 늘어남. 앞 화면에서 기다리던 움직임을 버리는 용도
  const later = (fn, ms) => { const s = screen; setTimeout(() => { if (s === screen) fn(); }, ms); };
  function Board(onTap) {
    const frame = el('div', 'cframe'), cbd = el('div', 'cbd'), cells = [], edges = {};
    for (const k of ['cfiles top', 'cranks left', 'cbd', 'cranks right', 'cfiles bottom']) { const e = k === 'cbd' ? cbd : edges[k] = el('div', k); if (k !== 'cbd') e.setAttribute('aria-hidden', 'true'); frame.appendChild(e); }
    cbd.setAttribute('role', 'grid'); cbd.setAttribute('aria-label', '체스판');
    let flip = false;
    const at = i => { const r = i >> 3, c = i % 8; return flip ? FILES[7 - c] + (r + 1) : FILES[c] + (8 - r); };
    for (let i = 0; i < 64; i++) { const b = btn('sq', '', () => onTap(at(i))); b.style.backgroundPosition = `${(i * 37) % 100}% ${(i * 61) % 100}%`; cells.push(b); cbd.appendChild(b); }
    const box = el('div', 'scroller cscroller'); box.appendChild(frame);
    return {
      box,
      side(black) {
        flip = black;
        for (const k in edges) edges[k].replaceChildren(...[0, 1, 2, 3, 4, 5, 6, 7].map(i => el('span', null, k.startsWith('cf') ? FILES[flip ? 7 - i : i] : flip ? i + 1 : 8 - i)));
      },
      // pieces(칸) → { type, color } | null, marks: { 칸: [클래스들] }, moved: { from, to, flags }
      draw(pieces, marks = {}, moved) {
        const pos = {};
        cells.forEach((c, i) => {
          const sq = at(i), p = pieces(sq); pos[sq] = i;
          c.className = ['sq', (FILES.indexOf(sq[0]) + +sq[1]) % 2 ? 'l' : 'd', ...(marks[sq] || [])].join(' ');
          c.innerHTML = p ? `<span class="pc ${p.color}">${GLYPH[p.type]}\uFE0E</span>` : '';
          c.setAttribute('aria-label', sq + (p ? ` ${CNAME[p.color]} ${PNAME[p.type]}` : '') + ((marks[sq] || []).includes('star') ? ' 별' : ''));
        });
        if (!moved || calm.matches) return;
        const glide = (from, to) => {
          const a = pos[from], b = pos[to], pc = cells[b].querySelector('.pc'); if (!pc || !pc.animate) return;
          cells[b].classList.add('slide');
          pc.animate([{ transform: `translate(calc(var(--cc) * ${a % 8 - b % 8}), calc(var(--cc) * ${(a >> 3) - (b >> 3)} - 2%))` }, { transform: 'translate(0, -2%)' }], { duration: 180, easing: 'cubic-bezier(.3,.1,.3,1)' });
        };
        glide(moved.from, moved.to);
        const f = moved.flags || '', r = moved.from[1];
        if (f.includes('k')) glide('h' + r, 'f' + r);
        if (f.includes('q')) glide('a' + r, 'd' + r);
      },
    };
  }
  const sound = (g, m) => BoardSound.play('chess.' + (g && g.in_checkmate() ? 'win' : g && g.in_check() ? 'check' : m.captured ? 'capture' : /[kq]/.test(m.flags || '') ? 'castle' : 'put'), 1, calm.matches ? 0 : .108);
  const kingOf = g => { for (const f of FILES) for (let r = 1; r < 9; r++) { const p = g.get(f + r); if (p && p.type === 'k' && p.color === g.turn()) return f + r; } };
  const add = (marks, sq, c) => (marks[sq] || (marks[sq] = [])).push(c);
  function gameMarks(g, last, sel, targets) {
    const m = {};
    if (last) { add(m, last.from, 'from'); add(m, last.to, 'to'); }
    if (sel) add(m, sel, 'sel');
    if (g.in_check()) add(m, kingOf(g), 'check');
    targets.forEach(t => add(m, t.to, t.captured ? 'cap' : 'mv'));
    return m;
  }
  // 판 위의 안내 한 칸. 맞고 틀린 말도 여기에 나오고, text 를 비우면 원래 안내로 돌아감
  function guide(text) { const e = el('p'); e.dataset.base = text; e.setAttribute('aria-live', 'polite'); say(e, ''); return e; }
  function say(e, text, cls) { e.textContent = text || e.dataset.base; e.className = 'clsay' + (cls ? ' ' + cls : ''); }

  // ---------- 배우기 ----------
  const learned = () => read('chess-learn', {}).done || {};
  function lessonList() {
    const done = learned(), next = LESSONS.find(l => !done[l.id]), n = LESSONS.filter(l => done[l.id]).length;
    const head = el('div', 'clhead');
    head.appendChild(el('h2', null, next ? (n ? '이어서 배우기' : '룰부터 하나씩 직접 둬 봐요') : '모든 과를 마쳤어요'));
    head.appendChild(el('p', 'clsub', `${LESSONS.length}과 가운데 ${n}과를 끝냈어요`));
    const bar = el('div', 'clbar'); const i = el('i'); i.style.width = n / LESSONS.length * 100 + '%'; bar.appendChild(i); head.appendChild(bar);
    head.appendChild(next ? btn('restart', `${LESSONS.indexOf(next) + 1}. ${next.name} 시작`, () => lesson(next)) : btn('restart', '문제 풀러 가기', () => go('puzzle')));
    const out = [head];
    for (const part of [...new Set(LESSONS.map(l => l.part))]) {
      out.push(el('h3', 'clpart', part));
      const ul = el('div', 'cllist');
      LESSONS.filter(l => l.part === part).forEach(l => {
        const b = btn('clitem' + (done[l.id] ? ' done' : l === next ? ' next' : ''), '', () => lesson(l));
        b.append(el('span', 'no', done[l.id] ? '✓' : LESSONS.indexOf(l) + 1), el('span', null, l.name)); if (done[l.id]) b.setAttribute('aria-label', l.name + ' 끝냄');
        ul.appendChild(b);
      });
      out.push(ul);
    }
    show(...out);
  }
  // 규칙 검사 없는 움직임 (별 모으기 장면). 상대 차례는 없음
  function reach(pieces, from) {
    const p = pieces[from], x = FILES.indexOf(from[0]), y = +from[1], out = [];
    const step = (dx, dy, far, only) => {  // only: 'go' 빈칸으로만, 'take' 잡을 때만
      for (let k = 1; k <= far; k++) {
        const f = FILES[x + dx * k], r = y + dy * k; if (!f || r < 1 || r > 8) return;
        const t = pieces[f + r];
        if (t ? t.color !== p.color && only !== 'go' : only !== 'take') out.push({ from, to: f + r, captured: t && t.type });
        if (t) return;
      }
    };
    const R = [[1, 0], [-1, 0], [0, 1], [0, -1]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    if (p.type === 'p') { step(0, 1, y === 2 ? 2 : 1, 'go'); step(1, 1, 1, 'take'); step(-1, 1, 1, 'take'); }
    if (p.type === 'n') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(d => step(...d, 1));
    if ('rqk'.includes(p.type)) R.forEach(d => step(...d, p.type === 'k' ? 1 : 8));
    if ('bqk'.includes(p.type)) B.forEach(d => step(...d, p.type === 'k' ? 1 : 8));
    return out;
  }
  function placement(fen) {
    const out = {};
    fen.split(' ')[0].split('/').forEach((row, i) => { let c = 0; for (const ch of row) if (+ch) c += +ch; else out[FILES[c++] + (8 - i)] = { type: ch.toLowerCase(), color: ch === ch.toLowerCase() ? 'b' : 'w' }; });
    return out;
  }
  function lesson(L, k = 0) {
    const S = L.steps[k], no = LESSONS.indexOf(L) + 1;
    const pieces = placement(S.fen), g = S.moves || S.test ? new Chess(S.fen) : null, get = sq => g ? g.get(sq) : pieces[sq];
    let left = [...(S.stars || S.tap || [])], sel = null, targets = [], who = S.who, busy = false, last = S.last && { from: S.last[0], to: S.last[1] };
    const top = topBar(`${no}. ${L.name}`, `${k + 1} / ${L.steps.length}`, k / L.steps.length, () => go('learn'));
    const msg = guide(S.say);
    const board = Board(tap), foot = el('div', 'clfoot');
    if (k) foot.appendChild(btn('ghost', '이전', () => lesson(L, k - 1)));
    foot.appendChild(btn('ghost', '처음부터', () => lesson(L, k)));
    board.side(false); run(top, msg, board.box, foot); draw();
    if (S.stars) { sel = who; targets = reach(pieces, who); draw(); }

    function draw(moved) {
      const m = g ? gameMarks(g, last, sel, targets) : {};
      if (!g) {
        if (S.stars) left.forEach(s => add(m, s, 'star'));
        if (sel) add(m, sel, 'sel');
        targets.forEach(t => { if (!left.includes(t.to)) add(m, t.to, t.captured ? 'cap' : 'mv'); else add(m, t.to, 'near'); });
      }
      board.draw(get, m, moved);
    }
    function good() {
      busy = true; sel = null; targets = []; say(msg, S.ok, 'win');
      const end = k === L.steps.length - 1;
      if (end) { const s = read('chess-learn', {}); s.done = { ...s.done, [L.id]: s.done && s.done[L.id] || day() }; s.of = LESSONS.length; s.next = (LESSONS.find(l => !s.done[l.id]) || L).name; s.days = [...new Set([...(s.days || []), day()])].slice(-400); write('chess-learn', s); }
      const next = LESSONS[no];
      foot.replaceChildren(btn('ghost', end ? '목록' : '다시', () => end ? go('learn') : lesson(L, k)),
        end ? next ? btn('restart', `다음 과 · ${next.name}`, () => lesson(next)) : btn('restart', '문제 풀러 가기', () => go('puzzle')) : btn('restart', '다음', () => lesson(L, k + 1)));
      foot.lastChild.focus({ preventScroll: true });
      if (end) top.querySelector('.clbar i').style.width = '100%';
    }
    function tap(sq) {
      if (busy) return;
      if (S.tap) {
        if (sq !== left[0]) { say(msg, `거기는 ${sq} 칸이에요. 다시 찾아보세요.`, 'lose'); return; }
        left.shift(); BoardSound.play('chess.put'); board.draw(get, { [sq]: ['sel'] });
        if (!left.length) good(); else say(msg, '맞아요. 하나 더 찾아보세요.', 'win');
        return;
      }
      if (S.stars) {
        const m = targets.find(t => t.to === sq);
        if (!m) { if (sq !== who) say(msg, `${josa(PNAME[pieces[who].type], '은', '는')} 거기로 갈 수 없어요. 점이 있는 칸을 눌러 보세요.`, 'lose'); return; }
        pieces[sq] = pieces[who]; delete pieces[who]; who = sel = sq; left = left.filter(s => s !== sq);
        if (pieces[sq].type === 'p' && sq[1] === '8') pieces[sq] = { type: 'q', color: 'w' };
        targets = left.length ? reach(pieces, who) : []; if (!left.length) sel = null;
        sound(null, m); say(msg, ''); draw(m);
        if (!left.length) good();
        else if (!targets.length || pieces[who].type === 'p' && !left.some(s => +s[1] > +who[1])) { busy = true; say(msg, '이 길로는 별에 갈 수 없어요. 처음부터 다시 해 볼까요?', 'lose'); }
        return;
      }
      const hit = targets.find(t => t.to === sq), p = g.get(sq);
      if (!hit) {
        if (p && p.color === g.turn() && sq !== sel) { sel = sq; targets = g.moves({ square: sq, verbose: true }); say(msg, targets.length ? '' : `이 ${josa(PNAME[p.type], '은', '는')} 지금 움직일 수 없어요.`); }
        else { sel = null; targets = []; }
        draw(); return;
      }
      const m = g.move({ from: sel, to: sq, promotion: 'q' }), before = last;
      const right = S.moves ? S.moves.includes(m.from + m.to) : S.test === 'mate' ? g.in_checkmate() : S.test === 'check' ? g.in_check() : true;
      const stale = g.in_stalemate(); last = m; sel = null; targets = []; sound(g, m); draw(m);
      if (right) { good(); return; }
      busy = true; say(msg, stale ? '스테일메이트예요. 이러면 비겨요. 흑 킹이 갈 곳이 없는데 체크도 아니에요.' : S.no || '다시 해 보세요.', 'lose');
      later(() => { g.undo(); last = before; busy = false; draw(); }, stale ? 2200 : 900);
    }
  }

  // ---------- 문제 ----------
  const THEME = {  // 푼 뒤에 알려 주는 이름과 뜻. 앞에 있는 것부터 하나를 고름
    smotheredMate: ['질식 메이트', '자기 기물에 둘러싸인 킹을 나이트로 끝내는 수'], backRankMate: ['맨 끝줄 메이트', '폰에 갇힌 킹을 끝줄에서 끝내는 수'],
    doubleCheck: ['더블 체크', '두 기물로 한꺼번에 체크하는 수. 킹이 피할 수밖에 없어요'], discoveredAttack: ['디스커버드 어택', '앞 기물이 비키면서 뒤 기물의 공격이 열리는 수'],
    fork: ['포크', '한 기물로 둘 이상을 함께 노리는 수'], pin: ['핀', '뒤에 있는 비싼 기물 때문에 움직이지 못하는 것을 이용하는 수'], skewer: ['스큐어', '앞의 비싼 기물이 비키면 뒤의 기물을 잡는 수'],
    trappedPiece: ['갇힌 기물', '도망갈 곳이 없는 기물을 잡는 수'], hangingPiece: ['공짜 기물', '지켜 주는 기물이 없는 것을 잡는 수'],
    deflection: ['유인', '지키던 기물을 다른 곳으로 끌어내는 수'], attraction: ['끌어들이기', '상대 기물을 나쁜 자리로 불러들이는 수'], capturingDefender: ['수비 제거', '지켜 주던 기물부터 잡는 수'],
    promotion: ['승진', '폰을 끝줄까지 보내는 수'], advancedPawn: ['깊이 나간 폰', '승진이 가까운 폰을 이용하는 수'], sacrifice: ['희생', '기물을 내주고 더 큰 것을 얻는 수'],
    exposedKing: ['드러난 킹', '지켜 주는 기물이 없는 킹을 공격하는 수'], mateIn1: ['한 수 메이트', '한 수에 끝내는 수'], mateIn2: ['두 수 메이트', '두 수 안에 끝내는 수'], mateIn3: ['세 수 메이트', '세 수 안에 끝내는 수'], endgame: ['끝내기', '기물이 적게 남았을 때의 수'],
  };
  const LEVELS = [['처음이에요', '기물 움직임만 알아요', 600], ['규칙은 알아요', '가끔 둬 봤어요', 900], ['꽤 둬 봤어요', '포크나 핀을 알아요', 1300], ['자신 있어요', '여러 수를 내다봐요', 1700]];
  let bank = null, loading = null;
  const loadBank = () => loading || (loading = fetch('chess-puzzles.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => {
    bank = d.puzzles.map(([id, fen, moves, r, themes]) => ({ id, fen, moves: moves.split(' '), r, themes: themes.split(' ') })); bank.by = new Map(bank.map(p => [p.id, p])); return bank;
  }).catch(e => { loading = null; throw e; }));
  const state = () => read('chess-puzzle', {});
  const save = s => write('chess-puzzle', s);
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
    const note = el('p', 'hint'); note.append('틀리거나 힌트를 본 문제는 다음 날 다시 나와요. 실력 점수는 이 페이지에서만 쓰는 어림값이에요. 문제: ');
    const a = el('a', null, 'Lichess 공개 문제'); a.href = 'https://database.lichess.org/#puzzles'; a.target = '_blank'; a.rel = 'noopener'; note.append(a, ' (CC0)');
    show(card, row, acts, note);
  }
  function askLevel() {
    const box = el('div', 'clhead'); box.append(el('h2', null, '체스를 얼마나 둬 보셨어요?'), el('p', 'clsub', '여기에 맞춰 문제를 고르고, 풀수록 알맞게 바뀌어요.'));
    const l = el('div', 'cllevels');
    LEVELS.forEach(([a, b, r]) => { const x = btn('cllevel', '', () => { const s = state(); s.r = r; s.k = 0; if (s.days && s.days[day()] && !s.days[day()].res.length) delete s.days[day()]; save(s); puzzleHome(); }); x.append(el('b', null, a), el('span', null, b)); l.appendChild(x); });
    box.appendChild(l); const p = el('p', 'hint', '움직임이 아직 헷갈리면 '); p.append(btn('linkbtn', '배우기부터 해 보세요', () => go('learn'))); show(box, p);
  }
  const solveDay = () => { const d = today(state()), i = d.res.length; if (i >= d.ids.length) { puzzleHome(); return; } solve(bank.by.get(d.ids[i]), { kind: 'day', title: '오늘의 문제', at: i, of: d.ids.length, next: i + 1 < d.ids.length ? solveDay : null }); };
  const solveFree = () => { const s = state(); solve(pick(s, s.r, (s.days[day()] || { ids: [] }).ids), { kind: 'free', title: '더 풀기', next: solveFree }); };
  const solveMiss = () => { const m = dueMiss(state()); if (!m.length) { puzzleHome(); return; } solve(bank.by.get(m[0]), { kind: 'miss', title: `다시 풀기 · ${m.length}개 남음`, next: m.length > 1 ? solveMiss : null }); };
  function score(P, o, clean) {  // 처음에 힌트 없이 맞혔는지로 점수를 매김. 다시 풀기는 점수에 넣지 않음
    const s = state(), was = s.r; s.miss = s.miss || {};
    if (clean) delete s.miss[P.id]; else s.miss[P.id] = day(1);
    if (o.kind !== 'miss') {
      s.k = (s.k || 0) + 1; s.n = (s.n || 0) + 1; if (clean) s.ok = (s.ok || 0) + 1;
      s.r = Math.max(400, Math.min(2400, Math.round(s.r + (s.k <= 20 ? 40 : 20) * ((clean ? 1 : 0) - 1 / (1 + 10 ** ((P.r - s.r) / 400))))));
      s.seen = [...(s.seen || []), P.id].slice(-1500);
      const d = (s.days || (s.days = {}))[day()] || (s.days[day()] = { ids: [], res: [], from: was });
      if (o.kind === 'day' && d.ids[d.res.length] === P.id) d.res.push(clean ? 1 : 0);
    }
    save(s); return s.r - was;
  }
  function solve(P, o) {
    const g = new Chess(P.fen), me = g.turn() === 'w' ? 'b' : 'w';  // 첫 수는 상대가 두고 시작
    let k = 0, last = null, sel = null, targets = [], busy = true, clean = true, hint = 0, hints = [];
    const top = topBar(o.title, o.of ? `${o.at + 1} / ${o.of}` : '', o.of ? o.at / o.of : null, () => go('puzzle'));
    const msg = guide(`내가 ${CNAME[me]}이에요. 상대의 수를 잘 보세요.`);
    const board = Board(tap), foot = el('div', 'clfoot'), hintBtn = btn('ghost', '힌트', showHint); hintBtn.disabled = true; foot.appendChild(hintBtn);
    const draw = m => { const x = gameMarks(g, last, sel, targets); hints.forEach(s => add(x, s, 'hint')); board.draw(sq => g.get(sq), x, m); };
    const put = u => { const m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); last = m; sel = null; targets = []; hints = []; draw(m); return m; };
    board.side(me === 'b'); run(top, msg, board.box, foot); draw();
    const mateIn = (P.themes.find(t => /^mateIn/.test(t)) || '').slice(6);
    later(() => { sound(g, put(P.moves[k++])); myTurn(`${CNAME[me]} 차례예요. ${mateIn ? `${['', '한 수에', '두 수 안에', '세 수 안에', '네 수 안에', '다섯 수 안에'][mateIn]} 끝낼 수 있어요.` : '가장 좋은 수를 찾아보세요.'}`); }, 700);
    function myTurn(t) { busy = false; hintBtn.disabled = false; hint = 0; hintBtn.textContent = '힌트'; if (t) { msg.dataset.base = t; say(msg, ''); } }
    function showHint() {
      if (busy) return; clean = false; hint++; const u = P.moves[k]; sel = null; targets = [];
      hints = hint === 1 ? [u.slice(0, 2)] : [u.slice(0, 2), u.slice(2, 4)]; draw(); hintBtn.textContent = '정답 칸 보기'; if (hint > 1) hintBtn.disabled = true;
      say(msg, hint === 1 ? `${josa(PNAME[g.get(u.slice(0, 2)).type], '을', '를')} 움직여 보세요.` : `${u.slice(0, 2)}에서 ${u.slice(2, 4)}로 가는 수예요.`);
    }
    function tap(sq) {
      if (busy) return;
      const hit = targets.find(t => t.to === sq), p = g.get(sq);
      if (!hit) { if (p && p.color === me && sq !== sel) { sel = sq; targets = g.moves({ square: sq, verbose: true }); say(msg, ''); } else { sel = null; targets = []; } draw(); return; }
      const want = P.moves[k], u = sel + sq, before = last;
      busy = true; hintBtn.disabled = true;
      const m = put(u + (want.startsWith(u) ? want.slice(4) : '')); sound(g, m);
      if (want.startsWith(u) || g.in_checkmate()) {
        k++;
        if (k >= P.moves.length || g.in_checkmate()) { finish(); return; }
        say(msg, '좋아요. 이어서 둬 보세요.', 'win');
        later(() => { sound(g, put(P.moves[k++])); myTurn(''); }, 600); return;
      }
      clean = false; say(msg, '더 좋은 수가 있어요. 다시 찾아보세요.', 'lose');
      later(() => { g.undo(); last = before; draw(); busy = false; hintBtn.disabled = hint > 1; }, 800);
    }
    function finish() {
      const diff = score(P, o, clean), t = Object.keys(THEME).find(x => P.themes.includes(x));
      say(msg, clean ? '한 번에 맞혔어요!' + (diff ? ` 실력 점수 ${state().r} (${diff > 0 ? '+' : ''}${diff})` : '') : '풀었어요. 내일 한 번 더 나와요.' + (diff ? ` 실력 점수 ${state().r} (${diff})` : ''), 'win');
      msg.appendChild(el('small', null, t ? `${THEME[t][0]}: ${THEME[t][1]}${/요$/.test(THEME[t][1]) ? '.' : '예요.'}` : '상대보다 앞서게 되는 수였어요.'));
      const again = btn('ghost', '다시 보기', () => replay(P, o, me));
      foot.replaceChildren(again, o.next ? btn('restart', '다음 문제', o.next) : btn('restart', o.kind === 'day' ? '오늘 결과 보기' : '끝내기', () => go('puzzle')));
      foot.lastChild.focus({ preventScroll: true }); if (o.of) top.querySelector('.clbar i').style.width = (o.at + 1) / o.of * 100 + '%';
    }
  }
  function replay(P, o, me) {  // 정답을 한 수씩 넘겨 봄
    const g = new Chess(P.fen); let k = 0, last = null;
    const top = topBar('정답 다시 보기', '', null, () => go('puzzle')), text = guide(' '), board = Board(() => {}), foot = el('div', 'clfoot');
    const back = btn('ghost', '이전 수', () => { g.undo(); k--; last = g.history({ verbose: true }).pop() || null; draw(); }), fwd = btn('restart', '다음 수', () => { if (k >= P.moves.length) { o.next ? o.next() : go('puzzle'); return; } const u = P.moves[k++]; last = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); sound(g, last); draw(last); });
    function draw(m) {
      board.draw(sq => g.get(sq), gameMarks(g, last, null, []), m); back.disabled = !k; fwd.textContent = k < P.moves.length ? '다음 수' : o.next ? '다음 문제' : '끝내기';
      text.textContent = last ? `${last.color === me ? '나' : '상대'}: ${PNAME[last.piece]} ${last.from} → ${last.to}${last.captured ? ` (${PNAME[last.captured]} 잡음)` : ''}${g.in_checkmate() ? ' 체크메이트' : g.in_check() ? ' 체크' : ''}` : '문제가 시작되기 전이에요.';
    }
    foot.append(back, fwd); board.side(me === 'b'); run(top, text, board.box, foot); draw();
  }

  // ---------- 화면 ----------
  function topBar(title, count, part, close) {
    const t = el('div', 'cltop'), r = el('div'); r.append(btn('ghost', '닫기', close), el('b', null, title), el('span', null, count)); t.appendChild(r);
    if (part != null) { const b = el('div', 'clbar'), i = el('i'); i.style.width = part * 100 + '%'; b.appendChild(i); t.appendChild(b); }
    return t;
  }
  function show(...nodes) { screen++; nav.classList.remove('off'); root.replaceChildren(...nodes); }
  // 과나 문제를 푸는 동안: 판과 안내가 한 화면에 들어오게 메뉴를 감추고, 페이지를 이 칸의 처음으로 맞춤
  function run(...nodes) {
    show(...nodes); nav.classList.add('off');
    nodes[1].style.minHeight = nodes[1].offsetHeight + 'px';  // 안내가 짧은 말로 바뀌어도 판이 움직이지 않게
    const cell = nodes[2].querySelector('.sq').offsetWidth, foot = nodes[3].getBoundingClientRect().bottom - root.getBoundingClientRect().top;  // PC: 버튼까지 한 화면에 들어오게 판을 줄임
    let high = innerHeight, wide = innerWidth; try { high = parent.innerHeight; wide = parent.innerWidth; } catch (_) {}
    if (wide > 720 && foot > high - 80) nodes[2].style.setProperty('--cc', Math.max(42, Math.min(cell, Math.floor(cell - (foot - high + 80) / 8))) + 'px');
    if (parent !== window) later(() => parent.postMessage({ briefingGameTop: Math.ceil(root.getBoundingClientRect().bottom) }, '*'), 60);  // 바뀐 높이가 바깥 페이지에 먼저 전해진 뒤에
  }
  const TABS = { play: '', learn: '-learn', puzzle: '-puzzle', review: '-review' };
  const review = ChessReview({ el, btn, josa, Board, marks: gameMarks, add, sound, show, run, topBar, guide, say, later, go, PNAME, CNAME, screen: () => screen });
  let cur = 'play';
  function open(tab, start) {
    cur = tab; play.hidden = tab !== 'play'; root.hidden = tab === 'play';
    nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.ctab === tab));
    if (tab === 'learn') lessonList(); else if (tab === 'puzzle') puzzleHome(start); else if (tab === 'review') review.home(start); else show();
    dispatchEvent(new Event('resize'));
  }
  function go(tab, start) { try { history.replaceState(history.state, '', location.pathname + location.search + '#chess' + TABS[tab]); } catch (_) {} open(tab, start); }
  nav.addEventListener('click', e => { const b = e.target.closest('[data-ctab]'); if (b) go(b.dataset.ctab); });
  function route() {
    const h = location.hash;
    if (h === '#chess-learn') open('learn'); else if (h === '#chess-review') open('review'); else if (h === '#chess-puzzle') open('puzzle'); else if (h === '#chess-daily') { go('puzzle'); open('puzzle', true); }
    else if (h === '#chess' && cur !== 'play') open('play');
  }
  $('creview').addEventListener('click', () => go('review', true));  // 방금 둔 판
  addEventListener('hashchange', route); route();
})();
