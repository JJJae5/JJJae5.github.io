import { SCRIPTS, KIND_NAME, groupsOf } from './data/ja-kana.js';
import { HANJA } from './data/ja-words.js';
import { GROUPS, ITEMS, KANA_GROUPS, WORD_GROUPS, KANA, WORDS, isWord, lessonNo, nextIn, nextLesson } from './course.js';
import { LANGS, langById } from './data/languages.js';
import { createStore } from './store.js';
import { grade, isDue, level, streak, today, addDays, MASTER_BOX } from './srs.js';
import { speak, canSpeak } from './speech.js';

{
const $ = s => document.querySelector(s);
const main = $('#main'), sheet = $('#sheet'), crumb = $('#crumb');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const pad = n => String(n).padStart(2, '0');

let session = null; // 수업·퀴즈 진행 중에는 다른 기기 동기화로 화면을 다시 그리지 않음
const store = createStore('ja-kana', () => { if (!session) route(); });
const SYNC = { local: '이 기기에 저장', connecting: '연결 중', synced: '폰·PC 동기화됨', saving: '저장 중', offline: '이 기기에만 저장됨' };
store.onStatus(s => { const el = $('#sync'); el.textContent = SYNC[s] || s; el.dataset.s = s; });
store.connect();

// 고른 언어 기억 (이 기기)
let lang = 'ja';
try { const l = localStorage.getItem('langstudy:lang'); if (langById(l)?.ready) lang = l; } catch {}

// ---------- 진도 계산 ----------
const st = () => store.get();
const itemsOf = s => Object.values(ITEMS).filter(i => i.script === s);
const learnedIds = s => itemsOf(s).filter(i => st().items[i.id] || st().lessons[i.group]).map(i => i.id);
const dueIds = () => Object.keys(st().items).filter(id => ITEMS[id] && isDue(st().items[id]));
const dueOn = day => Object.entries(st().items).filter(([id, it]) => ITEMS[id] && it.d && it.d <= day).length;
const nextGroup = () => nextLesson(st().lessons);
const doneIn = gs => gs.filter(g => st().lessons[g.id]).length;
const lessonTag = g => `${isWord(g) ? '단어' : '수업'} ${pad(lessonNo(g))}`;
const countLv = s => { const c = { master: 0, learning: 0, new: 0 }; for (const i of itemsOf(s)) c[level(st().items[i.id])]++; return c; };
function stageProgress(stage) {
  if (!stage.ready) return 0;
  return pct(doneIn(stage.groups), stage.groups.length);
}

// ---------- 라우터 ----------
const ROUTES = { home, ja: course, 'ja-chart': chart, 'ja-words': words, 'ja-quiz': quiz };
function route() {
  const r = location.hash.slice(1);
  const name = ROUTES[r] ? r : 'home';
  session = null;
  closeSheet();
  ROUTES[name]();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute('href') === (location.hash || '#home')) { e.preventDefault(); route(); }
});
const setCrumb = parts => {
  crumb.innerHTML = parts.map(([t, h], i) => h && i < parts.length - 1 ? `<a href="${h}">${t}</a>` : `<span>${t}</span>`).join('<i>/</i>');
};

// ---------- 첫 화면: 언어 선택 + 대시보드 ----------
function home() {
  setCrumb([['홈']]);
  const d = new Date();
  const L = langById(lang);
  main.innerHTML = `
  <section class="intro">
    <p class="date">${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일</p>
    <h1>오늘도 조금씩.</h1>
  </section>
  <section>
    <h2 class="label">공부할 언어</h2>
    <div class="langs">${LANGS.map(l => {
      const on = l.id === lang;
      const p = l.ready ? pct(l.stages.reduce((a, s) => a + stageProgress(s), 0), l.stages.length * 100) : 0;
      return `<button class="lang ${on ? 'on' : ''}" data-l="${l.id}" ${l.ready ? '' : 'disabled'} aria-pressed="${on}">
        <span class="native">${esc(l.native)}</span>
        <span class="lname">${esc(l.name)}</span>
        <span class="lgoal">${l.ready ? `${esc(l.goal)} · 전체 과정 ${p}%` : '준비 중'}</span>
      </button>`;
    }).join('')}</div>
  </section>
  <section id="dash">${L.ready ? dashboard(L) : ''}</section>`;
  main.querySelectorAll('.lang').forEach(b => b.addEventListener('click', () => {
    lang = b.dataset.l;
    try { localStorage.setItem('langstudy:lang', lang); } catch {}
    home();
  }));
  $('#goReview')?.addEventListener('click', () => startReview());
}

