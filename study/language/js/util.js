// 언어마다 같이 쓰는 작은 도구
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
export const pad = n => String(n).padStart(2, '0');

// 단어의 보기 4개: 같은 과에서 먼저, 모자라면 같은 묶음(part)과 전체에서. 뜻이나 소리가 겹치는 단어는 함께 내지 않음
const senses = it => it.ko.replace(/\([^)]*\)/g, '').split(',').map(s => s.trim());
const isVerb = it => /다$/.test(senses(it)[0]);
export function wordOptions(item, { WORD_GROUPS, WORDS }, say, ok = () => true) {
  const g = WORD_GROUPS.find(x => x.id === item.group), pick = [item];
  const near = [g.items, WORD_GROUPS.filter(x => x.part === g.part).flatMap(x => x.items), Object.keys(WORDS)];
  for (const same of [true, false]) for (const ids of near) for (const id of shuffle(ids)) {
    if (pick.length === 4) break;
    const o = WORDS[id];
    if (same && isVerb(o) !== isVerb(item) || !ok(o)) continue;
    if (!pick.some(p => say(p) === say(o) || senses(p).some(s => senses(o).some(t => s.replace(/ /g, '') === t.replace(/ /g, ''))))) pick.push(o);
  }
  return shuffle(pick);
}
