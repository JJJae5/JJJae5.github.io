// 폰과 PC의 공부·게임 기록 잇기. 로그인 없이, 긴 무작위 코드를 아는 기기끼리 같은 기록을 씀
// - 서버: 온라인 대국과 같은 Firebase 의 sync/코드 에 기록 전체를 글자 하나로 저장. 규칙은 games/firebase/rules.json (콘솔에도 게시해야 함)
// - 기록은 언제나 이 기기(localStorage)에 먼저 저장되고, 여기서는 두 기록을 합쳐 양쪽에 씀. 인터넷이 없으면 다음에 열 때 맞춰짐
// - 새 기록 키를 늘릴 때는 RULES 에 합치는 법을 하나 더하면 됨
import { merge as mergeLang } from './language/js/store.js';

const DB = 'https://jj-games-7ac30-default-rtdb.asia-southeast1.firebasedatabase.app/sync/';
const KEY = 'sync-code';  // { code, at: 마지막으로 맞춘 때 }
const CODE = /^[a-z2-7]{32}$/;

// ---------- 합치기: 어느 쪽을 먼저 놓아도 결과가 같고, 여러 번 합쳐도 그대로임 ----------
const text = v => Array.isArray(v) ? `[${v.map(text)}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + text(v[k]))}}` : JSON.stringify(v);
const both = (a = {}, b = {}, pick) => { const o = { ...a }; for (const k of Object.keys(b)) o[k] = k in a ? pick(a[k], b[k]) : b[k]; return o; };
const more = (a, b, ...by) => { for (const f of by) { const d = (f(a) || 0) - (f(b) || 0); if (d) return d > 0 ? a : b; } return text(a) >= text(b) ? a : b; };  // 큰 쪽, 모두 같으면 글자 순서로
const small = (a, b) => a < b ? a : b, big = (a, b) => a > b ? a : b;

function mergeLearn(a, b) {
  const { of, next } = more(a, b, x => Object.keys(x.done || {}).length, x => x.of, x => (x.next || '') === big(a.next || '', b.next || ''));
  return { of, next, done: both(a.done, b.done, small), days: [...new Set([...(a.days || []), ...(b.days || [])])].sort().slice(-400) };
}
function mergePuzzle(a, b) {
  const top = more(a, b, x => x.n, x => x.t, x => x.r, x => x.k, x => x.ok), low = top === a ? b : a, seen = new Set(top.seen || []);
  // 다시 볼 문제: 한쪽에만 있으면, 다른 쪽이 그 문제를 이미 풀어 없앤 것이 아닐 때만 남김
  const miss = { ...top.miss }; for (const [id, d] of Object.entries(low.miss || {})) if (id in miss) miss[id] = big(miss[id], d); else if (!seen.has(id)) miss[id] = d;
  return { ...top, days: both(a.days, b.days, (x, y) => more(x, y, d => (d.res || []).length)), miss, seen: [...(low.seen || []).filter(id => !seen.has(id)), ...(top.seen || [])].slice(-1500) };
}
function mergeLog(a, b) {
  const max = (x, y) => Math.max(x, y);
  return { days: both(a.days, b.days, (x, y) => both(x, y, (p, q) => both(p, q, max))), last: !a.last || !b.last ? a.last || b.last : more(a.last, b.last, l => Date.parse(l.day)) };
}
function mergeGames(a, b) {  // 체스 복기: 같은 판은 분석이 더 된 쪽
  const of = l => Object.fromEntries(l.map(g => [g.t, g]));
  return Object.values(both(of(a), of(b), (x, y) => more(x, y, g => g.rv, g => (g.ev || []).length))).sort((x, y) => y.t - x.t).slice(0, 30);
}
const RULES = { 'langstudy:ja-kana': mergeLang, 'langstudy:en-travel': mergeLang, 'board-log': mergeLog, 'chess-games': mergeGames };
for (const g of ['chess', 'omok', 'janggi']) { RULES[g + '-learn'] = mergeLearn; RULES[g + '-puzzle'] = mergePuzzle; }
export const KEYS = Object.keys(RULES);
export function merge(a, b) {
  const o = {};
  for (const k of KEYS) { const v = a[k] && b[k] ? RULES[k](a[k], b[k]) : a[k] || b[k]; if (v) o[k] = v; }
  return o;
}