function dashboard(L) {
  const t = today(), tm = addDays(t, 1);
  const log = (st().log || {})[t] || { q: 0, r: 0, n: 0 };
  const doneToday = GROUPS.filter(g => st().lessons[g.id] === t);
  const due = dueIds().length, ng = nextGroup();
  const dueTm = dueOn(tm);
  const minutes = Math.max(5, Math.round((ng ? 8 : 0) + dueTm * 0.15));
  const kanaDone = countLv('h').master + countLv('k').master, wordDone = countLv('w').master;
  const week = [...Array(7)].map((_, i) => { const day = addDays(t, i - 6); return { day, q: ((st().log || {})[day] || {}).q || 0, on: st().days.includes(day) }; });
  const wmax = Math.max(10, ...week.map(w => w.q));
  const s1 = L.stages.find(s => s.groups?.includes(ng)) || L.stages.filter(s => s.ready).at(-1);
  return `
  <div class="dash-head">
    <div><h2>${esc(L.name)} 대시보드</h2><p class="muted">${esc(L.goal)}까지 · 지금 ${s1.no}단계 ${esc(s1.name)}</p></div>
    <a class="btn primary" href="#${L.id}">공부하러 가기<span aria-hidden="true">→</span></a>
  </div>
  <div class="dgrid">
    <article class="panel progress">
      <h3>진행률</h3>
      <div class="bignum">${stageProgress(s1)}<small>%</small></div>
      <p class="muted">${s1.no}단계 ${esc(s1.name)} · 끝낸 수업 ${doneIn(s1.groups)} / ${s1.groups.length}</p>
      <ul class="stages">${L.stages.map(s => `<li class="${s.ready ? '' : 'soon'}">
        <span>${s.no}. ${esc(s.name)}</span>
        <span class="meter"><i style="width:${stageProgress(s)}%"></i></span>
        <span class="v">${s.ready ? stageProgress(s) + '%' : '준비 중'}</span></li>`).join('')}</ul>
      <p class="sub">외운 글자 <b>${kanaDone}</b> / ${Object.keys(KANA).length} · 외운 단어 <b>${wordDone}</b> / ${Object.keys(WORDS).length}<br><span class="muted">복습 날마다 ${MASTER_BOX}번 연달아 맞혀, 다음 복습이 일주일 뒤로 넘어간 것</span></p>
    </article>
    <article class="panel">
      <h3>오늘 한 것</h3>
      ${log.q || doneToday.length ? `
      <dl class="facts">
        <div><dt>푼 문제</dt><dd>${log.q}<small>개</small></dd></div>
        <div><dt>정답률</dt><dd>${pct(log.r, log.q)}<small>%</small></dd></div>
        <div><dt>새로 본 것</dt><dd>${log.n}<small>개</small></dd></div>
      </dl>
      ${doneToday.length ? `<p class="sub">끝낸 수업 · <span class="jp">${doneToday.map(g => esc(g.name)).join(', ')}</span></p>` : ''}`
      : `<p class="empty">아직 오늘 공부 기록이 없어요.</p>`}
      ${due ? `<button class="btn soft" id="goReview">오늘 복습 ${due}개 하기</button>` : log.q ? `<p class="okline">오늘 복습은 모두 끝났어요.</p>` : ''}
    </article>
    <article class="panel">
      <h3>내일 할 것</h3>
      <ul class="todo">
        <li><span>복습할 것</span><b>${dueTm}개</b></li>
        <li><span>새 수업</span><b class="jp">${ng ? `${lessonTag(ng)} · ${esc(ng.name)}` : '모두 완료'}</b></li>
        <li><span>예상 시간</span><b>${minutes}분 안팎</b></li>
      </ul>
    </article>
    <article class="panel wide">
      <h3>연속 학습 <b class="accent">${streak(st().days)}일</b></h3>
      <div class="week">${week.map(w => `<div class="${w.day === t ? 'today' : ''}">
        <span class="col"><i style="height:${Math.max(w.on ? 8 : 0, pct(w.q, wmax))}%"></i></span>
        <span class="dl">${DOW[new Date(w.day + 'T12:00').getDay()]}</span></div>`).join('')}</div>
      <p class="sub muted">최근 7일 푼 문제 수</p>
    </article>
  </div>`;
}

