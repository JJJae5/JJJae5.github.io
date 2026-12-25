// 여행 영어: 화면과 문제에서 이 언어에만 있는 부분 (app.js 가 ja.js 와 같은 이름으로 불러 씀)
import { GROUPS, ITEMS, SOUND_GROUPS, UNIT_GROUPS, WORD_GROUPS, WORDS, TALK_GROUPS, TALKS, UNITS, KIND, lessonTag, nextIn, nextLesson } from './en-course.js';
import { esc, shuffle, pad, wordOptions } from './util.js';
import { canSpeak, speak, hush } from './speech.js';

const SOUND = { k2r: '글자 보고 소리 고르기', r2k: '소리 보고 글자 고르기', listen: '듣고 고르기', mix: '섞어서' };
const WORD = { k2r: '단어 보고 뜻 고르기', r2k: '뜻 보고 단어 고르기', listen: '듣고 뜻 고르기', mix: '섞어서' };
const GRAM = { fill: '빈칸에 맞는 말 고르기', order: '순서 맞추기', mix: '섞어서' };
const TALK = { k2r: '문장 보고 뜻 고르기', r2k: '뜻 보고 문장 고르기', order: '순서 맞추기', listen: '듣고 뜻 고르기', mix: '섞어서' };
const MODES = { s: SOUND, w: WORD, g: GRAM, p: TALK };

const say = it => it.kind === 'letter' ? it.char[0] : it.kind === 'sound' ? it.word[0] : it.char;
// 한글 발음. ' 바로 뒤 글자를 굵게 (세게 읽는 곳)
const hangul = r => `<span class="hg">${esc(r).replace(/&#39;(.)/g, '<b>$1</b>')}</span>`;
const big = it => `<div class="wchar jp" style="--n:${Math.max(4, it.char.length * .6)}">${esc(it.char)}</div>`;
const slow = it => `<button class="btn ghost" data-say="${esc(say(it))}" data-slow="1">천천히</button>`;

