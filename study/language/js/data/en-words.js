// 여행 영어의 단어: 여행 상황(단원) 18개에 20개씩, 한 과에 10개. 뜻·발음·예문은 직접 만들었음.
//
// 한 줄: 단어|한글 발음|뜻|예문|예문 뜻
// 한글 발음은 미국식에 가깝게 어림한 것. ' 바로 뒤 글자가 세게 읽는 곳(굵게 보임). 한 번에 읽는 짧은 단어에는 안 붙임
// '# 단원 | 과 이름' 부터 다음 # 앞까지가 한 과. 같은 단어를 두 번 넣지 않기 (단어가 기록의 이름표로 쓰임)
const TEXT = `
# hello | 인사말
hello|헬'로우|안녕하세요|Hello! Nice to meet you.|안녕하세요! 만나서 반가워요.
goodbye|굿'바이|안녕히 가세요, 안녕히 계세요|Goodbye! See you.|안녕히 가세요! 또 봐요.
thank you|'땡큐|고맙습니다|Thank you very much.|정말 고맙습니다.
you're welcome|유어 '웰컴|천만에요|You're welcome!|천만에요!
sorry|'쏘리|미안합니다|I'm sorry.|미안합니다.
excuse me|익스'큐즈 미|저기요, 실례합니다|Excuse me. Is this your bag?|저기요. 이거 당신 가방이에요?
yes|예스|네|Yes, please.|네, 부탁해요.
no|노우|아니요|No, thank you.|아니요, 괜찮아요.
please|플리즈|부탁할 때 붙이는 말|Water, please.|물 주세요.
okay|오우'케이|괜찮은, 알겠어요|It's okay.|괜찮아요.
# hello | 나와 사람들
I|아이|나, 저|I am a student.|저는 학생이에요.
you|유|너, 당신|You are kind.|당신은 친절하네요.
he|히|그 (남자)|He is my friend.|그는 제 친구예요.
she|쉬|그녀 (여자)|She is my mother.|그녀는 제 어머니예요.
we|위|우리|We are a family.|우리는 가족이에요.
they|데이|그들|They are Korean.|그들은 한국 사람이에요.
name|네임|이름|My name is Mina.|제 이름은 미나예요.
friend|프렌드|친구|This is my friend.|이쪽은 제 친구예요.
family|'패밀리|가족|I'm here with my family.|가족과 함께 왔어요.
Korean|코'리언|한국 사람, 한국어|I am Korean.|저는 한국 사람이에요.
# this | 가리키고 묻는 말
this|디스|이것|This, please.|이거 주세요.
that|댓|저것, 그것|What is that?|저건 뭐예요?
it|잇|그것|It is good.|그거 좋아요.
here|히어|여기|I am here.|저 여기 있어요.
there|데어|거기, 저기|It is over there.|저쪽에 있어요.
what|왓|무엇|What is this?|이건 뭐예요?
where|웨어|어디|Where are you?|어디예요?
who|후|누구|Who is she?|그녀는 누구예요?
when|웬|언제|When is it?|그게 언제예요?
how|하우|어떻게, 얼마나|How are you?|어떻게 지내세요?
# this | 늘 챙기는 물건
phone|포운|전화기, 휴대폰|This is my phone.|이건 제 휴대폰이에요.
bag|백|가방|Is this your bag?|이거 당신 가방이에요?
water|'워러|물|Water, please.|물 주세요.
money|'머니|돈|I have no money.|돈이 없어요.
card|카드|카드|Card, please.|카드로 할게요.
ticket|'티킷|표|Here is my ticket.|여기 제 표예요.
map|맵|지도|Is this a map?|이거 지도예요?
key|키|열쇠|This is my room key.|이건 제 방 열쇠예요.
umbrella|엄브'렐라|우산|I need an umbrella.|우산이 필요해요.
charger|'차저|충전기|Where is my charger?|제 충전기 어디 있어요?
# number | 숫자 1부터 10
one|원|1, 하나|One ticket, please.|표 한 장 주세요.
two|투|2, 둘|Two coffees, please.|커피 두 잔 주세요.
three|쓰리|3, 셋|I have three bags.|가방이 세 개 있어요.
four|포어|4, 넷|Four people, please.|네 명이요.
five|파이브|5, 다섯|It is five dollars.|5달러예요.
six|씩스|6, 여섯|My room number is six.|제 방 번호는 6이에요.
seven|'쎄븐|7, 일곱|I need seven tickets.|표 일곱 장이 필요해요.
eight|에잇|8, 여덟|It is eight o'clock.|8시예요.
nine|나인|9, 아홉|Bus nine, please.|9번 버스요.
ten|텐|10, 열|Ten minutes, please.|10분만요.
# number | 큰 숫자와 돈
eleven|일'레븐|11, 열하나|It is eleven dollars.|11달러예요.
twelve|트웰브|12, 열둘|It is twelve o'clock.|12시예요.
thirteen|써'틴|13, 열셋|Gate thirteen, please.|13번 게이트요.
twenty|'트웨니|20, 스물|It is twenty dollars.|20달러예요.
thirty|'써리|30, 서른|It is six thirty.|6시 30분이에요.
fifty|'피프티|50, 쉰|Here is fifty dollars.|여기 50달러요.
hundred|'헌드레드|100, 백|It is one hundred dollars.|100달러예요.
thousand|'싸우전드|1,000, 천|It is two thousand won.|2천 원이에요.
dollar|'달러|달러|I have one dollar.|1달러 있어요.
cent|쎈트|센트 (1달러의 100분의 1)|It is fifty cents.|50센트예요.
# ask | 꼭 필요한 동사
want|원트|원하다|I want this.|이거 원해요.
need|니드|필요하다|I need a taxi.|택시가 필요해요.
have|해브|가지고 있다|I have a ticket.|표가 있어요.
like|라이크|좋아하다|I like coffee.|커피를 좋아해요.
know|노우|알다|I don't know.|몰라요.
go|고우|가다|Let's go.|갑시다.
come|컴|오다|Come here, please.|이리 와 주세요.
eat|잇|먹다|I want to eat.|먹고 싶어요.
drink|드링크|마시다|I drink water.|저는 물을 마셔요.
buy|바이|사다|I want to buy this.|이거 사고 싶어요.
# ask | 말이 막힐 때
help|헬프|돕다, 도움|Help me, please.|도와주세요.
speak|스피크|말하다|Do you speak Korean?|한국어 하세요?
English|'잉글리쉬|영어|I speak a little English.|영어를 조금 해요.
understand|언더'스탠드|이해하다|I don't understand.|이해가 안 돼요.
again|어'겐|다시|Say it again, please.|다시 말해 주세요.
slowly|'슬로울리|천천히|Slowly, please.|천천히요.
write|라이트|쓰다|Write it here, please.|여기에 써 주세요.
show|쇼우|보여 주다|Show me, please.|보여 주세요.
wait|웨잇|기다리다|Wait a minute, please.|잠시만 기다려 주세요.
question|'퀘스천|질문|I have a question.|질문이 있어요.
# airport | 공항에서 보는 말
airport|'에어포트|공항|Where is the airport?|공항이 어디예요?
passport|'패스포트|여권|Passport, please.|여권 주세요.
flight|플라이트|비행편|My flight is at ten.|제 비행기는 10시예요.
airline|'에어라인|항공사|What airline is it?|어느 항공사예요?
gate|게이트|탑승구|Where is gate five?|5번 탑승구가 어디예요?
baggage|'배기지|수하물, 짐|Where is my baggage?|제 짐이 어디 있어요?
suitcase|'숫케이스|여행 가방|My suitcase is black.|제 여행 가방은 검은색이에요.
seat|씨트|자리, 좌석|Is this my seat?|여기가 제 자리예요?
boarding pass|'보어딩 패스|탑승권|Here is my boarding pass.|여기 제 탑승권이에요.
counter|'카운터|창구, 카운터|Go to counter ten.|10번 창구로 가세요.
# airport | 탑승 수속
window|'윈도우|창문, 창가|A window seat, please.|창가 자리로 주세요.
aisle|아일|통로 (s는 소리 안 남)|An aisle seat, please.|통로 자리로 주세요.
departure|디'파춰|출발|What is the departure time?|출발 시간이 언제예요?
arrival|어'라이벌|도착|This is the arrival gate.|여기는 도착 게이트예요.
delayed|딜'레이드|늦어진, 지연된|My flight is delayed.|제 비행기가 지연됐어요.
early|'얼리|이른, 일찍|I am early.|저 일찍 왔어요.
late|레잇|늦은, 늦게|I'm sorry. I am late.|미안해요. 늦었어요.
line|라인|줄|Is this the line?|이게 줄이에요?
check in|체크 '인|탑승 수속하다, 숙소에 들어가다|I want to check in.|체크인하고 싶어요.
carry-on|'캐리 온|기내에 들고 타는 짐|This is my carry-on.|이건 기내용 짐이에요.
# plane | 기내에서 받는 것
blanket|'블랭킷|담요|A blanket, please.|담요 주세요.
pillow|'필로우|베개|I need a pillow.|베개가 필요해요.
headphones|'헤드포운즈|헤드폰|My headphones don't work.|헤드폰이 안 돼요.
meal|밀|식사|When is the meal?|식사는 언제예요?
chicken|'치킨|닭고기|Chicken, please.|닭고기로 주세요.
beef|비프|소고기|Beef or chicken?|소고기요, 닭고기요?
juice|주스|주스|Orange juice, please.|오렌지 주스 주세요.
tea|티|차|Hot tea, please.|따뜻한 차 주세요.
snack|스낵|간식|Do you have a snack?|간식 있어요?
restroom|'레스트룸|화장실|Where is the restroom?|화장실이 어디예요?
# plane | 기내에서 하는 말
seat belt|'씨트 벨트|안전벨트|My seat belt is broken.|제 안전벨트가 고장 났어요.
sleep|슬립|자다|I want to sleep.|자고 싶어요.
cold|코울드|추운, 차가운|I'm cold.|추워요.
hot|핫|더운, 뜨거운|It's too hot.|너무 더워요.
open|'오우픈|열다, 문을 연|Open the window, please.|창문을 열어 주세요.
close|클로우즈|닫다|Close the door, please.|문을 닫아 주세요.
turn on|턴 '온|켜다|Turn on the light, please.|불을 켜 주세요.
turn off|턴 '오프|끄다|Turn off your phone, please.|휴대폰을 꺼 주세요.
pen|펜|펜|Do you have a pen?|펜 있어요?
landing|'랜딩|착륙|The landing is at nine.|착륙은 9시예요.
# entry | 입국 심사
visit|'비짓|방문하다, 방문|I'm here to visit a friend.|친구를 만나러 왔어요.
vacation|베이'케이션|휴가|I'm on vacation.|휴가 왔어요.
business|'비즈니스|일, 사업|I'm here on business.|일 때문에 왔어요.
stay|스테이|머무르다|I stay at a hotel.|호텔에 묵어요.
day|데이|날, 하루|I'm here for five days.|5일 동안 있어요.
week|위크|주, 일주일|I'm here for one week.|일주일 있어요.
month|먼쓰|달, 한 달|I'm here for one month.|한 달 있어요.
alone|얼'로운|혼자|I'm alone.|혼자예요.
address|'애드레스|주소|This is the hotel address.|이게 호텔 주소예요.
officer|'오피써|공무원, 경찰관|Hello, officer.|안녕하세요, 심사관님.
# entry | 세관과 날짜
customs|'커스텀즈|세관|Where is customs?|세관이 어디예요?
declare|디'클레어|신고하다|I have nothing to declare.|신고할 것이 없어요.
food|푸드|음식|It is Korean food.|한국 음식이에요.
gift|기프트|선물|It is a gift.|선물이에요.
exchange|익스'체인지|환전하다, 바꾸다|I want to exchange money.|환전하고 싶어요.
today|투'데이|오늘|I arrived today.|오늘 도착했어요.
tomorrow|투'마로우|내일|See you tomorrow.|내일 봐요.
yesterday|'예스터데이|어제|I came yesterday.|어제 왔어요.
now|나우|지금|I need it now.|지금 필요해요.
first|퍼스트|첫 번째, 처음의|This is my first visit.|첫 방문이에요.
# ride | 탈것
taxi|'택시|택시|I need a taxi.|택시가 필요해요.
bus|버스|버스|Where is the bus?|버스가 어디 있어요?
subway|'썹웨이|지하철|I go by subway.|저는 지하철로 가요.
train|트레인|기차|The train is late.|기차가 늦네요.
station|'스테이션|역|Is this the station?|여기가 역이에요?
stop|스탑|정류장, 멈추다|Stop here, please.|여기서 세워 주세요.
driver|'드라이버|운전기사|The driver is kind.|기사님이 친절해요.
fare|페어|교통 요금|How much is the fare?|요금이 얼마예요?
far|파|먼|Is it far from here?|여기서 멀어요?
near|니어|가까운|It is near the hotel.|호텔에서 가까워요.
# ride | 타고 내리기
street|스트릿|거리, 길|What street is this?|여기가 무슨 거리예요?
downtown|다운'타운|시내|I want to go downtown.|시내에 가고 싶어요.
transfer|'트랜스퍼|갈아타다, 환승|Where do I transfer?|어디서 갈아타요?
get on|겟 '온|타다|Get on the bus.|버스에 타세요.
get off|겟 '오프|내리다|I get off here.|저 여기서 내려요.
next|넥스트|다음의|The next train is at two.|다음 기차는 2시예요.
last|래스트|마지막의|When is the last bus?|막차가 언제예요?
minute|'미닛|분|It takes ten minutes.|10분 걸려요.
hour|'아워|시간 (h는 소리 안 남)|It takes one hour.|한 시간 걸려요.
fast|패스트|빠른, 빨리|The train is fast.|기차가 빨라요.
# hotel | 체크인
hotel|호우'텔|호텔|I'm at the hotel.|호텔에 있어요.
reservation|레저'베이션|예약|I have a reservation.|예약했어요.
room|룸|방|One room, please.|방 하나 주세요.
floor|플로어|층, 바닥|My room is on the third floor.|제 방은 3층이에요.
elevator|'엘리베이러|엘리베이터|Where is the elevator?|엘리베이터가 어디예요?
breakfast|'브렉퍼스트|아침 식사|What time is breakfast?|아침 식사는 몇 시예요?
lobby|'라비|로비|I'm in the lobby.|로비에 있어요.
night|나이트|밤, 박|Two nights, please.|2박이요.
bed|베드|침대|I need two beds.|침대 두 개가 필요해요.
front desk|프런트 '데스크|안내 데스크, 프런트|Call the front desk.|프런트에 전화하세요.
# hotel | 방에서
towel|'타월|수건|Two towels, please.|수건 두 장 주세요.
shower|'샤워|샤워|The shower is cold.|샤워 물이 차가워요.
toilet paper|'토일럿 페이퍼|화장지|There is no toilet paper.|화장지가 없어요.
air conditioner|'에어 컨디셔너|에어컨|The air conditioner is too cold.|에어컨이 너무 추워요.
light|라이트|불, 전등|The light is broken.|전등이 고장 났어요.
Wi-Fi|'와이파이|와이파이|Do you have Wi-Fi?|와이파이 있어요?
password|'패스워드|비밀번호|What is the password?|비밀번호가 뭐예요?
broken|'브로우큰|고장 난|The TV is broken.|TV가 고장 났어요.
clean|클린|깨끗한, 청소하다|The room is clean.|방이 깨끗해요.
quiet|'콰이엇|조용한|I want a quiet room.|조용한 방을 원해요.
# food | 식당에서
restaurant|'레스토런트|식당|Is there a good restaurant?|좋은 식당 있어요?
menu|'메뉴|메뉴판|Menu, please.|메뉴판 주세요.
order|'오더|주문하다, 주문|I'm ready to order.|주문할게요.
table|'테이블|테이블, 자리|A table for two, please.|두 명 자리 부탁해요.
server|'써버|종업원|The server is coming.|종업원이 오고 있어요.
check|첵|계산서|Check, please.|계산서 주세요.
tip|팁|팁, 봉사료|Is the tip included?|팁이 포함돼 있어요?
fork|포크|포크|I need a fork.|포크가 필요해요.
spoon|스푼|숟가락|A spoon, please.|숟가락 주세요.
napkin|'냅킨|냅킨|More napkins, please.|냅킨 더 주세요.
# food | 음식과 맛
steak|스테이크|스테이크|I'd like a steak.|스테이크 주세요.
salad|'샐러드|샐러드|A salad, please.|샐러드 주세요.
soup|숲|수프, 국|The soup is hot.|수프가 뜨거워요.
rice|라이스|밥, 쌀|Do you have rice?|밥 있어요?
noodles|'누들즈|국수, 면|I like noodles.|저는 국수를 좋아해요.
vegetable|'베지터블|채소|I eat vegetables.|저는 채소를 먹어요.
spicy|'스파이시|매운|Is it spicy?|그거 매워요?
salty|'쏠티|짠|It's too salty.|너무 짜요.
sweet|스윗|단|It is very sweet.|아주 달아요.
delicious|딜'리셔스|아주 맛있는|It is delicious.|정말 맛있어요.
# cafe | 마실 것
coffee|'커피|커피|One coffee, please.|커피 한 잔 주세요.
iced|아이스트|얼음을 넣은|An iced coffee, please.|아이스커피 주세요.
milk|밀크|우유|Coffee with milk, please.|우유 넣은 커피 주세요.
sugar|'슈거|설탕|No sugar, please.|설탕 빼 주세요.
ice|아이스|얼음|No ice, please.|얼음 빼 주세요.
cup|컵|컵, 잔|One more cup, please.|컵 하나 더 주세요.
straw|스트로|빨대|Do you have a straw?|빨대 있어요?
small|스몰|작은|A small coffee, please.|작은 커피로 주세요.
medium|'미디엄|중간의|A medium, please.|중간 크기로 주세요.
large|라지|큰|A large juice, please.|큰 주스로 주세요.
# cafe | 간단한 끼니
bread|브레드|빵|I like this bread.|이 빵이 좋아요.
sandwich|'쌘드위치|샌드위치|A sandwich, please.|샌드위치 주세요.
burger|'버거|햄버거|One burger, please.|햄버거 하나 주세요.
fries|프라이즈|감자튀김|Burger and fries, please.|햄버거랑 감자튀김 주세요.
cheese|치즈|치즈|No cheese, please.|치즈 빼 주세요.
egg|에그|달걀|I don't eat eggs.|저는 달걀을 안 먹어요.
sauce|쏘스|소스|More sauce, please.|소스 더 주세요.
lunch|런치|점심|Lunch is at twelve.|점심은 12시예요.
dinner|'디너|저녁 식사|Dinner is at seven.|저녁은 7시예요.
to go|투 '고우|포장해서, 가져갈|Two coffees to go, please.|커피 두 잔 포장해 주세요.
# shop | 사고 계산하기
store|스토어|가게|The store is open.|가게가 열려 있어요.
price|프라이스|가격|What is the price?|가격이 얼마예요?
sale|쎄일|할인, 세일|Is this on sale?|이거 세일해요?
cheap|칩|싼|This one is cheap.|이건 싸네요.
expensive|익스'펜시브|비싼|It's too expensive.|너무 비싸요.
cash|캐쉬|현금|Can I pay in cash?|현금으로 내도 돼요?
receipt|리'씨트|영수증 (p는 소리 안 남)|Receipt, please.|영수증 주세요.
refund|'리펀드|환불|I want a refund.|환불하고 싶어요.
size|싸이즈|크기, 치수|What size is this?|이거 무슨 사이즈예요?
try on|트라이 '온|입어 보다, 신어 보다|Can I try on this shirt?|이 셔츠 입어 봐도 돼요?
# shop | 옷과 색
shirt|셔트|셔츠|I like this shirt.|이 셔츠 마음에 들어요.
pants|팬츠|바지|These pants are long.|이 바지는 길어요.
shoes|슈즈|신발|These shoes are small.|이 신발은 작아요.
hat|햇|모자|How much is this hat?|이 모자 얼마예요?
color|'컬러|색|I like this color.|이 색 마음에 들어요.
black|블랙|검은색|Do you have it in black?|이거 검은색 있어요?
white|와이트|흰색|I want a white shirt.|흰 셔츠를 원해요.
red|레드|빨간색|The red one, please.|빨간 걸로 주세요.
blue|블루|파란색|I like the blue one.|파란 게 좋아요.
pretty|'프리티|예쁜|It is very pretty.|아주 예뻐요.
# way | 방향
left|레프트|왼쪽|Turn left.|왼쪽으로 도세요.
right|라잇|오른쪽, 맞는|It is on the right.|오른쪽에 있어요.
straight|스트레잇|똑바로|Go straight.|똑바로 가세요.
corner|'코너|모퉁이|Turn right at the corner.|모퉁이에서 오른쪽으로 도세요.
block|블락|한 구역 (길과 길 사이)|Go two blocks.|두 블록 가세요.
cross|크로스|건너다|Cross the street.|길을 건너세요.
bridge|브리쥐|다리|Cross the bridge.|다리를 건너세요.
building|'빌딩|건물|It is a tall building.|높은 건물이에요.
entrance|'엔트런스|입구|Where is the entrance?|입구가 어디예요?
exit|'엑씻|출구|Where is the exit?|출구가 어디예요?
# way | 위치와 장소
next to|'넥스트 투|바로 옆에|It is next to the bank.|은행 옆에 있어요.
across from|어'크로스 프럼|맞은편에|It is across from the park.|공원 맞은편에 있어요.
behind|비'하인드|뒤에|It is behind the hotel.|호텔 뒤에 있어요.
in front of|인 '프런트 어브|앞에|I'm in front of the store.|가게 앞에 있어요.
between|비'트윈|사이에|It is between the bank and the store.|은행과 가게 사이에 있어요.
bank|뱅크|은행|Is there a bank near here?|이 근처에 은행 있어요?
pharmacy|'파머씨|약국|I need a pharmacy.|약국에 가야 해요.
convenience store|컨'비니언스 스토어|편의점|Where is the convenience store?|편의점이 어디예요?
park|파크|공원|The park is beautiful.|공원이 아름다워요.
walk|워크|걷다 (l은 소리 안 남)|Can I walk there?|거기 걸어갈 수 있어요?
# sight | 가 볼 곳
museum|뮤'지엄|박물관|The museum is closed today.|박물관은 오늘 문을 닫았어요.
beach|비치|해변|Let's go to the beach.|해변에 갑시다.
mountain|'마운튼|산|The mountain is high.|산이 높아요.
river|'리버|강|There is a river.|강이 있어요.
market|'마킷|시장|I want to see the market.|시장을 보고 싶어요.
castle|'캐쓸|성 (t는 소리 안 남)|The castle is old.|성이 오래됐어요.
tower|'타워|탑, 타워|I see the tower.|타워가 보여요.
tour|투어|관광, 투어|How long is the tour?|투어는 얼마나 걸려요?
guide|가이드|안내인, 안내서|Our guide is kind.|우리 안내인은 친절해요.
view|뷰|전망, 경치|The view is great.|전망이 정말 좋아요.
# sight | 표와 사진
picture|'픽춰|사진, 그림|Can I take a picture?|사진 찍어도 돼요?
beautiful|'뷰리풀|아름다운|It is beautiful here.|여기 아름답네요.
famous|'페이머스|유명한|Is it famous?|그거 유명해요?
free|프리|무료인, 한가한|Is it free?|무료예요?
adult|어'덜트|어른|Two adults, please.|어른 두 명이요.
child|촤일드|아이|One child, please.|아이 한 명이요.
start|스타트|시작하다|When does it start?|언제 시작해요?
end|엔드|끝나다, 끝|When does it end?|언제 끝나요?
weather|'웨더|날씨|The weather is good.|날씨가 좋아요.
souvenir|수버'니어|기념품|I want to buy a souvenir.|기념품을 사고 싶어요.
# sick | 몸
head|헤드|머리|My head hurts.|머리가 아파요.
stomach|'스터먹|배, 위|My stomach hurts.|배가 아파요.
throat|쓰로우트|목 (목구멍)|My throat hurts.|목이 아파요.
tooth|투쓰|이, 치아|My tooth hurts.|이가 아파요.
back|백|등, 허리|My back hurts.|허리가 아파요.
leg|레그|다리|My leg hurts.|다리가 아파요.
arm|암|팔|My arm is okay.|팔은 괜찮아요.
foot|풋|발|My foot hurts.|발이 아파요.
hand|핸드|손|Wash your hands.|손을 씻으세요.
eye|아이|눈|My eyes are red.|눈이 빨개요.
# sick | 아플 때
sick|씩|아픈, 병난|I'm sick.|아파요.
hurt|허트|아프다, 다치다|It hurts here.|여기가 아파요.
fever|'피버|열|I have a fever.|열이 나요.
cough|커프|기침, 기침하다|I have a cough.|기침이 나요.
headache|'헤데익|두통|I have a headache.|머리가 아파요.
medicine|'메디슨|약|I need some medicine.|약이 필요해요.
doctor|'닥터|의사|I need a doctor.|의사가 필요해요.
hospital|'하스피틀|병원|Take me to the hospital.|병원으로 데려다주세요.
allergic|얼'러직|알레르기가 있는|I'm allergic to eggs.|달걀 알레르기가 있어요.
dizzy|'디지|어지러운|I feel dizzy.|어지러워요.
# lost | 사고가 났을 때
lost|로스트|잃어버린, 길을 잃은|I'm lost.|길을 잃었어요.
stolen|'스토울른|도둑맞은|My bag was stolen.|가방을 도둑맞았어요.
wallet|'월릿|지갑|I can't find my wallet.|지갑을 못 찾겠어요.
police|펄'리스|경찰|Call the police, please.|경찰을 불러 주세요.
embassy|'엠버씨|대사관|Where is the Korean embassy?|한국 대사관이 어디예요?
emergency|이'머전씨|응급 상황|This is an emergency.|응급 상황이에요.
accident|'액씨던트|사고|There was an accident.|사고가 났어요.
fire|'파이어|불, 화재|Fire! Get out!|불이야! 나가요!
dangerous|'데인저러스|위험한|Is it dangerous?|위험해요?
careful|'케어풀|조심하는|Be careful!|조심하세요!
# lost | 찾고 부탁하기
find|파인드|찾다|I can't find my phone.|휴대폰을 못 찾겠어요.
look for|'룩 포|찾아보다|Can you look for my bag?|제 가방 좀 찾아봐 주시겠어요?
call|콜|전화하다, 부르다|Please call me.|저에게 전화해 주세요.
problem|'프라블럼|문제|I have a problem.|문제가 있어요.
locked|락트|잠긴|The door is locked.|문이 잠겼어요.
someone|'썸원|누군가|Someone took my bag.|누가 제 가방을 가져갔어요.
insurance|인'슈어런스|보험|I have travel insurance.|여행자 보험이 있어요.
copy|'카피|복사본, 복사하다|This is a copy of my passport.|제 여권 사본이에요.
safe|쎄이프|안전한, 금고|Is it safe at night?|밤에 안전해요?
report|리'포트|신고하다, 신고서|I need a police report.|경찰 신고서가 필요해요.
# change | 예약과 시간
book|북|예약하다, 책|I want to book a room.|방을 예약하고 싶어요.
cancel|'캔쓸|취소하다|I want to cancel it.|취소하고 싶어요.
change|체인지|바꾸다, 잔돈|I want to change my flight.|비행편을 바꾸고 싶어요.
confirm|컨'펌|확인하다|Please confirm my booking.|제 예약을 확인해 주세요.
available|어'베일러블|이용할 수 있는, 비어 있는|Is this seat available?|이 자리 비었어요?
date|데이트|날짜|What is the date today?|오늘 며칠이에요?
time|타임|시간|What time is it?|몇 시예요?
morning|'모닝|아침|Good morning.|좋은 아침이에요.
afternoon|애프터'눈|오후|Good afternoon.|안녕하세요. (오후)
evening|'이브닝|저녁|Good evening.|안녕하세요. (저녁)
# change | 요일
Monday|'먼데이|월요일|See you on Monday.|월요일에 봐요.
Tuesday|'튜즈데이|화요일|Today is Tuesday.|오늘은 화요일이에요.
Wednesday|'웬즈데이|수요일 (첫 d는 소리 안 남)|I leave on Wednesday.|수요일에 떠나요.
Thursday|'써즈데이|목요일|Is it open on Thursday?|목요일에 문 열어요?
Friday|'프라이데이|금요일|My flight is on Friday.|제 비행기는 금요일이에요.
Saturday|'쌔러데이|토요일|Let's meet on Saturday.|토요일에 만나요.
Sunday|'썬데이|일요일|The bank is closed on Sunday.|은행은 일요일에 쉬어요.
weekend|'위켄드|주말|Have a nice weekend.|주말 잘 보내세요.
holiday|'할러데이|공휴일|Is today a holiday?|오늘 공휴일이에요?
later|'레이러|나중에|See you later.|나중에 봐요.
# chat | 내 이야기
travel|'트래블|여행하다, 여행|I like to travel.|저는 여행을 좋아해요.
country|'컨트리|나라|Korea is a small country.|한국은 작은 나라예요.
city|'씨리|도시|I like this city.|이 도시가 좋아요.
job|잡|직업|What is your job?|직업이 뭐예요?
work|워크|일하다|I work at a bank.|저는 은행에서 일해요.
live|리브|살다|I live in Korea.|저는 한국에 살아요.
hobby|'하비|취미|My hobby is music.|제 취미는 음악이에요.
movie|'무비|영화|I like Korean movies.|한국 영화를 좋아해요.
music|'뮤직|음악|What music do you like?|어떤 음악 좋아해요?
language|'랭귀지|언어|English is a hard language.|영어는 어려운 언어예요.
# chat | 기분과 맞장구
happy|'해피|행복한|I'm very happy.|아주 행복해요.
tired|'타이어드|피곤한|I'm a little tired.|조금 피곤해요.
hungry|'헝그리|배고픈|I'm hungry.|배고파요.
thirsty|'써스티|목마른|I'm thirsty.|목말라요.
fun|펀|재미, 재미있는|It was fun.|재미있었어요.
great|그레잇|아주 좋은|That's great!|정말 좋네요!
nice|나이스|좋은, 친절한|You are very nice.|정말 친절하시네요.
really|'릴리|정말로|Really? That's great!|정말요? 잘됐네요!
maybe|'메이비|아마, 어쩌면|Maybe later.|나중에 할게요.
love|러브|정말 좋아하다, 사랑하다|I love this city.|이 도시가 정말 좋아요.
`;

export const WORD_GROUPS = [];
export const WORDS = {};
const nth = {};
for (const line of TEXT.trim().split('\n')) {
  if (line.startsWith('#')) {
    const [unit, name] = line.slice(2).split(' | ');
    nth[unit] = (nth[unit] || 0) + 1;
    WORD_GROUPS.push({ id: `w-${unit}-${nth[unit]}`, script: 'w', kind: 'word', unit, name, items: [] });
    continue;
  }
  const [char, read, ko, ex, exKo] = line.split('|'), g = WORD_GROUPS.at(-1), id = 'w-' + char;
  WORDS[id] = { id, script: 'w', kind: 'word', char, read, ko, ex, exKo, group: g.id };
  g.items.push(id);
}