// ---------- 언어 화면: 커리큘럼 ----------
function courseNav(active) {
  const tabs = [['ja', '커리큘럼'], ['ja-chart', '문자표'], ['ja-words', '단어장'], ['ja-quiz', '퀴즈']];
  return `<nav class="subnav">${tabs.map(([h, t]) => `<a href="#${h}" class="${h === active ? 'on' : ''}">${t}</a>`).join('')}</nav>`;
}

function course() {
  const L = langById('ja');
  setCrumb([['홈', '#home'], [L.name]]);
  const ng = nextGroup(), due = dueIds().length;
  // 문자를 다 떼지 않았을 때 다른 쪽으로 가는 길: 이미 읽을 줄 알면 단어부터, 단어를 시작했으면 남은 문자로
  const other = nextIn(KANA_GROUPS, st().lessons) && ng && (isWord(ng) ? nextIn(KANA_GROUPS, st().lessons) : nextIn(WORD_GROUPS, st().lessons));
  main.innerHTML = `
  <section class="intro">
    <p class="date">${esc(L.native)} · ${esc(L.goal)} 과정</p>
    <h1>${esc(L.name)}</h1>
  </section>
  ${courseNav('ja')}
  <div class="continue">
    ${ng ? `<button class="next-card" id="goNext">
      <span class="muted">이어서 하기 · ${lessonTag(ng)}</span>
      <span class="jp nm">${esc(ng.name)}</span>
      <span class="chars jp">${ng.items.slice(0, isWord(ng) ? 3 : 5).map(id => ITEMS[id].char).join(isWord(ng) ? ' · ' : ' ')}</span>
      <span class="go">시작 →</span></button>` : `<div class="next-card"><span class="nm">문자와 단어를 모두 마쳤어요</span><span class="muted">복습과 퀴즈로 다져요.</span></div>`}
    <button class="next-card side" id="goReview2" ${due ? '' : 'disabled'}>
      <span class="muted">오늘 복습</span><span class="nm">${due}개</span><span class="go">${due ? '복습 →' : '없어요'}</span></button>
  </div>
  ${other ? `<button class="btn soft other" id="goOther">${isWord(other) ? '히라가나와 가타카나를 이미 읽을 수 있다면 · 단어부터 시작' : `남은 문자 이어서 하기 · <span class="jp">${esc(other.name)}</span>`}</button>` : ''}
  <h2 class="label">커리큘럼</h2>
  <ol class="curri">${L.stages.map(s => `
    <li class="stage ${s.ready ? 'open' : 'soon'}">
      <${s.ready ? `details ${s.groups.includes(ng) ? 'open' : ''}` : 'div'}><${s.ready ? 'summary' : 'div'} class="shead">
        <span class="no">${s.no}</span>
        <div><h3>${esc(s.name)}</h3><p class="muted">${esc(s.desc)}</p></div>
        <span class="tag ${s.ready ? '' : 'gray'}">${s.ready ? `${doneIn(s.groups)} / ${s.groups.length} 수업` : '준비 중'}</span>
      </${s.ready ? 'summary' : 'div'}>
      ${s.ready ? (s.id === 'vocab' ? wordLessons(ng) : kanaLessons(ng)) + '</details>' : `<ul class="plan">${s.plan.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`}
    </li>`).join('')}</ol>`;
  $('#goNext')?.addEventListener('click', () => startLesson(ng));
  $('#goOther')?.addEventListener('click', () => startLesson(other));
  $('#goReview2')?.addEventListener('click', () => startReview());
  main.querySelectorAll('.lesson').forEach(b => b.addEventListener('click', () => startLesson(GROUPS.find(g => g.id === b.dataset.g))));
}

