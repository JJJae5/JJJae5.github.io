// 온라인 대국의 화면과 진행: 친구 초대, 자리 앉기, 무르기·한 판 더 부탁, 기권, 시간 제한, 전적.
// 오목·체스·장기·에어하키가 같이 씀. 게임마다 다른 것(판 그리기, 이긴 쪽 가리기 등)은 Match(o) 의 o 로 받음. 방 자체는 online.js
//
// 방의 상태 s: h 방을 만든 사람, g 초대받은 사람, first 이번 판에 먼저 두는 자리, moves 지금까지 둔 수, end 기권·시간 초과 등으로 끝남, ask 상대에게 한 부탁
// 판은 늘 moves 에서 다시 그림. 내가 둔 수도 방에 먼저 적고, 적힌 것을 보고 판에 놓음
window.Match = (() => {
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
  };
  const ROOM = /^[a-z2-7]{16}$/;
  // 이 기기의 번호와 이름은 모든 게임이 같이 씀 (오목에서 먼저 만들어 이름이 gomoku- 로 시작함)
  let pid = store.get('gomoku-pid');
  if (!pid) { pid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); store.set('gomoku-pid', pid); }
  const other = k => k === 'h' ? 'g' : 'h';
  const soon = p => Promise.race([p.catch(() => {}), new Promise(ok => setTimeout(ok, 3000))]);  // 인터넷이 끊겨 있어도 오래 붙잡지 않음

  // o 에 넣는 것
  //   view 게임 이름(#뒤), p 화면 요소 id 의 앞글자, title '오목', verb '두'|'하', link 초대 링크 폴더
  //   options [{ key: first|rule|limit, title, items: [[값, 이름]], hint(값) }], pick() 처음 골라 둘 값들
  //   fits(rule) 이 게임의 방인지, about(s) 룰 설명 낱말들, side(1|2) 먼저·나중 두는 쪽 이름, dot(1|2) 표시 모양, swap 한 판 더 할 때 설명
  //   sep 수와 수 사이 글자, split(moves) 수 나누기
  //   enter() exit() 화면 바꾸기, rules(s, 내 쪽) 룰 적용, clear() 빈 판, play(수들, 방금 둔 것인지), stop() 여기서 끝냄
  //   refresh() 차례 표시, startClock(), tick(남은 ms), say(글, 모양), over() 끝났는지, winner() 1|2|0(무승부), why() 이긴 까닭, drawn() 무승부 까닭, alert() '체크! ' 같은 말
  //   card(net) 게임만의 카드, changed(s) 상태가 바뀔 때마다
  return function Match(o) {
    const $ = id => document.getElementById(id), view$ = $('view-' + o.view), box = $(o.p + 'net'), foot = $(o.p + 'foot');
    const btns = $(o.p + 'btns'), invite = $(o.p + 'invite'), panel = $(o.p + 'panel'), setBtn = $(o.p + 'setbtn'), undoBtn = $(o.p + 'undo'), mainBtn = $(o.p + 'restart');
    const roomKey = o.view + '-room', ready = !!(window.Online && Online.ready);
    const invited = location.hash === '#' + o.view ? new URLSearchParams(location.search).get('r') : null;  // 초대 링크로 들어옴
    const chosen = {};
    let net = null, timer = null, cardYes = null, cardNo = null;

    box.innerHTML = `
      <div class="gvs" data-n="vs" hidden>
        <div><b><span class="turn-dot" data-n="medot"></span><span data-n="mename"></span></b><small data-n="mesay"></small></div>
        <strong data-n="score" aria-label="전적">0 : 0</strong>
        <div><b><span class="turn-dot" data-n="foedot"></span><span data-n="foename"></span></b><small data-n="foesay"></small></div>
      </div>
      <form class="gcard" data-n="card" hidden>
        <h2 data-n="title"></h2>
        <p class="hint" data-n="hint"></p>
        <div data-n="namebox"><h3><label for="${o.p}name">내 이름 (상대에게 보여요)</label></h3><input id="${o.p}name" data-n="name" maxlength="10" autocomplete="off" placeholder="예: 홍길동"></div>
        ${o.options.map(f => `<div data-new><h3>${f.title}</h3><div class="seg" role="group" aria-label="${f.title}">${f.items.map(([v, t]) => `<button type="button" data-key="${f.key}" data-v="${v}">${t}</button>`).join('')}</div>${f.hint ? `<p class="hint" data-hint="${f.key}" style="margin-top:6px"></p>` : ''}</div>`).join('')}
        <div class="gacts"><button class="restart" data-n="yes" type="submit"></button><button class="ghost" data-n="no" type="button"></button></div>
      </form>`;
    foot.innerHTML = '<span data-n="info"></span><button type="button" class="linkbtn" data-n="leave">방 나가기</button>';
    const n = {};
    for (const e of [...box.querySelectorAll('[data-n]'), ...foot.querySelectorAll('[data-n]')]) n[e.dataset.n] = e;

    // ---- 지금 상황 ----
    const movesOf = s => s.moves ? o.split(s.moves) : [];
    const turn = () => 1 + net.mv.length % 2;
    const seatOf = side => side === 1 ? net.s.first : other(net.s.first);
    const sideOf = seat => net.s.first === seat ? 1 : 2;
    const nick = seat => (net.s[seat] && net.s[seat].name) || (seat === 'h' ? '방장' : '손님');
    const nim = seat => nick(seat).replace(/님$/, '') + '님';  // '손님님'이 되지 않게
    const playing = () => !!(net && net.s && net.s.g && !net.s.left);
    const mine = () => !!(playing() && net.up && net.seat && !o.over() && turn() === sideOf(net.seat));
    const who = () => !playing() ? '대기 중' : !net.seat ? `${o.side(turn())} 차례` : turn() === sideOf(net.seat) ? '내 차례' : '상대 차례';
    // 내가 둔 수가 하나라도 있어야 무를 수 있음
    const canUndo = () => !!(undoBtn && playing() && net.up && net.seat && !o.over() && !net.s.ask && net.mv.length >= sideOf(net.seat));
    const winner = () => {  // 끝난 판의 승자: 'h' | 'g' | 'd'(무승부)
      if (net.s.end) return net.s.end.w;
      const w = o.winner();
      return w ? seatOf(w) : 'd';
    };

    // ---- 들어가고 나오기 ----
    function enter() {  // 화면을 온라인 대국용으로 바꿈
      net = { id: null, room: null, seat: null, s: null, here: { h: false, g: false }, up: false, no: 0, mv: [], note: '' };
      if (panel) { panel.hidden = true; if (setBtn) setBtn.setAttribute('aria-expanded', false); }
      if (btns) btns.hidden = true;
      box.hidden = false;
      o.enter(); o.clear(); view(); o.refresh();
    }
    function exit() {  // 컴퓨터와 두던 화면으로
      clearInterval(timer);
      if (net.room) net.room.close();
      net = null; store.set(roomKey, '');
      if (onInvite()) { document.documentElement.classList.remove('invited'); history.replaceState(null, '', location.pathname + '#' + o.view); }
      for (const b of [mainBtn, n.leave]) if (b) { clearTimeout(+b.dataset.armed); delete b.dataset.armed; }
      n.leave.textContent = '방 나가기';
      if (undoBtn) undoBtn.hidden = false;
      if (mainBtn) { mainBtn.textContent = '새 판'; mainBtn.hidden = mainBtn.disabled = false; }
      if (btns) btns.hidden = false;
      box.hidden = foot.hidden = true;
      o.exit();
    }
    async function open(id) {
      const me = net; me.id = id;
      try {
        const room = await Online.open(id, {
          state: s => { if (net === me) state(s); },
          here: h => { if (net === me) { net.here = h; view(); } },
          link: up => { if (net === me) { net.up = up; view(); o.refresh(); } },
          error: () => { if (net === me) fail(); },
        });
        if (net !== me) { room.close(); return; }
        me.room = room; if (me.s) state(me.s); else { view(); o.refresh(); }
      } catch (_) { if (net === me) fail(); }
    }
    function fail() { net.fail = true; view(); }
    // 이 기기가 앉아 있는 자리를 찾아 접속 표시를 켬
    function sit() {
      const s = net.s; if (!s || !net.room) return;
      net.seat = s.h.id === pid ? 'h' : s.g && s.g.id === pid ? 'g' : null;
      net.room.sit(net.seat);
      if (net.seat) store.set(roomKey, net.id);
    }
    function state(s) {
      if (s && !o.fits(s.rule)) s = null;  // 다른 게임의 방
      const was = net.s, seat = net.seat;
      net.s = s; net.gone = !s;
      if (!s) { clearInterval(timer); store.set(roomKey, ''); net.mv = []; o.clear(); view(); o.refresh(); if (o.changed) o.changed(null); return; }
      sit();
      o.rules(s, net.seat ? sideOf(net.seat) : 1);
      const mv = movesOf(s);
      const redraw = s.no !== net.no || net.mv.some((v, k) => mv[k] !== v);
      if (redraw) { net.mv = []; o.clear(); }
      if (!was || was.moves !== s.moves || was.no !== s.no || was.t !== s.t) net.note = '';
      if (was && seat && was.ask && was.ask.by === seat && !s.ask && was.moves === s.moves && was.no === s.no && !s.end) net.note = '상대가 이번에는 어렵대요.';
      net.no = s.no;
      const added = mv.slice(net.mv.length);
      net.mv = mv;
      if (added.length) o.play(added, !redraw);  // 방금 둔 수만 소리를 냄. 두던 판을 다시 그릴 때는 조용히
      if (s.end && !o.over()) o.stop();
      o.refresh(); o.startClock(); view();
      // 끝난 판은 한 번만 적음. 이미 끝나 있던 방을 다시 열었을 때는 적지 않음
      if (o.over() && net.logged !== s.no) {
        net.logged = s.no;
        const w = winner();
        if (was && net.seat && mv.length && o.view !== 'hockey') { const r = w === 'd' ? 'd' : w === net.seat ? 'w' : 'l'; BoardLog.add(o.view, r); if (o.ended) o.ended(r); }
      }
      if (o.changed) o.changed(s);
    }

    // ---- 바꾸기 ----
    const change = fn => { const me = net; return net.room.change(fn).catch(() => { if (net === me) { net.note = '전하지 못했어요. 다시 눌러 주세요.'; view(); } return false; }); };
    // 내가 보고 있던 상황(몇 번째 판, 몇 수) 그대로일 때만 바꿈
    const changeNow = fn => { const no = net.s.no, mv = net.s.moves || ''; return change(s => s.no === no && (s.moves || '') === mv ? fn(s) : undefined); };
    function move(m) {
      if (!mine()) return;
      changeNow(s => { if (s.end) return; s.moves = s.moves ? s.moves + o.sep + m : m; s.t = Online.NOW; delete s.ask; return s; });
    }
    function ask(k) {
      if (!net.seat) return;
      const by = net.seat, w = o.over() ? winner() : '';
      if (k === 'undo' ? !canUndo() : !o.over()) return;
      changeNow(s => { if (s.ask) return s.ask.by !== by && s.ask.k === k && k === 'new' ? next(s, w) : undefined; s.ask = { k, by }; return s; });
    }
    function next(s, w) {  // w 는 방금 끝난 판의 승자
      s.score = s.score || { h: 0, g: 0, d: 0 }; s.score[w]++;
      s.no++; s.first = other(s.first); s.t = Online.NOW;
      delete s.moves; delete s.end; delete s.ask;
      return s;
    }
    function answer(yes) {
      const a = net.s.ask; if (!a || a.by === net.seat) return;
      const w = o.over() ? winner() : '';
      changeNow(s => {
        if (!s.ask || s.ask.k !== a.k || s.ask.by !== a.by) return;
        if (!yes) { delete s.ask; return s; }
        if (a.k === 'new') return w ? next(s, w) : undefined;
        if (s.end) return;
        const mv = movesOf(s), last = (mv.length - 1) % 2 === 0 ? s.first : other(s.first);
        s.moves = mv.slice(0, last === a.by ? -1 : -2).join(o.sep);  // 부탁한 사람이 마지막에 둔 수까지 되돌림
        s.t = Online.NOW; delete s.ask; return s;
      });
    }
    // 규칙 밖에서 판을 끝냄 (기권, 시간 초과, 에어하키 점수). now 가 참이면 그 뒤로 수가 오가지 않았을 때만
    function end(w, why, now) {
      const no = net.s.no, mv = net.s.moves;
      return change(s => { if (s.end || s.no !== no || now && s.moves !== mv) return; s.end = { w, why }; delete s.ask; return s; });
    }
    // '한 번 더 눌러야' 되는 버튼
    function armed(btn, text, back, go) {
      if (btn.dataset.armed) { clearTimeout(+btn.dataset.armed); delete btn.dataset.armed; btn.textContent = back; go(); return; }
      btn.textContent = text;
      btn.dataset.armed = setTimeout(() => { delete btn.dataset.armed; btn.textContent = back; if (net) view(); }, 3000);
    }
    function main() {  // 대국 중에는 기권, 끝나면 한 판 더
      if (!net.seat || !playing()) return;
      if (o.over()) { ask('new'); return; }
      armed(mainBtn, '정말 기권?', '기권', () => { if (!o.over()) end(other(net.seat), 'resign'); });
    }
    function clock() {
      clearInterval(timer);
      const s = net.s, limit = (s && s.limit || 0) * 1000;
      o.tick(limit);
      if (!limit || o.over() || !net.mv.length || !playing() || !net.room) return;
      const until = s.t + limit, loser = seatOf(turn());
      const tick = () => {
        if (!net || !net.room) return clearInterval(timer);
        const left = Math.min(limit, until - net.room.now()); o.tick(left);
        // 시간을 넘긴 쪽이 스스로 알리고, 창을 닫아 버렸으면 상대 쪽에서 3초 뒤에 알림
        if (!net.seat || !net.up || left > (net.seat === loser ? 0 : -3000)) return;
        clearInterval(timer); end(other(loser), 'time', true);
      };
      timer = setInterval(tick, 100); tick();
    }

    // ---- 초대 ----
    const url = () => new URL(`${o.link}/?r=${net.id}`, document.baseURI).href;
    async function share() {
      const link = url();
      if (navigator.share) {
        try { await navigator.share({ title: `${o.title} 한 판`, text: `${nim('h')}이 ${o.title} 한 판 ${o.verb}재요. 누르면 바로 ${o.verb === '두' ? '둘' : '할'} 수 있어요.`, url: link }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
      copy();
    }
    async function copy() {
      try { await navigator.clipboard.writeText(url()); net.copied = '링크를 복사했어요. 대화창에 붙여 넣으세요.'; }
      catch (_) { net.copied = '아래 링크를 길게 눌러 복사하세요: ' + url(); }
      if (net) view();
    }
    function saveName() { const v = n.name.value.trim().slice(0, 10); store.set('gomoku-name', v); return v; }
    async function create() {
      const me = net, name = saveName(); me.busy = true; view();
      try {
        const f = chosen.first || 'r', first = f === 'r' ? (Math.random() < .5 ? 'h' : 'g') : f;
        const id = await Promise.race([Online.create({ no: 1, first, rule: chosen.rule || o.rule, limit: +(chosen.limit || 0), h: { id: pid, name } }), new Promise((_, no) => setTimeout(no, 12000))]);
        if (net !== me) return;
        me.busy = false; store.set(roomKey, id); open(id);
      } catch (_) { if (net === me) { me.busy = false; fail(); } }
    }
    function join(seat) {  // 빈 자리에 앉거나, 다른 창에서 두던 내 자리를 이어받음
      const name = saveName(), old = net.s[seat] && net.s[seat].id;
      change(s => {
        if ((s[seat] && s[seat].id) !== old) return;
        s[seat] = { id: pid, name: name || (s[seat] && s[seat].name) || '' };
        if (!old) s.t = Online.NOW;
        return s;
      }).then(ok => {
        if (!net) return;
        if (!ok) { net.note = '먼저 들어온 사람이 있어요.'; view(); } else if (o.joined) o.joined();
      });
    }
    async function leave() {
      const { room, seat, s } = net;
      if (o.leaving) o.leaving();
      if (room && seat && s) {
        if (!s.g || s.left === other(seat)) await soon(room.destroy());  // 남은 사람이 없으면 방을 지움
        else await soon(change(x => { x.left = seat; delete x.ask; return x; }));
      }
      if (net) exit();
    }

    // ---- 화면 ----
    // 지금 상황에 맞는 문구와 버튼. 카드: [제목, 설명, 버튼1, 할 일1, 버튼2, 할 일2, 이름 칸?, 새 방 설정?]
    function pickCard() {
      const s = net.s, v = o.verb, back = [`컴퓨터와 ${v}기`, exit];
      if (net.fail) return ['연결하지 못했어요', '인터넷이 되는지 확인하고 다시 눌러 주세요.', '다시 연결', () => { const id = net.id; if (net.room) net.room.close(); enter(); if (id) open(id); }, ...back];
      if (!net.id) return [`친구를 불러 같이 ${v}기`, '방을 만들면 초대 링크가 나와요. 친구는 링크만 누르면 돼요.', net.busy ? '만드는 중…' : '방 만들기', create, '취소', exit, true, true];
      if (net.gone) return ['끝났거나 사라진 방이에요', '새로 방을 만들어 초대할 수 있어요.', '새 방 만들기', () => { net.room.close(); enter(); }, ...back];
      if (!s) return ['방을 여는 중이에요…', '', null, null, ...back];
      if (net.seat && s.left === net.seat) return ['나갔던 방이에요', o.count === false ? '다시 들어가면 이어서 할 수 있어요.' : '두던 판이 그대로 남아 있어요.', `이어서 ${v}기`, () => change(x => { delete x.left; return x; }), ...back];
      if (net.seat && s.left) return [`${nim(s.left)}이 방을 나갔어요`, net.copied || `같은 링크로 다시 들어오면 이어서 ${v === '두' ? '둘' : '할'} 수 있어요.`, '링크 다시 보내기', share, '방 닫기', leave];
      if (net.seat && !s.g) return ['친구를 기다리고 있어요', net.copied || '링크를 보내 두고 다른 일을 해도 돼요. 이 방은 남아 있어요.', '초대 링크 보내기', share, '링크 복사', copy];
      if (net.seat && s.ask && s.ask.by !== net.seat) return s.ask.k === 'undo'
        ? [`${nim(s.ask.by)}이 한 수 무르고 싶대요`, '', '좋아요', () => answer(true), '안 돼요', () => answer(false)]
        : [`${nim(s.ask.by)}이 한 판 더 ${v}재요`, o.swap, '좋아요', () => answer(true), '다음에요', () => answer(false)];
      if (net.seat) return o.card ? o.card(net) : null;
      if (!s.g) return [`${nim('h')}이 ${o.title} 한 판 ${v}재요`, o.about(s, sideOf('g')).join(' · '), `같이 ${v}기`, () => join('g'), null, null, true];
      // 두 자리가 다 찼을 때: 카톡 안에서 열었다가 사파리로 옮긴 경우처럼, 자리 주인이 지금 없으면 이어받을 수 있게 함
      const free = ['g', 'h'].filter(k => !net.here[k]);
      return [`두 사람이 ${v}고 있는 방이에요`, free.length ? `여기서 ${v}던 분이면 이름을 눌러 이어서 ${v}세요.` : o.count === false ? '지금은 들어갈 수 없어요.' : '지금은 구경만 할 수 있어요.',
        ...free.flatMap(k => [`${nick(k)} 자리에 앉기`, () => join(k)])];
    }
    function view() {
      const s = net.s, c = pickCard();
      n.card.hidden = !c;
      if (c) {
        const [title, hint, yes, onYes, no, onNo, nameBox, fresh] = c;
        if (n.title.textContent !== title) n.title.textContent = title;
        n.hint.textContent = hint || ''; n.hint.hidden = !hint;
        n.yes.textContent = yes || ''; n.yes.hidden = !yes; n.yes.disabled = !!net.busy; cardYes = onYes;
        n.no.textContent = no || ''; n.no.hidden = !no; cardNo = onNo;
        n.namebox.hidden = !nameBox;
        box.querySelectorAll('[data-new]').forEach(e => { e.hidden = !fresh; });
      }
      const seated = !!(s && s.g), over = !!s && o.over();
      n.vs.hidden = !seated; foot.hidden = !(s && (net.seat || !onInvite()));
      const main$ = !!(net.seat && seated && !s.left);
      if (undoBtn) undoBtn.hidden = !main$ || over;
      if (mainBtn) {
        mainBtn.hidden = !main$;
        if (!mainBtn.dataset.armed) mainBtn.textContent = over ? (s && s.ask && s.ask.by === net.seat ? '기다리는 중' : '한 판 더') : '기권';
        mainBtn.disabled = !!(over && s && s.ask) || !net.up;
      }
      if (s) n.info.textContent = [...o.about(s), s.no > 1 ? `${s.no}번째 판` : ''].filter(Boolean).join(' · ');
      if (seated) {
        const a = net.seat || 'h', b = other(a), w = over ? winner() : '', sc = s.score || {};
        for (const [k, id] of [[a, 'me'], [b, 'foe']]) {
          n[id + 'name'].textContent = nick(k);
          n[id + 'dot'].className = 'turn-dot ' + o.dot(sideOf(k), id === 'me');
          const me = k === net.seat, on = me ? net.up : net.here[k];
          n[id + 'say'].textContent = me ? (on ? '나' : '연결 끊김') : on ? '접속 중' : '자리 비움';
          n[id + 'say'].className = on && !me ? 'on' : '';
        }
        n.score.textContent = `${(sc[a] || 0) + (w === a)} : ${(sc[b] || 0) + (w === b)}`;
      }
      say();
    }
    function say() {
      const s = net.s;
      if (!s || net.fail || !s.g || (net.seat && s.left && !o.over())) return o.say('');
      if (o.over()) {
        const w = winner(), why = s.end ? ({ time: '시간 초과로 ', resign: '기권으로 ' }[s.end.why] || '') : o.why ? o.why() : '';
        if (w === 'd') return o.say(net.note || o.drawn());
        if (!net.seat) return o.say(`${why}${nim(w)}이 이겼어요.`, 'win');
        return o.say(net.note || (w === net.seat ? `${why}이겼어요!` : `${why}${nim(w)}이 이겼어요.`), w === net.seat ? 'win' : 'lose');
      }
      if (!net.up) return o.say('연결이 끊겨서 다시 잇고 있어요…', 'lose');
      if (s.ask && s.ask.by === net.seat) return o.say('무르기를 부탁했어요. 답을 기다리는 중이에요.');
      if (net.note) return o.say(net.note);
      if (o.count === false) return o.say('');
      const seat = seatOf(turn()), up = o.alert ? o.alert() : '';
      if (!net.seat) return o.say(`${up}${nim(seat)} 차례예요.`);
      o.say(up + (seat === net.seat ? (net.mv.length ? '내 차례예요.' : `내가 ${o.side(1)}${o.side(1) === '초' ? '예요' : '이에요'}. 먼저 두세요.`)
        : net.here[seat] ? `${nim(seat)}이 두기를 기다리고 있어요.` : `${nim(seat)} 차례예요. 자리를 비웠지만 돌아오면 이어서 둘 수 있어요.`));
    }

    // ---- 버튼 ----
    const pick = (key, v) => {
      chosen[key] = String(v);
      box.querySelectorAll(`[data-key="${key}"]`).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === chosen[key]));
      const f = o.options.find(x => x.key === key);
      if (f.hint) box.querySelector(`[data-hint="${key}"]`).textContent = f.hint(chosen[key]);
    };
    if (ready) {
      invite.hidden = false;
      if ($(o.p + 'invrule')) $(o.p + 'invrule').hidden = false;
      const first = o.pick(); o.options.forEach(f => pick(f.key, first[f.key]));
      invite.addEventListener('click', () => { const now = o.pick(); if ('rule' in now) pick('rule', now.rule); n.name.value = store.get('gomoku-name') || ''; enter(); });
      n.name.value = store.get('gomoku-name') || '';
      n.card.addEventListener('submit', e => { e.preventDefault(); if (cardYes && !net.busy) cardYes(); });
      n.no.addEventListener('click', () => { if (cardNo) cardNo(); });
      n.leave.addEventListener('click', () => { if (playing() && !o.over()) armed(n.leave, '한 번 더 누르면 나가요', '방 나가기', leave); else leave(); });
      box.querySelectorAll('[data-key]').forEach(x => x.addEventListener('click', () => pick(x.dataset.key, x.dataset.v)));
      if (invited) { document.documentElement.classList.add('invited'); document.title = `${o.title} 한 판`; }
    }
    function onInvite() { return !!invited && document.documentElement.classList.contains('invited'); }
    // 초대 링크로 왔거나 두던 방이 있으면 바로 그 방을 엶. 이 게임이 화면에 보일 때만
    function resume() {
      if (!ready || net || view$.hidden) return;
      const id = onInvite() ? invited : store.get(roomKey);
      if (id && ROOM.test(id)) { enter(); open(id); }
    }
    addEventListener('hashchange', () => setTimeout(resume));  // 화면을 바꾸는 쪽이 먼저 끝난 다음에

    return {
      get on() { return !!net; }, get net() { return net; },
      mine, who, canUndo, move, clock, resume, view, say, main, nim, end, playing,
      undo: () => ask('undo'), again: () => ask('new'),
    };
  };
})();
