// 일본어: 화면과 문제에서 이 언어에만 있는 부분 (app.js 가 en.js 와 같은 이름으로 불러 씀)
import { SCRIPTS, KIND_NAME, groupsOf } from './data/ja-kana.js';
import { HANJA } from './data/ja-words.js';
import { GROUPS, ITEMS, KANA_GROUPS, WORD_GROUPS, KANA, WORDS, isWord, lessonNo, nextIn, nextLesson } from './course.js';
import { esc, shuffle, pad, wordOptions } from './util.js';
import { canSpeak } from './speech.js';

const LETTER = { k2r: '글자 보고 발음 고르기', r2k: '발음 보고 글자 고르기', listen: '듣고 글자 고르기', mix: '섞어서' };
const WORD = { k2r: '단어 보고 뜻 고르기', r2k: '뜻 보고 단어 고르기', read: '한자 읽기 고르기', listen: '듣고 뜻 고르기', mix: '섞어서' };
const PARTS = [...new Set(WORD_GROUPS.map(g => g.part))];

const say = it => it.read || it.char;  // 여러 가지로 읽는 한자가 있어 소리는 가나로 냄
const ruby = s => esc(s).replace(/([\u4e00-\u9fff々]+)\[([^\]]+)\]/g, '<ruby>$1<rt>$2</rt></ruby>');
const plain = s => s.replace(/\[[^\]]*\]/g, '');
const label = it => it.read ? `${it.char} (${it.read})` : it.char;
const big = it => `<div class="wchar jp" style="--n:${[...it.char].length}">${it.char}</div>`;
const chars = (g, n) => g.items.slice(0, n).map(id => ITEMS[id].char);

// 글자의 보기: 같은 문자·같은 종류에서 발음이 다른 글자 3개
function letterOptions(item, mode) {
  const same = Object.values(KANA).filter(o => o.script === item.script && o.ko !== item.ko);
  const near = same.filter(o => o.kind === item.kind);
  const pick = [], key = o => mode === 'k2r' ? o.ko : o.char;
  for (const o of shuffle(near.length >= 3 ? near : same)) {
    if (pick.length === 3) break;
    if (!pick.some(p => key(p) === key(o))) pick.push(o);
  }
  return shuffle([item, ...pick]);
}