function kanaLessons(ng) {
  return ['h', 'k'].map(s => {
    const gs = groupsOf(s), done = gs.filter(g => st().lessons[g.id]).length;
    return `<div class="block">
      <h4>${SCRIPTS[s].name} <span class="muted">${done} / ${gs.length}</span></h4>
      ${['basic', 'daku', 'yoon'].map(k => `<p class="kind">${KIND_NAME[k]}</p>
      <ul class="lessons">${gs.filter(g => g.kind === k).map(g => lessonRow(g, ng, g.items.slice(0, k === 'yoon' ? 3 : 5).map(id => ITEMS[id].char).join(' '))).join('')}</ul>`).join('')}
    </div>`;
  }).join('');
}
function lessonRow(g, ng, sample) {
  const done = st().lessons[g.id], next = ng && ng.id === g.id;
  return `<li><button class="lesson ${done ? 'done' : ''} ${next ? 'next' : ''}" data-g="${g.id}">
    <span class="n">${pad(lessonNo(g))}</span>
    <span class="t ${isWord(g) ? '' : 'jp'}">${esc(g.name)}</span>
    <span class="c jp">${sample}</span>
    <span class="s">${done ? '완료' : next ? '다음' : ''}</span></button></li>`;
}
const PARTS = [...new Set(WORD_GROUPS.map(g => g.part))];
function wordLessons(ng) {
  return PARTS.map(p => {
    const gs = WORD_GROUPS.filter(g => g.part === p);
    return `<div class="block"><h4>${esc(p)} <span class="muted">${doneIn(gs)} / ${gs.length}</span></h4>
      <ul class="lessons words">${gs.map(g => lessonRow(g, ng, g.items.slice(0, 2).map(id => ITEMS[id].char).join(' · '))).join('')}</ul></div>`;
  }).join('');
}