// ---------- 이 기기 ----------
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } };
const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const here = () => Object.fromEntries(KEYS.map(k => [k, get(k)]).filter(([, v]) => v && typeof v === 'object'));
const saved = () => { const s = get(KEY); return s && CODE.test(s.code) ? s : null; };

// ---------- 서버 ----------
class Fail extends Error { constructor(why) { super(why); this.why = why; } }  // why: 'rule' 규칙이 아직 없음, 'none' 그 코드의 기록이 없음, 'net' 연결 안 됨
async function call(code, o) {
  let r; try { r = await fetch(DB + code + '.json', { cache: 'no-store', ...o }); } catch (_) { throw new Fail('net'); }
  if (r.status === 401 || r.status === 403) throw new Fail('rule');
  if (!r.ok && r.status !== 412) throw new Fail('net');
  return r;
}
// 서버의 기록과 이 기기의 기록을 합쳐 양쪽에 씀. fresh 면 서버에 없을 때 새로 만듦
async function match(code, fresh) {
  for (let i = 0; i < 5; i++) {
    const r = await call(code, { headers: { 'X-Firebase-ETag': 'true' } }), tag = r.headers.get('ETag'), raw = await r.json();
    if (raw == null && !fresh) throw new Fail('none');
    let far = {}; try { far = JSON.parse(raw) || {}; } catch (_) {}
    const mine = here(), all = merge(mine, far); let got = false;
    for (const k of Object.keys(all)) if (text(all[k]) !== text(mine[k])) { set(k, all[k]); got = true; }
    if (raw != null && text(all) === text(far)) return got;
    // 그 사이 다른 기기가 고쳤으면 412 가 오고, 처음부터 다시 합침
    const w = await call(code, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'if-match': tag }, body: JSON.stringify(JSON.stringify(all)) });
    if (w.ok) return got;
  }
  throw new Fail('net');
}

// ---------- 페이지가 쓰는 것 ----------
// Sync(다른 기기의 기록이 들어왔을 때, 상태가 바뀌었을 때)
export function Sync(onGet, onState) {
  let busy = null, again = false, timer = 0, state = saved() ? 'wait' : 'off';  // off 안 이음, wait 맞추는 중, ok 맞춰짐, net·rule 못 맞춤
  const to = s => { state = s; onState(); };
  async function link(code, fresh) {  // 처음 잇기
    const got = await match(code, fresh); set(KEY, { code, at: Date.now() }); to('ok'); if (got) onGet();
  }
  function now() {
    const s = saved(); if (!s) return Promise.resolve();
    if (busy) { again = true; return busy; }
    if (state !== 'ok') to('wait');
    return busy = match(s.code).then(got => { if (!saved()) return; set(KEY, { code: s.code, at: Date.now() }); to('ok'); if (got) onGet(); }, e => {
      if (e.why === 'none') localStorage.removeItem(KEY);  // 다른 기기에서 모두 지움
      to(e.why === 'none' ? 'off' : e.why || 'net');
    }).finally(() => { busy = null; if (again) { again = false; soon(); } });
  }
  const soon = (ms = 2500) => { if (!saved()) return; clearTimeout(timer); timer = setTimeout(now, ms); };
  addEventListener('storage', e => { if (KEYS.includes(e.key)) soon(); });  // 게임·공부 화면에서 기록이 바뀜
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (timer) { clearTimeout(timer); timer = 0; now(); } } else now(); });
  addEventListener('online', now);
  now();
  return {
    state: () => state, info: saved, now,
    start() { const a = crypto.getRandomValues(new Uint8Array(32)); return link([...a].map(x => 'abcdefghijklmnopqrstuvwxyz234567'[x & 31]).join(''), true); },
    join: code => link(code),
    leave() { localStorage.removeItem(KEY); to('off'); },  // 이 기기만 빠짐
    async wipe() { const s = saved(); if (s) await call(s.code, { method: 'DELETE' }); localStorage.removeItem(KEY); to('off'); },
    address: () => { const s = saved(); return s && location.origin + location.pathname + '#link=' + s.code; },
  };
}
// 주소나 붙여 넣은 글에서 코드를 꺼냄
export const codeIn = t => { const m = /(?:^|link=)([a-z2-7]{32})\b/.exec(String(t).trim().toLowerCase()); return m ? m[1] : ''; };
