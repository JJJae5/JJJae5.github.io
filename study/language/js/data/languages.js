// 공부할 언어와 커리큘럼(단계) 목록.
// 새 언어나 단계를 열 때는 여기에 항목을 추가하고 ready: true로 바꾼다.
import { GROUPS } from './ja-kana.js';
import { WORD_GROUPS, WORDS } from './ja-words.js';

export const LANGS = [
  {
    id: 'ja', name: '일본어', native: '日本語', goal: 'JLPT N5', ready: true, store: 'ja-kana',
    stages: [
      { id: 'kana', no: 1, name: '문자', desc: '히라가나와 가타카나를 소리와 함께 익혀요.', ready: true, groups: GROUPS },
      { id: 'vocab', no: 2, name: '단어와 한자', desc: `N5 수준에서 자주 쓰는 단어 ${Object.keys(WORDS).length}개를 하루 10개씩, 예문과 한자의 훈음까지 함께 익혀요. (JLPT는 공식 단어 목록을 내지 않아 기초 단어로 골랐어요.)`, ready: true, groups: WORD_GROUPS },
      { id: 'grammar', no: 3, name: '문법', desc: '한국어와 비교하며 조사부터 동사 활용까지.', ready: false,
        plan: ['は · が · を · に 조사', 'です · ます 문장', '형용사 두 종류', '동사 て형', '~たい · ~ている'] },
      { id: 'practice', no: 4, name: '실전', desc: '읽기·듣기 연습과 JLPT 형식 모의 문제.', ready: false,
        plan: ['짧은 글 읽기', '듣기 연습', 'N5 모의고사'] },
    ],
  },
  {
    id: 'en', name: '영어', native: 'English', goal: '준비 중', ready: false,
    note: '일본어 1단계가 자리 잡으면 같은 틀로 추가할게요.',
  },
];
export const langById = id => LANGS.find(l => l.id === id);
