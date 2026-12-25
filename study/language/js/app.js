import { JA } from './ja.js';
import { EN } from './en.js';
import { LANGS, langById } from './data/languages.js';
import { createStore } from './store.js';
import { grade, isDue, level, streak, today, addDays, MASTER_BOX } from './srs.js';
import { speak, canSpeak } from './speech.js';
import { esc, shuffle, pct } from './util.js';

{
const $ = s => document.querySelector(s);
const main = $('#main'), sheet = $('#sheet'), crumb = $('#crumb');
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

let session = null; // 수업·퀴즈 진행 중에는 다른 기기 동기화로 화면을 다시 그리지 않음
// 언어마다 다른 부분(수업, 화면, 문제)은 ja.js 와 en.js 에. 여기서는 V() 로 지금 언어의 것을 씀
const VIEWS = { ja: JA, en: EN };
let lang = 'ja'; // 고른 언어 기억 (이 기기)
try { const l = localStorage.getItem('langstudy:lang'); if (langById(l)?.ready) lang = l; } catch {}
const V = () => VIEWS[lang];
const stores = Object.fromEntries(Object.values(VIEWS).map(v => [v.id, createStore(v.store, () => { if (!session) route(true); })]));
const store = () => stores[lang];
const SYNC = { local: '이 기기에 저장', connecting: '연결 중', synced: '폰·PC 동기화됨', saving: '저장 중', offline: '이 기기에만 저장됨' };
const showSync = () => { const el = $('#sync'), s = store().status(); el.textContent = SYNC[s] || s; el.dataset.s = s; };
Object.values(stores).forEach(s => { s.onStatus(showSync); s.connect(); });
function setLang(l) {
  lang = l; document.documentElement.dataset.course = l; showSync();
  try { localStorage.setItem('langstudy:lang', l); } catch {}
}

// ---------- 진도 계산 ----------
const st = () => store().get();
const itemsOf = s => Object.values(V().ITEMS).filter(i => i.script === s);
const learnedIds = s => itemsOf(s).filter(i => st().items[i.id] || st().lessons[i.group]).map(i => i.id);
const dueIds = () => Object.keys(st().items).filter(id => V().ITEMS[id] && isDue(st().items[id]));
const dueOn = day => Object.entries(st().items).filter(([id, it]) => V().ITEMS[id] && it.d && it.d <= day).length;
const nextGroup = () => V().nextLesson(st().lessons);
const doneIn = (gs, l = lang) => gs.filter(g => stores[l].get().lessons[g.id]).length;
const mastered = scripts => scripts.flatMap(itemsOf).filter(i => level(st().items[i.id]) === 'master').length;
const stageProgress = (stage, l = lang) => stage.ready ? pct(doneIn(stage.groups, l), stage.groups.length) : 0;

// ---------- 라우터 ----------
const ROUTES = { home, ja: course, 'ja-chart': chart, 'ja-words': words, 'ja-quiz': quiz, en: course, 'en-talk': book, 'en-words': words, 'en-quiz': quiz };
function route(stay) {  // stay: 다른 기기의 기록이 들어와 같은 화면을 다시 그릴 때
  const r = location.hash.slice(1);
  const name = ROUTES[r] ? r : 'home', l = name.split('-')[0];
  session = null;
  if (VIEWS[l] && l !== lang) setLang(l);
  closeSheet();
  ROUTES[name]();
  if (stay !== true) window.scrollTo(0, 0);
}
addEventListener('hashchange', () => route());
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
      const p = l.ready ? pct(l.stages.reduce((a, s) => a + stageProgress(s, l.id), 0), l.stages.length * 100) : 0;
      return `<button class="lang ${on ? 'on' : ''}" data-l="${l.id}" ${l.ready ? '' : 'disabled'} aria-pressed="${on}">
        <span class="native">${esc(l.native)}</span>
        <span class="lname">${esc(l.name)}</span>
        <span class="lgoal">${l.ready ? `${esc(l.goal)} · 전체 과정 ${p}%` : '준비 중'}</span>
      </button>`;
    }).join('')}</div>
  </section>
  <section id="dash">${L.ready ? dashboard(L) : ''}</section>`;
  main.querySelectorAll('.lang').forEach(b => b.addEventListener('click', () => {
    setLang(b.dataset.l);
    home();
  }));
  $('#goReview')?.addEventListener('click', () => startReview());
}

function dashboard(L) {
  const t = today(), tm = addDays(t, 1);
  const log = (st().log || {})[t] || { q: 0, r: 0, n: 0 };
  const doneToday = V().GROUPS.filter(g => st().lessons[g.id] === t);
  const due = dueIds().length, ng = nextGroup();
  const dueTm = dueOn(tm);
  const minutes = Math.max(5, Math.round((ng ? 8 : 0) + dueTm * 0.15));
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
      <p class="sub">${V().mastered.map(([name, scripts]) => `${name} <b>${mastered(scripts)}</b> / ${scripts.flatMap(itemsOf).length}`).join(' · ')}<br><span class="muted">복습 날마다 ${MASTER_BOX}번 연달아 맞혀, 다음 복습이 일주일 뒤로 넘어간 것</span></p>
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
        <li><span>새 수업</span><b class="jp">${ng ? `${V().tag(ng)} · ${esc(ng.name)}` : '모두 완료'}</b></li>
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
const courseNav = active => `<nav class="subnav">${V().nav.map(([h, t]) => `<a href="#${h}" class="${h === active ? 'on' : ''}">${t}</a>`).join('')}</nav>`;
const crumbs = name => setCrumb([['홈', '#home'], [langById(lang).name, '#' + lang], [name]]);

function course() {
  const L = langById(lang), v = V();
  setCrumb([['홈', '#home'], [L.name]]);
  const ng = nextGroup(), due = dueIds().length, other = v.other(ng, st().lessons);
  const row = g => {
    const done = st().lessons[g.id], next = ng && ng.id === g.id;
    return `<li><button class="lesson ${done ? 'done' : ''} ${next ? 'next' : ''}" data-g="${g.id}">
      <span class="n">${v.no(g)}</span>
      <span class="t ${v.nameCls(g)}">${esc(g.name)}</span>
      <span class="c jp">${v.row(g)}</span>
      <span class="s">${done ? '완료' : next ? '다음' : ''}</span></button></li>`;
  };
  main.innerHTML = `
  <section class="intro">
    <p class="date">${esc(L.native)} · ${esc(L.goal)} 과정</p>
    <h1>${esc(L.name)}</h1>
  </section>
  ${courseNav(lang)}
  <div class="continue">
    ${ng ? `<button class="next-card" id="goNext">
      <span class="muted">이어서 하기 · ${v.tag(ng)}</span>
      <span class="jp nm">${esc(ng.name)}</span>
      <span class="chars jp">${v.sample(ng)}</span>
      <span class="go">시작 →</span></button>` : `<div class="next-card"><span class="nm">${v.allDone}</span><span class="muted">복습과 퀴즈로 다져요.</span></div>`}
    <button class="next-card side" id="goReview2" ${due ? '' : 'disabled'}>
      <span class="muted">오늘 복습</span><span class="nm">${due}개</span><span class="go">${due ? '복습 →' : '없어요'}</span></button>
  </div>
  ${other ? `<button class="btn soft other" id="goOther">${other.html}</button>` : ''}
  <h2 class="label">커리큘럼</h2>
  <ol class="curri">${L.stages.map(s => `
    <li class="stage ${s.ready ? 'open' : 'soon'}">
      <${s.ready ? `details ${s.groups.includes(ng) ? 'open' : ''}` : 'div'}><${s.ready ? 'summary' : 'div'} class="shead">
        <span class="no">${s.no}</span>
        <div><h3>${esc(s.name)}</h3><p class="muted">${esc(s.desc)}</p></div>
        <span class="tag ${s.ready ? '' : 'gray'}">${s.ready ? `${doneIn(s.groups)} / ${s.groups.length} 수업` : '준비 중'}</span>
      </${s.ready ? 'summary' : 'div'}>
      ${s.ready ? v.lessons(s, row, doneIn) + '</details>' : `<ul class="plan">${s.plan.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`}
    </li>`).join('')}</ol>`;
  $('#goNext')?.addEventListener('click', () => startLesson(ng));
  $('#goOther')?.addEventListener('click', () => startLesson(other.g));
  $('#goReview2')?.addEventListener('click', () => startReview());
  main.querySelectorAll('.lesson').forEach(b => b.addEventListener('click', () => startLesson(v.GROUPS.find(g => g.id === b.dataset.g))));
}

// ---------- 단어장 ----------
const wordPart = { ja: JA.PARTS[0], en: EN.PARTS[0] };
let hideKo = false;
function words() {
  const v = V(), part = wordPart[lang];
  crumbs('단어장');
  main.innerHTML = `
  <section class="intro"><p class="date">단어를 누르면 소리와 예문이 나와요</p><h1>단어장</h1></section>
  ${courseNav(lang + '-words')}
  <div class="toolbar">
    <select class="btn ghost" id="wpart" aria-label="묶음">${v.PARTS.map(p => `<option ${p === part ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
    <button class="btn ghost" id="whide" aria-pressed="${hideKo}">${hideKo ? '뜻 보이기' : '뜻 가리기'}</button>
  </div>
  <p class="legend wl"><span><i class="new"></i>아직</span><span><i class="learning"></i>익히는 중</span><span><i class="master"></i>외움</span></p>
  ${v.WORD_GROUPS.filter(g => g.part === part).map(g => `<h2 class="label">${lang === 'ja' ? v.no(g) + '. ' : ''}${esc(g.name)}</h2>
  <ul class="wlist">${g.items.map(id => {
    const it = v.ITEMS[id];
    return `<li><button data-id="${id}"><i class="${level(st().items[id])}"></i><span class="jp">${v.wordRow(it)}</span><span class="ko">${hideKo ? '···' : esc(it.ko)}</span></button></li>`;
  }).join('')}</ul>`).join('')}`;
  $('#wpart').addEventListener('change', e => { wordPart[lang] = e.target.value; words(); });
  $('#whide').addEventListener('click', () => { hideKo = !hideKo; words(); $('#whide').focus(); });
  main.querySelectorAll('.wlist button').forEach(b => b.addEventListener('click', () => openSheet(b.dataset.id)));
}

// ---------- 회화집 (영어) ----------
function book() {
  const v = V(), b = v.book;
  crumbs('회화집');
  main.innerHTML = `
  <section class="intro"><p class="date">누르면 크게 보여 주고 읽어 줘요</p><h1>회화집</h1></section>
  ${courseNav(lang + '-talk')}
  <div class="toolbar">
    <select class="btn ghost" id="bunit" aria-label="상황">${v.units.map(u => `<option value="${u.id}" ${u.id === b.unit ? 'selected' : ''}>${u.no}. ${esc(u.name)}</option>`).join('')}</select>
    <input type="search" id="bfind" class="find" placeholder="찾기 (예: 화장실, water)" aria-label="문장 찾기" autocomplete="off" value="${esc(b.find)}">
  </div>
  <div id="blist"></div>`;
  const list = () => {
    const box = $('#blist'); box.innerHTML = v.bookList(); v.bindBook(box);
    box.querySelectorAll('.wlist button').forEach(x => x.addEventListener('click', () => openSheet(x.dataset.id, x.dataset.with)));
  };
  $('#bunit').addEventListener('change', e => { b.unit = e.target.value; b.find = $('#bfind').value = ''; list(); });
  $('#bfind').addEventListener('input', e => { b.find = e.target.value; list(); });
  list();
}

// ---------- 문자표 (일본어) ----------
let chartScript = 'h';
function chart() {
  const v = V();
  crumbs('문자표');
  const cell = id => {
    if (!id) return '<div class="cell gap"></div>';
    const it = v.ITEMS[id];
    return `<button class="cell ${level(st().items[id])}" data-id="${id}" aria-label="${it.char} ${it.ko}"><span class="jp">${it.char}</span><small>${it.ko}</small></button>`;
  };
  main.innerHTML = `
  <section class="intro"><p class="date">글자를 누르면 소리와 예시 단어가 나와요</p><h1>문자표</h1></section>
  ${courseNav('ja-chart')}
  <div class="toolbar">
    <div class="seg">${v.scripts.map(s => `<button aria-pressed="${s.id === chartScript}" data-s="${s.id}">${s.name}</button>`).join('')}</div>
    <p class="legend"><span><i class="new"></i>아직</span><span><i class="learning"></i>익히는 중</span><span><i class="master"></i>외움</span></p>
  </div>
  ${v.chart(chartScript, cell)}`;
  main.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => { chartScript = b.dataset.s; chart(); }));
  main.querySelectorAll('.cell[data-id]').forEach(b => b.addEventListener('click', () => openSheet(b.dataset.id)));
}

