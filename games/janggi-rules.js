// 장기 규칙과 외통 풀이 (배우기와 문제에서 씀). tools/make_janggi_puzzles.js 도 같은 파일을 씀. 움직임은 대국 화면(games.html)과 같음
// 판은 90칸(10행 × 9열, 0행이 한의 맨 뒷줄). 칸 값은 쪽*8 + 기물 (쪽: 1 초, 2 한 / 기물: 1 궁, 2 사, 3 상, 4 마, 5 차, 6 포, 7 졸). 수는 떠난 칸 << 7 | 도착한 칸
(root => {
  const CHO = 1, HAN = 2, K = 1, A = 2, E = 3, H = 4, R = 5, C = 6, P = 7;
  const inB = (r, c) => r >= 0 && r < 10 && c >= 0 && c < 9;
  const palace = (r, c) => c >= 3 && c <= 5 ? r <= 2 ? HAN : r >= 7 ? CHO : 0 : 0;
  const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]], DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const PD = Array.from({ length: 90 }, (_, i) => {  // 궁성 안 대각선 길
    const r = i / 9 | 0, c = i % 9, pal = palace(r, c), pr = pal === HAN ? 1 : 8;
    return !pal ? [] : r === pr && c === 4 ? DIAG : Math.abs(r - pr) === 1 && Math.abs(c - 4) === 1 ? [[pr - r, 4 - c]] : [];
  });

  // 한 칸의 기물이 갈 수 있는 칸들 (장군은 따지지 않음)
  function reach(b, i, out = []) {
    const p = b[i], side = p >> 3, t = p & 7, r = i / 9 | 0, c = i % 9, add = to => { if (!b[to] || b[to] >> 3 !== side) out.push(to); };
    if (t === K || t === A) {
      for (const [dr, dc] of ORTH) if (inB(r + dr, c + dc) && palace(r + dr, c + dc) === side) add(i + dr * 9 + dc);
      for (const [dr, dc] of PD[i]) add(i + dr * 9 + dc);
    } else if (t === H || t === E) {
      for (const [dr, dc] of ORTH) {
        if (!inB(r + dr, c + dc) || b[i + dr * 9 + dc]) continue;
        for (const s of [-1, 1]) {
          const vr = dr || s, vc = dc || s; let nr = r + dr + vr, nc = c + dc + vc;
          if (!inB(nr, nc)) continue;
          if (t === E) { if (b[nr * 9 + nc]) continue; nr += vr; nc += vc; if (!inB(nr, nc)) continue; }
          add(nr * 9 + nc);
        }
      }
    } else if (t === R) {
      for (const [dr, dc] of ORTH) for (let nr = r + dr, nc = c + dc; inB(nr, nc); nr += dr, nc += dc) { add(nr * 9 + nc); if (b[nr * 9 + nc]) break; }
      for (const [dr, dc] of PD[i]) for (let nr = r + dr, nc = c + dc; inB(nr, nc) && palace(nr, nc) === palace(r, c); nr += dr, nc += dc) { add(nr * 9 + nc); if (b[nr * 9 + nc]) break; }
    } else if (t === C) {
      const land = to => { const q = b[to]; if (!q || q >> 3 !== side && (q & 7) !== C) out.push(to); };
      for (const [dr, dc] of ORTH) {
        let nr = r + dr, nc = c + dc; while (inB(nr, nc) && !b[nr * 9 + nc]) { nr += dr; nc += dc; }
        if (!inB(nr, nc) || (b[nr * 9 + nc] & 7) === C) continue;  // 넘을 기물이 있어야 하고, 포는 넘을 수 없음
        for (nr += dr, nc += dc; inB(nr, nc); nr += dr, nc += dc) { land(nr * 9 + nc); if (b[nr * 9 + nc]) break; }
      }
      for (const [dr, dc] of PD[i]) {
        const er = r + 2 * dr, ec = c + 2 * dc, mid = b[i + dr * 9 + dc];
        if (inB(er, ec) && palace(er, ec) === palace(r, c) && mid && (mid & 7) !== C) land(er * 9 + ec);
      }
    } else if (t === P) {
      const f = side === CHO ? -1 : 1;
      if (inB(r + f, c)) add(i + f * 9); if (c > 0) add(i - 1); if (c < 8) add(i + 1);
      for (const [dr, dc] of PD[i]) if (dr === f) add(i + dr * 9 + dc);
    }
    return out;
  }
  function gen(b, side) { const out = []; for (let i = 0; i < 90; i++) if (b[i] && b[i] >> 3 === side) for (const to of reach(b, i)) out.push(i << 7 | to); return out; }
  const king = (b, side) => b.indexOf(side * 8 + K);
  const attacked = (b, sq, by) => { for (let i = 0; i < 90; i++) if (b[i] && b[i] >> 3 === by && reach(b, i).includes(sq)) return true; return false; };
  const check = (b, side) => { const k = king(b, side); return k >= 0 && attacked(b, k, 3 - side); };  // side 의 궁이 장군을 받고 있는지
  function make(b, m) { const cap = b[m & 127]; b[m & 127] = b[m >> 7]; b[m >> 7] = 0; return cap; }
  function undo(b, m, cap) { b[m >> 7] = b[m & 127]; b[m & 127] = cap; }
  const legal = (b, side) => gen(b, side).filter(m => { const cap = make(b, m), ok = !check(b, side); undo(b, m, cap); return ok; });
  const checks = (b, side) => legal(b, side).filter(m => { const cap = make(b, m), ok = check(b, 3 - side); undo(b, m, cap); return ok; });
  const mated = (b, side) => check(b, side) && !legal(b, side).length;

  // 장군을 이어서 외통으로 몰 수 있는지. n: 내가 두는 수의 최대. 상대의 모든 대답을 따짐
  // 가장 짧은 길 [내 수, 상대 수, …] 을 돌려줌. 상대는 가장 오래 버티는 쪽으로 둠. 없으면 null
  function mate(b, side, n) { for (let d = 1; d <= n; d++) { const r = seek(b, side, d); if (r) return r; } return null; }
  function seek(b, side, d) {
    for (const m of checks(b, side)) { const r = after(b, side, m, d); if (r) return [m, ...r]; }
    return null;
  }
  // 내가 m 을 둔 뒤 d-1 수 안에 외통이 되는지. 되면 이어지는 수순(이미 외통이면 []), 아니면 null
  function after(b, side, m, d) {
    const cap = make(b, m), replies = legal(b, 3 - side); let best = replies.length ? null : [];
    if (replies.length && d > 1) for (const a of replies) {
      const c2 = make(b, a), r = seekMin(b, side, d - 1); undo(b, a, c2);
      if (!r) { best = null; break; } if (!best || r.length + 1 > best.length) best = [a, ...r];
    }
    undo(b, m, cap); return best;
  }
  function seekMin(b, side, d) { for (let k = 1; k <= d; k++) { const r = seek(b, side, k); if (r) return r; } return null; }

  // 초의 시작 자리를 놓음. order: 왼쪽부터 마상상마 → 'HEEH'
  function start(order = 'HEEH') {
    const b = new Int8Array(90), put = (s, r, c, t) => { b[r * 9 + c] = s * 8 + t; }, seq = [...order].map(x => x === 'H' ? H : E);
    for (const s of [CHO, HAN]) {
      const v = r => s === CHO ? 9 - r : r;
      put(s, v(0), 0, R); put(s, v(0), 8, R); put(s, v(0), 3, A); put(s, v(0), 5, A); put(s, v(1), 4, K); put(s, v(2), 1, C); put(s, v(2), 7, C);
      for (const c of [0, 2, 4, 6, 8]) put(s, v(3), c, P);
      (s === CHO ? [1, 2, 6, 7] : [7, 6, 2, 1]).forEach((c, k) => put(s, v(0), c, seq[k]));
    }
    return b;
  }
  // 판을 글자로: 행마다 왼쪽부터, 초는 대문자(KAEHRCP) 한은 소문자, 빈칸은 이어진 수
  const L = ' KAEHRCP';
  function pack(b) { let s = ''; for (let r = 0; r < 10; r++) { let e = 0; for (let c = 0; c < 9; c++) { const p = b[r * 9 + c]; if (!p) { e++; continue; } if (e) s += e; e = 0; const x = L[p & 7]; s += p >> 3 === CHO ? x : x.toLowerCase(); } if (e) s += e; if (r < 9) s += '/'; } return s; }
  function unpack(s) { const b = new Int8Array(90); s.split('/').forEach((row, r) => { let c = 0; for (const x of row) if (+x) c += +x; else b[r * 9 + c++] = (x === x.toUpperCase() ? CHO : HAN) * 8 + L.indexOf(x.toUpperCase()); }); return b; }
  root.Janggi = { CHO, HAN, reach, gen, legal, check, checks, mated, mate, after, make, undo, king, attacked, start, pack, unpack, palace, SCORE: [0, 0, 3, 3, 5, 13, 7, 2] };
})(typeof module === 'object' && module.exports ? module.exports : window);
