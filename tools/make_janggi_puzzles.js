// 장기 외통 문제 만들기: node tools/make_janggi_puzzles.js [씨앗] [초] > 조각.json,  node tools/make_janggi_puzzles.js join 조각들… > games/janggi-puzzles.json
// 컴퓨터끼리 둔 판에서, 장군을 이어 외통으로 몰 수 있는 국면을 골라냄. 상대의 모든 대답을 따져 확인하므로 답은 확실함
const J = require('../games/janggi-rules.js').Janggi, fs = require('fs');
if (process.argv[2] === 'join') {
  const seen = new Set(), all = [], cnt = {}, LIMIT = { 1: 260, 2: 420, 3: 360, 4: 220 };
  for (const f of process.argv.slice(3)) for (const x of JSON.parse(fs.readFileSync(f))) { if (seen.has(x.b) || seen.has(x.id)) continue; seen.add(x.b).add(x.id); all.push(x); }
  const out = all.filter(x => { cnt[x.d] = (cnt[x.d] || 0) + 1; return cnt[x.d] <= (LIMIT[x.d] || 0); }).sort((a, b) => a.r - b.r);
  console.error(all.length, cnt, '→', out.length);
  process.stdout.write('{"about":"장기 외통 문제. 컴퓨터끼리 둔 판에서 골라 상대의 모든 대답을 따져 확인함 (tools/make_janggi_puzzles.js). [이름, 판(janggi-rules.js 의 pack), 둘 차례 1 초 | 2 한, 난이도 점수, 외통까지 내가 두는 수, 상대가 방금 둔 수]","puzzles":[\n'
    + out.map(x => JSON.stringify(['j' + x.id, x.b, x.s, x.r, x.d, x.last])).join(',\n') + '\n]}\n');
  process.exit();
}
let seed = +process.argv[2] || 1; const until = Date.now() + (+process.argv[3] || 40) * 1000;
const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const VAL = [0, 5000, 300, 300, 500, 1300, 700, 200];
const score = (b, s) => { let v = 0; for (let i = 0; i < 90; i++) if (b[i]) { const t = b[i] & 7, adv = b[i] >> 3 === 1 ? 9 - (i / 9 | 0) : i / 9 | 0; v += (VAL[t] + (t === 7 ? adv * 9 : t === 4 || t === 5 ? adv * 4 : 0)) * (b[i] >> 3 === s ? 1 : -1); } return v; };
function best(b, s, depth, alpha, beta) {  // 궁을 잡는 것까지 보는 짧은 수 읽기
  if (!depth) return score(b, s);
  const ms = J.gen(b, s).sort((x, y) => VAL[b[y & 127] & 7] - VAL[b[x & 127] & 7]);
  for (const m of ms) { if ((b[m & 127] & 7) === 1) return 9000; const c = J.make(b, m), v = -best(b, 3 - s, depth - 1, -beta, -alpha); J.undo(b, m, c); if (v >= beta) return beta; if (v > alpha) alpha = v; }
  return alpha;
}
function pick(b, s, noise) {
  let top = null, tv = -1e9;
  for (const m of J.legal(b, s)) { const c = J.make(b, m), v = -best(b, 3 - s, 2, -1e9, 1e9 - Math.max(tv, -1e8)) + rnd() * noise + (J.check(b, 3 - s) ? 25 : 0); J.undo(b, m, c); if (v > tv) { tv = v; top = m; } }
  return top;
}
const out = [], SET = ['HEEH', 'EHEH', 'HEHE', 'EHHE'];
while (Date.now() < until) {
  const b = J.start(SET[rnd() * 4 | 0]), noise = [0, 60 + rnd() * 500, 60 + rnd() * 500], had = {}; let s = 1, last = 0;
  for (let n = 0; n < 160 && Date.now() < until + 5000; n++) {
    const line = n > 12 && J.mate(b, s, n > 24 ? 4 : 3), d = line ? (line.length + 1) / 2 : 0;
    if (d && had[s] !== d) {
      had[s] = d; const cs = J.checks(b, s), good = cs.filter(m => J.after(b, s, m, d));  // 첫 수의 답이 둘 이하인 것만
      const cap = b[line[0] & 127];
      if (good.length <= 2) out.push({ id: (seed % 46656).toString(36).padStart(3, '0') + out.length.toString(36), b: J.pack(b), s, d, last,
        r: Math.round(Math.min(2250, [0, 520, 1020, 1450, 1800][d] + Math.min(6, cs.length - good.length) * 45 - (good.length - 1) * 60 - (cap ? 40 : 0))) });
    }
    const m = d === 1 ? line[0] : pick(b, s, rnd() < .1 ? 1500 : noise[s]); if (m == null) break;
    J.make(b, m); last = m; s = 3 - s; if (!J.legal(b, s).length) break;
  }
}
process.stdout.write(JSON.stringify(out));
