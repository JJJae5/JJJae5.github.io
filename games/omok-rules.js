// 오목 규칙과 '4 몰아치기' 풀이 (배우기와 문제에서 씀). tools/make_omok_puzzles.js 도 같은 파일을 씀
// 판은 225칸 배열(0 빈칸, 1 흑, 2 백). 금지 자리는 대국 화면의 규칙(games.html)과 같음: 'normal' 흑백 모두 쌍삼, 'renju' 흑만 쌍삼·쌍사·6목 이상
(root => {
  const N = 15, DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  // i 를 지나는 한 줄 11칸 (가운데가 i). 판 밖은 -1
  const CELLS = Array.from({ length: N * N }, (_, i) => DIRS.map(([dx, dy]) => Array.from({ length: 11 }, (_, k) => {
    const x = i % N + dx * (k - 5), y = (i / N | 0) + dy * (k - 5); return x < 0 || x >= N || y < 0 || y >= N ? -1 : y * N + x;
  })));
  const row = (g, cells, p) => cells.map(c => c < 0 ? 'o' : g[c] === p ? 'x' : g[c] ? 'o' : '_');
  const run = (a, c = 5) => { let l = c, r = c; while (l > 0 && a[l - 1] === 'x') l--; while (r < 10 && a[r + 1] === 'x') r++; return [r - l + 1, l, r]; };
  const exact = (rule, p) => rule === 'renju' && p === 1;

  // 이미 놓인 돌 i 가 다섯 알을 이루는 줄의 칸들. 없으면 null
  function five(g, i, p, rule) {
    for (const cells of CELLS[i]) { const a = row(g, cells, p), [n, l, r] = run(a); if (exact(rule, p) ? n === 5 : n >= 5) return cells.slice(l, r + 1); }
    return null;
  }
  // 한 줄에서 이 자리만 채우면 다섯 알이 되는 칸들
  function fills(a, ex) {
    const out = [];
    for (let k = 0; k < 11; k++) if (a[k] === '_') { a[k] = 'x'; const [n, l, r] = run(a); a[k] = '_'; if ((ex ? n === 5 : n >= 5) && l <= k && k <= r) out.push(k); }
    return out;
  }
  const open4 = a => { const [n, l, r] = run(a); return n === 4 && l > 0 && r < 10 && a[l - 1] === '_' && a[r + 1] === '_'; };
  function open3(a, ex) {  // 한 알 더 놓으면 양쪽이 열린 4가 되는 줄
    for (let k = 0; k < 11; k++) if (a[k] === '_') {
      a[k] = 'x'; const [n, l, r] = run(a); let ok = n === 4 && l <= k && k <= r && l > 0 && r < 10 && a[l - 1] === '_' && a[r + 1] === '_';
      if (ok && ex) ok = (l - 2 < 0 || a[l - 2] !== 'x') || (r + 2 > 10 || a[r + 2] !== 'x');
      a[k] = '_'; if (ok) return true;
    }
    return false;
  }
  // 빈칸 i 에 p 가 두면 생기는 모양 { five, fours: 다음에 다섯이 되는 칸들, open4, threes: 열린 3의 수, ban: 둘 수 없는 까닭 }
  function shape(g, i, p, rule) {
    const ex = exact(rule, p), s = { five: false, fours: [], open4: false, threes: 0, ban: '' }; let n4 = 0, long = false;
    g[i] = p; s.five = !!five(g, i, p, rule);
    for (const cells of CELLS[i]) {
      const a = row(g, cells, p), f = fills(a, ex), o = f.length >= 2 && open4(a);
      if (ex && run(a)[0] > 5) long = true;
      f.forEach(k => { if (!s.fours.includes(cells[k])) s.fours.push(cells[k]); }); if (o) s.open4 = true;
      n4 += o ? 1 : f.length; if (!f.length && open3(a, ex)) s.threes++;
    }
    g[i] = 0; s.n4 = n4;
    if (!s.five) {
      if (ex && long) s.ban = '6목'; else if (ex && n4 >= 2) s.ban = '쌍사';
      else if (s.threes >= 2 && (rule === 'normal' || ex)) s.ban = '쌍삼';
    }
    return s;
  }
  // i 에 두면 한 줄에 두 알이 이어져, 다음에 열린 3을 만들 수 있는지
  function open2(g, i, p) {
    g[i] = p; const ok = CELLS[i].some(cells => { const a = row(g, cells, p); return a.some((v, k) => { if (v !== '_') return false; a[k] = 'x'; const r = open3(a, false); a[k] = '_'; return r; }); }); g[i] = 0; return ok;
  }
  const near = (g, i, d = 2) => { const x = i % N, y = i / N | 0; for (let v = Math.max(0, y - d); v <= Math.min(N - 1, y + d); v++) for (let u = Math.max(0, x - d); u <= Math.min(N - 1, x + d); u++) if (g[v * N + u]) return true; return false; };
  // p 가 지금 두면 바로 이기는 칸들
  function wins(g, p, rule) { const out = []; for (let i = 0; i < 225; i++) if (!g[i] && near(g, i, 4) && lineOf4(g, i, p) && shape(g, i, p, rule).five) out.push(i); return out; }
  function lineOf4(g, i, p) { return CELLS[i].some(cells => { let n = 0; for (let k = 1; k < 10; k++) if (k !== 5 && cells[k] >= 0 && g[cells[k]] === p) n++; return n >= 4; }); }

  // 4를 계속 만들어 이기는 길. p 가 둘 차례. depth: 마지막 다섯 알까지 내가 두는 수의 최대. 가장 짧은 수순 [내 수, 상대 수, …] 또는 null
  function vcf(g, p, rule, depth) { const dead = new Set(), put = []; for (let d = 1; d <= depth; d++) { const r = search(g, p, rule, d, dead, put); if (r) return r; } return null; }
  // dead: 놓는 순서만 다른 같은 국면을 다시 보지 않게, 길이 없던 국면(더한 돌들)과 수를 적어 둠
  function search(g, p, rule, d, dead, put) {
    const key = d > 1 && put.length > 2 && d + ':' + put.slice().sort((a, b) => a - b).join(); if (key && dead.has(key)) return null;
    const r = seek(g, p, rule, d, dead, put); if (!r && key) dead.add(key); return r;
  }
  function seek(g, p, rule, d, dead, put) {
    const w = wins(g, p, rule); if (w.length) return [w[0]];
    if (d <= 1) return null;
    const threat = wins(g, 3 - p, rule); if (threat.length > 1) return null;  // 상대가 먼저 다섯을 만듦
    for (const i of threat.length ? threat : fourMoves(g, p)) {
      const s = shape(g, i, p, rule); if (s.ban || !s.fours.length) continue;
      const reply = answer(g, i, s, p, rule); g[i] = p;
      let line = null;
      if (reply == null) line = [i, s.fours[0], s.fours.length > 1 ? s.fours[1] : s.fours[0]];  // 막을 곳이 둘이거나, 막는 자리가 금지임
      else { g[reply] = 3 - p; if (!five(g, reply, 3 - p, rule)) { put.push(i, reply + 225); const r = search(g, p, rule, d - 1, dead, put); put.length -= 2; if (r) line = [i, reply, ...r]; } g[reply] = 0; }
      g[i] = 0; if (line) return line;
    }
    return null;
  }
  function fourMoves(g, p) {  // 두면 4가 될 수 있는 빈칸
    const out = []; for (let i = 0; i < 225; i++) if (!g[i] && CELLS[i].some(cells => { for (let s = 1; s <= 5; s++) { let n = 0, bad = false; for (let k = s; k < s + 5; k++) { const c = cells[k]; if (c < 0 || g[c] && g[c] !== p) { bad = true; break; } if (g[c]) n++; } if (!bad && n >= 3) return true; } return false; })) out.push(i); return out;
  }
  // 4를 만든 수 i 에 상대가 막을 칸. 한 번에 막을 수 없으면 null
  function answer(g, i, s, p, rule) {
    if (s.fours.length !== 1) return null;
    g[i] = p; const b = shape(g, s.fours[0], 3 - p, rule); g[i] = 0;
    return b.ban ? null : s.fours[0];
  }
  root.Omok = { N, DIRS, CELLS, five, shape, open2, wins, vcf, answer, near, fourMoves };
})(typeof module === 'object' && module.exports ? module.exports : window);
