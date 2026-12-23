// 오목·체스·장기의 착수 소리. games/sounds/ 의 실제 녹음을 틀어 줌 (출처와 만든 방법은 games/sounds/README.md)
// 체크·승패 알림음만 녹음이 아니라 계산해서 만듦
// 쓰는 법: BoardSound.play('omok.put', 높낮이, 몇 초 뒤). 켜고 끄기는 세 게임이 함께 씀 (.sndbtn 버튼, 저장 키 board-sound)
window.BoardSound = (() => {
  // 녹음 파일들(여럿이면 돌아가며), 이어서 울리는 알림음 [언제(초), 크기, 높이(Hz), 길이(초)]
  const SOUNDS = {
    'omok.put': [['omok-1', 'omok-2', 'omok-3', 'omok-4', 'omok-5']],
    'chess.put': [['chess-put']],
    'chess.capture': [['chess-capture']],
    'chess.castle': [['chess-castle']],
    'chess.check': [['chess-put'], [[.1, .5, 988, .12], [.22, .55, 1319, .2]]],
    'chess.win': [['chess-put'], [[.15, .45, 784, .2], [.29, .45, 988, .2], [.43, .45, 1175, .2], [.57, .55, 1568, .4]]],
    'chess.lose': [['chess-put'], [[.15, .5, 784, .22], [.34, .5, 622, .25], [.53, .55, 523, .45]]],
    'chess.draw': [['chess-put'], [[.15, .5, 784, .22], [.38, .5, 784, .35]]],
    'janggi.put': [['janggi-1', 'janggi-2', 'janggi-3']],
    'janggi.capture': [['janggi-capture']],
    'janggi.check': [['janggi-check']],   // 장군: 더 세게 내려침
  };
  const VIEWS = { omok: 'view-gomoku', chess: 'view-chess', janggi: 'view-janggi' };
  const AC = window.AudioContext || window.webkitAudioContext;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
  };
  let on = (store.get('board-sound') || store.get('chess-sound')) !== 'off', ctx = null; // chess-sound: 체스에만 소리가 있던 때의 설정

  // 파일은 그 게임을 열었을 때 받아 두고, 소리로 푸는 일은 화면을 처음 누른 뒤에 함
  const raw = {}, bufs = {}, last = {};
  const filesOf = game => Object.keys(SOUNDS).filter(n => n.startsWith(game + '.')).flatMap(n => SOUNDS[n][0]);
  const fetchFile = f => raw[f] || (raw[f] = fetch(`sounds/${f}.wav`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(() => { delete raw[f]; return null; }));
  const load = f => bufs[f] || (bufs[f] = fetchFile(f)
    .then(d => d && new Promise((ok, no) => ctx.decodeAudioData(d.slice(0), ok, no)))
    .catch(() => null).then(b => { if (b) bufs[f] = b; else delete bufs[f]; return b; }));
  const shown = game => document.getElementById(VIEWS[game]).offsetWidth > 0;
  const each = fn => { if (on && AC) for (const g in VIEWS) if (shown(g)) filesOf(g).forEach(fn); };
  const fetchShown = () => each(fetchFile);

  // 브라우저는 화면을 한 번 누른 뒤에만 소리를 허용하므로, 누를 때마다 준비 상태를 확인
  function wake() {
    if (!on || !AC) return;
    try {
      ctx = ctx || new AC();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      each(load);
    } catch (_) {}
  }
  function bell(at, vol, f, len) {
    [[1, 1, len], [2, .35, len * .6], [3, .12, len * .35]].forEach(([k, a, tau]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f * k;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * a * .5, at + .002); g.gain.setTargetAtTime(0, at + .002, tau);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + tau * 7);
    });
  }
  function play(name, pitch = 1, delay = 0) {
    const game = name.split('.')[0], [files, bells = []] = SOUNDS[name];
    if (!on || !ctx || document.hidden || !shown(game)) return; // 다른 게임·탭을 보는 중이면 조용히
    let k = Math.floor(Math.random() * files.length);
    if (files.length > 1 && k === last[name]) k = (k + 1) % files.length; // 같은 녹음이 잇달아 나오지 않게
    last[name] = k;
    const asked = performance.now();
    const go = buf => {
      if (!buf || performance.now() - asked > 500) return; // 늦게 받아 왔으면 지난 소리라 버림
      try {
        const at = ctx.currentTime + delay, src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = pitch * (.98 + Math.random() * .04); // 실제처럼 둘 때마다 조금씩 다르게
        src.connect(ctx.destination); src.start(at);
        bells.forEach(([t, ...b]) => bell(at + t, ...b));
        if (ctx.state !== 'running') { // 깨어나는 중이면 깨어나자마자 남. 너무 늦으면 버림
          ctx.resume().catch(() => {});
          setTimeout(() => { if (ctx.state !== 'running') src.disconnect(); }, 500);
        }
      } catch (_) {}
    };
    const b = load(files[k]);
    if (b.then) b.then(go); else go(b);
  }

  const btns = document.querySelectorAll('.sndbtn');
  const show = () => btns.forEach(b => b.setAttribute('aria-pressed', on));
  btns.forEach(b => {
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="spk" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path class="on" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
    b.addEventListener('click', () => {
      on = !on; store.set('board-sound', on ? 'on' : 'off'); show();
      if (on) { wake(); play(b.dataset.sound); }
    });
  });
  show();
  for (const id of Object.values(VIEWS)) ['pointerup', 'click', 'keydown'].forEach(t => document.getElementById(id).addEventListener(t, wake, true));
  window.addEventListener('hashchange', () => setTimeout(fetchShown)); // 게임을 바꾼 뒤
  window.addEventListener('load', fetchShown);
  return { play };
})();
