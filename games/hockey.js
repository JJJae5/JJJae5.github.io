// 에어하키의 움직임 계산과 컴퓨터 상대. 화면·소리는 games.html 쪽에 있고, 여기는 숫자만 다룸 (직접 만든 것, 외부 라이브러리 없음)
// 좌표: 테이블 너비 100, 높이 H. 아래쪽(y 가 큰 쪽)이 0번 = 나, 위쪽이 1번 = 상대. 속도는 1초에 움직이는 거리
(root => {
  const W = 100, PUCK = 4.7, MALLET = 7.4, GOAL = 22, CORNER = 16; // 퍽·말렛 반지름, 골문 너비의 반, 모서리 둥글기
  const STEP = 1 / 240, HAND = 750, HIT = 420;                   // 계산 간격, 말렛 최고 속도, 퍽에 전해지는 말렛 속도의 한계
  const REACH = PUCK + MALLET;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // 컴퓨터 난이도: speed 말렛 속도, late 늦게 알아채는 시간(초), miss 막는 자리의 오차, aim 노리는 자리의 오차, bank 벽을 튕겨 치는 비율, read 벽에 튕겨 올 자리를 미리 읽는 비율, puck 퍽 최고 속도
  const LEVELS = {
    1: { speed: 65, hit: 110, late: .3, miss: 16, aim: 26, bank: 0, read: .1, puck: 230 },
    2: { speed: 105, hit: 190, late: .22, miss: 11, aim: 20, bank: .15, read: .3, puck: 280 },
    3: { speed: 155, hit: 270, late: .15, miss: 7.5, aim: 14, bank: .3, read: .55, puck: 325 },
    4: { speed: 200, hit: 350, late: .11, miss: 5.5, aim: 10, bank: .4, read: .8, puck: 370 },
  };
  const DUEL_PUCK = 310; // 둘이서 할 때 퍽 최고 속도

  // o: { height, ai: [아래 난이도, 위 난이도] (0 이면 사람), target 몇 점 내기, random }
  function create(o = {}) {
    const H = o.height || 180, ai = o.ai || [0, 0], strong = Math.max(ai[0], ai[1]);
    const g = {
      W, H, ai, target: o.target || 7, random: o.random || Math.random,
      puck: { x: 50, y: H / 2, vx: 0, vy: 0 },
      mallets: [0, 1].map(s => { const y = s ? 26 : H - 26; return { side: s, x: 50, y, vx: 0, vy: 0, sx: 0, sy: 0, tx: 50, ty: y }; }),
      score: [0, 0], phase: 'play', winner: -1, events: [],
      limit: strong ? LEVELS[strong].puck : DUEL_PUCK, acc: 0, time: 0, idle: 0, touches: 0,
      brain: [newBrain(), newBrain()], seen: [],
    };
    return g;
  }
  const newBrain = () => ({ next: 0, touch: -1, miss: 0, read: true, aimX: 50, x: 50, y: 0, v: 0 });

  // 퍽을 side 쪽에 놓고 다시 시작 (골을 먹은 쪽이 먼저 침)
  function serve(g, side) {
    Object.assign(g.puck, { x: 50, y: side ? g.H * .36 : g.H * .64, vx: 0, vy: 0 });
    g.phase = 'play'; g.idle = 0; g.seen.length = 0; g.touches++;
  }

  // 둥근 모서리: 반지름 r 인 물체의 중심이 있어도 되는 범위 밖이면 안쪽으로 밀고, 벽의 방향을 돌려줌
  function corner(o, r, H) {
    const cx = o.x < CORNER ? CORNER : o.x > W - CORNER ? W - CORNER : 0, cy = o.y < CORNER ? CORNER : o.y > H - CORNER ? H - CORNER : 0;
    if (!cx || !cy) return null;
    const dx = o.x - cx, dy = o.y - cy, d = Math.hypot(dx, dy), max = CORNER - r;
    if (d <= max) return null;
    const nx = dx / d, ny = dy / d;
    o.x = cx + nx * max; o.y = cy + ny * max;
    return { nx, ny };
  }

  function keepMallet(m, H) {
    m.x = clamp(m.x, MALLET, W - MALLET);
    m.y = m.side ? clamp(m.y, MALLET, H / 2 - MALLET) : clamp(m.y, H / 2 + MALLET, H - MALLET); // 가운데 선은 못 넘음
    corner(m, MALLET, H);
  }

  function bounce(g, nx, ny, keep) { // (nx, ny) = 벽 쪽 방향
    const p = g.puck, v = p.vx * nx + p.vy * ny;
    if (v <= 0) return;
    p.vx -= (1 + keep) * v * nx; p.vy -= (1 + keep) * v * ny;
    if (v > 12) g.events.push({ type: 'wall', power: v / g.limit, x: p.x + nx * PUCK, y: p.y + ny * PUCK });
  }

  function walls(g) {
    const p = g.puck, H = g.H;
    if (p.x < PUCK) { p.x = PUCK; bounce(g, -1, 0, .9); } else if (p.x > W - PUCK) { p.x = W - PUCK; bounce(g, 1, 0, .9); }
    const end = p.y < PUCK ? -1 : p.y > H - PUCK ? 1 : 0;
    if (end && Math.abs(p.x - 50) < GOAL) { // 골문 안: 양쪽 기둥에만 부딪힘
      const gy = end < 0 ? 0 : H, deep = end < 0 ? p.y < 0 : p.y > H;
      for (const gx of [50 - GOAL, 50 + GOAL]) {
        const dx = gx - p.x, dy = deep ? 0 : gy - p.y, d = Math.hypot(dx, dy);
        if (d < PUCK && d > 0) { p.x = gx - dx / d * PUCK; if (!deep) p.y = gy - dy / d * PUCK; bounce(g, dx / d, dy / d, .8); }
      }
      return;
    }
    if (end) { p.y = end < 0 ? PUCK : H - PUCK; bounce(g, 0, end, .9); }
    const c = corner(p, PUCK, H);
    if (c) bounce(g, c.nx, c.ny, .9);
  }

  function hit(g, m) {
    const p = g.puck;
    let dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
    if (d >= REACH) return;
    if (d < 1e-6) { dx = 0; dy = m.side ? 1 : -1; d = 1; }
    const nx = dx / d, ny = dy / d;
    p.x = m.x + nx * REACH; p.y = m.y + ny * REACH;
    // 손의 실제 움직임과 조금 부드럽게 만든 움직임 중 퍽 쪽으로 더 센 것
    const a = m.vx * nx + m.vy * ny, b = m.sx * nx + m.sy * ny, push = clamp(Math.max(a, b), -HIT, HIT);
    const rel = p.vx * nx + p.vy * ny - push;
    if (rel < 0) {
      p.vx -= 1.85 * rel * nx; p.vy -= 1.85 * rel * ny;
      if (rel < -8) g.events.push({ type: 'hit', side: m.side, power: Math.min(1, -rel / g.limit), x: m.x + nx * MALLET, y: m.y + ny * MALLET });
    }
    g.idle = 0; g.touches++;
  }

  function substep(g) {
    const p = g.puck, H = g.H;
    for (const m of g.mallets) {
      m.x += m.vx * STEP; m.y += m.vy * STEP;
      keepMallet(m, H);
      m.sx += (m.vx - m.sx) * .12; m.sy += (m.vy - m.sy) * .12;
    }
    if (g.phase !== 'play') return;
    p.x += p.vx * STEP; p.y += p.vy * STEP;
    const slow = Math.exp(-.28 * STEP);
    p.vx *= slow; p.vy *= slow;
    // 아무도 안 건드려 거의 멈춘 퍽은 바람에 밀리듯 그쪽 가운데로 천천히 흘러감 (구석에 박혀 경기가 멈추지 않게)
    g.idle += STEP;
    if (g.idle > 2 && Math.hypot(p.vx, p.vy) < 14) {
      const dx = 50 - p.x, dy = (p.y < H / 2 ? H * .34 : H * .66) - p.y, d = Math.hypot(dx, dy);
      if (d > 3) { p.vx += dx / d * 22 * STEP; p.vy += dy / d * 22 * STEP; }
    }
    for (const m of g.mallets) hit(g, m);
    walls(g);
    // 말렛과 벽 사이에 퍽이 끼면 퍽이 뚫고 나가는 대신 말렛이 밀려남
    for (const m of g.mallets) {
      const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy);
      if (d < REACH - .01 && d > 0) { m.x = p.x + dx / d * REACH; m.y = p.y + dy / d * REACH; keepMallet(m, H); }
    }
    const v = Math.hypot(p.vx, p.vy);
    if (v > g.limit) { p.vx *= g.limit / v; p.vy *= g.limit / v; }
    if (p.y < -PUCK || p.y > H + PUCK) {
      if (g.follow) { p.vx = p.vy = 0; return; } // 온라인: 퍽을 상대가 맡고 있으면 골도 상대가 정함
      const by = p.y < 0 ? 0 : 1;
      g.score[by]++; g.phase = 'goal'; p.vx = p.vy = 0;
      if (g.score[by] >= g.target) { g.phase = 'over'; g.winner = by; }
      g.events.push({ type: 'goal', side: by, x: p.x, y: by ? H : 0 });
    }
  }

  // 말렛에 맞지 않는다고 보고 퍽만 t초 앞으로 보냄 (온라인에서 소식이 오는 데 걸린 만큼 앞질러 그릴 때)
  function glide(g, t) {
    const p = g.puck, events = g.events, slow = Math.exp(-.28 * STEP);
    g.events = [];
    for (let i = Math.round(t / STEP); i > 0 && p.y > -PUCK && p.y < g.H + PUCK; i--) { p.x += p.vx * STEP; p.y += p.vy * STEP; p.vx *= slow; p.vy *= slow; walls(g); }
    g.events = events;
  }

  // ---- 컴퓨터 상대. 위쪽(1번) 기준으로 생각하고, 아래쪽을 맡으면 위아래를 뒤집음 ----
  const fold = x => { const a = PUCK, w = W - 2 * PUCK; let t = ((x - a) % (2 * w) + 2 * w) % (2 * w); return a + (t > w ? 2 * w - t : t); }; // 옆벽에 튕긴 뒤의 자리

  function think(g, side) {
    const L = LEVELS[g.ai[side]], b = g.brain[side], H = g.H, me = g.mallets[side];
    const flip = y => side ? y : H - y, m = { x: me.x, y: flip(me.y) };
    const past = g.seen.find(s => s.t >= g.time - L.late) || g.puck, dt = past === g.puck ? 0 : g.time - past.t; // 조금 전에 본 퍽
    const p = { x: fold(past.x + past.vx * dt), vx: past.vx, vy: side ? past.vy : -past.vy };
    p.y = clamp(flip(past.y) + p.vy * dt, PUCK, H - PUCK);
    if (b.touch !== past.n) { // 퍽의 방향이 바뀔 때마다 오차를 새로 뽑음
      b.touch = past.n;
      b.read = g.random() < L.read;
      b.miss = (g.random() + g.random() - 1) * L.miss;
      const spread = (g.random() + g.random() - 1) * L.aim, r = g.random();
      // 벽을 튕겨 치기 = 벽 너머에 비친 골문을 노리기
      b.aimX = r < L.bank / 2 ? 2 * PUCK - 50 + spread : r < L.bank ? 2 * (W - PUCK) - 50 + spread : 50 + spread;
    }
    const ahead = t => b.read ? fold(p.x + p.vx * t) : clamp(p.x + p.vx * t, PUCK, W - PUCK); // t초 뒤 퍽의 가로 자리
    const go = (x, y, v) => { b.x = x; b.y = flip(y); b.v = v; };
    const home = Math.min(24, H * .14), mine = H / 2 + PUCK - 1;
    if (g.phase !== 'play') return go(50, home, L.speed * .6);

    if (p.y > mine) { // 퍽이 저쪽에 있음: 골문 앞을 지키며 따라다니기
      if (p.vy < -25) return go(clamp(ahead((p.y - home) / -p.vy), 50 - GOAL - 4, 50 + GOAL + 4) + b.miss, home, L.speed);
      return go(50 + (p.x - 50) * .32, home, L.speed * .6);
    }
    if (p.y < m.y + 1) { // 퍽이 내 뒤로 빠짐: 자책골이 안 되게 돌아서 골문 앞으로
      if (p.y < MALLET + 3 && p.vy < 15) { // 뒷벽에 붙음: 골문 쪽에서 바깥으로 쳐 냄
        const s = p.x >= 50 ? 1 : -1;
        if ((p.x - m.x) * s > REACH * .6) return go(p.x + s * 6, p.y, L.hit * .8);
        return go(p.x - s * (REACH + 4), Math.abs(m.x - p.x) < REACH ? p.y + REACH + 2 : MALLET, L.speed);
      }
      const s = m.x >= p.x ? 1 : -1, room = p.x + s * (REACH + 2), x = room < MALLET || room > W - MALLET ? p.x - s * (REACH + 2) : room;
      const away = Math.abs(m.x - p.x) < REACH + 2 ? x : m.x;
      return go(away, p.vy > 15 ? m.y : Math.max(MALLET, p.y - REACH - 2), L.speed); // 뒷벽에 튕겨 나오는 퍽이면 비켜서 지나가게 둠
    }
    const fast = Math.hypot(p.vx, p.vy);
    if (p.vy < -L.speed * .55 || fast > L.speed * 1.5) { // 빠르게 오는 퍽: 길목을 막기
      const y = Math.min(home, Math.max(MALLET, p.y - REACH)), t = p.vy < -5 ? (p.y - y) / -p.vy : 0;
      return go(clamp(ahead(t) + b.miss, 50 - GOAL - 6, 50 + GOAL + 6), y, L.speed);
    }
    // 칠 수 있는 퍽: 노리는 곳의 반대편으로 가서 밀어 치기
    const lead = Math.min(.35, Math.hypot(p.x - m.x, p.y - m.y) / L.hit), q = { x: fold(p.x + p.vx * lead), y: clamp(p.y + p.vy * lead, PUCK, H / 2 + PUCK) };
    const ax = b.aimX - q.x, ay = H - q.y, al = Math.hypot(ax, ay), ux = ax / al, uy = ay / al;
    const mx = q.x - m.x, my = q.y - m.y, ml = Math.hypot(mx, my) || 1;
    if ((mx * ux + my * uy) / ml > (ml < REACH + 3 ? .9 : .97)) return go(q.x + ux * 6 + b.miss * .15, q.y + uy * 6, L.hit);
    go(clamp(q.x - ux * (REACH + 5), MALLET, W - MALLET), Math.max(MALLET, q.y - uy * (REACH + 5)), L.speed);
  }

  function drive(g, side, dt) { // 생각한 자리로 사람 손처럼 속도를 붙여 움직임
    const m = g.mallets[side], b = g.brain[side];
    if (g.time >= b.next) { think(g, side); b.next = g.time + 1 / 60; }
    const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy), v = Math.min(b.v, d * 14), k = Math.min(1, dt * 22);
    m.vx += ((d ? dx / d * v : 0) - m.vx) * k; m.vy += ((d ? dy / d * v : 0) - m.vy) * k;
  }

  // 화면 한 장마다 부름. 사람 말렛은 aim() 으로 정한 자리까지 이번 장 안에 도착하도록 고르게 움직임
  function advance(g, dt) {
    g.events.length = 0;
    g.acc += Math.min(dt, .05);
    const n = Math.floor(g.acc / STEP + 1e-6);
    if (!n) return g.events;
    g.acc -= n * STEP;
    for (const m of g.mallets) if (!g.ai[m.side]) {
      m.vx = (m.tx - m.x) / (n * STEP); m.vy = (m.ty - m.y) / (n * STEP);
      const v = Math.hypot(m.vx, m.vy);
      if (v > HAND) { m.vx *= HAND / v; m.vy *= HAND / v; }
    }
    for (let i = 0; i < n; i++) {
      g.time += STEP;
      const p = g.puck, last = g.seen[g.seen.length - 1];
      if (!last || g.time - last.t >= 1 / 60) { g.seen.push({ t: g.time, x: p.x, y: p.y, vx: p.vx, vy: p.vy, n: g.touches }); if (g.seen.length > 24) g.seen.shift(); }
      for (const s of [0, 1]) if (g.ai[s]) drive(g, s, STEP);
      substep(g);
    }
    return g.events;
  }

  function aim(g, side, x, y) { // 사람 손이 가리키는 자리
    const m = { side, x, y };
    keepMallet(m, g.H);
    g.mallets[side].tx = m.x; g.mallets[side].ty = m.y;
  }

  const api = { W, PUCK, MALLET, GOAL, CORNER, LEVELS, DUEL_PUCK, create, serve, advance, aim, glide };
  if (typeof module !== 'undefined') module.exports = api; else root.AirHockey = api;
})(typeof self !== 'undefined' ? self : this);
