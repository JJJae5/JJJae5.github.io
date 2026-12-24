// 오목 화면의 '배우기'(omok-lessons.js)와 '문제'(omok-puzzles.json). 메뉴·기록·문제 고르기는 study.js, 규칙과 풀이는 omok-rules.js
(() => {
  const N = 15, at = s => s.charCodeAt(0) - 97 + (+s.slice(1) - 1) * N, two = s => (s.match(/../g) || []).map(x => x.charCodeAt(0) - 97 + (x.charCodeAt(1) - 97) * N);
  const NAME = { 1: '흑', 2: '백' }, STARS = [3, 7, 11].flatMap(r => [3, 7, 11].map(c => r * N + c));
  const U = GameStudy({
    id: 'gomoku', key: 'omok', p: 'g', size: { cell: '--gc', min: 24, low: 20, rows: 15.7 }, lessons: window.OMOK_LESSONS, lesson, solve,
    bank: 'omok-puzzles.json', parse: ([id, mv, kind, r, x]) => ({ id, mv: two(mv), kind, r, n: kind === 'w' ? x : 0, ans: kind === 'b' ? two(x) : [] }),
    ask: '오목을 얼마나 둬 보셨어요?',
    levels: [['가끔 둬요', '열린 3을 막는 정도예요', 600], ['자주 둬 봤어요', '사삼을 만들 줄 알아요', 950], ['꽤 두는 편이에요', '4를 이어서 이겨 봤어요', 1350], ['자신 있어요', '여러 수를 내다봐요', 1750]],
    note: () => ['문제는 컴퓨터끼리 둔 판에서 골라 끝까지 따져 확인한 것이에요. 일반 룰이라 쌍삼은 둘 수 없어요.'],
  });
  const { el, btn, later, guide, say, run } = U;

  function Board(onTap) {
    const box = el('div', 'scroller'), bd = el('div', 'gbd'), pts = []; bd.setAttribute('role', 'grid'); bd.setAttribute('aria-label', '오목판'); bd.appendChild(el('div', 'lines'));
    for (let i = 0; i < N * N; i++) { const b = btn('pt', '', () => onTap(i)); b.dataset.v = (i * 7) % 6; pts.push(b); bd.appendChild(b); }
    box.appendChild(bd);
    return {
      box,
      // marks: { 칸: [클래스들] }, last: 마지막에 둔 칸, fresh: 방금 놓아서 떨어지는 움직임을 보여 줄지
      draw(g, last, marks = {}, fresh) {
        pts.forEach((b, i) => {
          b.className = ['pt', STARS.includes(i) && 'star', g[i] && 'bw'[g[i] - 1], i === last && 'last', i === last && fresh && 'new', ...(marks[i] || [])].filter(Boolean).join(' ');
          b.setAttribute('aria-label', `${i % N + 1}열 ${(i / N | 0) + 1}행` + (g[i] ? ' ' + NAME[g[i]] : ''));
        });
      },
    };
  }
  const click = p => BoardSound.play('omok.put', p === 1 ? .97 : 1.04);
  const glow = l => Object.fromEntries(l.map(i => [i, ['win']]));
  const LEFT = ['', '', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];

  // 4를 이어서 이기는 장면 (배우기와 문제가 같이 씀). 내가 둔 4가 계속 이기는 길이면 상대가 막고 이어 감
  // on: { bad() 다른 수를 둠, win() 이김, turn() 다시 내 차례 }
  function chain(g, me, rule, paint, msg, on) {
    const step = i => {
      const s = Omok.shape(g, i, me, rule);
      const no = (t, back) => { on.bad(); say(msg, t, 'lose'); if (back) { g[i] = me; paint(i, true); click(me); later(() => { g[i] = 0; paint(on.last()); on.turn(); }, 1100); } else on.turn(); };
      if (s.ban) { no(`${s.ban} 자리라 둘 수 없어요.`); return; }
      if (s.five) { g[i] = me; paint(i, true, glow(Omok.five(g, i, me, rule))); BoardSound.play('omok.put', 1); on.win(i); return; }
      if (!s.fours.length) { no('4가 되지 않아서 상대에게 쉴 틈을 줘요. 4가 되는 자리를 찾아보세요.', true); return; }
      const threat = Omok.wins(g, 3 - me, rule).filter(x => x !== i);
      if (threat.length) { no('상대가 먼저 다섯을 만들 수 있어요. 막으면서 둬야 해요.', true); return; }
      const r = Omok.answer(g, i, s, me, rule), block = r == null ? s.fours[0] : r;
      g[i] = me; g[block] = 3 - me; const goes = !Omok.five(g, block, 3 - me, rule) && Omok.vcf(g, me, rule, 9); g[i] = g[block] = 0;
      if (!goes) { no('상대가 막으면 더 이어지지 않아요. 다른 4를 찾아보세요.', true); return; }
      g[i] = me; paint(i, true); click(me); say(msg, s.fours.length > 1 ? '이제 막을 수 없어요. 마무리하세요!' : '좋아요. 상대는 막을 수밖에 없어요.', 'win');
      later(() => { g[block] = 3 - me; paint(block, true); click(3 - me); on.put(i, block); on.turn(); }, 650);
    };
    return step;
  }

  // ---------- 배우기 ----------
  function lesson(L, k) {
    const S = L.steps[k], g = new Array(N * N).fill(0), rule = S.rule || 'normal'; let me = S.me === 'w' ? 2 : 1, last = -1, busy = false;
    if (S.mv) { const m = two(S.mv); m.forEach((i, j) => { g[i] = 1 + j % 2; }); me = 1 + m.length % 2; last = m[m.length - 1]; }
    else { (S.b ? S.b.split(' ') : []).forEach(x => { g[at(x)] = 1; }); (S.w ? S.w.split(' ') : []).forEach(x => { g[at(x)] = 2; }); }
    const top = U.lessonTop(L, k), msg = guide(S.say), board = Board(tap), foot = U.lessonFoot(L, k);
    const paint = (i, fresh, marks) => board.draw(g, i, marks, fresh);
    run(top, msg, board.box, foot); paint(last);
    const good = () => { busy = true; U.passed(L, k, top, msg, foot); };
    const step = S.do === 'win' && chain(g, me, rule, paint, msg, { bad() {}, last: () => last, put(_, b) { last = b; }, turn() { busy = false; }, win: good });
    function right(i) {
      const s = Omok.shape(g, i, me, rule), foe = Omok.wins(g, 3 - me, rule);
      if (S.do === 'ban') return !!s.ban;
      if (s.ban) return false;
      const holds = () => { g[i] = me; const r = Omok.vcf(g, 3 - me, rule, 8); g[i] = 0; return !r; };
      switch (S.do) {
        case 'five': return s.five;
        case 'stop': return foe.includes(i);
        case 'open4': return s.open4;
        case 'open3': return s.threes > 0 && !s.n4;
        case '43': return s.n4 > 0 && s.threes > 0;
        case '44': return s.n4 > 1;
        case 'center': return i === 112;
        case 'open2': return Omok.open2(g, i, me);
        case 'hold': return holds();
        case 'hold3': return s.threes > 0 && holds();
      }
    }
    function tap(i) {
      if (busy || g[i]) return;
      if (step) { busy = true; step(i); return; }
      const s = Omok.shape(g, i, me, rule), ok = right(i);
      if (S.do === 'ban') { if (ok) { paint(last, false, { [i]: ['ban', 'hint'] }); good(); } else say(msg, S.no, 'lose'); return; }
      if (s.ban) { say(msg, `${s.ban} 자리라 둘 수 없어요. 다른 자리를 찾아보세요.`, 'lose'); return; }
      busy = true; g[i] = me; paint(i, true, s.five ? glow(Omok.five(g, i, me, rule)) : {}); click(me);
      if (ok) { good(); return; }
      say(msg, S.no, 'lose'); later(() => { g[i] = 0; paint(last); busy = false; }, 900);
    }
  }

  // ---------- 문제 ----------
  function solve(P, w) {
    const g = new Array(N * N).fill(0), me = 1 + P.mv.length % 2; P.mv.forEach((i, j) => { g[i] = 1 + j % 2; });
    let last = P.mv[P.mv.length - 1], busy = false, clean = true, asked = 0; const mine = [];
    const top = U.puzzleTop(w), board = Board(tap), foot = el('div', 'clfoot'), hint = btn('ghost', '힌트', help); foot.appendChild(hint);
    const msg = guide(`내가 ${NAME[me]}이에요. ` + (P.kind === 'b' ? '그냥 두면 상대가 4를 이어서 이겨요. 막을 자리를 찾아보세요.' : P.n === 1 ? '한 수에 이길 수 있어요.' : `4를 이어서 ${LEFT[P.n]} 수 안에 이길 수 있어요.`));
    const paint = (i, fresh, marks) => board.draw(g, i, marks, fresh);
    run(top, msg, board.box, foot); paint(last);
    const step = P.kind === 'w' && chain(g, me, 'normal', paint, msg, {
      bad() { clean = false; }, last: () => last, put(a, b) { mine.push(a, b); last = b; asked = 0; hint.textContent = '힌트'; msg.dataset.base = '좋아요. 이어서 둬 보세요.'; },
      turn() { busy = false; hint.disabled = false; }, win(i) { mine.push(i); done(); },
    });
    function help() {
      if (busy) return; clean = false; asked++; const line = P.kind === 'w' ? Omok.vcf(g, me, 'normal', 9) : P.ans, i = line[0], x = i % N, y = i / N | 0;
      const box = {}; if (asked === 1) for (let v = Math.max(0, y - 1); v <= Math.min(14, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(14, x + 1); u++) box[v * N + u] = ['zone']; else (P.kind === 'w' ? [i] : P.ans).forEach(j => { box[j] = ['hint']; });
      paint(last, false, box); hint.textContent = '정답 자리 보기'; hint.disabled = asked > 1; say(msg, asked === 1 ? '이 근처를 살펴보세요.' : P.kind === 'w' || P.ans.length === 1 ? '여기에 두면 돼요.' : '이 가운데 어디든 돼요.');
    }
    function tap(i) {
      if (busy || g[i]) return; hint.disabled = true; busy = true;
      if (step) { step(i); return; }
      const s = Omok.shape(g, i, me, 'normal');
      if (s.ban) { say(msg, `${s.ban} 자리라 둘 수 없어요.`, 'lose'); busy = false; hint.disabled = false; return; }
      g[i] = me; paint(i, true); click(me);
      if (P.ans.includes(i)) { mine.push(i); done(); return; }
      clean = false; const line = Omok.vcf(g, 3 - me, 'normal', 8); say(msg, '그래도 상대가 이겨요. 이렇게 이어져요.', 'lose');
      let t = 700; const n = line.length; line.forEach((c, j) => later(() => { g[c] = j % 2 ? me : 3 - me; paint(c, true, j === n - 1 ? glow(Omok.five(g, c, 3 - me, 'normal') || []) : {}); click(g[c]); }, t += 480));
      later(() => { line.forEach(c => { g[c] = 0; }); g[i] = 0; paint(last); busy = false; hint.disabled = asked > 1; say(msg, ''); }, t + 1300);
    }
    function done() {
      busy = true;
      U.solved(P, w, clean, top, msg, foot, P.kind === 'b' ? P.ans.length > 1 ? `막는 자리는 모두 ${P.ans.length}곳이었어요.` : '막는 자리는 여기 하나뿐이었어요.' : P.n === 1 ? '다섯 알이 되는 자리는 늘 먼저 확인하세요.' : `4를 ${P.n - 1}번 이어서 이겼어요. 상대는 막기만 해야 했어요.`, () => again(mine));
    }
    function again(line) {
      const b = Board(() => {});
      U.replay(w, line.length, b, (k, fwd) => {
        const h = new Array(N * N).fill(0); P.mv.forEach((i, j) => { h[i] = 1 + j % 2; }); line.slice(0, k).forEach((i, j) => { h[i] = j % 2 ? 3 - me : me; });
        const i = k ? line[k - 1] : P.mv[P.mv.length - 1], five = k && Omok.five(h, i, h[i], 'normal'); b.draw(h, i, five ? glow(five) : {}, fwd); if (fwd) click(h[i]);
        return k && `${k % 2 ? '나' : '상대'}: ${five ? '다섯 알 완성' : k % 2 ? P.kind === 'b' ? '막기' : '4 만들기' : '막기'}`;
      });
    }
  }
  U.start();
})();
