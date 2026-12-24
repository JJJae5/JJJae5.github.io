// 오목 문제 만들기: node tools/make_omok_puzzles.js [씨앗] [초] > 조각.json,  node tools/make_omok_puzzles.js join 조각들… > games/omok-puzzles.json
// 컴퓨터끼리 두게 한 판에서 (일반 룰) 두 가지 국면을 골라냄
//   w: 4를 계속 만들어 이기는 길이 있는 국면. 상대는 매번 막을 자리가 하나뿐이라 끝까지 정확히 따질 수 있음
//   b: 내가 이길 길은 없고, 가만두면 상대가 그렇게 이기는 국면. 답은 상대의 길이 모두 사라지는 자리 전부
const O = require('../games/omok-rules.js').Omok, fs = require('fs');
const RULE = 'normal', ch = i => String.fromCharCode(97 + i % 15, 97 + (i / 15 | 0));
if (process.argv[2] === 'join') {
  const seen = new Set(), all = [], cnt = {};
  for (const f of process.argv.slice(3)) for (const x of JSON.parse(fs.readFileSync(f))) { if (seen.has(x.key) || seen.has(x.id)) continue; seen.add(x.key).add(x.id); all.push(x); }
  const LIMIT = { w1: 40, w2: 220, w3: 260, w4: 260, w5: 200, w6: 160, w7: 120, w8: 80, b2: 160, b3: 160, b4: 120, b5: 80 };
  const out = all.filter(x => { const k = x.t + x.d; cnt[k] = (cnt[k] || 0) + 1; return cnt[k] <= (LIMIT[k] || 0); }).sort((a, b) => a.r - b.r);
  console.error(all.length, cnt, '→', out.length);
  process.stdout.write('{"about":"오목 문제. 컴퓨터끼리 둔 판에서 골라 끝까지 따져 확인함 (tools/make_omok_puzzles.js). [이름, 둔 순서(흑부터, 열·행을 a~o 로), w 이기기 | b 막기, 난이도 점수, w: 내가 두는 수 / b: 답인 자리들]","rule":"normal","puzzles":[\n'
    + out.map((x, i) => JSON.stringify(['o' + x.id, x.mv, x.t, x.r, x.t === 'w' ? x.d : x.ans])).join(',\n') + '\n]}\n');
  process.exit();
}
let seed = +process.argv[2] || 1; const until = Date.now() + (+process.argv[3] || 40) * 1000;
const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const val = s => s.five ? 1e6 : s.open4 ? 1e5 : s.n4 && s.threes ? 5e4 : s.n4 ? 900 : s.threes ? 700 : 0;
function pick(g, p, noise) {
  let best = -1, bv = -1;
  for (let i = 0; i < 225; i++) {
    if (g[i] || !O.near(g, i)) continue;
    const a = O.shape(g, i, p, RULE); if (a.ban) continue; const b = O.shape(g, i, 3 - p, RULE);
    let v = val(a) * 1.2 + val(b);
    for (const cells of O.CELLS[i]) for (const q of [p, 3 - p]) { let n = 0; for (let k = 4; k > 0 && cells[k] >= 0 && (!g[cells[k]] || g[cells[k]] === q); k--) if (g[cells[k]] === q) n += k; for (let k = 6; k < 10 && cells[k] >= 0 && (!g[cells[k]] || g[cells[k]] === q); k++) if (g[cells[k]] === q) n += 10 - k; v += n * n; }
    v += rnd() * noise; if (v > bv) { bv = v; best = i; }
  }
  return best;
}
const SYM = [[1, 0, 0, 1], [0, 1, 1, 0], [-1, 0, 0, 1], [1, 0, 0, -1], [-1, 0, 0, -1], [0, -1, 1, 0], [0, 1, -1, 0], [0, -1, -1, 0]];
const key = (g, p) => SYM.map(([a, b, c, d]) => { const s = []; for (let i = 0; i < 225; i++) if (g[i]) { const x = i % 15 - 7, y = (i / 15 | 0) - 7; s.push((a * x + b * y + 7) + (c * x + d * y + 7) * 15 + (g[i] === p ? 'x' : 'o')); } return s.sort().join(); }).sort()[0];
// 이기는 국면을 문제로 적음. 처음 둘 자리가 여럿이면 답이 흐려지므로, 가장 짧은 길로 이어지는 첫 수가 셋 이하인 것만
function win(g, p, mv, d, add) {
  const four = O.fourMoves(g, p).filter(i => { const s = O.shape(g, i, p, RULE); return !s.ban && (s.five || s.fours.length); });
  const good = d === 1 ? O.wins(g, p, RULE) : four.filter(i => { const s = O.shape(g, i, p, RULE), r = O.answer(g, i, s, p, RULE); if (r == null) return s.fours.length > 1; g[i] = p; g[r] = 3 - p; const ok = !O.five(g, r, 3 - p, RULE) && O.vcf(g, p, RULE, d - 1); g[i] = g[r] = 0; return ok; });
  const base = [0, 450, 750, 1050, 1330, 1580, 1800, 1980, 2130][d];
  if (good.length && good.length <= 3) add('w', { d, r: Math.round(Math.min(2250, base + Math.min(8, four.length - good.length) * 22 - (good.length - 1) * 50 + Math.max(0, mv.length - 20) * 3)) });
}
const out = [];
while (Date.now() < until) {
  const g = new Array(225).fill(0), mv = [112], noise = [60 + rnd() * 700, 60 + rnd() * 700]; g[112] = 1;
  const start = 1 + rnd() * 3 | 0; for (let k = 0; k < start; k++) { const c = [...Array(225).keys()].filter(i => !g[i] && O.near(g, i, 1 + k % 2)); const i = c[rnd() * c.length | 0]; g[i] = 1 + mv.length % 2; mv.push(i); }
  let had = { w: 0, b: 0 };
  while (mv.length < 70) {
    const p = 1 + mv.length % 2, line = O.vcf(g, p, RULE, 8), d = line ? (line.length + 1) / 2 : 0;
    const add = (t, x) => out.push({ id: (seed % 46656).toString(36).padStart(3, '0') + out.length.toString(36), key: t + key(g, p), mv: mv.map(ch).join(''), t, ...x });
    if (d && had.w !== p) {
      had.w = p;
      // 긴 길은 그대로 쓰거나 몇 수 앞으로 가서 짧은 문제로도 씀 (한 판에서 하나만)
      let skip = d > 2 && rnd() < .6 ? 1 + rnd() * (d - 2) | 0 : 0; if (d > 1 && rnd() < .04) skip = d - 1;
      const n = mv.length; let L = line;
      for (; skip && L && L.length > 1; skip--) { g[L[0]] = p; g[L[1]] = 3 - p; mv.push(L[0], L[1]); L = O.vcf(g, p, RULE, 8); }
      if (L && (L.length === 1 || L[L.length - 1] !== L[L.length - 2])) win(g, p, mv, (L.length + 1) / 2, add);  // 상대가 금지라서 못 막는 끝은 뺌
      while (mv.length > n) g[mv.pop()] = 0;
    }
    if (!d && had.b !== p && mv.length > 5 && !O.fourMoves(g, p).some(i => O.shape(g, i, p, RULE).fours.length)) {
      const t = O.vcf(g, 3 - p, RULE, 6);
      if (t && t.length > 1 && (t.length > 3 || rnd() < .08)) {  // 열린 3 막기는 흔해서 조금만
        had.b = p; const e = (t.length + 1) / 2, ans = [];
        for (let i = 0; i < 225; i++) if (!g[i] && O.near(g, i, 4) && !O.shape(g, i, p, RULE).ban) { g[i] = p; if (!O.vcf(g, 3 - p, RULE, 8)) ans.push(i); g[i] = 0; }
        if (ans.length && ans.length <= 5) add('b', { d: e, ans: ans.map(ch).join(''), r: Math.round([0, 0, 640, 980, 1300, 1600, 1850][e] + (5 - ans.length) * 25 + Math.max(0, mv.length - 20) * 3) });
      }
    }
    if (d === 1) break;
    const i = pick(g, p, rnd() < .15 ? 6000 : noise[p - 1]); if (i < 0) break;
    g[i] = p; mv.push(i); if (O.five(g, i, p, RULE)) break;
  }
}
process.stdout.write(JSON.stringify(out));
