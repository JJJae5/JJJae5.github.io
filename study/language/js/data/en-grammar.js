// 여행 영어의 기본 문법: 단원마다 한 과. 설명은 직접 썼음.
//
// '# 단원 | 과 이름' 다음에
//   '> 제목 | 설명'            설명 카드 한 장
//   '- 영어 | 뜻'              그 카드에 보여 줄 예문
//   '? 영어 [답] | 뜻 | 틀린 보기, 틀린 보기'   확인 문제 (빈칸 하나). 순서 맞추기 문제로도 나옴
// 기록의 이름표가 '단원-순서'라서, 문제를 더할 때는 그 과의 맨 뒤에 붙이기
const TEXT = `
# hello | 나는 ~예요: I am
> be 동사는 '~예요' | 한국어는 '저는 학생이에요'처럼 말끝에 '~이에요'가 오지만, 영어는 '나는' 바로 뒤에 와요. 이 말이 am, are, is 예요.
- I am Korean.|저는 한국 사람이에요.
- You are kind.|당신은 친절해요.
- He is my friend.|그는 제 친구예요.
> 누구냐에 따라 짝이 정해져 있어요 | I 는 am, you·we·they 는 are, he·she·it 과 사람 이름은 is. 짝을 통째로 외우면 돼요.
- She is Mina.|그녀는 미나예요.
- We are a family.|우리는 가족이에요.
> 말할 때는 줄여요 | I am 은 I'm(아임), You are 는 You're(유어), He is 는 He's(히즈). 뜻은 똑같아요.
- I'm Mina.|저는 미나예요.
- I'm sorry.|미안해요.
? I [am] Korean.|저는 한국 사람이에요.|are, is
? You [are] very kind.|당신은 정말 친절해요.|am, is
? She [is] my friend.|그녀는 제 친구예요.|am, are
? We [are] a family.|우리는 가족이에요.|am, is
? He [is] a student.|그는 학생이에요.|are, am
? They [are] my friends.|그들은 제 친구들이에요.|is, am
# this | 이것은 ~예요: This is
> 가까우면 this, 멀면 that | 손에 닿는 것은 this(이것), 떨어진 것은 that(저것). 뒤에 is 를 붙이면 '~예요'가 돼요.
- This is my bag.|이건 제 가방이에요.
- That is my phone.|저건 제 휴대폰이에요.
> 물어볼 때는 is 를 맨 앞으로 | This is 를 Is this 로 뒤집고 끝을 올려 말하면 질문이에요.
- Is this your bag?|이거 당신 가방이에요?
- What is this?|이건 뭐예요?
> 아니라고 할 때는 is 뒤에 not | is not 은 줄여서 isn't(이즌트)라고 말해요.
- This is not my key.|이건 제 열쇠가 아니에요.
- It isn't my card.|제 카드가 아니에요.
? This [is] my passport.|이건 제 여권이에요.|am, are
? [Is] this your phone?|이거 당신 휴대폰이에요?|Are, Am
? This is [not] my bag.|이건 제 가방이 아니에요.|no, don't
? [What] is that?|저건 뭐예요?|Where, Who
? [Where] is my key?|제 열쇠 어디 있어요?|What, Who
? Is [that] your umbrella?|저거 당신 우산이에요?|there, where
# number | 하나와 여럿: a, an, -s
> 하나일 때는 앞에 a | 셀 수 있는 물건이 하나면 a 를 붙여요. 한국어에는 없는 말이라 뜻은 신경 쓰지 않아도 돼요.
- I have a bag.|가방이 있어요.
- I need a taxi.|택시가 필요해요.
> 모음 소리 앞에서는 an | 아·에·이·오·우 소리로 시작하는 단어 앞에는 a 대신 an 을 써요.
- an umbrella|우산 하나
- an egg|달걀 하나
> 둘부터는 뒤에 -s | 두 개가 넘으면 단어 끝에 -s 를 붙여요. 물(water)이나 돈(money)처럼 하나둘 세지 않는 것에는 a 도 -s 도 안 붙여요.
- two tickets|표 두 장
- five dollars|5달러
? I have [a] ticket.|표가 한 장 있어요.|an, two
? I need [an] umbrella.|우산이 하나 필요해요.|a, two
? Two [tickets], please.|표 두 장 주세요.|ticket, a ticket
? It is five [dollars].|5달러예요.|dollar, a dollar
? I have three [bags].|가방이 세 개 있어요.|bag, a bag
? I need [water].|물이 필요해요.|a water, waters
# ask | 원해요, 필요해요: I want, I need
> 순서는 나 + 동사 + 무엇 | 한국어는 '저는 물을 원해요', 영어는 '저는 원해요 물'. 동사가 먼저 나와요. '을·를' 같은 말은 없어요.
- I want water.|물을 원해요.
- I need help.|도움이 필요해요.
- I have a question.|질문이 있어요.
> 아니라고 할 때는 don't | want, need, have, like, know 같은 동사 앞에 don't(도운트)를 넣어요.
- I don't know.|몰라요.
- I don't understand.|이해가 안 돼요.
> 하고 싶은 일은 want to | want 뒤에 물건이 오면 '원해요', want to 뒤에 동사가 오면 '~하고 싶어요'.
- I want this.|이걸 원해요.
- I want to go.|가고 싶어요.
? I [need] help.|도움이 필요해요.|am, to
? I [have] a question.|질문이 있어요.|am, is
? I [don't] understand.|이해가 안 돼요.|not, no
? I want [to] buy this.|이거 사고 싶어요.|a, is
? I [don't] know.|몰라요.|am not, no
? I [like] coffee.|커피를 좋아해요.|am, am like
# airport | 어디예요?: Where is
> 장소를 물을 때 Where is | Where is 뒤에 찾는 것을 넣으면 끝이에요. 줄여서 Where's(웨어즈)라고도 해요.
- Where is the restroom?|화장실이 어디예요?
- Where is gate five?|5번 탑승구가 어디예요?
> 서로 아는 그것에는 the | '그 공항의 그 화장실'처럼 무엇인지 서로 알 때는 a 대신 the 를 붙여요. 장소를 물을 때는 거의 the 예요.
- Where is the taxi stand?|택시 타는 곳이 어디예요?
> 다른 것도 같은 틀로 | What(무엇), When(언제), Who(누구), How much(얼마)를 맨 앞에 두면 돼요.
- When is the flight?|비행기가 언제예요?
- What time is it?|몇 시예요?
? [Where] is the restroom?|화장실이 어디예요?|What, When
? [When] is my flight?|제 비행기가 언제예요?|Where, Who
? Where [is] gate ten?|10번 탑승구가 어디예요?|are, am
? [What] time is it?|몇 시예요?|Where, Who
? Where is [the] counter?|창구가 어디예요?|an, to
? Where [are] my bags?|제 가방들이 어디 있어요?|is, am
# plane | ~해도 돼요?: Can I
> Can I + 동사 | '제가 ~할 수 있을까요?', '~해도 돼요?'. 부탁과 허락을 한 번에 해결하는 말이에요.
- Can I sit here?|여기 앉아도 돼요?
- Can I open this?|이거 열어도 돼요?
> 달라고 할 때는 Can I have | 물건을 받고 싶을 때는 Can I have 뒤에 물건을 넣어요. please 를 붙이면 더 공손해요.
- Can I have water, please?|물 좀 주시겠어요?
- Can I have a blanket, please?|담요 좀 주시겠어요?
> 못 할 때는 can't | can't(캔트)는 '할 수 없어요'. 고장이나 문제를 말할 때 써요.
- I can't sleep.|잠을 못 자겠어요.
- I can't find my seat.|제 자리를 못 찾겠어요.
? [Can] I have water, please?|물 좀 주시겠어요?|Am, Do
? Can I [have] a pillow, please?|베개 좀 주시겠어요?|am, to
? Can [I] sit here?|여기 앉아도 돼요?|my, me
? I [can't] find my seat.|제 자리를 못 찾겠어요.|not, am not
? Can I [close] the window?|창문을 닫아도 돼요?|to close, closing
? I [can't] sleep.|잠을 못 자겠어요.|not can, isn't
# entry | 어디에서, 며칠 동안: from, for, at
> 앞에 붙이는 짧은 말 | 한국어는 '한국에서'처럼 뒤에 붙지만, 영어는 from Korea 처럼 앞에 붙어요.
- I'm from Korea.|한국에서 왔어요.
- I go to New York.|뉴욕에 가요.
> 기간은 for, 요일은 on | for five days(5일 동안), on Monday(월요일에). 심사에서 꼭 나오는 말이에요.
- I'm here for five days.|5일 동안 있어요.
- I leave on Monday.|월요일에 떠나요.
> 딱 그곳은 at, 넓은 곳은 in | 호텔·공항은 at, 도시·나라는 in. 시각도 at 이에요.
- I stay at a hotel.|호텔에 묵어요.
- I live in Korea.|한국에 살아요.
? I'm [from] Korea.|한국에서 왔어요.|for, at
? I'm here [for] five days.|5일 동안 있어요.|from, at
? I stay [at] a hotel.|호텔에 묵어요.|to, for
? I live [in] Korea.|한국에 살아요.|to, for
? I leave [on] Monday.|월요일에 떠나요.|for, to
? My flight is [at] ten.|제 비행기는 10시예요.|for, from
# ride | ~해요? 묻기: Do, Does
> want, go 같은 동사는 Do 로 물어요 | 문장 맨 앞에 Do 만 붙이면 질문이 돼요. 순서는 그대로예요.
- Do you go downtown?|시내로 가세요?
- Do you have a map?|지도 있어요?
> 버스·기차처럼 '그것 하나'는 Does | he, she, it 이나 this bus 처럼 하나인 것은 Do 대신 Does(더즈)를 써요.
- Does this bus go to the airport?|이 버스 공항에 가요?
- Does it stop here?|그거 여기 서요?
> 궁금한 말은 맨 앞에 | When does, Where do 처럼 궁금한 말을 Do 앞에 붙여요.
- When does the train leave?|기차는 언제 떠나요?
- Where do I get off?|어디서 내려요?
? [Do] you speak Korean?|한국어 하세요?|Are, Is
? [Does] this bus go downtown?|이 버스 시내로 가요?|Is, Do
? Where [do] I get off?|어디서 내려요?|am, is
? [Do] you have a map?|지도 있어요?|Are, Does
? When [does] the train leave?|기차는 언제 떠나요?|is, do
? Does this train [go] to the airport?|이 기차 공항에 가요?|goes, going
# hotel | 있어요, 없어요: There is
> 무엇이 있다고 할 때 There is | There is 뒤에 있는 것을 말해요. 여럿이면 There are 예요. 이때 there 는 '거기'라는 뜻이 아니에요.
- There is a problem.|문제가 있어요.
- There are two beds.|침대가 두 개 있어요.
> 없으면 There is no | no 하나만 끼우면 '없어요'. 방에 문제가 있을 때 바로 쓸 수 있어요.
- There is no hot water.|뜨거운 물이 안 나와요.
- There are no towels.|수건이 없어요.
> 물을 때는 Is there | 뒤집으면 '있어요?'가 돼요.
- Is there an elevator?|엘리베이터 있어요?
- Is there a store near here?|근처에 가게 있어요?
? There [is] a problem.|문제가 있어요.|am, are
? There [are] two beds.|침대가 두 개 있어요.|is, am
? There is [no] hot water.|뜨거운 물이 안 나와요.|don't, can't
? [Is] there an elevator?|엘리베이터 있어요?|Are, Do
? There are [no] towels.|수건이 없어요.|don't, can't
? Is [there] a bank near here?|근처에 은행 있어요?|where, they
# food | 주세요: I'd like, I'll have
> 공손하게 원할 때 I'd like | I want 는 조금 세게 들려요. 식당에서는 I'd like(아이드 라이크)를 쓰면 자연스러워요.
- I'd like a steak.|스테이크 주세요.
- I'd like some water.|물 좀 주세요.
> 메뉴를 고를 때 I'll have | '저는 ~로 할게요'. 주문받는 사람 앞에서 가장 많이 쓰는 말이에요.
- I'll have the soup.|수프로 할게요.
- I'll have this one.|이걸로 할게요.
> 조금은 some, 더는 more | 양을 정확히 말하지 않을 때 some, 더 달라고 할 때 more.
- some bread|빵 좀
- more water, please|물 더 주세요
? I'd [like] a steak.|스테이크 주세요.|am, want
? I'll [have] the soup.|수프로 할게요.|to, am
? Can I have [more] water, please?|물 더 주시겠어요?|very, much
? [I'd] like a salad, please.|샐러드 주세요.|I'm, My
? [I'll] have this one.|이걸로 할게요.|I'm, My
? I'd like [some] bread, please.|빵 좀 주세요.|a, two
# cafe | 넣고 빼기: with, without, or
> 같이는 with, 빼고는 without | 커피에 우유를 넣을 때, 얼음을 뺄 때 이 둘이면 돼요.
- coffee with milk|우유 넣은 커피
- juice without ice|얼음 뺀 주스
> 그리고는 and, 아니면은 or | 직원이 A or B? 로 물으면 둘 중 하나를 골라 말하면 돼요.
- a burger and fries|햄버거와 감자튀김
- Hot or iced?|따뜻한 거요, 차가운 거요?
> 짧게 No 로도 빼요 | No ice, please. 처럼 No 뒤에 뺄 것을 말해도 돼요.
- No sugar, please.|설탕 빼 주세요.
- No onions, please.|양파 빼 주세요.
? A coffee [with] milk, please.|우유 넣은 커피 주세요.|without, or
? A juice [without] ice, please.|얼음 뺀 주스 주세요.|with, and
? Hot [or] iced?|따뜻한 거요, 차가운 거요?|with, no
? A burger [and] fries, please.|햄버거와 감자튀김 주세요.|or, no
? [No] sugar, please.|설탕 빼 주세요.|Not, Don't
? For here [or] to go?|여기서 드세요, 가져가세요?|and, with
# shop | 너무 커요, 더 작은 거: too, -er
> 정도를 말하는 very 와 too | very 는 '아주', too 는 '너무 ~해서 곤란해요'라는 뜻이에요.
- It is very pretty.|아주 예뻐요.
- It is too big.|너무 커요.
> '더'는 끝에 -er | 짧은 말은 끝에 -er 을 붙여요. big 은 bigger, small 은 smaller, cheap 은 cheaper.
- a smaller size|더 작은 사이즈
- a cheaper one|더 싼 것
> 긴 말 앞에는 more | expensive 처럼 긴 말은 앞에 more 를 붙여요. 비교할 때는 than(~보다)을 써요.
- This is more expensive.|이게 더 비싸요.
- It is cheaper than that.|저것보다 싸요.
? It is [too] big.|너무 커요. (못 입겠어요)|to, than
? Do you have a [smaller] size?|더 작은 사이즈 있어요?|more small, too small
? Do you have a [bigger] one?|더 큰 거 있어요?|more big, too big
? Do you have a [cheaper] one?|더 싼 거 있어요?|more cheap, too cheap
? This is [more] expensive.|이게 더 비싸요.|than, much
? It is cheaper [than] that.|저것보다 싸요.|too, more
# way | 이렇게 하세요: Go, Turn, Don't
> 동사로 시작하면 '~하세요' | you 없이 동사부터 말하면 길 안내나 부탁이 돼요. 길을 물으면 이런 대답이 돌아와요.
- Go straight.|똑바로 가세요.
- Turn left.|왼쪽으로 도세요.
> 하지 말라고 할 때는 Don't | 동사 앞에 Don't 를 붙여요.
- Don't turn right.|오른쪽으로 돌지 마세요.
- Don't worry.|걱정하지 마세요.
> 가는 법은 How do I get to | How do I get to 뒤에 가고 싶은 곳을 넣어요.
- How do I get to the station?|역에 어떻게 가요?
- How do I get to this hotel?|이 호텔에 어떻게 가요?
? [Turn] left at the corner.|모퉁이에서 왼쪽으로 도세요.|To turn, Turning
? [Go] straight two blocks.|두 블록 똑바로 가세요.|To go, Going
? [Don't] cross here.|여기서 건너지 마세요.|Not, No
? [How] do I get to the park?|공원에 어떻게 가요?|What, When
? How do I get [to] the bank?|은행에 어떻게 가요?|for, from
? It is [on] the right.|오른쪽에 있어요.|to, for
# sight | 해 주시겠어요?: Could you
> 남에게 부탁할 때 Could you | Can I 는 '내가 해도 돼요?', Could you 는 '당신이 해 주시겠어요?'. 누가 하느냐가 달라요.
- Could you help me?|도와주시겠어요?
- Could you take a picture?|사진 찍어 주시겠어요?
> 받는 사람은 me, us | 부탁할 때 '나에게'는 me, '우리에게'는 us 예요. I 나 we 가 아니에요.
- Could you show me?|저에게 보여 주시겠어요?
- Could you help us?|우리를 도와주시겠어요?
> 시간을 물을 때 What time | What time does 뒤에 여는 것, 시작하는 것을 넣어요.
- What time does it open?|몇 시에 열어요?
- What time does it start?|몇 시에 시작해요?
? [Could] you help me, please?|도와주시겠어요?|Are, Am
? Could you take a picture of [us]?|우리 사진 좀 찍어 주시겠어요?|we, our
? What time [does] it open?|몇 시에 열어요?|is, do
? Could you show [me] the map?|저에게 지도 좀 보여 주시겠어요?|I, my
? [Can] I take a picture here?|여기서 사진 찍어도 돼요?|Am, Is
? Could [you] say that again?|다시 말해 주시겠어요?|your, me
# sick | 내 머리, 당신 가방: my, your
> 누구 것인지는 앞에 | my(내), your(당신), his(그의), her(그녀의), our(우리의). 뒤에 물건이나 몸을 말해요.
- my head|내 머리
- your doctor|당신의 의사
> 아픈 곳은 My ~ hurts | 아픈 곳이 하나면 hurt 뒤에 -s 가 붙어요. 어디인지 모르면 It hurts here. 하고 짚으면 돼요.
- My stomach hurts.|배가 아파요.
- My leg hurts.|다리가 아파요.
> 증상은 I have a | 열, 기침, 두통은 '가지고 있다'고 말해요.
- I have a fever.|열이 나요.
- I have a headache.|머리가 아파요.
? [My] head hurts.|머리가 아파요.|I, Me
? My stomach [hurts].|배가 아파요.|hurting, is hurt
? I [have] a fever.|열이 나요.|am, is
? He is sick. [His] back hurts.|그는 아파요. 허리가 아프대요.|He, Him
? Is this [your] medicine?|이거 당신 약이에요?|you, you're
? I [have] a cough.|기침이 나요.|am, do
# lost | 지난 일 말하기: I lost
> 지난 일은 동사 모양이 바뀌어요 | 보통은 끝에 -ed 를 붙여요. call 은 called, arrive 는 arrived.
- I called the police.|경찰에 전화했어요.
- I arrived yesterday.|어제 도착했어요.
> 자주 쓰는 말은 따로 외워요 | lose 는 lost(잃어버렸어요), leave 는 left(두고 왔어요), go 는 went(갔어요), have 는 had(있었어요).
- I lost my passport.|여권을 잃어버렸어요.
- I left my bag in the taxi.|택시에 가방을 두고 내렸어요.
> 안 했다고 할 때는 didn't | didn't(디든트) 뒤에는 동사를 원래 모양으로 써요.
- I didn't see it.|못 봤어요.
- I didn't get my bag.|가방을 못 받았어요.
? I [lost] my wallet.|지갑을 잃어버렸어요.|lose, am lost
? I [left] my phone in the taxi.|택시에 휴대폰을 두고 내렸어요.|leave, leaving
? I [called] the police.|경찰에 전화했어요.|call, calling
? I [didn't] see it.|못 봤어요.|don't, wasn't
? I [went] to the bank yesterday.|어제 은행에 갔어요.|go, going
? I didn't [get] my bag.|가방을 못 받았어요.|got, getting
# change | 하고 싶어요: I'd like to
> I'd like 뒤에 물건, I'd like to 뒤에 동사 | I'd like a room 은 '방 주세요', I'd like to book 은 '예약하고 싶어요'.
- I'd like to cancel.|취소하고 싶어요.
- I'd like to change my flight.|비행편을 바꾸고 싶어요.
> A 에서 B 로는 from A to B | 날짜나 시간을 바꿀 때 써요. to 만 말해도 통해요.
- from Monday to Friday|월요일에서 금요일로
- Change it to Sunday, please.|일요일로 바꿔 주세요.
> 될지 물을 때 Is it possible | Is it possible to 뒤에 동사를 넣으면 '~할 수 있을까요?'.
- Is it possible to change it?|바꿀 수 있을까요?
- Is it possible to check in now?|지금 체크인할 수 있을까요?
? I'd like [to] cancel my booking.|예약을 취소하고 싶어요.|for, a
? I'd like to [change] my flight.|비행편을 바꾸고 싶어요.|changing, changed
? I'd [like] to book a room.|방을 예약하고 싶어요.|want, need
? Change it [to] Sunday, please.|일요일로 바꿔 주세요.|at, from
? Is it possible [to] check in now?|지금 체크인할 수 있을까요?|for, a
? I'd like to [stay] one more night.|하룻밤 더 묵고 싶어요.|staying, stayed
# chat | 앞으로 할 일: I'm going to
> 할 계획은 I'm going to | 뒤에 동사를 넣으면 '~할 거예요'. 빨리 말하면 '아임 고나'처럼 들려요.
- I'm going to visit the museum.|박물관에 갈 거예요.
- I'm going to stay here.|여기 있을 거예요.
> 지금 하는 일은 I'm ~ing | 동사 끝에 -ing 를 붙이면 '~하고 있어요'.
- I'm looking for the station.|역을 찾고 있어요.
- I'm traveling alone.|혼자 여행 중이에요.
> 물어볼 때는 Are you | 뒤집으면 질문이 돼요. 상대에게 되물으면 대화가 이어져요.
- Are you going to the beach?|해변에 가세요?
- What are you doing?|뭐 하고 있어요?
? I'm [going] to visit the museum.|박물관에 갈 거예요.|go, went
? I'm [looking] for the station.|역을 찾고 있어요.|look, looked
? [Are] you traveling alone?|혼자 여행 중이세요?|Do, Is
? What are you [doing]?|뭐 하고 있어요?|do, did
? We [are] going to eat dinner.|우리는 저녁을 먹을 거예요.|is, do
? She is [waiting] for me.|그녀가 저를 기다리고 있어요.|wait, waits
`;

export const GRAMMAR_GROUPS = [];
export const GRAMMAR = {};
for (const line of TEXT.trim().split('\n')) {
  const cut = line.slice(2).split('|').map(s => s.trim()), g = GRAMMAR_GROUPS.at(-1);
  if (line[0] === '#') GRAMMAR_GROUPS.push({ id: `g-${cut[0]}`, script: 'g', kind: 'grammar', unit: cut[0], name: cut[1], cards: [], items: [] });
  else if (line[0] === '>') g.cards.push({ h: cut[0], t: cut[1], ex: [] });
  else if (line[0] === '-') g.cards.at(-1).ex.push(cut);
  else {
    const [q, ko, wrong] = cut, id = `${g.id}-${g.items.length + 1}`, a = /\[(.+)\]/.exec(q)[1];
    GRAMMAR[id] = { id, script: 'g', kind: 'grammar', char: q.replace(/[[\]]/g, ''), q, a, wrong: wrong.split(', '), ko, group: g.id };
    g.items.push(id);
  }
}