export const JA = {
  id: 'ja', store: 'ja-kana', GROUPS, ITEMS, WORD_GROUPS, PARTS, nextLesson,
  nav: [['ja', '커리큘럼'], ['ja-chart', '문자표'], ['ja-words', '단어장'], ['ja-quiz', '퀴즈']],
  tag: g => `${isWord(g) ? '단어' : '수업'} ${pad(lessonNo(g))}`,
  no: g => pad(lessonNo(g)),
  row: g => isWord(g) ? chars(g, 2).join(' · ') : chars(g, g.kind === 'yoon' ? 3 : 5).join(' '),
  sample: g => isWord(g) ? chars(g, 3).join(' · ') : chars(g, 5).join(' '),
  nameCls: g => isWord(g) ? '' : 'jp',
  mastered: [['외운 글자', ['h', 'k']], ['외운 단어', ['w']]],
  allDone: '문자와 단어를 모두 마쳤어요',
  // 문자를 다 떼지 않았을 때 다른 쪽으로 가는 길: 이미 읽을 줄 알면 단어부터, 단어를 시작했으면 남은 문자로
  other(ng, lessons) {
    const kana = nextIn(KANA_GROUPS, lessons);
    if (!kana || !ng) return null;
    if (isWord(ng)) return { g: kana, html: `남은 문자 이어서 하기 · <span class="jp">${esc(kana.name)}</span>` };
    const w = nextIn(WORD_GROUPS, lessons);
    return w && { g: w, html: '히라가나와 가타카나를 이미 읽을 수 있다면 · 단어부터 시작' };
  },
  lessons(stage, row, doneIn) {
    const block = (name, gs, body) => `<div class="block"><h4>${esc(name)} <span class="muted">${doneIn(gs)} / ${gs.length}</span></h4>${body}</div>`;
    if (stage.id === 'vocab') return PARTS.map(p => { const gs = WORD_GROUPS.filter(g => g.part === p); return block(p, gs, `<ul class="lessons words">${gs.map(row).join('')}</ul>`); }).join('');
    return ['h', 'k'].map(s => { const gs = groupsOf(s); return block(SCRIPTS[s].name, gs, ['basic', 'daku', 'yoon'].map(k => `<p class="kind">${KIND_NAME[k]}</p>
      <ul class="lessons">${gs.filter(g => g.kind === k).map(row).join('')}</ul>`).join('')); }).join('');
  },

  say,
  extra: it => it.ex ? `<button class="btn ghost" data-say="${esc(plain(it.ex))}">예문 듣기</button>` : '',
  detail(it) {
    if (it.script !== 'w') return `<div class="char jp">${it.char}</div>
      <div class="reading">${esc(it.ko)}<small>${esc(it.roma)}</small></div>
      ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
      ${it.word ? `<div class="word"><div><span class="jp w">${esc(it.word[0])}</span> <span class="muted">${esc(it.word[1])}</span><br>${esc(it.word[2])}</div>
        <button class="btn ghost" data-say="${esc(it.word[0])}">단어 듣기</button></div>` : ''}`;
    const hj = [...it.char].filter((c, i, a) => HANJA[c] && a.indexOf(c) === i);
    return `${big(it)}
      ${it.read ? `<div class="wread jp">${it.read}</div>` : ''}
      <div class="reading">${esc(it.ko)}</div>
      ${hj.length ? `<p class="hanja">${hj.map(c => `<span><b class="jp">${c}</b> ${HANJA[c]}</span>`).join('')}</p>` : ''}
      <div class="ex"><span class="jp">${ruby(it.ex)}</span><span class="muted">${esc(it.exKo)}</span></div>`;
  },
  wordRow: it => `${it.char}${it.read ? `<small>${it.read}</small>` : ''}`,
  chart(script, cell) {  // 문자표
    return ['basic', 'daku', 'yoon'].map(k => `<h2 class="label">${KIND_NAME[k]}</h2><div class="grid ${k === 'yoon' ? 'y' : ''}">${
      groupsOf(script).filter(g => g.kind === k).map(g => {
        const c = g.cells;
        return (g.id.endsWith('-wa') ? [c[0], null, null, null, c[4], null, null, null, null, c[5]] : c).map(cell).join('');
      }).join('')}</div>`).join('');
  },
  scripts: Object.values(SCRIPTS),

  // 퀴즈
  kinds: {
    h: { name: '히라가나', unit: '글자', subj: '글자가', scripts: ['h'], modes: LETTER },
    k: { name: '가타카나', unit: '글자', subj: '글자가', scripts: ['k'], modes: LETTER },
    hk: { name: '문자 둘 다', unit: '글자', subj: '글자가', scripts: ['h', 'k'], modes: LETTER },
    w: { name: '단어', unit: '단어', subj: '단어가', scripts: ['w'], modes: WORD },
  },
  prefs: { script: 'h', pool: 'learned', mode: 'mix', n: '20' }, prefsKey: 'langstudy:qprefs',
  modesFor: it => ['k2r', 'r2k', ...(it.read ? ['read'] : []), ...(canSpeak('ja') ? ['listen'] : [])], // 일본어 음성이 없는 기기에는 듣기 문제를 내지 않음
  lessonQuiz: g => shuffle(g.items.flatMap(id => [{ id, mode: 'k2r' }, { id, mode: 'r2k' }])),
  ask: (it, mode) => (it.script === 'w' ? WORD : LETTER)[mode],
  prompt(it, mode) {
    const word = it.script === 'w';
    if (mode === 'r2k') return word ? `<div class="wko">${esc(it.ko)}</div>` : `<div class="prompt ko">${esc(it.ko)}</div><div class="muted">${esc(it.roma)}</div>`;
    return word ? big(it) : `<div class="prompt jp">${it.char}</div>`;
  },
  options(it, mode) {
    const word = it.script === 'w', toKo = mode === 'k2r' || word && mode === 'listen';  // 보기가 한국어인지
    const list = word ? wordOptions(it, { WORD_GROUPS, WORDS }, say, o => mode !== 'read' || o.read) : letterOptions(it, mode);
    return { cls: word ? 'w' : '', list: list.map(o => ({ id: o.id, cls: toKo ? '' : 'jp',
      html: toKo ? `${esc(o.ko)}${word ? '' : ` <small>${esc(o.roma)}</small>`}` : mode === 'read' ? o.read : word && o.read ? `${o.char} <small>${o.read}</small>` : o.char })) };
  },
  right: it => it.script === 'w' ? `${label(it)} = ${it.ko}` : `${it.char} = ${it.ko} (${it.roma})`,
  wrong: it => it.script === 'w' ? `${label(it)} = ${it.ko}` : `${it.char} 는 "${it.ko}" (${it.roma})`,
  pause: it => it.script === 'w' ? 1300 : 900,
  missed: it => ({ cls: it.script === 'w' ? 'w' : '', char: it.char, ko: it.ko }),
};
