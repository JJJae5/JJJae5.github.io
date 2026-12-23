// 온라인 대국의 '방': 두 사람의 화면이 Firebase Realtime Database 의 같은 자리(rooms/방번호)를 함께 봄.
// 방번호를 아는 사람(링크를 받은 사람)만 열 수 있음. 규칙은 games/firebase/rules.json (Firebase 콘솔에 붙여 넣은 것과 같은 내용).
//   s  = 대국 상태. 바꿀 때는 항상 transaction 으로 '내가 본 그대로일 때만' 바꿔서 두 사람이 동시에 눌러도 꼬이지 않음
//   on = 지금 접속 중인 사람. 연결이 끊기면 Firebase 서버가 알아서 지움
//   rtc, live = 에어하키처럼 쉬지 않고 주고받는 게임용 (live.js)
window.Online = (() => {
  // Firebase 콘솔 > Realtime Database 에 보이는 주소. 비어 있으면 온라인 대국 버튼이 나오지 않음 (비밀 값이 아니라 공개돼도 되는 주소)
  const DB_URL = 'https://jj-games-7ac30-default-rtdb.asia-southeast1.firebasedatabase.app';
  let sdk = null;
  const load = () => sdk || (sdk = (async () => {  // 온라인 대국을 열 때만 받아 옴
    const base = new URL('firebase/', document.baseURI).href;
    const A = await import(base + 'firebase-app.js'), D = await import(base + 'firebase-database.js');
    return { D, db: D.getDatabase(A.initializeApp({ databaseURL: DB_URL })) };
  })().catch(e => { sdk = null; throw e; }));

  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');
  const NOW = { '.sv': 'timestamp' };  // 서버 시각

  async function create(state) {
    const { D, db } = await load(), id = newId();
    await D.set(D.ref(db, `rooms/${id}/s`), { ...state, at: NOW, t: NOW });
    return id;
  }

  // on: { state(값 또는 null), here({h, g}), link(연결됨?), error(e) }
  async function open(id, on) {
    const { D, db } = await load();
    const sRef = D.ref(db, `rooms/${id}/s`), onRef = D.ref(db, `rooms/${id}/on`);
    let seat = null, mark = null, up = false, closed = false, offset = 0, hiddenAt = 0;
    const arrive = () => {
      if (closed || !seat || !up || mark || document.hidden) return;
      const m = mark = D.push(D.child(onRef, seat));
      D.onDisconnect(m).remove().then(() => { if (mark === m) return D.set(m, true); }).catch(() => {});
    };
    const depart = () => {
      if (!mark) return;
      const m = mark; mark = null;
      if (up) { D.remove(m).catch(() => {}); D.onDisconnect(m).cancel().catch(() => {}); }
    };
    const offs = [
      D.onValue(sRef, v => on.state(v.val()), on.error),
      D.onValue(onRef, v => { const o = v.val() || {}; on.here({ h: !!o.h, g: !!o.g }); }, on.error),
      D.onValue(D.ref(db, '.info/serverTimeOffset'), v => { offset = v.val() || 0; }),
      D.onValue(D.ref(db, '.info/connected'), v => { up = v.val() === true; if (!up) mark = null; on.link(up); arrive(); }),
    ];
    // 폰에서 카톡 등에 다녀오면 연결이 죽은 채로 남는 일이 있어, 돌아왔을 때 새로 이음
    const seen = () => {
      if (document.hidden) { hiddenAt = Date.now(); depart(); return; }
      if (hiddenAt && Date.now() - hiddenAt > 5000) { D.goOffline(db); D.goOnline(db); } else arrive();
      hiddenAt = 0;
    };
    document.addEventListener('visibilitychange', seen);
    return {
      id, D,
      ref: path => D.ref(db, `rooms/${id}/${path}`),
      now: () => Date.now() + offset,
      sit(k) { if (seat !== k) { depart(); seat = k; } arrive(); },
      // fn 은 지금 상태를 받아 고친 상태를 돌려줌. 이미 상황이 바뀌었으면 아무것도 돌려주지 않아 취소. 바뀌었으면 true
      async change(fn) {
        for (let k = 0; ; k++) {
          try {
            const r = await D.runTransaction(sRef, cur => cur === null ? null : fn(structuredClone(cur)));
            return r.committed && r.snapshot.exists();
          } catch (e) {
            if (closed || k >= 5 || !/disconnect/i.test(e && e.message)) throw e;  // 보내는 중에 끊긴 것만 다시 시도
            await new Promise(r => setTimeout(r, 500));
          }
        }
      },
      destroy: () => D.remove(D.ref(db, `rooms/${id}`)),
      close() { closed = true; depart(); offs.forEach(f => f()); document.removeEventListener('visibilitychange', seen); },
    };
  }
  return { ready: !!DB_URL, NOW, create, open };
})();