// ---------- 단어장 ----------
let wordPart = PARTS[0], hideKo = false;
function words() {
  setCrumb([['홈', '#home'], ['일본어', '#ja'], ['단어장']]);
  main.innerHTML = `
  <section class="intro"><p class="date">단어를 누르면 소리와 예문이 나와요</p><h1>단어장</h1></section>
  ${courseNav('ja-words')}
  <div class="toolbar">
    <select class="btn ghost" id="wpart" aria-label="묶음">${PARTS.map(p => `<option ${p === wordPart ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
    <button class="btn ghost" id="whide" aria-pressed="${hideKo}">${hideKo ? '뜻 보이기' : '뜻 가리기'}</button>
  </div>
  <p class="legend wl"><span><i class="new"></i>아직</span><span><i class="learning"></i>익히는 중</span><span><i class="master"></i>외움</span></p>
  ${WORD_GROUPS.filter(g => g.part === wordPart).map(g => `<h2 class="label">${pad(lessonNo(g))}. ${esc(g.name)}</h2>
  <ul class="wlist">${g.items.map(id => {
    const it = ITEMS[id];
    return `<li><button data-id="${id}"><i class="${level(st().items[id])}"></i><span class="jp">${it.char}${it.read ? `<small>${it.read}</small>` : ''}</span><span class="ko">${hideKo ? '···' : esc(it.ko)}</span></button></li>`;
  }).join('')}</ul>`).join('')}`;
  $('#wpart').addEventListener('change', e => { wordPart = e.target.value; words(); });
  $('#whide').addEventListener('click', () => { hideKo = !hideKo; words(); $('#whide').focus(); });
  main.querySelectorAll('.wlist button').forEach(b => b.addEventListener('click', () => openSheet(b.dataset.id)));
}

// ---------- 문자표 ----------
let chartScript = 'h';
function chart() {
  setCrumb([['홈', '#home'], ['일본어', '#ja'], ['문자표']]);
  const groups = groupsOf(chartScript);
  const cell = id => {
    if (!id) return '<div class="cell gap"></div>';
    const it = ITEMS[id];
    return `<button class="cell ${level(st().items[id])}" data-id="${id}" aria-label="${it.char} ${it.ko}"><span class="jp">${it.char}</span><small>${it.ko}</small></button>`;
  };
  main.innerHTML = `
  <section class="intro"><p class="date">글자를 누르면 소리와 예시 단어가 나와요</p><h1>문자표</h1></section>
  ${courseNav('ja-chart')}
  <div class="toolbar">
    <div class="seg">${Object.values(SCRIPTS).map(s => `<button aria-pressed="${s.id === chartScript}" data-s="${s.id}">${s.name}</button>`).join('')}</div>
    <p class="legend"><span><i class="new"></i>아직</span><span><i class="learning"></i>익히는 중</span><span><i class="master"></i>외움</span></p>
  </div>
  ${['basic', 'daku', 'yoon'].map(k => `<h2 class="label">${KIND_NAME[k]}</h2><div class="grid ${k === 'yoon' ? 'y' : ''}">${
    groups.filter(g => g.kind === k).map(g => {
      let cells = g.cells;
      if (g.id.endsWith('-wa')) cells = [cells[0], null, null, null, cells[4], null, null, null, null, cells[5]];
      return cells.map(cell).join('');
    }).join('')}</div>`).join('')}`;
  main.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => { chartScript = b.dataset.s; chart(); }));
  main.querySelectorAll('.cell[data-id]').forEach(b => b.addEventListener('click', () => openSheet(b.dataset.id)));
}

const say = it => it.read || it.char;  // 여러 가지로 읽는 한자가 있어 소리는 가나로 냄
const ruby = s => esc(s).replace(/([\u4e00-\u9fff々]+)\[([^\]]+)\]/g, '<ruby>$1<rt>$2</rt></ruby>');
const plain = s => s.replace(/\[[^\]]*\]/g, '');
const label = it => it.script === 'w' ? (it.read ? `${it.char} (${it.read})` : it.char) : it.char;
const meaning = it => it.script === 'w' ? it.ko : `${it.ko} (${it.roma})`;
function wordHTML(it) {
  const hj = [...it.char].filter((c, i, a) => HANJA[c] && a.indexOf(c) === i);
  return `<div class="wchar jp" style="--n:${[...it.char].length}">${it.char}</div>
    ${it.read ? `<div class="wread jp">${it.read}</div>` : ''}
    <div class="reading">${esc(it.ko)}</div>
    ${hj.length ? `<p class="hanja">${hj.map(c => `<span><b class="jp">${c}</b> ${HANJA[c]}</span>`).join('')}</p>` : ''}
    <div class="ex"><span class="jp">${ruby(it.ex)}</span><span class="muted">${esc(it.exKo)}</span></div>`;
}
const exBtn = it => it.ex ? `<button class="btn ghost" data-say="${esc(plain(it.ex))}">예문 듣기</button>` : '';
function detailHTML(it) {
  if (it.script === 'w') return wordHTML(it);
  return `<div class="char jp">${it.char}</div>
    <div class="reading">${esc(it.ko)}<small>${esc(it.roma)}</small></div>
    ${it.note ? `<p class="note">${esc(it.note)}</p>` : ''}
    ${it.word ? `<div class="word"><div><span class="jp w">${esc(it.word[0])}</span> <span class="muted">${esc(it.word[1])}</span><br>${esc(it.word[2])}</div>
      <button class="btn ghost" data-say="${esc(it.word[0])}">단어 듣기</button></div>` : ''}`;
}
function bindSay(root) {
  root.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', async () => {
    if (!(await speak(b.dataset.say))) b.textContent = '소리 없음';
  }));
}
function openSheet(id) {
  const it = ITEMS[id], rec = st().items[id];
  sheet.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-label="${it.char}">
    ${detailHTML(it)}
    ${rec ? `<p class="muted small center">맞힘 ${rec.r} · 틀림 ${rec.w} · 다음 복습 ${rec.d <= today() ? '오늘' : rec.d.slice(5).replace('-', '/')}</p>` : ''}
    <div class="acts"><button class="btn primary" data-say="${say(it)}">소리 듣기</button>${exBtn(it)}<button class="btn ghost" id="close">닫기</button></div></div>`;
  sheet.hidden = false;
  bindSay(sheet);
  $('#close').focus();
  $('#close').addEventListener('click', closeSheet);
  speak(say(it));
}
function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; }
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

// ---------- 수업 ----------
function runnerTop(title, i, n, back) {
  return `<div class="rtop"><a class="btn ghost" href="${back}">닫기</a><span class="muted">${esc(title)}</span><span class="muted">${i} / ${n}</span></div>
    <div class="prog"><i style="width:${pct(i, n)}%"></i></div>`;
}
function startLesson(g) {
  setCrumb([['홈', '#home'], ['일본어', '#ja'], [lessonTag(g)]]);
  const ids = g.items;
  let i = 0;
  session = { kind: 'lesson' };
  const show = () => {
    const it = ITEMS[ids[i]];
    main.innerHTML = `<div class="runner">
      ${runnerTop(g.name, i + 1, ids.length, '#ja')}
      <div class="card">${detailHTML(it)}<div class="acts"><button class="btn ghost" data-say="${say(it)}">다시 듣기</button>${exBtn(it)}</div></div>
      <div class="rnav"><button class="btn ghost" id="prev" ${i ? '' : 'disabled'}>이전</button>
        <button class="btn primary" id="next">${i < ids.length - 1 ? isWord(g) ? '다음 단어' : '다음 글자' : '확인 퀴즈'}</button></div></div>`;
    bindSay(main);
    speak(say(it));
    $('#prev').addEventListener('click', () => { i--; show(); });
    $('#next').addEventListener('click', () => {
      if (i < ids.length - 1) { i++; show(); return; }
      const qs = shuffle([...ids.map(id => ({ id, mode: 'k2r' })), ...ids.map(id => ({ id, mode: 'r2k' }))]);
      startQuiz({ list: qs, title: `${g.name} 확인 퀴즈`, lesson: g.id });
    });
    $('#next').focus();
  };
  show();
}

