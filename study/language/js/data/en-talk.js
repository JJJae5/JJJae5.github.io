// 여행 영어의 회화: 단원마다 한 과. 문장과 대화는 직접 만들었음.
//
// '# 단원 | 과 이름' 다음에
//   '+ 영어 | 한글 발음 | 뜻'          내가 할 말. { } 안은 바꿔 넣을 수 있는 자리이고, 끝에 '| 단어=뜻, 단어=뜻' 으로 바꿔 넣을 말을 적음
//   '< 영어 | 한글 발음 | 뜻'          상대에게서 듣게 될 말 (알아듣기만 하면 되므로 순서 맞추기 문제는 안 냄)
//   'A: 영어 | 뜻' , 'B: 영어 | 뜻'    짧은 대화. A 는 상대, B 는 나
// 기록의 이름표가 '단원-순서'라서, 문장을 더할 때는 그 과의 맨 뒤에 붙이기
const TEXT = `
# hello | 처음 만났을 때
+ Hi, I'm Mina.|하이, 아임 미나|안녕하세요, 저는 미나예요.
+ Nice to meet you.|나이스 투 밋 유|만나서 반가워요.
+ I'm from Korea.|아임 프럼 코리아|한국에서 왔어요.
+ How are you?|하우 아 유|어떻게 지내세요?
+ I'm good, thank you.|아임 굿, 땡큐|잘 지내요, 고마워요.
+ Have a nice day!|해브 어 나이스 데이|좋은 하루 보내세요!
< What's your name?|왓츠 유어 네임|이름이 뭐예요?
< Where are you from?|웨어 아 유 프럼|어디에서 왔어요?
A: Hello! How are you?|안녕하세요! 어떻게 지내세요?
B: I'm good, thank you.|잘 지내요, 고마워요.
A: What's your name?|이름이 뭐예요?
B: I'm Mina. Nice to meet you.|저는 미나예요. 만나서 반가워요.
A: Where are you from?|어디에서 왔어요?
B: I'm from Korea.|한국에서 왔어요.
# this | 가리키며 묻기
+ What is this?|왓 이즈 디스|이건 뭐예요?
+ This one, please.|디스 원, 플리즈|이걸로 주세요.
+ Is this yours?|이즈 디스 유어즈|이거 당신 거예요?
+ This is not mine.|디스 이즈 낫 마인|이건 제 것이 아니에요.
+ Where is my {bag}?|웨어 이즈 마이 백|제 가방 어디 있어요?|phone=휴대폰, passport=여권, key=열쇠
+ Here you are.|히어 유 아|여기 있어요. (건네줄 때)
< Is this your bag?|이즈 디스 유어 백|이거 당신 가방이에요?
< Which one?|위치 원|어느 거요?
A: Excuse me. Is this your bag?|저기요. 이거 당신 가방이에요?
B: No, this is not mine.|아니요, 이건 제 것이 아니에요.
A: Which one is yours?|어느 게 당신 거예요?
B: That one. The black bag.|저거요. 검은 가방이요.
A: Here you are.|여기 있어요.
B: Thank you very much.|정말 고맙습니다.
# number | 얼마예요?
+ How much is this?|하우 머치 이즈 디스|이거 얼마예요?
+ {Two} tickets, please.|투 티키츠, 플리즈|표 두 장 주세요.|Three=셋, Four=넷, Five=다섯
+ Can you write it down?|캔 유 라이트 잇 다운|적어 주시겠어요?
+ Card, please.|카드, 플리즈|카드로 할게요.
+ Keep the change.|킵 더 체인지|잔돈은 가지세요.
+ Is tax included?|이즈 택스 인클루디드|세금 포함이에요?
< It's twenty dollars.|잇츠 트웨니 달러즈|20달러예요.
< How many?|하우 메니|몇 개요?
< Cash or card?|캐쉬 오어 카드|현금이요, 카드요?
A: Hello. How many tickets?|안녕하세요. 표 몇 장이요?
B: Two tickets, please. How much is it?|두 장 주세요. 얼마예요?
A: It's thirty dollars.|30달러예요.
B: Thirteen or thirty?|13이요, 30이요?
A: Thirty. Three, zero.|30이요. 3, 0.
B: Okay. Card, please.|네. 카드로 할게요.
# ask | 말이 안 통할 때
+ I don't understand.|아이 도운트 언더스탠드|이해가 안 돼요.
+ Slowly, please.|슬로울리, 플리즈|천천히 말해 주세요.
+ Can you say that again?|캔 유 쎄이 댓 어겐|다시 말해 주시겠어요?
+ I speak a little English.|아이 스피크 어 리를 잉글리쉬|영어를 조금 해요.
+ Do you speak Korean?|두 유 스피크 코리언|한국어 하세요?
+ One moment, please.|원 모우먼트, 플리즈|잠시만요.
< Can I help you?|캔 아이 헬프 유|도와드릴까요?
< Do you need help?|두 유 니드 헬프|도움이 필요하세요?
A: Hi. Do you need help?|안녕하세요. 도움이 필요하세요?
B: Sorry, I don't understand.|미안해요, 이해가 안 돼요.
A: Do you need help?|도움이 필요하세요?
B: Ah, yes! I speak a little English.|아, 네! 영어를 조금 해요.
A: No problem. I can speak slowly.|괜찮아요. 천천히 말할게요.
B: Thank you. You are very kind.|고마워요. 정말 친절하시네요.
# airport | 탑승 수속
+ I'd like to check in.|아이드 라이크 투 체크 인|체크인하고 싶어요.
+ Here is my passport.|히어 이즈 마이 패스포트|여기 제 여권이에요.
+ {A window seat}, please.|어 윈도우 씨트, 플리즈|창가 자리로 주세요.|An aisle seat=통로 자리, Two seats together=붙은 자리 둘
+ Where is {gate five}?|웨어 이즈 게이트 파이브|5번 탑승구가 어디예요?|the restroom=화장실, the counter=창구
+ Is my flight on time?|이즈 마이 플라이트 온 타임|제 비행기 제시간에 떠나요?
+ This is my carry-on.|디스 이즈 마이 캐리 온|이건 들고 탈 짐이에요.
< May I see your passport?|메이 아이 씨 유어 패스포트|여권 보여 주시겠어요?
< How many bags are you checking?|하우 메니 백즈 아 유 체킹|부칠 가방이 몇 개예요?
< Your flight is delayed.|유어 플라이트 이즈 딜레이드|비행기가 지연됐어요.
A: Hello. May I see your passport?|안녕하세요. 여권 보여 주시겠어요?
B: Yes. Here is my passport.|네. 여기 제 여권이에요.
A: How many bags are you checking?|부칠 가방이 몇 개예요?
B: One bag. This is my carry-on.|하나예요. 이건 들고 탈 짐이에요.
A: Window or aisle?|창가요, 통로요?
B: A window seat, please.|창가 자리로 주세요.
# plane | 기내에서
+ Can I have {a blanket}, please?|캔 아이 해브 어 블랭킷, 플리즈|담요 좀 주시겠어요?|water=물, a pillow=베개, headphones=헤드폰
+ Chicken, please.|치킨, 플리즈|닭고기로 주세요.
+ I think this is my seat.|아이 띵크 디스 이즈 마이 씨트|여기 제 자리 같아요.
+ Can I change seats?|캔 아이 체인지 씨츠|자리를 바꿔도 돼요?
+ Excuse me, can I get out?|익스큐즈 미, 캔 아이 겟 아웃|실례지만 좀 나가도 될까요?
+ I'm okay, thank you.|아임 오우케이, 땡큐|괜찮아요, 고마워요. (사양)
< Chicken or beef?|치킨 오어 비프|닭고기요, 소고기요?
< Something to drink?|썸띵 투 드링크|마실 것 드릴까요?
< Please fasten your seat belt.|플리즈 패슨 유어 씨트 벨트|안전벨트를 매 주세요.
A: Chicken or beef?|닭고기요, 소고기요?
B: Chicken, please.|닭고기로 주세요.
A: Something to drink?|마실 것 드릴까요?
B: Can I have orange juice, please?|오렌지 주스 좀 주시겠어요?
A: Sure. With ice?|네. 얼음 넣을까요?
B: No ice, please. Thank you.|얼음은 빼 주세요. 고맙습니다.
# entry | 입국 심사대에서
+ I'm here on vacation.|아임 히어 온 베이케이션|휴가로 왔어요.
+ For {five days}.|포 파이브 데이즈|5일 동안이요.|one week=일주일, ten days=열흘, one month=한 달
+ I'm staying at a hotel.|아임 스테잉 앳 어 호우텔|호텔에 묵어요.
+ Here is the address.|히어 이즈 디 애드레스|여기 주소예요.
+ Here is my return ticket.|히어 이즈 마이 리턴 티킷|여기 돌아가는 표예요.
+ I have nothing to declare.|아이 해브 나띵 투 디클레어|신고할 것이 없어요.
< Why are you here?|와이 아 유 히어|무슨 일로 왔나요?
< How long will you stay?|하우 롱 윌 유 스테이|얼마나 머무르나요?
< Where will you stay?|웨어 윌 유 스테이|어디에 묵나요?
A: Why are you here?|무슨 일로 왔나요?
B: I'm here on vacation.|휴가로 왔어요.
A: How long will you stay?|얼마나 머무르나요?
B: For five days.|5일 동안이요.
A: Where will you stay?|어디에 묵나요?
B: At a hotel. Here is the address.|호텔이요. 여기 주소예요.
# ride | 택시와 버스
+ To {this address}, please.|투 디스 애드레스, 플리즈|이 주소로 가 주세요.|the airport=공항, the Grand Hotel=그랜드 호텔, downtown=시내
+ How long does it take?|하우 롱 더즈 잇 테이크|얼마나 걸려요?
+ Does this bus go to {the airport}?|더즈 디스 버스 고우 투 디 에어포트|이 버스 공항에 가요?|the station=역, the beach=해변, City Park=시티 공원
+ Where do I get off?|웨어 두 아이 겟 오프|어디서 내려요?
+ Please stop here.|플리즈 스탑 히어|여기서 세워 주세요.
+ When is the last train?|웬 이즈 더 래스트 트레인|막차가 언제예요?
< Where to?|웨어 투|어디로 가세요?
< It takes twenty minutes.|잇 테익스 트웨니 미니츠|20분 걸려요.
< You need to transfer.|유 니드 투 트랜스퍼|갈아타야 해요.
A: Hello. Where to?|안녕하세요. 어디로 가세요?
B: To this address, please.|이 주소로 가 주세요.
A: Okay. No problem.|네. 알겠습니다.
B: How long does it take?|얼마나 걸려요?
A: It takes twenty minutes.|20분 걸려요.
B: Great. Thank you.|좋아요. 고맙습니다.
# hotel | 체크인과 부탁
+ I have a reservation.|아이 해브 어 레저베이션|예약했어요.
+ What time is {breakfast}?|왓 타임 이즈 브렉퍼스트|아침 식사는 몇 시예요?|check-out=체크아웃, check-in=체크인
+ Can I have {more towels}, please?|캔 아이 해브 모어 타월즈, 플리즈|수건 더 주시겠어요?|toilet paper=화장지, a room key=방 열쇠
+ What is the Wi-Fi password?|왓 이즈 더 와이파이 패스워드|와이파이 비밀번호가 뭐예요?
+ There is no hot water.|데어 이즈 노우 핫 워러|뜨거운 물이 안 나와요.
+ Can I leave my bags here?|캔 아이 리브 마이 백즈 히어|여기에 짐을 맡겨도 돼요?
< Do you have a reservation?|두 유 해브 어 레저베이션|예약하셨어요?
< Can you spell your name?|캔 유 스펠 유어 네임|이름 철자를 말해 주시겠어요?
< Check-out is at eleven.|체크 아웃 이즈 앳 일레븐|체크아웃은 11시예요.
A: Welcome. Do you have a reservation?|어서 오세요. 예약하셨어요?
B: Yes. My name is Mina Kim.|네. 제 이름은 김미나예요.
A: Can you spell your name?|이름 철자를 말해 주시겠어요?
B: M, I, N, A. K, I, M.|엠, 아이, 엔, 에이. 케이, 아이, 엠이요.
A: Thank you. Your room is on the fifth floor.|고맙습니다. 방은 5층이에요.
B: What time is breakfast?|아침 식사는 몇 시예요?
# food | 식당에서 주문하기
+ A table for {two}, please.|어 테이블 포 투, 플리즈|두 명 자리 부탁해요.|one=한 명, three=세 명, four=네 명
+ Can I see the menu, please?|캔 아이 씨 더 메뉴, 플리즈|메뉴판 좀 볼 수 있을까요?
+ What do you recommend?|왓 두 유 레커멘드|추천해 주시겠어요?
+ I'll have {this one}.|아일 해브 디스 원|이걸로 할게요.|the steak=스테이크, the soup=수프, the same=같은 것
+ I didn't order this.|아이 디든트 오더 디스|이건 주문 안 했어요.
+ Can I have the check, please?|캔 아이 해브 더 첵, 플리즈|계산서 좀 주시겠어요?
< Are you ready to order?|아 유 레디 투 오더|주문하시겠어요?
< How is everything?|하우 이즈 에브리띵|음식 괜찮으세요?
< Anything else?|에니띵 엘스|더 필요한 것 있으세요?
A: Hello. How many people?|안녕하세요. 몇 분이세요?
B: A table for two, please.|두 명 자리 부탁해요.
A: Are you ready to order?|주문하시겠어요?
B: Yes. I'll have the steak.|네. 스테이크로 할게요.
A: Anything else?|더 필요한 것 있으세요?
B: No, thank you. That's all.|아니요, 괜찮아요. 그게 다예요.
# cafe | 카페와 햄버거 가게
+ Can I get {an iced coffee}?|캔 아이 겟 언 아이스트 커피|아이스커피 하나 주시겠어요?|a hot tea=따뜻한 차, a burger=햄버거, a sandwich=샌드위치
+ {Small}, please.|스몰, 플리즈|작은 걸로 주세요.|Medium=중간, Large=큰 것
+ For here, please.|포 히어, 플리즈|여기서 먹을게요.
+ To go, please.|투 고우, 플리즈|포장해 주세요.
+ No {ice}, please.|노우 아이스, 플리즈|얼음 빼 주세요.|sugar=설탕, cheese=치즈, sauce=소스
+ Can I have some napkins?|캔 아이 해브 썸 냅킨즈|냅킨 좀 주시겠어요?
< For here or to go?|포 히어 오어 투 고우|여기서 드세요, 가져가세요?
< What size?|왓 싸이즈|어떤 크기로 드려요?
< Can I get a name for the order?|캔 아이 겟 어 네임 포 디 오더|주문하시는 분 이름이 뭐예요?
A: Hi! What can I get you?|안녕하세요! 뭐 드릴까요?
B: Can I get an iced coffee?|아이스커피 하나 주시겠어요?
A: Sure. What size?|네. 어떤 크기로 드려요?
B: Small, please.|작은 걸로 주세요.
A: For here or to go?|여기서 드세요, 가져가세요?
B: To go, please.|포장해 주세요.
# shop | 옷 가게에서
+ I'm just looking.|아임 저스트 루킹|그냥 구경하고 있어요.
+ Can I try this on?|캔 아이 트라이 디스 온|이거 입어 봐도 돼요?
+ Do you have a {smaller} size?|두 유 해브 어 스몰러 싸이즈|더 작은 사이즈 있어요?|bigger=더 큰, medium=중간, large=큰
+ It's too expensive.|잇츠 투 익스펜시브|너무 비싸요.
+ I'll take it.|아일 테이크 잇|이걸로 살게요.
+ I'd like a refund, please.|아이드 라이크 어 리펀드, 플리즈|환불해 주세요.
< Are you looking for something?|아 유 루킹 포 썸띵|찾으시는 것 있으세요?
< The fitting room is over there.|더 피팅 룸 이즈 오우버 데어|입어 보는 곳은 저쪽이에요.
< Do you need a bag?|두 유 니드 어 백|봉투 필요하세요?
A: Hi! Are you looking for something?|안녕하세요! 찾으시는 것 있으세요?
B: I'm just looking, thank you.|그냥 구경하고 있어요, 고마워요.
A: Okay. Take your time.|네. 천천히 보세요.
B: Excuse me. Can I try this on?|저기요. 이거 입어 봐도 돼요?
A: Sure. The fitting room is over there.|그럼요. 입어 보는 곳은 저쪽이에요.
B: It's great. I'll take it.|정말 좋네요. 이걸로 살게요.
# way | 길 묻기
+ How do I get to {the station}?|하우 두 아이 겟 투 더 스테이션|역에 어떻게 가요?|the museum=박물관, the beach=해변, this place=이곳
+ Is there {a pharmacy} near here?|이즈 데어 어 파머씨 니어 히어|이 근처에 약국 있어요?|a bank=은행, a restroom=화장실, a convenience store=편의점
+ Can I walk there?|캔 아이 워크 데어|거기 걸어갈 수 있어요?
+ Can you show me on the map?|캔 유 쇼우 미 온 더 맵|지도에서 보여 주시겠어요?
+ I think I'm lost.|아이 띵크 아임 로스트|길을 잃은 것 같아요.
+ Is it far from here?|이즈 잇 파 프럼 히어|여기서 멀어요?
< Go straight and turn left.|고우 스트레잇 앤 턴 레프트|똑바로 가서 왼쪽으로 도세요.
< It's next to the bank.|잇츠 넥스트 투 더 뱅크|은행 옆에 있어요.
< It's a five-minute walk.|잇츠 어 파이브 미닛 워크|걸어서 5분이에요.
A: Hi. Are you okay?|안녕하세요. 괜찮으세요?
B: I think I'm lost. How do I get to the station?|길을 잃은 것 같아요. 역에 어떻게 가요?
A: Go straight and turn left.|똑바로 가서 왼쪽으로 도세요.
B: Straight and left. Can I walk there?|똑바로, 그리고 왼쪽. 걸어갈 수 있어요?
A: Yes. It's a five-minute walk.|네. 걸어서 5분이에요.
B: Thank you so much!|정말 고마워요!
# sight | 표 사고 사진 찍기
+ Two {adults}, please.|투 어덜츠, 플리즈|어른 두 명이요.|children=아이들, students=학생
+ What time do you close?|왓 타임 두 유 클로우즈|몇 시에 닫아요?
+ Can I take a picture here?|캔 아이 테이크 어 픽춰 히어|여기서 사진 찍어도 돼요?
+ Could you take a picture of us?|쿠쥬 테이크 어 픽춰 어브 어스|우리 사진 좀 찍어 주시겠어요?
+ One more, please.|원 모어, 플리즈|한 장 더 부탁해요.
+ Do you have a Korean guide?|두 유 해브 어 코리언 가이드|한국어 안내 있어요?
< We close at six.|위 클로우즈 앳 씩스|6시에 닫아요.
< No pictures, please.|노우 픽춰즈, 플리즈|사진은 안 돼요.
< Are you ready? One, two, three!|아 유 레디? 원, 투, 쓰리|준비됐어요? 하나, 둘, 셋!
A: Hello. How many tickets?|안녕하세요. 표 몇 장이요?
B: Two adults, please. What time do you close?|어른 두 명이요. 몇 시에 닫아요?
A: We close at six.|6시에 닫아요.
B: Can I take a picture inside?|안에서 사진 찍어도 돼요?
A: Sorry, no pictures inside.|미안하지만 안에서는 안 돼요.
B: Okay. Thank you.|네. 고맙습니다.
# sick | 약국과 병원에서
+ I'm not feeling well.|아임 낫 필링 웰|몸이 안 좋아요.
+ I have {a headache}.|아이 해브 어 헤데익|머리가 아파요.|a fever=열, a cough=기침, a cold=감기
+ It hurts here.|잇 허츠 히어|여기가 아파요.
+ I need some medicine.|아이 니드 썸 메디슨|약이 필요해요.
+ I'm allergic to {eggs}.|아임 얼러직 투 에그즈|달걀 알레르기가 있어요.|milk=우유, nuts=견과류, shrimp=새우
+ Please call a doctor.|플리즈 콜 어 닥터|의사를 불러 주세요.
< Where does it hurt?|웨어 더즈 잇 허트|어디가 아프세요?
< Take this three times a day.|테이크 디스 쓰리 타임즈 어 데이|이걸 하루 세 번 드세요.
< Do you have any allergies?|두 유 해브 에니 앨러지즈|알레르기 있으세요?
A: Hello. How can I help you?|안녕하세요. 어떻게 도와드릴까요?
B: I'm not feeling well. I have a headache.|몸이 안 좋아요. 머리가 아파요.
A: Do you have any allergies?|알레르기 있으세요?
B: Yes. I'm allergic to eggs.|네. 달걀 알레르기가 있어요.
A: Okay. Take this three times a day.|네. 이걸 하루 세 번 드세요.
B: Three times a day. Thank you.|하루 세 번이요. 고맙습니다.
# lost | 잃어버렸을 때, 급할 때
+ I lost my {passport}.|아이 로스트 마이 패스포트|여권을 잃어버렸어요.|wallet=지갑, phone=휴대폰, bag=가방
+ I left it in the {taxi}.|아이 레프트 잇 인 더 택시|택시에 두고 내렸어요.|bus=버스, train=기차, restaurant=식당
+ Someone took my bag.|썸원 툭 마이 백|누가 제 가방을 가져갔어요.
+ Please call the police.|플리즈 콜 더 펄리스|경찰을 불러 주세요.
+ I need to call the Korean embassy.|아이 니드 투 콜 더 코리언 엠버씨|한국 대사관에 전화해야 해요.
+ Help! It's an emergency!|헬프! 잇츠 언 이머전씨|도와주세요! 응급 상황이에요!
< What does it look like?|왓 더즈 잇 룩 라이크|어떻게 생겼어요?
< When did you lose it?|웬 디쥬 루즈 잇|언제 잃어버렸어요?
< Fill out this form, please.|필 아웃 디스 폼, 플리즈|이 서류를 써 주세요.
A: How can I help you?|무엇을 도와드릴까요?
B: I lost my bag. I left it in the taxi.|가방을 잃어버렸어요. 택시에 두고 내렸어요.
A: What does it look like?|어떻게 생겼어요?
B: It's small and black.|작고 검은색이에요.
A: Fill out this form, please.|이 서류를 써 주세요.
B: Okay. Please call me at this number.|네. 이 번호로 전화해 주세요.
# change | 예약하고 바꾸기
+ I'd like to change my {flight}.|아이드 라이크 투 체인지 마이 플라이트|비행편을 바꾸고 싶어요.|reservation=예약, room=방, seat=자리
+ I'd like to cancel, please.|아이드 라이크 투 캔쓸, 플리즈|취소하고 싶어요.
+ Is there anything on {Friday}?|이즈 데어 에니띵 온 프라이데이|금요일에 자리 있어요?|Saturday=토요일, Sunday=일요일, Monday=월요일
+ Can I stay one more night?|캔 아이 스테이 원 모어 나이트|하룻밤 더 묵어도 돼요?
+ Can I have a late check-out?|캔 아이 해브 어 레잇 체크 아웃|늦게 체크아웃해도 돼요?
+ I missed my flight.|아이 미스트 마이 플라이트|비행기를 놓쳤어요.
< For what day?|포 왓 데이|무슨 요일로요?
< There is an extra charge.|데어 이즈 언 엑스트라 차쥐|추가 요금이 있어요.
< Sorry, we're full.|쏘리, 위어 풀|죄송하지만 자리가 다 찼어요.
A: Hello. How can I help you?|안녕하세요. 무엇을 도와드릴까요?
B: I'd like to change my flight.|비행편을 바꾸고 싶어요.
A: For what day?|무슨 요일로요?
B: Is there anything on Friday?|금요일에 자리 있어요?
A: Yes, but there is an extra charge.|네, 하지만 추가 요금이 있어요.
B: That's okay. How much is it?|괜찮아요. 얼마예요?
# chat | 여행지에서 수다
+ Are you from here?|아 유 프럼 히어|여기 사세요?
+ It's my first time here.|잇츠 마이 퍼스트 타임 히어|여기 처음 와 봐요.
+ I'm going to {the museum} today.|아임 고잉 투 더 뮤지엄 투데이|오늘 박물관에 가요.|the beach=해변, the market=시장, the castle=성
+ What do you do?|왓 두 유 두|무슨 일 하세요?
+ That sounds fun!|댓 싸운즈 펀|재미있겠네요!
+ It was nice talking to you.|잇 워즈 나이스 토킹 투 유|이야기해서 즐거웠어요.
< Are you here on vacation?|아 유 히어 온 베이케이션|휴가 오셨어요?
< How do you like it here?|하우 두 유 라이크 잇 히어|여기 어때요?
< Have a safe trip!|해브 어 쎄이프 트립|여행 잘 하세요!
A: Are you here on vacation?|휴가 오셨어요?
B: Yes. It's my first time here.|네. 여기 처음 와 봐요.
A: How do you like it here?|여기 어때요?
B: I love it! The food is great.|정말 좋아요! 음식이 아주 좋아요.
A: Try the market. It's fun.|시장에 가 보세요. 재미있어요.
B: That sounds fun! Thank you.|재미있겠네요! 고마워요.
`;

export const TALK_GROUPS = [];
export const TALKS = {};
for (const line of TEXT.trim().split('\n')) {
  const cut = line.slice(2).split('|').map(s => s.trim()), g = TALK_GROUPS.at(-1);
  if (line[0] === '#') TALK_GROUPS.push({ id: `p-${cut[0]}`, script: 'p', kind: 'talk', unit: cut[0], name: cut[1], items: [], talk: [] });
  else if (line[0] === 'A' || line[0] === 'B') g.talk.push({ me: line[0] === 'B', en: cut[0], ko: cut[1] });
  else {
    const [raw, read, ko, swap] = cut, id = `${g.id}-${g.items.length + 1}`;
    TALKS[id] = { id, script: 'p', kind: 'talk', char: raw.replace(/[{}]/g, ''), raw, read, ko, hear: line[0] === '<', swap: swap ? swap.split(', ').map(s => s.split('=')) : [], group: g.id };
    g.items.push(id);
  }
}
