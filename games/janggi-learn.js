// 장기 화면의 '배우기'(janggi-lessons.js)와 '문제'(janggi-puzzles.json). 메뉴·기록·문제 고르기는 study.js, 규칙과 풀이는 janggi-rules.js
(() => {
  const at = s => (+s.slice(1) - 1) * 9 + s.charCodeAt(0) - 97, move = s => { const [a, b] = s.split('-').map(at); return a << 7 | b; };
  const SIDE = { 1: '초', 2: '한' }, CLS = ' kaehrcp', HANJA = { 2: '士', 3: '象', 4: '馬', 5: '車', 6: '包' }, NAMES = ['', '궁', '사', '상', '마', '차', '포', '졸'];
  const hanja = p => (p & 7) === 1 ? (p >> 3 === 1 ? '楚' : '漢') : (p & 7) === 7 ? (p >> 3 === 1 ? '卒' : '兵') : HANJA[p & 7];
  const name = p => (p & 7) === 7 && p >> 3 === 2 ? '병' : NAMES[p & 7];
  const U = GameStudy({
    id: 'janggi', key: 'janggi', p: 'j', size: { cell: '--jc', min: 36, low: 31, rows: 10.6 }, lessons: window.JANGGI_LESSONS, lesson, solve,
    bank: 'janggi-puzzles.json', parse: ([id, b, side, r, n, last]) => ({ id, b, side, r, n, last }),
    ask: '장기를 얼마나 둬 보셨어요?',
    levels: [['처음이에요', '기물 움직임만 알아요', 550], ['규칙은 알아요', '가끔 둬 봤어요', 850], ['꽤 둬 봤어요', '외통을 만들 줄 알아요', 1250], ['자신 있어요', '여러 수를 내다봐요', 1650]],
    note: () => ['문제는 컴퓨터끼리 둔 판에서 골라 상대의 모든 대답을 따져 확인한 것이에요.'],
  });
  const { el, btn, josa, later, guide, say, run } = U;

  function Board(onTap, flip) {
    const box = el('div', 'scroller jscroller'), frame = el('div', 'jframe'), bd = el('div', 'jbd'), cells = [];
    frame.append(document.querySelector('#view-janggi .jlines').cloneNode(true), bd); box.appendChild(frame); bd.setAttribute('role', 'grid'); bd.setAttribute('aria-label', '장기판');
    const sq = i => flip ? 89 - i : i;
    for (let i = 0; i < 90; i++) { const c = btn('jpt', '', () => onTap(sq(i))); cells.push(c); bd.appendChild(c); }
    return {
      box,
      // marks: { 칸: [클래스들] }, fresh: 방금 놓은 칸
      draw(b, marks = {}, fresh = -1) {
        cells.forEach((c, i) => {
          const s = sq(i), p = b[s];
          c.className = ['jpt', s === fresh && 'drop', ...(marks[s] || [])].filter(Boolean).join(' ');
          c.innerHTML = p ? `<span class="jp ${CLS[p & 7]} ${p >> 3 === 1 ? 'cho' : 'han'}"><i><b>${hanja(p)}</b></i></span>` : '';
          c.setAttribute('aria-label', `${s % 9 + 1}열 ${(s / 9 | 0) + 1}행` + (p ? ` ${SIDE[p >> 3]} ${name(p)}` : '') + ((marks[s] || []).includes('star') ? ' 별' : ''));
        });
      },
    };
  }
  const WEIGHT = [1, .9, 1.08, 1, 1, 1, 1, 1.08];
  const sound = (b, to, cap) => BoardSound.play('janggi.' + (Janggi.check(b, 3 - (b[to] >> 3)) ? 'check' : cap ? 'capture' : 'put'), WEIGHT[b[to] & 7]);
  // 방금 둔 수, 고른 기물, 갈 수 있는 자리, 장군 받은 궁을 표시
  function marksOf(b, last, sel, targets, extra = {}) {
    const m = {}, add = (s, c) => (m[s] || (m[s] = [])).push(c);
    if (last) { add(last >> 7, 'from'); add(last & 127, 'last'); }
    if (sel >= 0) add(sel, 'sel'); targets.forEach(t => add(t, b[t] ? 'cap' : 'mv'));
    for (const s of [1, 2]) if (Janggi.check(b, s)) add(Janggi.king(b, s), 'check');
    for (const s in extra) extra[s].forEach(c => add(s, c)); return m;
  }
  const NUM = ['', '한', '두', '세', '네'];

  // 기물을 골라 두는 판. on.move(m) 은 규칙에 맞는 수일 때만 부름. on.pin(칸) 은 장군 때문에 못 움직일 때
  function Hand(b, side, on, flip) {
    let sel = -1, targets = []; const board = Board(tap, flip);
    const hand = { box: board.box, last: 0, busy: false, extra: {}, draw(fresh) { board.draw(b, marksOf(b, hand.last, sel, targets, hand.extra), fresh); } };
    function tap(s) {
      if (hand.busy) return;
      if (targets.includes(s)) { const m = sel << 7 | s; sel = -1; targets = []; hand.extra = {}; on.move(m); return; }
      if (b[s] && b[s] >> 3 === side && s !== sel) { sel = s; targets = Janggi.reach(b, s).filter(t => Janggi.legal(b, side).includes(s << 7 | t)); on.pick(targets.length ? '' : Janggi.check(b, side) ? `장군이에요. 이 ${name(b[s])}${'궁상병'.includes(name(b[s])) ? '으로는' : '로는'} 막을 수 없어요.` : `이 ${josa(name(b[s]), '은', '는')} 지금 움직일 수 없어요.`); }
      else { sel = -1; targets = []; }
      hand.draw();
    }
    return hand;
  }
  // 장군을 이어서 외통으로 모는 장면 (배우기와 문제가 같이 씀). left: 남은 수
  function Chase(b, side, n, msg, on, flip) {
    let left = n;
    const hand = Hand(b, side, {
      pick: t => say(msg, t),
      move(m) {
        const before = hand.last, cap = Janggi.make(b, m), chk = Janggi.check(b, 3 - side), end = chk && !Janggi.legal(b, 3 - side).length; Janggi.undo(b, m, cap);
        const line = end ? [] : chk && left > 1 ? Janggi.after(b, side, m, left) : null; hand.busy = true;
        Janggi.make(b, m); hand.last = m; hand.draw(m & 127); sound(b, m & 127, cap);
        if (end) { on.put(m); on.win(); return; }
        if (!line) {
          on.bad(); say(msg, chk ? '장군이지만 상대가 빠져나갈 수 있어요. 다른 수를 찾아보세요.' : '장군이 아니면 상대가 쉴 틈이 생겨요. 장군이 되는 수를 찾아보세요.', 'lose');
          later(() => { Janggi.undo(b, m, cap); hand.last = before; hand.busy = false; hand.draw(); on.turn(); }, 1100); return;
        }
        on.put(m, line[0]); left--; say(msg, '좋아요. 장군을 이어 가세요.', 'win');
        later(() => { const c2 = Janggi.make(b, line[0]); hand.last = line[0]; hand.busy = false; hand.draw(line[0] & 127); sound(b, line[0] & 127, c2); on.turn(true); }, 750);
      },
    }, flip);
    hand.left = () => left; return hand;
  }

  // ---------- 배우기 ----------
  function setup(S) {
    if (S.board) return S.board === 'start' ? Janggi.start() : Janggi.unpack(S.board);
    const b = new Int8Array(90); [[S.cho, 1], [S.han, 2]].forEach(([x, s]) => (x ? x.split(' ') : []).forEach(p => { b[at(p.slice(1))] = s * 8 + ' KAEHRCP'.indexOf(p[0]); })); return b;
  }
  function lesson(L, k) {
    const S = L.steps[k], b = setup(S), top = U.lessonTop(L, k), msg = guide(S.say), foot = U.lessonFoot(L, k);
    if (S.stars) { stars(); return; }
    let hand; const good = () => { hand.busy = true; U.passed(L, k, top, msg, foot); };
    if (S.do === 'win' || S.do === 'mate') hand = Chase(b, 1, S.do === 'win' ? S.n : 1, msg, { put() {}, bad() {}, turn() {}, win: good });
    else hand = Hand(b, 1, {
      pick: t => say(msg, t),
      move(m) {
        const cap = Janggi.make(b, m), ok = S.do === 'check' ? Janggi.check(b, 2) : S.do === 'move' ? S.ans.split(' ').map(move).includes(m) : true;
        hand.busy = true; hand.last = m; hand.draw(m & 127); sound(b, m & 127, cap);
        if (ok) { good(); return; }
        say(msg, S.no, 'lose'); later(() => { Janggi.undo(b, m, cap); hand.last = 0; hand.busy = false; hand.draw(); }, 1000);
      },
    });
    run(top, msg, hand.box, foot); hand.draw();

    function stars() {
      let who = at(S.who), left = S.stars.split(' ').map(at), targets = [], done = false, last = 0;
      const board = Board(tap), draw = fresh => { const x = {}; left.forEach(s => { x[s] = [targets.includes(s) ? 'near' : 'star']; }); board.draw(b, marksOf(b, last, done ? -1 : who, targets.filter(t => !left.includes(t)), x), fresh); };
      targets = Janggi.reach(b, who); run(top, msg, board.box, foot); draw();
      function tap(s) {
        if (done || s === who) return;
        if (!targets.includes(s)) { say(msg, `${josa(name(b[who]), '은', '는')} 거기로 갈 수 없어요. 점이 있는 자리를 눌러 보세요.`, 'lose'); return; }
        last = who << 7 | s; const cap = Janggi.make(b, last); who = s; left = left.filter(x => x !== s); targets = left.length ? Janggi.reach(b, who) : []; done = !left.length;
        say(msg, ''); draw(s); sound(b, s, cap); if (done) U.passed(L, k, top, msg, foot);
        else if (!targets.length || (b[who] & 7) === 7 && left.some(x => (x / 9 | 0) > (who / 9 | 0))) { done = true; say(msg, '이 길로는 별을 다 모을 수 없어요. 처음부터 다시 해 볼까요?', 'lose'); }
      }
    }
  }

  // ---------- 문제 ----------
  function solve(P, w) {
    const b = Janggi.unpack(P.b), mine = []; let clean = true, asked = 0;
    const top = U.puzzleTop(w), foot = el('div', 'clfoot'), hint = btn('ghost', '힌트', help); foot.appendChild(hint);
    const msg = guide(`내가 ${josa(SIDE[P.side], '이에요', '예요')}. ${P.n === 1 ? '한 수에 외통이 돼요.' : `장군을 이어서 ${NUM[P.n]} 수 안에 외통으로 몰 수 있어요.`}`);
    const hand = Chase(b, P.side, P.n, msg, {
      bad() { clean = false; hint.disabled = true; }, turn(next) { hint.disabled = asked > 1; if (next) { asked = 0; hint.textContent = '힌트'; hint.disabled = false; msg.dataset.base = '좋아요. 장군을 이어 가세요.'; } },
      put(...m) { mine.push(...m); hint.disabled = true; },
      win() {
        const n = P.n, end = mine[mine.length - 1];
        U.solved(P, w, clean, top, msg, foot, `마지막은 ${josa(name(b[end & 127]), '이었어요', '였어요')}. ${n === 1 ? '궁이 갈 곳도, 막을 기물도 없었어요.' : `장군 ${n}번으로 끝냈어요.`}`, () => again(mine));
      },
    }, P.side === 2);
    hand.last = P.last; run(top, msg, hand.box, foot); hand.draw();
    function help() {
      if (hand.busy) return; clean = false; asked++; const m = Janggi.mate(b, P.side, hand.left())[0];
      hand.extra = asked === 1 ? { [m >> 7]: ['hint'] } : { [m >> 7]: ['hint'], [m & 127]: ['hint'] }; hand.draw(); hint.textContent = '정답 자리 보기'; hint.disabled = asked > 1;
      say(msg, asked === 1 ? `${josa(name(b[m >> 7]), '을', '를')} 움직여 보세요.` : '표시한 자리로 가면 돼요.');
    }
    function again(line) {
      const board = Board(() => {}, P.side === 2);
      U.replay(w, line.length, board, (k, fwd) => {
        const x = Janggi.unpack(P.b); let cap = 0; line.slice(0, k).forEach(m => { cap = Janggi.make(x, m); });
        const m = k ? line[k - 1] : P.last; board.draw(x, marksOf(x, m, -1, []), fwd ? m & 127 : -1); if (fwd) sound(x, m & 127, cap);
        return k && `${k % 2 ? '나' : '상대'}: ${name(x[m & 127])}${cap ? ` (${name(cap)} 잡음)` : ''}${k === line.length ? ' 외통' : k % 2 ? ' 장군' : ' 멍군'}`;
      });
    }
  }
  U.start();
})();
