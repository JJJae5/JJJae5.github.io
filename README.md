# 하루 브리핑

JJ의 하루 브리핑 페이지입니다. 날씨(경기도 용인시 수지구) · 주식 · 뉴스 · 미디어를 한 화면에 모아 보여 줍니다.

- 주소: https://jjjae5.github.io
- 갱신: 매일 한국 시간 05:52 · 09:52 · 11:52 · 14:52 · 17:52 · 21:52 에 예약 (GitHub Actions 가 보통 1시간쯤 늦게 끝내서 아침 것은 7시 전후에 올라옴)
- 바로 갱신: 저장소의 **Actions** 탭 → **하루 브리핑 갱신** → **Run workflow**

## 파일
- `index.html` : 페이지
  - 메뉴: 오늘(요약·날씨·복권) / 정보(주식·뉴스·환율·금·주유소) / 컨텐츠(미디어·도서) / 게임 / 공부(언어). 새 관심사는 `GROUPS`(하위 탭)와 `TILES`(오늘 화면 요약 카드)에 추가
  - 글자 크기는 12(배지)·13·14·15·16·17·19px 단계로 씀. 폰에서 13px 보다 작은 설명 글은 만들지 않기
  - 화면 전환: 탭은 `goTab`, 화면 안의 작은 메뉴는 `swap` 을 거쳐 바꾸면 부드럽게 넘어가고 스크롤 위치도 튀지 않음. 기기에서 '동작 줄이기'를 켜면 움직임 없이 바뀜
  - 그리기: 데이터가 오면 보고 있는 탭만 그리고 나머지는 처음 열 때 그림. 새 탭은 `DRAW` 에 그리는 함수를 추가하고, 데이터가 바뀌면 `redraw("탭이름")`
  - 데이터 받기: 첫 화면에 필요한 파일은 `<head>` 맨 앞에서 미리 부름(`early`). 바뀌지 않은 파일은 다시 내려받지 않음(`no-cache` + ETag)
  - 간격: 카드 사이 12px(폰)·14px, 맞추는 규칙은 CSS 의 '영역과 간격 맞추기'. 출처와 갱신 시각 안내(`#foot`)는 요약 화면에만 있으니 새 탭은 아래에 출처를 적을 것
