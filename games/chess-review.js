// 체스 '복기'. 둔 판을 Stockfish(games/stockfish, 웹 워커)로 되짚어 아쉬웠던 수와 더 좋은 수를 보여 줌
// 저장 키 chess-games: 최근 판부터 [{ t: 끝난 때, day, who: 'ai'|'net', lv, me: 'w'|'b', r: 'w'|'l'|'d'|''(중간에 그만둠), mv: 'e2e4 e7e5 …',
//   ev: [수마다의 형세. 백 기준 센티폰, 체크메이트는 ±(10000 - 남은 수)], best: [그 국면에서 가장 좋은 수], rv: 복기를 봤으면 1 }]
window.ChessGames = {
  KEY: 'chess-games', MAX: 30,
  all() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (_) { return []; } },
  put(list) { try { localStorage.setItem(this.KEY, JSON.stringify(list.slice(0, this.MAX))); } catch (_) {} },
  add(g) {
    if (g.mv.split(' ').length < (g.r ? 4 : 10)) return false;  // 몇 수 두다 만 판은 남기지 않음
    const d = new Date(), day = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    this.put([{ t: Date.now(), day, ...g }, ...this.all()]); return true;
  },
  update(t, more) { this.put(this.all().map(g => g.t === t ? { ...g, ...more } : g)); },
};