function bindSay(root) {
  root.querySelectorAll('[data-say]').forEach(b => b.addEventListener('click', async () => {
    const line = b.dataset.swap && root.querySelector('.line mark');  // 바꿔 말하기: 문장에도 넣어 보여 줌
    if (line) { line.textContent = b.dataset.swap; root.querySelectorAll('[data-swap]').forEach(x => x.classList.toggle('on', x === b)); }
    if (!(await speak(b.dataset.say, lang, { slow: !!b.dataset.slow })) && !line) b.textContent = '소리 없음';
  }));
}
function openSheet(id, swap) {  // swap: 바꿔 넣은 말로 열기 (회화집에서 그 말로 찾았을 때)
  const v = V(), it = v.ITEMS[id], rec = st().items[id];
  sheet.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-label="${esc(it.char)}">
    ${v.detail(it)}
    ${rec ? `<p class="muted small center">맞힘 ${rec.r} · 틀림 ${rec.w} · 다음 복습 ${rec.d <= today() ? '오늘' : rec.d.slice(5).replace('-', '/')}</p>` : ''}
    <div class="acts"><button class="btn primary" data-say="${esc(v.say(it))}">소리 듣기</button>${v.slow ? v.slow(it) : ''}${v.extra(it)}<button class="btn ghost" id="close">닫기</button></div></div>`;
  sheet.hidden = false;
  bindSay(sheet);
  $('#close').focus();
  $('#close').addEventListener('click', closeSheet);
  const sw = swap && [...sheet.querySelectorAll('[data-swap]')].find(b => b.dataset.swap === swap);
  if (sw) sw.click(); else speak(v.say(it), lang);
}
function closeSheet() { sheet.hidden = true; sheet.innerHTML = ''; }
sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

// ---------- 수업 ----------
function runnerTop(title, i, n, back) {
  return `<div class="rtop"><a class="btn ghost" href="${back}">닫기</a><span class="muted">${esc(title)}</span><span class="muted">${i} / ${n}</span></div>
    <div class="prog"><i style="width:${pct(i, n)}%"></i></div>`;
}
// 수업은 카드 여러 장(steps) 뒤에 확인 퀴즈. steps 가 없는 언어는 배울 것 하나에 카드 한 장
const cards = g => g.items.map(id => { const it = V().ITEMS[id]; return { say: V().say(it), html: `${V().detail(it)}<div class="acts"><button class="btn ghost" data-say="${esc(V().say(it))}">다시 듣기</button>${V().extra(it)}</div>` }; });
function startLesson(g) {
  const v = V(), steps = v.steps ? v.steps(g) : cards(g);
  crumbs(v.tag(g));
  let i = 0;
  session = { kind: 'lesson' };
  const show = () => {
    const s = steps[i];
    main.innerHTML = `<div class="runner">
      ${runnerTop(g.name, i + 1, steps.length, '#' + lang)}
      <div class="card">${s.html}</div>
      <div class="rnav"><button class="btn ghost" id="prev" ${i ? '' : 'disabled'}>이전</button>
        <button class="btn primary" id="next">${i === steps.length - 1 ? '확인 퀴즈' : v.nextWord ? v.nextWord(g) : g.script === 'w' ? '다음 단어' : '다음 글자'}</button></div></div>`;
    bindSay(main);
    s.mount?.(main);
    if (s.say) speak(s.say, lang); else v.hush?.();
    $('#prev').addEventListener('click', () => { i--; show(); });
    $('#next').addEventListener('click', () => {
      if (i < steps.length - 1) { i++; show(); return; }
      startQuiz({ list: v.lessonQuiz(g), title: `${g.name} 확인 퀴즈`, lesson: g.id });
    });
    $('#next').focus();
  };
  show();
}

// ---------- 퀴즈 ----------
const qPrefs = {};
for (const v of Object.values(VIEWS)) {
  qPrefs[v.id] = { ...v.prefs };
  try { Object.assign(qPrefs[v.id], JSON.parse(localStorage.getItem(v.prefsKey) || '{}')); } catch {}
  if (!v.kinds[qPrefs[v.id].script]) qPrefs[v.id] = { ...v.prefs };
}

function startReview() {
  const ids = dueIds();
  if (ids.length) startQuiz({ ids, mode: 'mix', n: Math.min(30, ids.length), title: '오늘의 복습' });
}

function quiz() {
  const v = V(), kind = v.kinds[qPrefs[lang].script], { unit, subj, modes } = kind;
  if (!modes[qPrefs[lang].mode]) qPrefs[lang].mode = 'mix';
  crumbs('퀴즈');
  const chips = (name, opts) => `<div class="chips">${Object.entries(opts).map(([v, l]) =>
    `<label><input type="radio" name="${name}" id="q-${name}-${v}" value="${v}" ${qPrefs[lang][name] === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
  main.innerHTML = `
  <section class="intro"><p class="date">맞히고 틀린 기록이 복습 일정에 반영돼요</p><h1>퀴즈</h1></section>
  ${courseNav(lang + '-quiz')}
  <form class="form panel" id="qform">
    <fieldset><legend>배울 것</legend>${chips('script', Object.fromEntries(Object.entries(v.kinds).map(([k, x]) => [k, x.name])))}</fieldset>
    <fieldset><legend>범위</legend>${chips('pool', { learned: `배운 ${unit}`, due: `복습할 ${unit}`, all: '전체' })}</fieldset>
    <fieldset><legend>방식</legend>${chips('mode', modes)}</fieldset>
    <fieldset><legend>문제 수</legend>${chips('n', { 10: '10문제', 20: '20문제', 40: '40문제' })}</fieldset>
    <div class="formfoot"><p id="qinfo" class="muted"></p><button class="btn primary" id="qstart">시작</button></div>
  </form>`;
  const form = $('#qform');
  const pool = () => {
    const p = qPrefs[lang] = Object.fromEntries(new FormData(form).entries());
    try { localStorage.setItem(v.prefsKey, JSON.stringify(p)); } catch {}
    const { scripts } = v.kinds[p.script];
    return scripts.flatMap(s => p.pool === 'all' ? itemsOf(s).map(i => i.id) : p.pool === 'due' ? dueIds().filter(id => v.ITEMS[id].script === s) : learnedIds(s))
      .filter(id => p.mode === 'mix' || p.mode === 'listen' || v.modesFor(v.ITEMS[id]).includes(p.mode));
  };
  const info = () => {
    const n = pool().length, mute = qPrefs[lang].mode === 'listen' && !canSpeak(lang), ln = lang === 'en' ? '영어' : langById(lang).name;
    $('#qinfo').textContent = mute ? `이 기기에는 ${ln} 음성이 없어 듣기 문제를 낼 수 없어요. 기기 설정에서 ${ln} 음성을 받으면 쓸 수 있어요.` : n ? `대상 ${unit} ${n}개` : qPrefs[lang].pool === 'due' ? `오늘 복습할 ${subj} 없어요.` : `아직 배운 ${subj} 없어요. 커리큘럼에서 수업을 먼저 하거나 범위를 "전체"로 바꿔 보세요.`;
    $('#qstart').disabled = !n || mute;
  };
  form.addEventListener('change', e => { if (e.target.name === 'script' && v.kinds[e.target.value].modes !== modes) { pool(); quiz(); $(`#q-script-${qPrefs[lang].script}`).focus(); } else info(); });
  info();
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ids = pool();
    if (ids.length) startQuiz({ ids, mode: qPrefs[lang].mode, n: +qPrefs[lang].n, title: '퀴즈' });
  });
}