// ---------- 퀴즈 ----------
const MODES = { k2r: '글자 보고 발음 고르기', r2k: '발음 보고 글자 고르기', listen: '듣고 글자 고르기', mix: '섞어서' };
const WORD_MODES = { k2r: '단어 보고 뜻 고르기', r2k: '뜻 보고 단어 고르기', read: '한자 읽기 고르기', listen: '듣고 뜻 고르기', mix: '섞어서' };
const modesFor = it => ['k2r', 'r2k', ...(it.read ? ['read'] : []), ...(canSpeak() ? ['listen'] : [])]; // 일본어 음성이 없는 기기에는 듣기 문제를 내지 않음
let qPrefs = { script: 'h', pool: 'learned', mode: 'mix', n: '20' };
try { Object.assign(qPrefs, JSON.parse(localStorage.getItem('langstudy:qprefs') || '{}')); } catch {}

function startReview() {
  const ids = dueIds();
  if (ids.length) startQuiz({ ids, mode: 'mix', n: Math.min(30, ids.length), title: '오늘의 복습' });
}

function quiz() {
  const word = qPrefs.script === 'w', unit = word ? '단어' : '글자';
  if (!word && qPrefs.mode === 'read') qPrefs.mode = 'mix';
  setCrumb([['홈', '#home'], ['일본어', '#ja'], ['퀴즈']]);
  const chips = (name, opts) => `<div class="chips">${Object.entries(opts).map(([v, l]) =>
    `<label><input type="radio" name="${name}" id="q-${name}-${v}" value="${v}" ${qPrefs[name] === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
  main.innerHTML = `
  <section class="intro"><p class="date">맞히고 틀린 기록이 복습 일정에 반영돼요</p><h1>퀴즈</h1></section>
  ${courseNav('ja-quiz')}
  <form class="form panel" id="qform">
    <fieldset><legend>배울 것</legend>${chips('script', { h: '히라가나', k: '가타카나', hk: '문자 둘 다', w: '단어' })}</fieldset>
    <fieldset><legend>범위</legend>${chips('pool', { learned: `배운 ${unit}`, due: `복습할 ${unit}`, all: '전체' })}</fieldset>
    <fieldset><legend>방식</legend>${chips('mode', word ? WORD_MODES : MODES)}</fieldset>
    <fieldset><legend>문제 수</legend>${chips('n', { 10: '10문제', 20: '20문제', 40: '40문제' })}</fieldset>
    <div class="formfoot"><p id="qinfo" class="muted"></p><button class="btn primary" id="qstart">시작</button></div>
  </form>`;
  const form = $('#qform');
  const pool = () => {
    qPrefs = Object.fromEntries(new FormData(form).entries());
    try { localStorage.setItem('langstudy:qprefs', JSON.stringify(qPrefs)); } catch {}
    const scripts = qPrefs.script === 'hk' ? ['h', 'k'] : [qPrefs.script];
    return scripts.flatMap(s => qPrefs.pool === 'all' ? itemsOf(s).map(i => i.id) : qPrefs.pool === 'due' ? dueIds().filter(id => ITEMS[id].script === s) : learnedIds(s))
      .filter(id => qPrefs.mode !== 'read' || ITEMS[id].read);
  };
  const info = () => {
    const n = pool().length, mute = qPrefs.mode === 'listen' && !canSpeak();
    $('#qinfo').textContent = mute ? '이 기기에는 일본어 음성이 없어 듣기 문제를 낼 수 없어요. 기기 설정에서 일본어 음성을 받으면 쓸 수 있어요.' : n ? `대상 ${unit} ${n}개` : qPrefs.pool === 'due' ? `오늘 복습할 ${unit}가 없어요.` : `아직 배운 ${unit}가 없어요. 커리큘럼에서 수업을 먼저 하거나 범위를 "전체"로 바꿔 보세요.`;
    $('#qstart').disabled = !n || mute;
  };
  form.addEventListener('change', e => { if (e.target.name === 'script' && (e.target.value === 'w') !== word) { pool(); quiz(); $(`#q-script-${qPrefs.script}`).focus(); } else info(); });
  info();
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ids = pool();
    if (ids.length) startQuiz({ ids, mode: qPrefs.mode, n: +qPrefs.n, title: '퀴즈' });
  });
}

