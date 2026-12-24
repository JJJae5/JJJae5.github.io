// 체스 화면의 '배우기'와 '문제'. 메뉴·기록·문제 고르기는 study.js. 대국(games.html 의 체스 스크립트)과는 판을 따로 씀
//   배우기: chess-lessons.js 의 과를 하나씩 직접 둬 봄
//   문제:   chess-puzzles.json (Lichess 공개 문제에서 고른 것)
//   복기:   chess-review.js (#chess-review)
(() => {
  const LESSONS = window.CHESS_LESSONS;
  if (typeof window.Chess !== 'function' || !LESSONS) { document.getElementById('cnav').hidden = true; return; }
  const FILES = 'abcdefgh', GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, PNAME = { k: '킹', q: '퀸', r: '룩', b: '비숍', n: '나이트', p: '폰' }, CNAME = { w: '백', b: '흑' };
  const LEVELS = [['처음이에요', '기물 움직임만 알아요', 600], ['규칙은 알아요', '가끔 둬 봤어요', 900], ['꽤 둬 봤어요', '포크나 핀을 알아요', 1300], ['자신 있어요', '여러 수를 내다봐요', 1700]];
  const U = GameStudy({
    id: 'chess', key: 'chess', p: 'c', size: { cell: '--cc', min: 42, low: 36, rows: 8 }, lessons: LESSONS, lesson, solve,
    bank: 'chess-puzzles.json', parse: ([id, fen, moves, r, themes]) => ({ id, fen, moves: moves.split(' '), r, themes: themes.split(' ') }),
    ask: '체스를 얼마나 둬 보셨어요?', levels: LEVELS,
    note() { const a = el('a', null, 'Lichess 공개 문제'); a.href = 'https://database.lichess.org/#puzzles'; a.target = '_blank'; a.rel = 'noopener'; return ['문제: ', a, ' (CC0)']; },
    tabs: { review: latest => review.home(latest) },
  });
  const { calm, el, btn, josa, later, guide, say, run, go } = U;

  // ---------- 판 하나 ----------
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

  // ---------- 배우기 ----------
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
  function lesson(L, k) {
    const S = L.steps[k];
    const pieces = placement(S.fen), g = S.moves || S.test ? new Chess(S.fen) : null, get = sq => g ? g.get(sq) : pieces[sq];
    let left = [...(S.stars || S.tap || [])], sel = null, targets = [], who = S.who, busy = false, last = S.last && { from: S.last[0], to: S.last[1] };
    const top = U.lessonTop(L, k), msg = guide(S.say), board = Board(tap), foot = U.lessonFoot(L, k);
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
    function good() { busy = true; sel = null; targets = []; U.passed(L, k, top, msg, foot); }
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
  function solve(P, w) {
    const g = new Chess(P.fen), me = g.turn() === 'w' ? 'b' : 'w';  // 첫 수는 상대가 두고 시작
    let k = 0, last = null, sel = null, targets = [], busy = true, clean = true, hint = 0, hints = [];
    const top = U.puzzleTop(w);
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
      const t = Object.keys(THEME).find(x => P.themes.includes(x));
      U.solved(P, w, clean, top, msg, foot, t ? `${THEME[t][0]}: ${THEME[t][1]}${/요$/.test(THEME[t][1]) ? '.' : '예요.'}` : '상대보다 앞서게 되는 수였어요.', () => replay(P, w, me));
    }
  }
  function replay(P, w, me) {
    const board = Board(() => {}); board.side(me === 'b');
    U.replay(w, P.moves.length, board, (k, fwd) => {
      const g = new Chess(P.fen); let last = null;
      P.moves.slice(0, k).forEach(u => { last = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); });
      board.draw(sq => g.get(sq), gameMarks(g, last, null, []), fwd && last); if (fwd) sound(g, last);
      return last && `${last.color === me ? '나' : '상대'}: ${PNAME[last.piece]} ${last.from} → ${last.to}${last.captured ? ` (${PNAME[last.captured]} 잡음)` : ''}${g.in_checkmate() ? ' 체크메이트' : g.in_check() ? ' 체크' : ''}`;
    });
  }

  const review = ChessReview({ ...U, Board, marks: gameMarks, add, sound, PNAME, CNAME });
  document.getElementById('creview').addEventListener('click', () => go('review', true));  // 방금 둔 판
  U.start();
})();
