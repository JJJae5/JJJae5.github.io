// 두 기기가 짧은 글을 쉬지 않고 주고받는 길 (에어하키). 되도록 두 기기를 직접 잇고(WebRTC), 그 길이 막혀 있으면 Firebase 를 거쳐 보냄
// 직접 이으려면 서로의 접속 정보를 한 번 바꿔야 해서, 그것만 방의 rtc 자리에 적음. 거쳐 보낼 때는 live 자리에 마지막 글만 덮어씀
//   늦거나 빠지는 글이 있을 수 있음. 순서와 최신인지는 받는 쪽이 가림 (hockey-net.js 의 순번)
Online.live = (room, seat, recv) => {
  const { D } = room, foe = seat === 'h' ? 'g' : 'h', me = Math.random().toString(36).slice(2, 10);
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];  // 내 바깥 주소를 알려 주는 공개 서버. 게임 내용은 지나가지 않음
  const RELAY = 45, WAIT = 1500;  // 거쳐 보낼 때의 간격(ms), 접속 정보를 모으는 시간
  let pc = null, dc = null, peer = null, offer = null, tries = 0, timer = 0, closed = false, relayAt = 0, waiting = 0, heard = 0;

  const tell = o => D.set(room.ref('rtc/' + seat), JSON.stringify({ id: me, ...o })).catch(() => {});
  function drop() { clearTimeout(timer); if (pc) { pc.onconnectionstatechange = null; pc.close(); } pc = dc = null; }
  function build() {
    drop(); heard = 0;
    const c = pc = new RTCPeerConnection({ iceServers: ICE });
    dc = c.createDataChannel('live', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    dc.onmessage = e => { if (pc !== c || closed) return; heard = performance.now(); recv(String(e.data)); };
    c.onconnectionstatechange = () => { if (pc === c && c.connectionState === 'failed') again(); };
    return c;
  }
  const gathered = c => new Promise(ok => {
    if (c.iceGatheringState === 'complete') return ok();
    c.addEventListener('icegatheringstatechange', () => { if (c.iceGatheringState === 'complete') ok(); });
    setTimeout(ok, WAIT);
  });
  // 방을 만든 쪽이 늘 먼저 말을 걸고, 실패하면 몇 번 다시 해 봄. 그동안에도 경기는 Firebase 를 거쳐 이어짐
  async function call() {
    if (closed || !peer || !window.RTCPeerConnection) return;
    tries++;
    const c = build();
    try {
      await c.setLocalDescription(await c.createOffer()); await gathered(c);
      if (pc !== c || closed) return;
      offer = Math.random().toString(36).slice(2, 10);
      tell({ to: peer, offer, sdp: c.localDescription.sdp });
      timer = setTimeout(() => { if (pc === c && c.connectionState !== 'connected') again(); }, 12000);
    } catch (_) { if (pc === c) again(); }
  }
  function again() { drop(); if (seat === 'h' && tries < 4 && !closed) timer = setTimeout(call, 1500 * tries); }
  async function pick(m) {
    const c = build();
    try {
      await c.setRemoteDescription({ type: 'offer', sdp: m.sdp });
      await c.setLocalDescription(await c.createAnswer()); await gathered(c);
      if (pc === c && !closed) tell({ to: m.id, offer: m.offer, sdp: c.localDescription.sdp });
    } catch (_) { if (pc === c) drop(); }
  }
  const offs = [
    D.onValue(room.ref('rtc/' + foe), v => {
      let m; try { m = JSON.parse(v.val()); } catch (_) {}
      if (!m || closed) return;
      if (seat === 'g') { if (m.to === me && m.sdp && m.offer !== offer && window.RTCPeerConnection) { offer = m.offer; pick(m); } return; }
      if (m.id !== peer) { peer = m.id; tries = 0; call(); return; }
      if (m.sdp && m.offer === offer && pc && pc.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {});
    }, () => {}),
  ];
  let stale = true;  // 처음 읽히는 글은 지난 경기의 것일 수 있어 버림
  offs.push(D.onValue(room.ref('live/' + foe), v => { const t = v.val(); if (stale) { stale = false; return; } if (typeof t === 'string' && !closed) recv(t); }, () => {}));
  tell({});

  return {
    get direct() { return !!dc && dc.readyState === 'open' && performance.now() - heard < 700; },
    send(text, must) {  // must: 멈춤처럼 꼭 전해야 하는 글
      if (closed) return;
      const now = performance.now();
      if (dc && dc.readyState === 'open' && dc.bufferedAmount < 4000) { try { dc.send(text); } catch (_) {} }
      // 직접 이은 길로 소식이 잘 오고 있으면 Firebase 는 쓰지 않음
      if (!must && (this.direct || now - relayAt < RELAY || waiting > 8)) return;
      relayAt = now; waiting++;
      D.set(room.ref('live/' + seat), text).catch(() => {}).then(() => { waiting--; });
    },
    close() { closed = true; drop(); offs.forEach(f => f()); },
  };
};
