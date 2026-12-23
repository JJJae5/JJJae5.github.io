// 오목·체스·장기를 끝까지 둔 날의 기록. 하루 브리핑의 '오늘 할 것' 카드가 읽음 (저장 키 board-log, 이 기기에만)
// { days: { "2026-12-24": { chess: { w, l, d } } }, last: { game, day } }
window.BoardLog = {
  add(game, r) {  // r: 'w' 이김, 'l' 짐, 'd' 비김
    try {
      const d = new Date(), day = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
      const log = JSON.parse(localStorage.getItem('board-log') || 'null') || {}, days = log.days || (log.days = {});
      const s = (days[day] || (days[day] = {}))[game] || (days[day][game] = { w: 0, l: 0, d: 0 });
      s[r]++; log.last = { game, day };
      Object.keys(days).sort().slice(0, -400).forEach(k => delete days[k]);
      localStorage.setItem('board-log', JSON.stringify(log));
    } catch (_) {}
  },
};
