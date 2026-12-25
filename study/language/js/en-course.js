// 여행 영어 과정의 수업과 배울 것 전체. 언어 공부 화면과 하루 브리핑의 '오늘 할 것' 카드가 함께 씀
import { SOUND_GROUPS, SOUNDS_ALL } from './data/en-sounds.js';
import { WORD_GROUPS, WORDS } from './data/en-words.js';
import { GRAMMAR_GROUPS, GRAMMAR } from './data/en-grammar.js';
import { TALK_GROUPS, TALKS } from './data/en-talk.js';

// 단원: 여행하는 차례대로. 단원마다 단어 2과 → 문법 1과 → 회화 1과
export const PARTS = [
  { id: 'base', name: '첫걸음', desc: '인사, 가리키기, 숫자와 돈, 말이 막힐 때. 어디서나 쓰는 말이에요.', units: { hello: '인사와 내 소개', this: '이것저것 가리키기', number: '숫자와 돈', ask: '부탁하고 되묻기' } },
  { id: 'trip', name: '떠나서 도착하기', desc: '공항부터 호텔 방까지, 여행 첫날에 필요한 말이에요.', units: { airport: '공항', plane: '비행기 안', entry: '입국 심사', ride: '택시와 버스', hotel: '호텔' } },
  { id: 'enjoy', name: '먹고 사고 구경하기', desc: '주문하고, 고르고, 길을 묻고, 사진을 부탁해요.', units: { food: '식당', cafe: '카페', shop: '쇼핑', way: '길 찾기', sight: '관광과 사진' } },
  { id: 'care', name: '곤란할 때와 친해질 때', desc: '아프거나 잃어버렸을 때, 예약을 바꿀 때, 그리고 가벼운 수다.', units: { sick: '아플 때', lost: '잃어버렸을 때', change: '예약과 변경', chat: '여행지에서 수다' } },
];
export const UNITS = PARTS.flatMap(p => Object.entries(p.units).map(([id, name]) => ({ id, name, stage: p.id })));
UNITS.forEach((u, i) => {
  u.no = i + 1;
  u.groups = [...WORD_GROUPS, ...GRAMMAR_GROUPS, ...TALK_GROUPS].filter(g => g.unit === u.id);
  u.groups.forEach(g => { g.part = `${u.no}. ${u.name}`; });
});

export { SOUND_GROUPS, WORD_GROUPS, WORDS, TALK_GROUPS, TALKS };
export const UNIT_GROUPS = UNITS.flatMap(u => u.groups);
export const GROUPS = [...SOUND_GROUPS, ...UNIT_GROUPS];
export const ITEMS = { ...SOUNDS_ALL, ...WORDS, ...GRAMMAR, ...TALKS };

export const KIND = { word: '단어', grammar: '문법', talk: '회화' };
export const lessonTag = g => g.script === 's' ? `소리 ${SOUND_GROUPS.indexOf(g) + 1}과` : `${UNITS.find(u => u.id === g.unit).no}단원 ${KIND[g.kind]}`;
export const nextIn = (groups, lessons) => groups.find(g => !lessons[g.id]);
// 다음 수업: 소리를 먼저 끝내고 단원으로. 소리를 건너뛰고 단원을 시작했으면 단원을 이어 감
export function nextLesson(lessons) {
  const sound = nextIn(SOUND_GROUPS, lessons), unit = nextIn(UNIT_GROUPS, lessons);
  return UNIT_GROUPS.some(g => lessons[g.id]) ? unit || sound : sound || unit;
}
