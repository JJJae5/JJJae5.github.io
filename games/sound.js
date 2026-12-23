// 오목·체스·장기의 착수 소리. 녹음 파일 없이 '무엇이 무엇에 부딪는지'를 계산해서 만듦 (직접 만든 것, 외부 라이브러리 없음)
//   오목: 단단한 돌이 두꺼운 나무판에 '딱' / 체스: 밑에 천을 댄 묵직한 나무 기물이 '톡' / 장기: 납작한 나무 알을 속 빈 판에 '탁!'
// 쓰는 법: BoardSound.play('omok.put', 높낮이, 몇 초 뒤). 켜고 끄기는 세 게임이 함께 씀 (.sndbtn 버튼, 저장 키 board-sound)
window.BoardSound = (() => {
  // 한 번 부딪는 소리. modes: [높이(Hz), 크기, 사라지는 시간(초)], noise: [크기, 사라지는 시간, 거친 정도 0~1], soft: 소리가 차오르는 시간(초)
  // 폰 스피커는 400Hz 아래를 거의 못 내므로, 낮은 울림은 두께만 더하고 주된 소리는 그 위에 둠
  const stone = (at, vol = 1) => ({ at, vol, soft: .0002, noise: [.9, .0011, 1],
    modes: [[290, .25, .024], [680, .7, .016], [1300, .75, .012], [2150, .6, .008], [3650, .8, .006], [5400, .45, .0035]] });
  const felt = (at, vol = 1, len = 1) => ({ at, vol, soft: .0022, noise: [.7, .005, .25],
    modes: [[270, .45, .042 * len], [510, 1, .034 * len], [930, .75, .024 * len], [1480, .4, .014]] });
  const clack = (at, vol, f) => ({ at, vol, soft: .0004, noise: [.5, .0018, .7],
    modes: [[f, 1, .016], [f * 1.83, .6, .009], [f * 2.7, .35, .005]] });
  const slam = (at, vol = 1, len = 1) => ({ at, vol, soft: .0004, noise: [1.8, .004, .6],
    modes: [[250, .35, .048 * len], [520, .65, .038 * len], [990, 1, .028 * len], [1640, .95, .02 * len], [2600, .6, .011], [4100, .3, .005]] });
  const bell = (at, vol, f, len) => ({ at, vol, soft: .001, bell: true, modes: [[f, 1, len], [f * 2, .35, len * .6], [f * 3, .12, len * .35]] });

  // [크기 0~1, 부딪는 순간들]
  const RECIPES = {
    'omok.put': [.8, [stone(0), stone(.034, .16)]],                              // 돌이 놓이며 살짝 한 번 더 닿음
    'chess.put': [.85, [felt(0)]],
    'chess.capture': [.9, [clack(0, .6, 1150), felt(.085, 1, 1.2)]],              // 잡힌 기물에 부딪고, 내려놓음
    'chess.castle': [.85, [felt(0), felt(.14, .9)]],
    'chess.check': [.85, [felt(0), bell(.1, .5, 988, .12), bell(.22, .55, 1319, .2)]],
    'chess.win': [.85, [felt(0), bell(.15, .45, 784, .2), bell(.29, .45, 988, .2), bell(.43, .45, 1175, .2), bell(.57, .55, 1568, .4)]],
    'chess.lose': [.85, [felt(0), bell(.15, .5, 784, .22), bell(.34, .5, 622, .25), bell(.53, .55, 523, .45)]],
    'chess.draw': [.85, [felt(0), bell(.15, .5, 784, .22), bell(.38, .5, 784, .35)]],
    'janggi.put': [.8, [slam(0)]],
    'janggi.capture': [.88, [clack(0, .7, 1650), slam(.06)]],                     // 알끼리 부딪고, 판에 내려침
    'janggi.check': [.98, [slam(0, 1, 1.5), clack(.045, .16, 1300), clack(.075, .1, 1500)]], // 장군: 더 세게 내려쳐 옆의 알들이 달그락
  };

  // 소리 하나를 숫자 배열로 계산
  function render(name, sr) {
    const [gain, hits] = RECIPES[name];
    const dur = Math.max(...hits.map(h => h.at + Math.max(...h.modes.map(m => m[2])) * 6)) + .02;
    const d = new Float32Array(Math.ceil(dur * sr));
    for (const h of hits) {
      const s0 = Math.floor(h.at * sr), [na, nt, bright] = h.noise || [0, 1, 1];
      let low = 0;
      for (let i = 0; s0 + i < d.length; i++) {
        const t = i / sr;
        let v = 0;
        for (const [f, a, tau] of h.modes) v += a * Math.exp(-t / tau) * Math.sin(6.2832 * f * t);
        if (na && t < nt * 7) { low += bright * (Math.random() * 2 - 1 - low); v += na * low * Math.exp(-t / nt); }
        d[s0 + i] += h.vol * v * Math.min(1, t / h.soft);
      }
    }
    let peak = 0;
    for (const v of d) peak = Math.max(peak, Math.abs(v));
    const fade = Math.floor(.01 * sr);
    for (let i = 0; i < d.length; i++) d[i] *= gain / peak * Math.min(1, (d.length - 1 - i) / fade);
    return d;
  }

  const AC = window.AudioContext || window.webkitAudioContext;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} },
  };
  const VIEWS = { omok: 'view-gomoku', chess: 'view-chess', janggi: 'view-janggi' };
  const bufs = {};
  let on = (store.get('board-sound') || store.get('chess-sound')) !== 'off', ctx = null; // chess-sound: 체스에만 소리가 있던 때의 설정

  // 브라우저는 화면을 한 번 누른 뒤에만 소리를 허용하므로, 누를 때마다 준비 상태를 확인
  function wake() {
    if (!on || !AC) return;
    try {
      ctx = ctx || new AC();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch (_) {}
  }
  function play(name, pitch = 1, delay = 0) {
    if (!on || !ctx || document.hidden || !document.getElementById(VIEWS[name.split('.')[0]]).offsetWidth) return; // 다른 게임·탭을 보는 중이면 조용히
    try {
      if (!bufs[name]) {
        const d = render(name, ctx.sampleRate);
        bufs[name] = ctx.createBuffer(1, d.length, ctx.sampleRate);
        bufs[name].getChannelData(0).set(d);
      }
      const src = ctx.createBufferSource();
      src.buffer = bufs[name];
      if (!RECIPES[name][1].some(h => h.bell)) src.playbackRate.value = pitch * (.975 + Math.random() * .05); // 실제처럼 둘 때마다 조금씩 다르게
      src.connect(ctx.destination);
      src.start(ctx.currentTime + delay);
      if (ctx.state !== 'running') { // 깨어나는 중이면 깨어나자마자 남. 너무 늦으면 지난 소리라 버림
        ctx.resume().catch(() => {});
        setTimeout(() => { if (ctx.state !== 'running') src.disconnect(); }, 500);
      }
    } catch (_) {}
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
  return { play, render, names: Object.keys(RECIPES) };
})();