// 낱말 순서 맞추기: 첫 글자는 소문자로 바꿔 첫 낱말이 드러나지 않게 (I 와 이름은 그대로)
const NAMES = /^(I|I'm|I'd|I'll|Korean|English|Mina|City|Grand)\b/;
const tokens = it => it.char.split(' ').map((w, i) => i || NAMES.test(w) ? w : w[0].toLowerCase() + w.slice(1));
const canOrder = it => { const n = tokens(it).length; return !it.hear && n >= 3 && n <= 8; };

const nb = s => esc(s).replace(/\w+-\w+/g, '<span class="nb">$&</span>');  // Wi-Fi 가 두 줄로 갈라지지 않게
const swapped = (it, w) => it.raw.replace(/\{.+\}/, w);
function talkHTML(it) {
  return `<p class="who">${it.hear ? '듣게 될 말' : '내가 할 말'}</p>
    <div class="line jp">${nb(it.raw).replace(/\{(.+)\}/, '<mark>$1</mark>')}</div>
    <div class="wread">${hangul(it.read)}</div>
    <div class="reading">${esc(it.ko)}</div>
    ${it.swap.length ? `<div class="swap"><p class="muted small">색칠한 곳을 바꿔 말해 보세요</p><div>${it.swap.map(([w, ko]) => `<button class="btn" data-say="${esc(swapped(it, w))}" data-swap="${esc(w)}"><span class="jp">${esc(w)}</span><small>${esc(ko)}</small></button>`).join('')}</div></div>` : ''}`;
}

// 대화: 한 줄씩 누르거나 이어서 듣고, 내 말을 가려 직접 말해 봄
const dialog = g => `<p class="who">대화</p>
  <div class="talk">${g.talk.map((l, i) => `<button class="tl ${l.me ? 'me' : ''}" data-i="${i}"><span class="jp">${esc(l.en)}</span><small>${esc(l.ko)}</small></button>`).join('')}</div>
  <div class="acts"><button class="btn ghost" id="talkAll">이어서 듣기</button><button class="btn ghost" id="talkHide" aria-pressed="false">내 말 가리기</button></div>`;
function bindDialog(root, g) {
  const box = root.querySelector('.talk'), rows = [...box.children], hide = root.querySelector('#talkHide');
  const mark = i => rows.forEach((r, k) => r.classList.toggle('on', k === i));
  const play = i => { mark(i); return speak(g.talk[i].en, 'en', { onEnd: () => mark(-1) }); };
  rows.forEach((r, i) => r.addEventListener('click', () => { r.classList.add('open'); play(i); }));
  hide.addEventListener('click', () => { const on = box.classList.toggle('quiz'); rows.forEach(r => r.classList.remove('open')); hide.setAttribute('aria-pressed', on); hide.textContent = on ? '내 말 보이기' : '내 말 가리기'; });
  root.querySelector('#talkAll').addEventListener('click', async e => {
    const from = async i => { if (!box.isConnected) return true; if (i >= rows.length) { mark(-1); return true; } mark(i); return speak(g.talk[i].en, 'en', { onEnd: () => from(i + 1) }); };
    if (!(await from(0))) { mark(-1); e.target.textContent = '소리 없음'; }
  });
}

const card = it => ({ say: say(it), html: `${EN.detail(it)}<div class="acts"><button class="btn ghost" data-say="${esc(say(it))}">다시 듣기</button>${it.kind === 'letter' ? '' : slow(it)}${EN.extra(it)}</div>` });
const pick3 = (it, pool, key) => { const out = []; for (const o of shuffle(pool)) { if (out.length === 3) break; if (o !== it && ![it, ...out].some(p => key(p) === key(o))) out.push(o); } return shuffle([it, ...out]); };

export const EN = {
  id: 'en', store: 'en-travel', GROUPS, ITEMS, WORD_GROUPS, PARTS: UNITS.map(u => `${u.no}. ${u.name}`), nextLesson,
  nav: [['en', '커리큘럼'], ['en-talk', '회화집'], ['en-words', '단어장'], ['en-quiz', '퀴즈']],
  tag: lessonTag,
  no: g => g.script === 's' ? pad(SOUND_GROUPS.indexOf(g) + 1) : KIND[g.kind],
  row: g => esc(g.kind === 'letter' ? `${ITEMS[g.items[0]].char[0]} – ${ITEMS[g.items.at(-1)].char[0]}` : g.kind === 'word' ? g.items.slice(0, 2).map(id => ITEMS[id].char).join(' · ') : g.kind === 'sound' ? g.items.slice(0, 3).map(id => ITEMS[id].word[0]).join(' · ') : ''),
  sample: g => esc(g.kind === 'letter' ? g.items.slice(0, 5).map(id => ITEMS[id].char[0]).join(' ') : g.kind === 'word' ? g.items.slice(0, 3).map(id => ITEMS[id].char).join(' · ') : g.kind === 'sound' ? g.items.slice(0, 3).map(id => ITEMS[id].word[0]).join(' · ') : ITEMS[g.items[0]].char),
  nameCls: () => '',
  mastered: [['외운 단어', ['w']], ['익힌 문장', ['g', 'p']]],
  allDone: '여행 영어를 모두 마쳤어요',
  other(ng, lessons) {
    const sound = nextIn(SOUND_GROUPS, lessons);
    if (!sound || !ng) return null;
    if (ng.script !== 's') return { g: sound, html: `남은 소리 이어서 하기 · ${esc(sound.name)}` };
    const u = nextIn(UNIT_GROUPS, lessons);
    return u && { g: u, html: '알파벳과 간단한 단어를 이미 읽을 수 있다면 · 인사말부터 시작' };
  },
  lessons(stage, row, doneIn) {
    if (stage.id === 'sound') return `<div class="block"><ul class="lessons">${stage.groups.map(row).join('')}</ul></div>`;
    return UNITS.filter(u => u.stage === stage.id).map(u => `<div class="block"><h4>${u.no}. ${esc(u.name)} <span class="muted">${doneIn(u.groups)} / ${u.groups.length}</span></h4>
      <ul class="lessons unit">${u.groups.map(row).join('')}</ul></div>`).join('');
  },

  say, tokens,
  extra: it => it.ex ? `<button class="btn ghost" data-say="${esc(it.ex)}">예문 듣기</button>` : '',
  slow,
  detail(it) {
    if (it.script === 's') return `<div class="char jp ${it.kind}">${esc(it.char.replace(/ \(.+\)/, ''))}</div>
      <div class="reading">${esc(it.ko)}</div>
      ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
      <div class="word"><div><span class="jp w">${esc(it.word[0])}</span> ${hangul(it.word[1])}<br>${esc(it.word[2])}</div>
        <button class="btn ghost" data-say="${esc(it.word[0])}">단어 듣기</button></div>`;
    if (it.script === 'w') return `${big(it)}
      <div class="wread">${hangul(it.read)}</div>
      <div class="reading">${esc(it.ko)}</div>
      <div class="ex"><span class="jp">${esc(it.ex)}</span><span class="muted">${esc(it.exKo)}</span></div>`;
    if (it.script === 'g') return `<div class="line jp">${nb(it.q).replace(/\[(.+)\]/, '<mark>$1</mark>')}</div><div class="reading">${esc(it.ko)}</div>`;
    return talkHTML(it);
  },
  wordRow: it => `${esc(it.char)}<small>${hangul(it.read)}</small>`,
  // 수업 한 장씩. 단어와 소리는 카드, 문법은 설명, 회화는 문장 뒤에 대화
  steps(g) {
    if (g.kind === 'grammar') return g.cards.map(c => ({ next: '다음', html: `<div class="gram"><h3>${esc(c.h)}</h3><p>${esc(c.t)}</p>
      <ul>${c.ex.map(([en, ko]) => `<li><button data-say="${esc(en)}"><span class="jp">${esc(en)}</span><small>${esc(ko)}</small></button></li>`).join('')}</ul></div>` }));
    const list = g.items.map(id => card(ITEMS[id]));
    return g.kind === 'talk' ? [...list, { html: dialog(g), mount: root => bindDialog(root, g) }] : list;
  },
  nextWord: g => ({ word: '다음 단어', letter: '다음 글자', sound: '다음 소리' }[g.kind] || '다음'),

  // 회화집: 여행지에서 바로 찾아 들려주거나 보여 주는 곳
  book: { unit: 'hello', find: '' },
  bookList() {
    const q = this.book.find.trim().toLowerCase();
    const li = it => `<li><button data-id="${it.id}"><span class="jp">${esc(it.char)}<small>${hangul(it.read)}</small></span><span class="ko">${esc(it.ko)}</span></button></li>`;
    const liWith = (it, [w, ko]) => `<li><button data-id="${it.id}" data-with="${esc(w)}"><span class="jp">${esc(swapped(it, w))}</span><span class="ko">${esc(ko)} (바꿔 말하기)</span></button></li>`;
    const ul = (name, list) => list.length ? `<h2 class="label">${name}</h2><ul class="wlist book">${list.map(x => typeof x === 'string' ? x : li(x)).join('')}</ul>` : '';
    if (q) {
      const has = (...x) => x.some(s => s.toLowerCase().includes(q));
      const hit = Object.values(TALKS).flatMap(it => has(it.char, it.ko) ? [it] : it.swap.filter(s => has(...s)).map(s => liWith(it, s)));
      return ul(`문장 ${hit.length}개`, hit) + ul('단어', Object.values(WORDS).filter(it => has(it.char, it.ko))) || '<p class="muted center find0">찾는 말이 없어요. 짧은 낱말로 찾아보세요.</p>';
    }
    const g = TALK_GROUPS.find(x => x.unit === this.book.unit), all = g.items.map(id => ITEMS[id]);
    return ul('내가 할 말', all.filter(i => !i.hear)) + ul('듣게 될 말', all.filter(i => i.hear)) + `<h2 class="label">대화로 듣기</h2><div class="card">${dialog(g)}</div>`;
  },
  bindBook(root) { const g = !this.book.find.trim() && TALK_GROUPS.find(x => x.unit === this.book.unit); if (g) bindDialog(root, g); },
  units: UNITS,
  hush,

  // 퀴즈
  kinds: {
    w: { name: '단어', unit: '단어', subj: '단어가', scripts: ['w'], modes: WORD },
    p: { name: '회화', unit: '문장', subj: '문장이', scripts: ['p'], modes: TALK },
    g: { name: '문법', unit: '문장', subj: '문장이', scripts: ['g'], modes: GRAM },
    s: { name: '소리', unit: '글자', subj: '글자가', scripts: ['s'], modes: SOUND },
  },
  prefs: { script: 'w', pool: 'learned', mode: 'mix', n: '20' }, prefsKey: 'langstudy:qprefs-en',
  modesFor(it) {
    const hear = canSpeak('en') ? ['listen'] : [];
    if (it.script === 'g') return ['fill', ...(canOrder(it) ? ['order'] : [])];
    if (it.script === 'p') return ['k2r', ...(it.hear ? [] : ['r2k']), ...(canOrder(it) ? ['order'] : []), ...hear];
    return ['k2r', 'r2k', ...hear];
  },
  lessonQuiz(g) {
    const its = g.items.map(id => ITEMS[id]), of = (mode, list = its) => list.map(it => ({ id: it.id, mode }));
    if (g.kind === 'letter') return shuffle(of(canSpeak('en') ? 'listen' : 'k2r'));
    if (g.kind === 'grammar') return [...shuffle(of('fill')), ...shuffle(of('order', its.filter(canOrder)))];
    if (g.kind === 'talk') return [...shuffle(of('k2r')), ...shuffle(its.filter(i => !i.hear).map(i => ({ id: i.id, mode: canOrder(i) ? 'order' : 'r2k' })))];
    return shuffle([...of('k2r'), ...of(g.kind === 'sound' && canSpeak('en') ? 'listen' : 'r2k')]);
  },
  ask: (it, mode) => MODES[it.script][mode],
  prompt(it, mode) {
    if (mode === 'fill') return `<div class="line jp">${nb(it.q).replace(/\[.+\]/, '<span class="hole"></span>')}</div><p class="muted">${esc(it.ko)}</p>`;
    if (mode === 'r2k' || mode === 'order') return `<div class="wko ${it.script === 'w' || it.script === 's' ? '' : 'sent'}">${esc(it.ko)}</div>`;
    return it.script === 'w' ? big(it) : it.script === 's' ? `<div class="char jp ${it.kind}">${esc(it.char)}</div>` : `<div class="line jp">${nb(it.char)}</div>`;
  },
  options(it, mode) {
    if (mode === 'fill') return { cls: 'fill', list: shuffle([it.a, ...it.wrong]).map(w => ({ id: w === it.a ? it.id : 'x-' + w, cls: 'jp', html: esc(w) })) };
    if (it.script === 's') {
      const pool = Object.values(ITEMS).filter(o => o.script === 's' && o.kind === it.kind), word = it.kind === 'sound' && mode === 'listen';
      const list = pick3(it, mode === 'k2r' ? pool : pool.filter(o => o.ko !== it.ko), o => word ? o.word[0] : mode === 'k2r' ? o.ko : o.char);
      return { cls: 'w', list: list.map(o => ({ id: o.id, cls: mode === 'k2r' ? '' : 'jp', html: esc(word ? o.word[0] : mode === 'k2r' ? o.ko : o.char) })) };
    }
    const toKo = mode !== 'r2k', list = it.script === 'w' ? wordOptions(it, { WORD_GROUPS, WORDS }, say)
      : pick3(it, UNIT_GROUPS.find(g => g.id === it.group).items.map(id => ITEMS[id]).filter(o => toKo || !o.hear), o => o.ko);
    return { cls: it.script === 'w' ? 'w' : 'p', list: list.map(o => ({ id: o.id, cls: toKo ? '' : 'jp', html: esc(toKo ? o.ko : o.char) })) };
  },
  right: it => it.kind === 'sound' ? `${it.char} = ${it.ko} · ${it.word[0]}` : `${it.char} = ${it.ko}`,
  wrong: it => EN.right(it),
  pause: it => it.script === 's' ? 1100 : it.script === 'w' ? 1300 : 2000,
  missed: it => ({ cls: it.script === 's' ? '' : it.script === 'w' ? 'w' : 'p', char: esc(it.char), ko: it.ko }),
};