- `games/games.html` : 게임 탭 안에 열리는 오목·체스·장기·지뢰찾기·솔리테어·에어하키·숫자야구. `games/hockey.js` 는 에어하키의 움직임 계산과 컴퓨터 상대(난이도 숫자는 `LEVELS`). 숫자야구의 오늘의 문제는 한국 날짜로 계산해 정해지므로 따로 올릴 데이터가 없음. `games/chess.js` 는 체스 규칙 라이브러리 chess.js 0.10.3 (BSD-2-Clause, 고지는 파일 맨 위)
- 오늘 화면의 '오늘 할 것' 카드(`renderTodo`): 언어 공부 기록(`langstudy:ja-kana`, `langstudy:en-travel`)과 전략 게임을 둔 날(`board-log`, `games/log.js` 가 적음)을 이 기기에서 읽어 보여 줌. 할 일을 더하려면 `renderTodo` 의 목록에 하나 추가. 그 아래 접힌 줄(`todoWeek`)은 최근 7일과 그 전 7일의 기록
- `study/sync.js` : 폰·PC 기록 잇기. '오늘 할 것' 아래에서 시작하면 긴 무작위 코드가 든 주소를 만들고, 그 주소를 연 기기끼리 Firebase 의 `sync/코드` 로 공부·게임 기록을 합쳐 씀. 새 기록 키를 늘리면 `RULES` 에 합치는 법을 더함. `study/qrcode.mjs` 는 [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 (MIT)
- 오목·체스·장기의 '배우기'와 '문제': 화면·기록·문제 고르기는 `games/study.js` 가 같이 맡고, 판과 규칙은 `games/chess-learn.js`, `games/omok-learn.js`, `games/janggi-learn.js`. 배우기 내용은 `*-lessons.js`, 문제는 `*-puzzles.json`. 기록은 이 기기의 `chess-learn`·`chess-puzzle`, `omok-…`, `janggi-…` 에 저장
  - 체스 문제: [Lichess 공개 문제](https://database.lichess.org/#puzzles)(CC0)에서 `tools/make_chess_puzzles.py` 로 고름
  - 오목·장기 문제: 컴퓨터끼리 둔 판에서 `tools/make_omok_puzzles.js`, `tools/make_janggi_puzzles.js` 로 골라 상대의 모든 대답까지 따져 확인함. 규칙과 풀이는 `games/omok-rules.js`, `games/janggi-rules.js`
- 체스 '복기'(`games/chess-review.js`): 둔 판(최근 30판, 이 기기의 `chess-games`)을 Stockfish 로 되짚어 아쉬운 수와 더 좋은 수를 보여 줌. 엔진은 `games/stockfish/`(GPLv3, 출처는 그 안의 README), 계산은 보는 사람의 기기에서 함
- `games/sound.js` : 오목·체스·장기의 착수 소리. `games/sounds/` 의 녹음을 틀어 줌. 녹음의 출처와 사용 조건은 `games/sounds/README.md`
- 온라인 대국(오목·체스·장기·에어하키의 '친구 초대'). 두 사람의 수는 JJ의 Firebase Realtime Database(무료 요금제)를 거쳐 오감
  - `games/online.js` : 방 만들기·열기·접속 표시. Firebase 주소는 파일 안 `DB_URL`, 비워 두면 친구 초대 버튼이 사라짐
  - `games/match.js` : 네 게임이 같이 쓰는 화면과 진행(초대, 무르기·한 판 더 부탁, 기권, 시간 제한, 전적). 게임마다 다른 부분은 `games/games.html` 의 `Match({ … })` 에 있음
  - `games/live.js`, `games/hockey-net.js` : 에어하키만 씀. 두 기기를 직접 잇고(WebRTC, 주소 확인에 구글·클라우드플레어의 공개 STUN 서버 사용), 안 되는 곳에서는 Firebase 를 거침
  - `games/firebase/rules.json` : Firebase 콘솔의 규칙 탭에 게시한 내용. 방에 저장하는 항목을 바꾸면 콘솔에도 다시 게시해야 함
  - `games/firebase/firebase-*.js` : Firebase SDK 13.5.1 (Apache-2.0)
  - `games/omok/`, `games/chess/`, `games/janggi/`, `games/hockey/` : 초대 링크가 여는 곳. 카톡 미리보기용 제목과 그림을 갖고 있고 바로 게임으로 넘어감
- `study/language/` : 공부 > 언어 탭 안에 열리는 언어 공부 페이지. 일본어 문자(히라가나·가타카나) 36과와 단어 550개(10개씩 55과)의 수업·문자표·단어장·퀴즈·복습, 그리고 생초보용 여행 영어 81과(소리 9과, 여행 상황 18단원마다 단어 2과·문법·회화)의 수업·회화집·단어장·퀴즈·복습
  - `js/app.js` 는 화면과 흐름만 맡고, 언어마다 다른 부분은 `js/ja.js`, `js/en.js` 가 같은 이름으로 내놓음. 새 언어는 이 파일 하나와 데이터를 더하고 `js/data/languages.js` 와 `study/sync.js` 의 `RULES` 에 적으면 됨
  - 여행 영어 내용은 한 줄에 하나씩 고치기 쉽게 적음: 소리 `js/data/en-sounds.js`, 단어 `en-words.js`, 문법 `en-grammar.js`, 회화 `en-talk.js`. 단원 이름과 차례는 `js/en-course.js`. 모두 직접 만들었고, 단어의 세게 읽는 곳은 CMU 발음 사전과 대조함
  - 단어와 한자 훈음은 `js/data/ja-words.js` 에 한 줄씩. 뜻과 예문은 직접 만들었고 표기와 읽기는 [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project)(EDRDG, CC BY-SA 4.0)와 대조함. 수업 순서와 다음 수업 계산은 `js/course.js` (하루 브리핑의 '오늘 할 것'도 같이 씀)
  - 원본은 저장소 [language-study](https://github.com/JJJae5/language-study) (2026-12-23, be1bed6). 그 뒤로 이 저장소에서 많이 고쳤으므로(단어 단계, 영어, `js/app.js` 를 언어별로 나눔) 원본 파일로 덮어쓰지 말고 필요한 부분만 옮길 것
  - `embed.js`, `embed.css` : 하루 브리핑 안에 끼워 넣기 위한 부분(높이, 색, 글자 상세 창 위치)
  - 새 과목은 `index.html` 의 `GROUPS.study` 에 하위 탭으로 추가
- `collect.py` : 네이버 날씨·증권·뉴스·영화·드라마에서 데이터를 모으는 스크립트 (파이썬 기본 기능만 사용)
  - OTT별 영화·드라마 순위: 쿠팡플레이는 홈페이지의 공식 ‘이번 주 TOP 20’, 넷플릭스·티빙·디즈니+·웨이브는 키노라이츠 OTT별 인기 순위 (서비스 자체 순위가 아님)
- `collect.py` 도서 탭: 알라딘 주간 베스트셀러(인문·소설·에세이)를 한국·일본·해외 작가로 나눔. 번역서는 책 페이지의 분류·원제로 원작 나라를 한 번 확인하고 books.json 에 기억
- `collect.py` 주유소 탭: 네이버 검색 ‘수지구·보정동 휘발유/경유 최저가’ 결과(오피넷 가격)를 합쳐 가장 싼 8곳씩, 전국 평균은 네이버 증권 유가. 지역은 `CONFIG["gas_area"]` 에서 바꿈
- `collect.py` 날씨 위치: 오늘 탭 날씨 카드의 📍를 누르면 `WX_REGIONS` 98곳(서울 25개 구·경기·인천·주요 도시) 중에서 고를 수 있음. 기본 위치 말고는 `data/weather.json` 에 한꺼번에 모음. 곳을 더하려면 `WX_REGIONS` 에 네이버 날씨 지역 코드(weather.naver.com/today/코드)를 넣으면 됨
- `collect.py` 의 `page_files` : 페이지가 빨리 열리게 큰 파일을 나눔. `media.json`·`books.json` → 글자만 담은 `media-list.json`·`books-list.json` 과 `posters/*.jpg`, `weather.json` → `wx/지역코드.json`. 원래 파일은 다음 갱신 때 '지난 데이터'로 쓰이므로 남겨 둠
- `watchlist.json` : 그래프까지 보여 줄 기본 관심종목 (한국 6자리 코드, 미국은 끝에 .O 같은 거래소 표시)
- `.github/workflows/update.yml` : 예약 실행 설정

페이지의 ‘종목 편집’, ‘출퇴근 시간’, ‘날씨 위치’는 그 기기(브라우저)에만 저장됩니다.