// 단어의 보기: 같은 과에서 먼저, 모자라면 같은 묶음과 전체에서. 뜻이나 읽기가 겹치는 단어는 함께 내지 않음
const senses = it => it.ko.replace(/\([^)]*\)/g, '').split(',').map(s => s.trim());
const isVerb = it => /다$/.test(senses(it)[0]);
function wordOptions(item, mode) {
  const g = WORD_GROUPS.find(x => x.id === item.group), pick = [item];
  const near = [g.items, WORD_GROUPS.filter(x => x.part === g.part).flatMap(x => x.items), Object.keys(WORDS)];
  for (const same of [true, false]) for (const ids of near) for (const id of shuffle(ids)) {
    if (pick.length === 4) break;
    const o = ITEMS[id];
    if (same && isVerb(o) !== isVerb(item) || mode === 'read' && !o.read) continue;
    if (!pick.some(p => say(p) === say(o) || senses(p).some(s => senses(o).some(t => s.replace(/ /g, '') === t.replace(/ /g, ''))))) pick.push(o);
  }
  return shuffle(pick);
}

// 보기: 같은 문자·같은 종류에서 발음이 다른 글자 3개
function options(item, mode) {
  if (item.script === 'w') return wordOptions(item, mode);
  const same = Object.values(KANA).filter(o => o.script === item.script && o.ko !== item.ko);
  const near = same.filter(o => o.kind === item.kind);
  const pick = [];
  for (const o of shuffle(near.length >= 3 ? near : same)) {
    if (pick.length === 3) break;
    const key = mode === 'k2r' ? o.ko : o.char;
    if (!pick.some(p => (mode === 'k2r' ? p.ko : p.char) === key)) pick.push(o);
  }
  return shuffle([item, ...pick]);
}