function startQuiz({ ids, list, mode = 'mix', n = 20, title, lesson }) {
  const v = V(), from = store();  // 푸는 도중에 바깥에서 언어가 바뀌어도 이 언어에 기록
  if (!list) {
    const s = st().items;
    const ranked = shuffle(ids).sort((a, b) => ((s[a]?.b ?? -1) - (s[b]?.b ?? -1)));
    const chosen = shuffle(ranked.slice(0, n));
    while (chosen.length < n) chosen.push(ids[chosen.length % ids.length]);
    list = chosen.map(id => { const ms = v.modesFor(v.ITEMS[id]); return { id, mode: mode === 'mix' ? ms[Math.floor(Math.random() * ms.length)] : mode }; });
  }
  const back = lesson ? '#' + lang : location.hash || '#home';
  session = { kind: 'quiz' };
  let q = 0, right = 0;
  const missed = [], retry = new Set();

  const ask = () => {
    const { id, mode } = list[q], it = v.ITEMS[id], order = mode === 'order';
    const opts = order ? null : v.options(it, mode);
    main.innerHTML = `<div class="runner">
      ${runnerTop(title, q + 1, list.length, back)}
      <div class="card"><p class="muted small">${v.ask(it, mode)}</p>${mode === 'listen' ? '<button class="btn primary listen" id="replay">소리 다시 듣기</button>' : v.prompt(it, mode)}${order ? '<div class="slots" id="slots" aria-label="만든 문장"></div>' : ''}</div>
      ${order ? '<div class="tiles" id="tiles"></div>' : `<div class="opts ${opts.cls}">${opts.list.map((o, k) => `<button class="opt ${o.cls}" data-id="${esc(o.id)}" aria-keyshortcuts="${k + 1}">${o.html}</button>`).join('')}</div>`}
      <p class="feedback" id="fb" aria-live="polite"></p>
      <div class="rnav end">${order ? '<button class="btn primary" id="check" disabled>확인</button>' : ''}<button class="btn primary" id="next" hidden>다음</button></div></div>`;
    const sound = () => speak(v.say(it), lang);
    if (mode === 'listen') { sound(); $('#replay').addEventListener('click', sound); }
    let done = false;
    const mark = ok => {
      const fb = $('#fb');
      if (ok) { right++; fb.className = 'feedback ok'; fb.textContent = `정답 · ${v.right(it)}`; }
      else {
        fb.className = 'feedback no'; fb.textContent = v.wrong(it);
        if (!missed.includes(id)) missed.push(id);
        if (lesson && !retry.has(id + mode)) { retry.add(id + mode); list.push({ id, mode }); }
      }
      // 수업 퀴즈에서 다시 나온 문제를 맞힌 것은 복습 일정에 반영하지 않음 (오늘 푼 문제 수에는 포함)
      from.update(s => grade(s, id, ok, !(lesson && ok && retry.has(id + mode))));
      if (mode !== 'listen') sound();
      const nx = $('#next'); nx.hidden = false; nx.focus();
      nx.addEventListener('click', () => { q++; q < list.length ? ask() : finish(); });
      if (ok) setTimeout(() => { if (document.contains(nx)) nx.click(); }, v.pause(it));
    };
    const answer = btn => {
      if (done) return; done = true;
      const ok = btn.dataset.id === id;
      main.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (b.dataset.id === id) b.classList.add('right'); });
      if (!ok) btn.classList.add('wrong');
      mark(ok);
    };
    main.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => answer(b)));
    session.key = e => { if (/^[1-4]$/.test(e.key) && !done) main.querySelectorAll('.opt')[+e.key - 1]?.click(); };
    if (order) {  // 낱말을 눌러 문장 자리로 옮기고, 다시 누르면 되돌림
      const want = v.tokens(it), slots = $('#slots'), tiles = $('#tiles'), check = $('#check');
      let mix = shuffle(want); for (let k = 0; k < 5 && mix.join(' ') === want.join(' '); k++) mix = shuffle(want);
      mix.forEach(w => { const b = document.createElement('button'); b.className = 'btn tile jp'; b.textContent = w; tiles.append(b);
        b.addEventListener('click', () => { if (done) return; (b.parentNode === tiles ? slots : tiles).append(b); check.disabled = tiles.children.length > 0; }); });
      check.addEventListener('click', () => {
        if (done) return; done = true;
        const ok = [...slots.children].map(b => b.textContent).join(' ') === want.join(' ');
        slots.classList.add(ok ? 'right' : 'wrong'); check.hidden = true; mark(ok);
      });
    }
  };

  const finish = () => {
    session = null;
    if (lesson) from.update(s => { s.lessons[lesson] = today(); });
    const total = list.length, p = pct(right, total);
    const ng = nextGroup();
    main.innerHTML = `<div class="runner">
      <div class="card result"><p class="muted">${esc(title)}</p><div class="bignum">${right}<small> / ${total}</small></div>
        <p>${p >= 90 ? '아주 잘했어요.' : p >= 70 ? '좋아요. 틀린 것만 한 번 더 봐요.' : '괜찮아요. 내일 복습에서 다시 나와요.'}</p></div>
      ${missed.length ? `<div><p class="label">틀린 것</p><div class="missed">${missed.map(id => [id, v.missed(v.ITEMS[id])]).map(([id, m]) => `<button class="cell ${m.cls}" data-id="${id}"><span class="jp">${m.char}</span><small>${esc(m.ko)}</small></button>`).join('')}</div></div>` : ''}
      <div class="rnav">${lesson ? `<a class="btn ghost" href="#${lang}">커리큘럼</a>${ng ? `<button class="btn primary" id="nextL">다음 수업 · <span class="${v.nameCls(ng)}">${esc(ng.name)}</span></button>` : ''}`
        : `<a class="btn ghost" href="#home">홈</a><button class="btn primary" id="again">한 번 더</button>`}</div></div>`;
    main.querySelectorAll('.missed .cell').forEach(b => b.addEventListener('click', () => openSheet(b.dataset.id)));
    $('#nextL')?.addEventListener('click', () => startLesson(ng));
    $('#again')?.addEventListener('click', () => startQuiz({ list: shuffle(list), title }));
  };
  ask();
}
addEventListener('keydown', e => { if (session?.key && sheet.hidden) session.key(e); });

// 하루 브리핑의 '오늘 할 것' 카드에서 바로 복습이나 다음 수업을 열기 (open 은 그 언어의 첫 화면)
if (window.parent !== window) addEventListener('message', e => {
  const go = e.source === parent && e.data && e.data.briefingStudyGo;
  if (!go) return;
  if (VIEWS[e.data.lang]) setLang(e.data.lang);
  const ng = nextGroup();
  if (go === 'review' && dueIds().length) startReview();
  else if (go === 'lesson' && ng) startLesson(ng);
  else if (location.hash === '#' + lang) route();
  else location.hash = lang;
});

setLang(lang);
route();
}
