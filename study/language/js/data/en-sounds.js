// 여행 영어의 첫 단계: 알파벳 이름과 글자가 내는 소리
//
// 알파벳 한 줄: 글자|이름(한글)|예시 단어|발음|뜻
const LETTERS = `
A a|에이|apple|애플|사과
B b|비|bus|버스|버스
C c|씨|cup|컵|컵
D d|디|door|도어|문
E e|이|egg|에그|달걀
F f|에프|food|푸드|음식
G g|지|gate|게이트|탑승구
H h|에이치|hotel|호우텔|호텔
I i|아이|ice|아이스|얼음
J j|제이|juice|주스|주스
K k|케이|key|키|열쇠
L l|엘|lunch|런치|점심
M m|엠|money|머니|돈
N n|엔|name|네임|이름
O o|오우|open|오우픈|열다
P p|피|park|파크|공원
Q q|큐|question|퀘스천|질문
R r|아르|room|룸|방
S s|에스|seat|씨트|자리
T t|티|taxi|택시|택시
U u|유|umbrella|엄브렐라|우산
V v|브이|visit|비짓|방문
W w|더블유|water|워러|물
X x|엑스|exit|엑씻|출구
Y y|와이|yes|예스|네
Z z|지 (z)|zero|지로우|0, 영`;

// 소리 한 줄: 글자|소리(한글)|설명|예시 단어|발음|뜻
const SOUNDS = `
# 짧은 모음
a (cat)|애|입을 옆으로 크게 벌려 '애'|bag|백|가방
e (bed)|에|짧게 '에'|bed|베드|침대
i (six)|이 (짧게)|힘을 빼고 짧은 '이'. '에'에 조금 가까움|six|씩스|여섯
o (hot)|아|미국식으로는 '오'보다 '아'에 가까움|hot|핫|뜨거운
u (bus)|어|짧게 '어'|bus|버스|버스
# 끝에 e 가 붙은 긴 모음
a_e|에이|끝의 e 는 소리가 없고, 앞의 a 를 이름대로 '에이'로|late|레잇|늦은
i_e|아이|i 를 이름대로 '아이'로|five|파이브|다섯
o_e|오우|o 를 이름대로 '오우'로|phone|포운|전화기
u_e|유|u 를 이름대로 '유'로. '우'로 줄 때도 있음|cute|큐트|귀여운
# 둘이 붙은 모음
ee · ea|이 (길게)|길게 '이–'|seat|씨트|자리
ai · ay|에이|둘 다 '에이'|train|트레인|기차
oa · ow|오우|'오우'. ow 는 '아우'로 읽는 단어도 있음|slow|슬로우|느린
oo|우|길게 '우–'. book 처럼 짧을 때도 있음|room|룸|방
ou · ow|아우|'아우'|house|하우스|집
oi · oy|오이|'오이'|toilet|토일럿|변기, 화장실
# 모음 뒤의 r
ar|아r|'아' 하고 혀를 안으로 말기|card|카드|카드
or|오r|'오' 하고 혀를 안으로 말기|order|오더|주문
er · ir · ur|어r|셋 다 '어' 하고 혀를 말기|turn|턴|돌다
air · are|에어r|'에어' 하고 혀를 말기|airport|에어포트|공항
# 둘이 붙은 자음
sh|쉬|조용히 하라고 할 때의 '쉬'|shop|샵|가게
ch|취|'취'|lunch|런치|점심
th (three)|쓰 (혀 끝을 물고)|혀 끝을 이 사이에 살짝 대고 바람만|three|쓰리|셋
th (this)|드 (혀 끝을 물고)|같은 자리에서 목소리를 넣어 '드'|this|디스|이것
ng|응|받침 'ㅇ'|morning|모닝|아침
ph|프 (f 소리)|p 와 h 가 만나면 f 소리|photo|포우로우|사진
# 한국어에 없는 소리
f|프 (윗니로 아랫입술)|윗니를 아랫입술에 대고 바람만. 'ㅍ'이 아님|coffee|커피|커피
v|브 (윗니로 아랫입술)|f 와 같은 자리에서 목소리를 넣기|visit|비짓|방문
r|르 (혀가 안 닿게)|혀를 말고 입천장에 닿지 않게|rice|라이스|밥
l|을르 (혀를 붙여서)|혀 끝을 윗니 뒤에 꼭 붙이기|light|라이트|불
z|즈 (울리는 s)|s 를 내면서 목을 울리기|size|싸이즈|크기
# 쓰지만 소리 나지 않는 글자
kn|느|맨 앞의 k 는 소리가 없음|know|노우|알다
wr|르|맨 앞의 w 는 소리가 없음|write|라이트|쓰다
igh|아이|gh 는 소리가 없음|right|라잇|오른쪽
lk|크|앞의 l 은 소리가 없음|walk|워크|걷다`;

export const SOUND_GROUPS = [];
export const SOUNDS_ALL = {};
const add = (g, it) => { SOUNDS_ALL[it.id] = { ...it, script: 's', group: g.id }; g.items.push(it.id); };
const letters = LETTERS.trim().split('\n').map(l => l.split('|'));
for (const [no, name, from, to] of [[1, '알파벳 A부터 M', 0, 13], [2, '알파벳 N부터 Z', 13, 26]]) {
  const g = { id: `a-${no}`, script: 's', kind: 'letter', name, items: [] };
  SOUND_GROUPS.push(g);
  for (const [char, ko, w, r, m] of letters.slice(from, to)) add(g, { id: 'a-' + char[2], kind: 'letter', char, ko, word: [w, r, m] });
}
for (const line of SOUNDS.trim().split('\n')) {
  if (line.startsWith('#')) { SOUND_GROUPS.push({ id: `s-${SOUND_GROUPS.length - 1}`, script: 's', kind: 'sound', name: line.slice(2), items: [] }); continue; }
  const [char, ko, note, w, r, m] = line.split('|');
  add(SOUND_GROUPS.at(-1), { id: 's-' + char.replace(/ /g, ''), kind: 'sound', char, ko, note, word: [w, r, m] });
}
