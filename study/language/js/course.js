// 일본어 과정의 수업과 배울 것 전체. 언어 공부 화면과 하루 브리핑의 '오늘 할 것' 카드가 함께 씀
import { GROUPS as KANA_GROUPS, ITEMS as KANA } from './data/ja-kana.js';
import { WORD_GROUPS, WORDS } from './data/ja-words.js';

export { KANA_GROUPS, WORD_GROUPS, KANA, WORDS };
export const GROUPS = [...KANA_GROUPS, ...WORD_GROUPS];
export const ITEMS = { ...KANA, ...WORDS };

export const isWord = g => g.script === 'w';
const stageOf = g => isWord(g) ? WORD_GROUPS : KANA_GROUPS;
export const lessonNo = g => stageOf(g).indexOf(g) + 1;
export const nextIn = (groups, lessons) => groups.find(g => !lessons[g.id]);
// 다음 수업: 문자를 먼저 끝내고 단어로. 문자를 건너뛰고 단어를 시작했으면 단어를 이어 감
export function nextLesson(lessons) {
  const kana = nextIn(KANA_GROUPS, lessons), word = nextIn(WORD_GROUPS, lessons);
  return WORD_GROUPS.some(g => lessons[g.id]) ? word || kana : kana || word;
}