function startQuiz({ ids, list, mode = 'mix', n = 20, title, lesson }) {
  if (!list) {
    const s = st().items;
    const ranked = shuffle(ids).sort((a, b) => ((s[a]?.b ?? -1) - (s[b]?.b ?? -1)));
    const chosen = shuffle(ranked.slice(0, n));
    while (chosen.length < n) chosen.push(ids[chosen.length % ids.length]);
    list = chosen.map(id => { const ms = modesFor(ITEMS[id]); return { id, mode: mode === 'mix' ? ms[Math.floor(Math.random() * ms.length)] : mode }; });
  }
  const back = lesson ? '#ja' : location.hash === '#ja-quiz' ? '#ja-quiz' : location.hash || '#home';
  session = { kind: 'quiz' };
  let q = 0, right = 0;
  const missed = [], retry = new Set();

  const ask = () => {
    const { id, mode } = list[q];
    const it = ITEMS[id];
    const opts = options(it, mode);
    const word = it.script === 'w', toKo = mode === 'k2r' || word && mode === 'listen';  // 보기가 한국어인지
    const prompt = mode === 'k2r' || mode === 'read' ? (word ? `<div class="wchar jp" style="--n:${[...it.char].length}">${it.char}</div>` : `<div class="prompt jp">${it.char}</div>`)
      : mode === 'r2k' ? (word ? `<div class="wko">${esc(it.ko)}</div>` : `<div class="prompt ko">${esc(it.ko)}</div><div class="muted">${esc(it.roma)}</div>`)
      : `<button class="btn primary listen" id="replay">소리 다시 듣기</button>`;
    main.innerHTML = `<div class="runner">
      ${runnerTop(title, q + 1, list.length, back)}
      <div class="card"><p class="muted small">${(word ? WORD_MODES : MODES)[mode]}</p>${prompt}</div>
      <div class="opts ${word ? 'w' : ''}">${opts.map((o, k) => `<button class="opt ${toKo ? '' : 'jp'}" data-id="${o.id}" aria-keyshortcuts="${k + 1}">
        ${toKo ? `${esc(o.ko)}${word ? '' : ` <small>${esc(o.roma)}</small>`}` : mode === 'read' ? o.read : word && o.read ? `${o.char} <small>${o.read}</small>` : o.char}</button>`).join('')}</div>
      <p class="feedback" id="fb" aria-live="polite"></p>
      <div class="rnav end"><button class="btn primary" id="next" hidden>다음</button></div></div>`;
    if (mode === 'listen') { speak(say(it)); $('#replay').addEventListener('click', () => speak(say(it))); }
    let done = false;
    const answer = btn => {
      if (done) return; done = true;
      const ok = btn.dataset.id === id;
      main.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (b.dataset.id === id) b.classList.add('right'); });
      const fb = $('#fb');
      if (ok) { right++; fb.className = 'feedback ok'; fb.textContent = `정답 · ${label(it)} = ${meaning(it)}`; }
      else {
        btn.classList.add('wrong'); fb.className = 'feedback no';
        fb.textContent = word ? `${label(it)} = ${it.ko}` : `${it.char} 는 "${it.ko}" (${it.roma})`;
        if (!missed.includes(id)) missed.push(id);
        if (lesson && !retry.has(id + mode)) { retry.add(id + mode); list.push({ id, mode }); }
      }
      // 수업 퀴즈에서 다시 나온 문제를 맞힌 것은 복습 일정에 반영하지 않음 (오늘 푼 문제 수에는 포함)
      store.update(s => grade(s, id, ok, !(lesson && ok && retry.has(id + mode))));
      if (mode !== 'listen') speak(say(it));
      const nx = $('#next'); nx.hidden = false; nx.focus();
      nx.addEventListener('click', () => { q++; q < list.length ? ask() : finish(); });
      if (ok) setTimeout(() => { if (document.contains(nx)) nx.click(); }, word ? 1300 : 900);
    };
    main.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => answer(b)));
    session.key = e => { if (/^[1-4]$/.test(e.key) && !done) main.querySelectorAll('.opt')[+e.key - 1]?.click(); };
  };

  const finish = () => {
    session = null;
    if (lesson) store.update(s => { s.lessons[lesson] = today(); });
    const total = list.length, p = pct(right, total);
    const ng = nextGroup();
    main.innerHTML = `<div class="runner">
      <div class="card result"><p class="muted">${esc(title)}</p><div class="bignum">${right}<small> / ${total}</small></div>
        <p>${p >= 90 ? '아주 잘했어요.' : p >= 70 ? '좋아요. 틀린 것만 한 번 더 봐요.' : '괜찮아요. 내일 복습에서 다시 나와요.'}</p></div>
      ${missed.length ? `<div><p class="label">틀린 것</p><div class="missed">${missed.map(id => `<button class="cell ${ITEMS[id].script === 'w' ? 'w' : ''}" data-id="${id}"><span class="jp">${ITEMS[id].char}</span><small>${esc(ITEMS[id].ko)}</small></button>`).join('')}</div></div>` : ''}
      <div class="rnav">${lesson ? `<a class="btn ghost" href="#ja">커리큘럼</a>${ng ? `<button class="btn primary" id="nextL">다음 수업 · <span class="${isWord(ng) ? '' : 'jp'}">${esc(ng.name)}</span></button>` : ''}`
        : `<a class="btn ghost" href="#home">홈</a><button class="btn primary" id="again">한 번 더</button>`}</div></div>`;
    main.querySelectorAll('.missed .cell').forEach(b => b.addEventListener('click', () => openSheet(b.dataset.id)));
    $('#nextL')?.addEventListener('click', () => startLesson(ng));
    $('#again')?.addEventListener('click', () => startQuiz({ list: shuffle(list), title }));
  };
  ask();
}
addEventListener('keydown', e => { if (session?.key && sheet.hidden) session.key(e); });

// 하루 브리핑의 '오늘 할 것' 카드에서 바로 복습이나 다음 수업을 열기
if (window.parent !== window) addEventListener('message', e => {
  const go = e.source === parent && e.data && e.data.briefingStudyGo;
  if (!go) return;
  const ng = nextGroup();
  if (go === 'review' && dueIds().length) startReview();
  else if (go === 'lesson' && ng) startLesson(ng);
});

route();
}
