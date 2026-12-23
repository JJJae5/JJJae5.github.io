// 에어하키 온라인 대전의 진행. 화면도 통신도 모르고, 글(packet)을 만들고 받아들이는 일만 함. 움직임 계산은 hockey.js
// 누구나 자기가 아래쪽이라, 상대에게서 온 자리는 늘 위아래·좌우를 뒤집어 씀
//
// 퍽은 '있는 쪽의 사람'이 맡음(own). 말렛은 가운데 선을 못 넘으므로 내 쪽 퍽은 나만 칠 수 있어서, 내가 칠 때는 통신을 기다리지 않아도 됨.
// 퍽이 넘어가면 맡는 사람도 바뀌고, 골도 먹은 쪽이 정함. 상대가 맡은 퍽은 소식이 오는 데 걸린 시간만큼 앞질러 그려서 두 화면의 시각을 맞춤
// 진행이 바뀔 때마다 판 번호 ep 를 하나 올림. 글마다 전체 상황이 다 들어 있어서 중간에 몇 개가 빠져도 다음 글로 맞춰짐
(root => {
  const A = root.AirHockey || require('./hockey.js');
  const H = 160, STALE = 1200, LEAD = .12, COUNT = 1.95, GOAL = 1.2; // 테이블 길이, 소식이 끊겼다고 보는 시간(ms), 앞질러 그리는 한계(초), 셋 세기, 골 뒤 쉬는 시간
  const FAR = 240, FAR_LAG = .07;                                    // 통신이 이만큼(초) 늦으면 막을 틈이 있게 퍽 최고 속도를 낮춤
  const PHASES = ['hall', 'count', 'play', 'goal', 'over'];          // hall 둘 다 들어오기를 기다림
  const SHOW = { hall: 'hall', count: 'wait', play: 'play', goal: 'goal', over: 'over' };
  const r1 = v => Math.round(v * 10) / 10;

  // o: { host 방을 만든 사람인지, first 내가 먼저 치는지, target 몇 점 내기, no 몇 번째 판 }
  function create(o) {
    const g = A.create({ height: H, ai: [0, 0], target: o.target });
    const inst = 1 + Math.floor(Math.random() * 1e9);
    let phase = 'hall', ep = 0, own = !!o.host, timer = 0, stalled = true, away = false;
    let seq = 0, foeInst = 0, foeSeq = 0, foeAway = false, heard = -1e9, foeT = 0, base = Infinity, rtt = 0, lead = .03;
    const foe = { x: 50, y: 26, vx: 0, vy: 0, at: 0 }, off = { x: 0, y: 0 };
    g.phase = 'hall';

    const show = () => { g.phase = stalled && phase === 'play' ? 'wait' : SHOW[phase]; g.follow = !own; };
    function go(next) { phase = next; ep++; timer = next === 'count' ? COUNT : next === 'goal' || next === 'over' ? GOAL : 0; show(); }

    function step(now, dt) {
      const live = now - heard < STALE && !foeAway;
      g.events.length = 0;
      if (!live) { if (!stalled) { stalled = true; show(); } }
      else if (stalled) {
        stalled = false; show();
        if (own && phase === 'play') go('count'); // 끊겼다 다시 이어지면 셋을 세고 시작
      }
      if (phase === 'over') timer = Math.max(0, timer - dt); // 끝난 뒤에는 상대가 먼저 나가도 됨
      else if (live) {
        if (phase === 'hall' && o.host) { own = !!o.first; A.serve(g, own ? 0 : 1); go('count'); }
        else if (timer > 0) {
          timer = Math.max(0, timer - dt);
          if (!timer && own && phase === 'count') go('play');
          else if (!timer && own && phase === 'goal') { A.serve(g, 0); go('play'); }
        }
      }
      const age = Math.min(LEAD, (now - foe.at) / 1000 + lead);
      A.aim(g, 1, foe.x + foe.vx * age, foe.y + foe.vy * age);
      g.limit = rtt / 2000 > FAR_LAG ? FAR : A.DUEL_PUCK;
      const events = A.advance(g, dt).slice();
      if (own && phase === 'play' && !stalled) {
        if (g.phase !== 'play') go(g.phase); // 골
        else if (g.puck.y < H / 2 - A.PUCK - .5) { own = false; ep++; show(); } // 완전히 넘어감: 이제 상대가 맡음
      }
      const k = Math.exp(-dt / .07); off.x *= k; off.y *= k;
      return events;
    }

    function packet(now) {
      const m = g.mallets[0], p = g.puck;
      return JSON.stringify([o.no, inst, ++seq, Math.round(now), foeT, foeT ? Math.round(now - heard) : 0, +away, ep, PHASES.indexOf(phase), +own,
        r1(m.x), r1(m.y), Math.round(m.sx), Math.round(m.sy), r1(p.x), r1(p.y), r1(p.vx), r1(p.vy), g.score[0], g.score[1]]);
    }

    function receive(text, now) {
      let a; try { a = JSON.parse(text); } catch (_) { return; }
      if (!Array.isArray(a) || a.length !== 20 || !a.every(Number.isFinite)) return;
      const [no, id, n, t, echo, hold, gone, e, ph, theirs, mx, my, mvx, mvy, px, py, pvx, pvy, s0, s1] = a;
      if (no !== o.no || !PHASES[ph]) return;
      if (id !== foeInst) { foeInst = id; foeSeq = 0; base = Infinity; } // 상대가 화면을 새로 엶
      if (n <= foeSeq) return;
      foeSeq = n; heard = now; foeT = t; foeAway = !!gone;
      // 오가는 데 걸리는 시간, 그리고 이 글이 평소보다 늦게 온 만큼
      if (echo) { const s = Math.max(0, now - echo - hold); rtt = rtt ? Math.min(rtt + 1, rtt * .9 + s * .1) : s; }
      base = Math.min(base + .05, now - t);
      lead = Math.min(LEAD, (rtt / 2 + (now - t - base)) / 1000);
      Object.assign(foe, { x: 100 - mx, y: H - my, vx: -mvx, vy: -mvy, at: now });
      if (e < ep || (e === ep && (own || !theirs))) return;
      const moving = phase === 'play' && PHASES[ph] === 'play' && !stalled, wasX = g.puck.x + off.x, wasY = g.puck.y + off.y;
      if (e > ep) { phase = PHASES[ph]; ep = e; own = !theirs; timer = phase === 'count' ? COUNT : phase === 'goal' || phase === 'over' ? GOAL : 0; }
      g.score[0] = s1; g.score[1] = s0;
      if (phase === 'over') g.winner = s1 > s0 ? 0 : 1;
      Object.assign(g.puck, { x: 100 - px, y: H - py, vx: -pvx, vy: -pvy });
      show();
      if (phase === 'play') A.glide(g, lead);
      off.x = moving ? wasX - g.puck.x : 0; off.y = moving ? wasY - g.puck.y : 0; // 어긋난 만큼은 순간 이동 대신 빠르게 따라붙음
    }

    return {
      g, no: o.no, off, step, packet, receive,
      get phase() { return phase; }, get timer() { return timer; }, get own() { return own; }, get ep() { return ep; },
      get waiting() { return stalled; }, get foeAway() { return foeAway && foeSeq > 0; }, get rtt() { return rtt; },
      leave() { away = true; }, back() { away = false; stalled = true; show(); }, // 잠깐 멈춤, 돌아옴
    };
  }

  const api = { H, COUNT, create };
  if (typeof module !== 'undefined') module.exports = api; else root.HockeyNet = api;
})(typeof self !== 'undefined' ? self : this);