window.ChessReview = ui => {
  const { el, btn, josa, Board, marks, add, sound, show, run, topBar, guide, say, later, go, PNAME, CNAME } = ui;
  const LEVEL = { 1: '입문', 2: '초급', 3: '중급', 4: '고급', 5: '고수' };
  const LABEL = { 3: ['큰 실수', '큰 실수예요.'], 2: ['실수', '실수예요.'], 1: ['아쉬운 수', '조금 아쉬운 수예요.'] };

  // ---------- 엔진 ----------
  let worker = null, waiting = null, queue = Promise.resolve();
  function start() {
    if (worker) return;
    worker = new Worker('stockfish/stockfish.wasm.js');
    worker.onmessage = e => { if (waiting) waiting.line(String(e.data)); };
    worker.onerror = e => { e.preventDefault(); worker = null; if (waiting) waiting.fail(new Error('engine')); };
    worker.postMessage('uci');
  }
  // 국면 하나를 평가: { cp: 백 기준 형세, best: 가장 좋은 수 }. 부탁이 겹치면 차례로 처리
  function judge(fen, ms = 300) {
    const g = new Chess(fen), side = g.turn() === 'w' ? 1 : -1;
    if (g.in_checkmate()) return Promise.resolve({ cp: -side * 10000, best: '' });
    if (g.game_over()) return Promise.resolve({ cp: 0, best: '' });
    const one = () => new Promise((done, fail) => {
      let cp = 0; const stop = setTimeout(() => { waiting = null; if (worker) worker.terminate(); worker = null; fail(new Error('timeout')); }, 30000);  // 처음에는 엔진을 받아 오는 시간이 들어감
      const end = () => { clearTimeout(stop); waiting = null; };
      waiting = {
        fail(e) { end(); fail(e); },
        line(s) {
          const m = / score (cp|mate) (-?\d+)/.exec(s);
          if (m && !/bound/.test(s)) cp = m[1] === 'cp' ? +m[2] : Math.sign(+m[2]) * (10000 - Math.abs(+m[2]));
          if (s.startsWith('bestmove')) { end(); done({ cp: cp * side, best: s.split(' ')[1] }); }
        },
      };
      try { start(); worker.postMessage('position fen ' + fen); worker.postMessage(`go depth 14 movetime ${ms}`); } catch (e) { end(); fail(e); }
    });
    return queue = queue.catch(() => {}).then(one);
  }

  // ---------- 셈 ----------
  // 이길 가능성(%). Lichess 가 실제 대국들에서 구해 공개한 식
  const win = cp => Math.abs(cp) > 9000 ? (cp > 0 ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
  const sign = g => g.me === 'w' ? 1 : -1;
  const mateIn = (cp) => Math.abs(cp) > 9000 ? 10000 - Math.abs(cp) : 0;
  const moves = g => g.mv.split(' ');
  const loss = (g, k) => win(sign(g) * g.ev[k]) - win(sign(g) * g.ev[k + 1]);
  const mine = (g, k) => (k % 2 === 0) === (g.me === 'w');
  const grade = (g, k) => { if (!mine(g, k) || g.best[k] === moves(g)[k]) return 0; const d = loss(g, k); return d >= 30 ? 3 : d >= 20 ? 2 : d >= 10 ? 1 : 0; };
  const mistakes = g => moves(g).map((_, k) => k).filter(k => grade(g, k));
  function accuracy(g) {
    const ks = moves(g).map((_, k) => k).filter(k => mine(g, k)); if (!ks.length) return 0;
    return Math.round(ks.reduce((a, k) => a + Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * Math.max(0, loss(g, k))) - 3.1669)), 0) / ks.length);
  }
  // 칸 이름(숫자)으로 끝나는 말 뒤의 조사. 2·4·5·9 는 받침 없이 읽음
  const after = (w, a, b) => w + (/\d$/.test(w) ? /[2459]$/.test(w) ? b : a : josa('가' + w, a, b).slice(w.length + 1));
  const uci = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' });
  function at(g, k) { const c = new Chess(); moves(g).slice(0, k).forEach(u => c.move(uci(u))); return c; }  // k수까지 둔 국면
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  // 방금 둔 기물이 한꺼번에 노리는 더 비싼 기물들 (포크). c: m 을 둔 뒤의 국면
  function fork(c, m) {
    const f = c.fen().split(' '); f[1] = m.color; f[3] = '-'; const g = new Chess(f.join(' '));
    const hit = new Set(g.moves({ square: m.to, verbose: true }).filter(x => x.captured && (x.captured === 'k' || VAL[x.captured] > VAL[m.piece])).map(x => x.captured));
    return ['k', 'q', 'r', 'b', 'n'].filter(t => hit.has(t));
  }
  // 왜 아쉬운지 한 문장. before: 두기 전 국면, m: 둔 수, cp0/cp1: 내 기준 전후 형세, best: 좋았던 수, reply: 상대의 가장 좋은 대답
  function why(before, u, cp0, cp1, best, reply) {
    const c = new Chess(before.fen()), m = c.move(uci(u)), r = reply && c.move(uci(reply)), b = best && new Chess(before.fen()).move(uci(best));
    if (cp1 < -9000) return mateIn(cp1) <= 1 ? '바로 체크메이트를 당할 수 있어요.' : `${mateIn(cp1)}수 안에 체크메이트를 당할 수 있어요.`;
    if (cp0 > 9000) return mateIn(cp0) <= 1 ? '한 수에 끝낼 수 있었어요.' : `${mateIn(cp0)}수 안에 끝낼 수 있었어요.`;
    const both = r && !(r.captured && VAL[r.captured] >= 5) ? fork(c, r) : [];
    if (both.length > 1) return `상대가 ${after(PNAME[r.piece], '으로', '로')} ${josa(PNAME[both[0]], '과', '와')} ${josa(PNAME[both[1]], '을', '를')} 한꺼번에 노릴 수 있어요.`;
    if (r && r.captured && VAL[r.captured] > (m.captured ? VAL[m.captured] : 0)) return `상대가 ${josa(PNAME[r.captured], '을', '를')} 잡을 수 있어요.`;
    if (b && b.captured && VAL[b.captured] > (m.captured ? VAL[m.captured] : 0)) return `${josa(PNAME[b.captured], '을', '를')} 잡을 기회였어요.`;
    return cp1 < -150 ? '상대가 앞서게 돼요.' : cp0 > 150 ? '앞서던 차이가 줄어요.' : '더 좋은 자리가 있었어요.';
  }
  const moveName = m => /[kq]/.test(m.flags) ? '캐슬링' : `${PNAME[m.piece]} ${m.from} → ${m.to}`;
  const nameOf = (c, u) => moveName(new Chess(c.fen()).move(uci(u)));

  // ---------- 화면 ----------
  const RES = { w: '이김', l: '짐', d: '비김', '': '중간에 그만둠' };
  const foe = g => g.who === 'net' ? '친구와 온라인' : `${LEVEL[g.lv]} 컴퓨터`;
  const when = g => { const d = new Date(g.t); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const goList = () => go('review');
  function home(latest) {
    const list = ChessGames.all();
    if (latest && list.length) { open(list[0].t); return; }
    const head = el('div', 'clhead'); head.appendChild(el('h2', null, list.length ? '둔 판 되짚어 보기' : '아직 둔 판이 없어요'));
    head.appendChild(el('p', 'clsub', list.length ? '어디서 흔들렸는지 찾고, 그 자리에서 다시 둬 봐요.' : '컴퓨터나 친구와 한 판 두면 여기에 남아요.'));
    if (!list.length) { head.appendChild(btn('restart', '대국하러 가기', () => go('play'))); show(head); return; }
    const ul = el('div', 'rvlist');
    list.forEach(g => {
      const b = btn('rvitem', '', () => open(g.t)), a = el('span'), n = Math.ceil(moves(g).length / 2);
      a.append(el('b', null, foe(g)), el('small', null, `${when(g)} · ${CNAME[g.me]} · ${n}수`));
      b.append(el('span', 'res ' + (g.r || 'x'), RES[g.r]), a, el('span', 'acc', g.ev ? `정확도 ${accuracy(g)}%` : '분석하기')); ul.appendChild(b);
    });
    const note = el('p', 'hint'); note.append(`최근 ${ChessGames.MAX}판까지 이 기기에 남아요. 분석은 `); const a = el('a', null, 'Stockfish'); a.href = 'https://github.com/niklasf/stockfish.js'; a.target = '_blank'; a.rel = 'noopener'; note.append(a, ' 엔진(GPLv3)이 이 기기에서 해요.');
    show(head, ul, note);
  }
  const find = t => ChessGames.all().find(g => g.t === t);
  function open(t) { const g = find(t); if (!g) { home(); return; } if (g.ev) summary(g); else analyze(g); }

  async function analyze(g) {
    const n = moves(g).length, head = el('div', 'clhead'), bar = el('div', 'clbar'), i = el('i'), p = el('p', 'clsub', '분석 엔진을 준비하고 있어요…'); bar.appendChild(i);
    head.append(el('h2', null, '판을 되짚고 있어요'), p, bar, btn('ghost', '닫기', goList)); show(head);
    const here = ui.screen(), c = new Chess(), ev = [], best = [];
    try {
      for (let k = 0; k <= n; k++) {
        if (k) c.move(uci(moves(g)[k - 1]));
        const r = await judge(c.fen(), 250); if (here !== ui.screen()) return;  // 다른 화면으로 감
        ev.push(r.cp); best.push(r.best); i.style.width = (k + 1) / (n + 1) * 100 + '%'; p.textContent = `${n}수 가운데 ${k}수까지 봤어요`;
      }
    } catch (_) {
      if (here !== ui.screen()) return;
      p.textContent = '분석 엔진을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; head.lastChild.before(btn('restart', '다시 하기', () => analyze(g))); return;
    }
    ChessGames.update(g.t, { ev, best }); summary({ ...g, ev, best });
  }

  // 형세 그래프: 위쪽이 나에게 좋은 형세. 점은 아쉬운 수
  function graph(g, cur, pick) {
    const W = 320, H = 88, n = g.ev.length - 1, x = k => 6 + k / n * (W - 12), y = k => 6 + (1 - win(sign(g) * g.ev[k]) / 100) * (H - 12);
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), put = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); s.appendChild(e); return e; };
    s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('class', 'rvgraph'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', '수마다의 형세. 위쪽일수록 내가 유리해요');
    const pts = g.ev.map((_, k) => `${x(k).toFixed(1)},${y(k).toFixed(1)}`).join(' ');
    put('polygon', { points: `${x(0)},${H / 2} ${pts} ${x(n)},${H / 2}`, class: 'area' }); put('line', { x1: 0, x2: W, y1: H / 2, y2: H / 2, class: 'mid' }); put('polyline', { points: pts, class: 'line' });
    mistakes(g).forEach(k => put('circle', { cx: x(k + 1), cy: y(k + 1), r: 3.5, class: 'g' + grade(g, k) }));
    if (cur != null) put('line', { x1: x(cur), x2: x(cur), y1: 0, y2: H, class: 'cur' });
    if (pick) { s.style.cursor = 'pointer'; s.addEventListener('click', e => { const r = s.getBoundingClientRect(); pick(Math.max(0, Math.min(n, Math.round(((e.clientX - r.left) / r.width * W - 6) / (W - 12) * n)))); }); }
    return s;
  }
  function summary(g) {
    if (!g.rv) ChessGames.update(g.t, { rv: 1 });
    const ms = mistakes(g), cnt = [3, 2, 1].map(v => ms.filter(k => grade(g, k) === v).length);
    const worst = [...ms].sort((a, b) => loss(g, b) - loss(g, a)).slice(0, 5).sort((a, b) => a - b);  // 한 번에 다시 둬 볼 것은 다섯까지
    const head = el('div', 'clhead'); head.append(el('p', 'clsub', `${when(g)} · ${foe(g)} · 내가 ${CNAME[g.me]} · ${RES[g.r]}`));
    const big = ms.length && [...ms].sort((a, b) => loss(g, b) - loss(g, a))[0];
    head.append(el('h2', null, ms.length ? `${Math.floor(big / 2) + 1}수째에 가장 크게 흔들렸어요` : '크게 흔들린 수가 없었어요'), graph(g, null, k => step(g, k)));
    const row = el('div', 'rvnums'); [['정확도', accuracy(g) + '%'], ...cnt.map((c, i) => [LABEL[3 - i][0], c])].forEach(([a, b]) => { const x = el('div'); x.append(el('small', null, a), el('b', null, b)); row.appendChild(x); });
    head.append(row);
    if (worst.length) head.append(btn('restart', `아쉬운 수 ${worst.length}개 다시 둬 보기`, () => retry(g, worst, 0)));
    head.append(btn(worst.length ? 'ghost' : 'restart', '처음부터 한 수씩 보기', () => step(g, 0)));
    const acts = el('div', 'clacts'); acts.append(btn('ghost', '다른 판 보기', goList));
    show(head, acts, el('p', 'hint', '그래프는 위쪽일수록 내가 유리했다는 뜻이에요. 누르면 그 수로 가요. 정확도는 가장 좋은 수에 얼마나 가까웠는지를 나타내는 어림값이에요.'));
  }
  // 한 수씩 넘겨 보기. k수까지 둔 국면
  function step(g, k0) {
    let k = k0; const n = moves(g).length, ms = mistakes(g);
    const top = topBar(foe(g), '', null, () => summary(find(g.t) || g)), msg = guide(' '), board = Board(() => {}), foot = el('div', 'clfoot'), box = el('div', 'rvbox');
    const prev = btn('ghost', '이전', () => to(k - 1)), next = btn('ghost', '다음', () => to(k + 1)), jump = btn('restart', '다음 아쉬운 수', () => to(ms.find(x => x + 1 > k) + 1));
    foot.append(prev, next, jump); board.side(g.me === 'b'); msg.style.minHeight = '4.65em'; run(top, msg, board.box, foot, box); to(k, true);
    function to(v, still) {
      const fwd = v === k + 1; k = v; const c = at(g, k), last = c.history({ verbose: true }).pop() || null, gr = k ? grade(g, k - 1) : 0;
      const m = marks(c, last, null, []); msg.replaceChildren(); msg.className = 'clsay';
      if (!last) msg.textContent = '시작 자리예요. 다음을 눌러 한 수씩 봐요.';
      else {
        msg.append(el('b', gr ? 'g' + gr : null, `${last.color === g.me ? '나' : '상대'}: ${moveName(last)}${last.captured ? ` (${PNAME[last.captured]} 잡음)` : ''}`));
        if (gr) {
          const b4 = at(g, k - 1), best = g.best[k - 1]; add(m, best.slice(0, 2), 'hint'); add(m, best.slice(2, 4), 'hint');
          msg.append(el('small', null, `${LABEL[gr][1]} ${why(b4, moves(g)[k - 1], sign(g) * g.ev[k - 1], sign(g) * g.ev[k], best, g.best[k])} 더 좋은 수는 ${after(nameOf(b4, best), '이었어요', '였어요')}.`));
        } else if (c.in_checkmate()) msg.append(el('small', null, '체크메이트로 끝났어요.'));
        else if (last.color === g.me && moves(g)[k - 1] === g.best[k - 1]) msg.append(el('small', null, '가장 좋은 수였어요.'));
      }
      board.draw(sq => c.get(sq), m, fwd ? last : null); if (fwd) sound(c, last);
      top.querySelector('span').textContent = `${k} / ${n}`; prev.disabled = !k; next.disabled = k === n; jump.disabled = !ms.some(x => x + 1 > k);
      box.replaceChildren(graph(g, k, x => to(x)));
    }
  }
  // 아쉬웠던 자리로 돌아가 다시 둬 보기
  function retry(g, list, i) {
    const k = list[i], c = at(g, k), was = moves(g)[k], me = g.me, cp0 = sign(g) * g.ev[k], best = g.best[k]; let last = c.history({ verbose: true }).pop() || null, sel = null, targets = [], busy = false, hints = [];
    const top = topBar(`${Math.floor(k / 2) + 1}수째 다시 두기`, `${i + 1} / ${list.length}`, i / list.length, () => summary(find(g.t) || g));
    const msg = guide(`여기서 ${after(nameOf(c, was), '을', '를')} 뒀어요. ${why(c, was, cp0, sign(g) * g.ev[k + 1], best, g.best[k + 1])} 더 좋은 수를 찾아보세요.`);
    const board = Board(tap), foot = el('div', 'clfoot'), hint = btn('ghost', '힌트', () => { if (busy) return; hints.push(best.slice(hints.length * 2, hints.length * 2 + 2)); if (hints.length > 1) hint.disabled = true; else hint.textContent = '정답 칸 보기'; sel = null; targets = []; draw(); });
    foot.append(hint); board.side(me === 'b'); run(top, msg, board.box, foot); draw();
    function draw(m) { const x = marks(c, last, sel, targets); hints.forEach(s => add(x, s, 'hint')); board.draw(sq => c.get(sq), x, m); }
    async function tap(sq) {
      if (busy) return; const hit = targets.find(t => t.to === sq), p = c.get(sq);
      if (!hit) { if (p && p.color === me && sq !== sel) { sel = sq; targets = c.moves({ square: sq, verbose: true }); say(msg, ''); } else { sel = null; targets = []; } draw(); return; }
      const b4 = new Chess(c.fen()), u = sel + sq, before = last, m = c.move({ from: sel, to: sq, promotion: best.startsWith(u) && best[4] || 'q' });
      busy = true; hint.disabled = true; last = m; sel = null; targets = []; hints = []; draw(m); sound(c, m);
      if (best.startsWith(u) || c.in_checkmate()) { good('가장 좋은 수예요!'); return; }
      const here = ui.screen(); say(msg, '이 수는 어떤지 보고 있어요…'); let r = null; try { r = await judge(c.fen(), 500); } catch (_) {} if (here !== ui.screen()) return;
      const cp1 = r ? sign(g) * r.cp : -9999;
      if (r && win(cp0) - win(cp1) < 7) { good('좋은 수예요!', `가장 좋은 수는 ${after(nameOf(b4, best), '이었어요', '였어요')}.`); return; }
      say(msg, u === was.slice(0, 4) ? '아까 둔 수예요. 다른 수를 찾아보세요.' : r ? `${why(b4, u, cp0, cp1, best, r.best)} 다시 찾아보세요.` : '더 좋은 수가 있어요. 다시 찾아보세요.', 'lose');
      later(() => { c.undo(); last = before; busy = false; hint.disabled = false; hint.textContent = '힌트'; draw(); }, 1400);
    }
    function good(t, more) {
      say(msg, t, 'win'); if (more) msg.appendChild(el('small', null, more));
      const end = i === list.length - 1; foot.replaceChildren(btn('ghost', '다시', () => retry(g, list, i)), btn('restart', end ? '마치기' : '다음', () => end ? summary(find(g.t) || g) : retry(g, list, i + 1))); foot.lastChild.focus({ preventScroll: true });
      top.querySelector('.clbar i').style.width = (i + 1) / list.length * 100 + '%';
    }
  }
  return { home };
};
