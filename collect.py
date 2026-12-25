#!/usr/bin/env python3
"""JJ 대시보드 데이터 수집기.
네이버 날씨·증권·뉴스·영화·드라마(+ OTT 순위: 쿠팡플레이·키노라이츠)에서 데이터를 모아 JSON 한 개로 저장합니다.
사용법: python3 collect.py 출력폴더 [watchlist.json] [이전데이터폴더]
  (GitHub Actions 에서 실행. 이전데이터폴더가 있으면, 이번에 실패한 부분은 지난번 데이터로 채움)
  출력폴더/latest.json  -> db 문서 dash/latest 에 그대로 set ({payload, updatedAt})
  출력폴더/catalog.json -> db 문서 dash/catalog 에 그대로 set (종목 검색용 목록)
  출력폴더/media.json   -> 영화·드라마(박스오피스, OTT별 순위, 드라마 순위·신규), 포스터 포함
  OTT별 순위: 쿠팡플레이는 홈페이지 공식 '이번 주 TOP 20', 나머지는 키노라이츠 OTT별 인기 순위
  latest.json 의 gas = 근처(CONFIG["gas_area"]) 주유소 휘발유·경유 최저가 (네이버 검색의 오피넷 가격) + 전국 평균
  출력폴더/weather.json -> WX_REGIONS 의 다른 지역 날씨 (페이지에서 위치를 바꾸면 이걸 씀. 기본 지역은 latest.json 에)
  출력폴더/books.json   -> 알라딘 주간 베스트셀러 인문·소설·에세이를 한국·일본·해외 작가로 나눈 순위, 표지 포함
watchlist.json 은 db 문서 dash/watchlist 의 내용 {"kr": [...], "us": [...]} (없으면 CONFIG 기본값).
지역은 아래 CONFIG["region"] 에서 바꿉니다.
"""
import json, re, sys, html, time, datetime, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

CONFIG = {
    # 네이버 날씨 지역 코드 (02465510 = 경기 용인시 수지구 풍덕천1동)
    "region": "02465510",
    "kr_indices": ["KOSPI", "KOSDAQ"],
    "kr_stocks": ["005930", "000660", "373220", "005380", "035420", "035720"],
    "us_indices": [".INX", ".IXIC", ".DJI"],
    "us_stocks": ["AAPL.O", "MSFT.O", "NVDA.O", "TSLA.O", "GOOGL.O", "AMZN.O"],
    "news_sections": {"100": "정치", "101": "경제", "102": "사회", "103": "생활", "104": "세계", "105": "IT"},
    # 주유소 최저가를 찾을 지역들 (네이버 검색에 '○○ 휘발유 최저가' 로 넣는 이름). 결과를 합쳐 싼 순으로 보여 줌
    "gas_area": ["수지구", "보정동"],
}
# 오늘 탭에서 날씨 위치를 바꿀 때 고를 수 있는 곳 (data/weather.json 에 한꺼번에 모음). 위도·경도는 '현재 위치에서 가까운 곳' 용
WX_REGIONS = [  # [네이버 날씨 지역 코드, 이름, 묶음, 위도, 경도] — 페이지에서 고를 수 있는 곳
    # 서울
    ["09680105", "서울 강남구", "서울", 37.5144, 127.0625], ["09740106", "서울 강동구", "서울", 37.5235, 127.1367],
    ["09305102", "서울 강북구", "서울", 37.6378, 127.0306], ["09500102", "서울 강서구", "서울", 37.5558, 126.8589],
    ["09620101", "서울 관악구", "서울", 37.478, 126.9535], ["09215105", "서울 광진구", "서울", 37.5345, 127.0824],
    ["09530102", "서울 구로구", "서울", 37.493, 126.8758], ["09545101", "서울 금천구", "서울", 37.4769, 126.8917],
    ["09350105", "서울 노원구", "서울", 37.6799, 127.055], ["09320680", "서울 도봉구", "서울", 37.649, 127.0279],
    ["09230102", "서울 동대문구", "서울", 37.5759, 127.0372], ["09590102", "서울 동작구", "서울", 37.4981, 126.9531],
    ["09440125", "서울 마포구", "서울", 37.5634, 126.9078], ["09410117", "서울 서대문구", "서울", 37.5739, 126.9352],
    ["09650108", "서울 서초구", "서울", 37.4901, 127.0195], ["09200590", "서울 성동구", "서울", 37.5549, 127.0216],
    ["09290115", "서울 성북구", "서울", 37.5885, 127.0158], ["09710102", "서울 송파구", "서울", 37.5239, 127.0989],
    ["09470102", "서울 양천구", "서울", 37.5304, 126.8712], ["09560110", "서울 영등포구", "서울", 37.5283, 126.9294],
    ["09170104", "서울 용산구", "서울", 37.5425, 126.9718], ["09380107", "서울 은평구", "서울", 37.6007, 126.9268],
    ["09110125", "서울 종로구", "서울", 37.5753, 126.9796], ["09140104", "서울 중구", "서울", 37.566, 126.9806],
    ["09260655", "서울 중랑구", "서울", 37.6006, 127.1015],
    # 경기
    ["02465510", "용인 수지구", "경기", 37.328, 127.0949], ["02463108", "용인 기흥구", "경기", 37.2256, 127.1135],
    ["02461102", "용인 처인구", "경기", 37.2401, 127.1904], ["02135107", "성남 분당구", "경기", 37.412, 127.1302],
    ["02131101", "성남 수정구", "경기", 37.443, 127.1412], ["02133540", "성남 중원구", "경기", 37.4463, 127.164],
    ["02111136", "수원 장안구", "경기", 37.3019, 127.0164], ["02113128", "수원 권선구", "경기", 37.2449, 126.9806],
    ["02115140", "수원 팔달구", "경기", 37.2854, 127.0295], ["02117530", "수원 영통구", "경기", 37.2564, 127.0432],
    ["02597108", "화성 동탄구", "경기", 37.1828, 127.1417], ["02370101", "오산", "경기", 37.1482, 127.0669],
    ["02220118", "평택", "경기", 37.0026, 127.1022], ["02550118", "안성", "경기", 37.0099, 127.2594], ["02500103", "이천", "경기", 37.278, 127.4416],
    ["02670510", "여주", "경기", 37.295, 127.6399], ["02610101", "경기 광주시", "경기", 37.4109, 127.2573],
    ["02450111", "하남", "경기", 37.5668, 127.2068], ["02290109", "과천", "경기", 37.4242, 126.9938],
    ["02173103", "안양 동안구", "경기", 37.3947, 126.9771], ["02171101", "안양 만안구", "경기", 37.399, 126.9259],
    ["02430105", "의왕", "경기", 37.3535, 126.9716], ["02410104", "군포", "경기", 37.3734, 126.9386], ["02273101", "안산", "경기", 37.3271, 126.8192],
    ["02390132", "시흥", "경기", 37.3493, 126.7461], ["02210102", "광명", "경기", 37.4908, 126.8679], ["02192103", "부천", "경기", 37.5027, 126.7859],
    ["02570106", "김포", "경기", 37.6193, 126.7167], ["02285104", "고양 일산동구", "경기", 37.6416, 126.7705],
    ["02281123", "고양 덕양구", "경기", 37.6447, 126.8335], ["02480101", "파주", "경기", 37.7605, 126.7693],
    ["02150101", "의정부", "경기", 37.7323, 127.0491], ["02630114", "양주", "경기", 37.8217, 127.0858],
    ["02360101", "남양주", "경기", 37.6549, 127.2486], ["02310105", "구리", "경기", 37.5961, 127.1482], ["02830250", "양평", "경기", 37.4864, 127.4934],
    ["02820250", "가평", "경기", 37.8252, 127.5165], ["02650101", "포천", "경기", 37.8951, 127.2004],
    # 인천
    ["11185820", "인천 연수구", "인천", 37.391, 126.652], ["11200583", "인천 남동구", "인천", 37.4438, 126.7377],
    ["11237101", "인천 부평구", "인천", 37.4942, 126.7201], ["11177107", "인천 미추홀구", "인천", 37.4377, 126.685],
    ["11275105", "인천 서해구", "인천", 37.5412, 126.6814], ["11125116", "인천 제물포구", "인천", 37.4737, 126.6215],
    # 지방
    ["08350106", "부산 해운대구", "지방", 35.1626, 129.1643], ["08230108", "부산 부산진구", "지방", 35.1633, 129.0485],
    ["06110101", "대구 중구", "지방", 35.8725, 128.6035], ["06260102", "대구 수성구", "지방", 35.8663, 128.64],
    ["18240106", "광주 서구", "지방", 35.1567, 126.8898], ["07170630", "대전 서구", "지방", 36.3525, 127.386],
    ["07200144", "대전 유성구", "지방", 36.4205, 127.3996], ["10140106", "울산 남구", "지방", 35.5465, 129.3389],
    ["17110115", "세종", "지방", 36.5336, 127.2564], ["01110580", "춘천", "지방", 37.8823, 127.7248], ["01130115", "원주", "지방", 37.3382, 127.9292],
    ["01150110", "강릉", "지방", 37.7656, 128.8744], ["01210109", "속초", "지방", 38.198, 128.5955], ["16113114", "청주", "지방", 36.6355, 127.4326],
    ["15133108", "천안", "지방", 36.8059, 127.1137], ["13111129", "전주", "지방", 35.8311, 127.1155], ["13130146", "군산", "지방", 35.9739, 126.6839],
    ["18130128", "여수", "지방", 34.7623, 127.6625], ["18150133", "순천", "지방", 34.9618, 127.524], ["18110164", "목포", "지방", 34.8102, 126.4299],
    ["04111116", "포항", "지방", 36.0181, 129.3396], ["04130126", "경주", "지방", 35.8542, 129.2226], ["04170119", "안동", "지방", 36.5599, 128.7226],
    ["03121105", "창원", "지방", 35.2584, 128.6383], ["03170126", "진주", "지방", 35.1738, 128.0654], ["03220111", "통영", "지방", 34.859, 128.429],
    ["03310109", "거제", "지방", 34.8822, 128.6185], ["14110137", "제주", "지방", 33.4882, 126.4968], ["14130112", "서귀포", "지방", 33.2533, 126.4337],
]
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
KST = datetime.timezone(datetime.timedelta(hours=9))


def get(url, as_json=False, tries=3):
    import time
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ko-KR,ko"})
            with urllib.request.urlopen(req, timeout=20) as r:
                body = r.read().decode("utf-8", "replace")
            return json.loads(body) if as_json else body
        except Exception as e:  # 연결 끊김·일시 오류는 잠깐 쉬고 다시 시도
            last = e
            time.sleep(1.5 * (i + 1))
    raise last


def num(s):
    if s is None:
        return None
    try:
        return float(str(s).replace(",", ""))
    except ValueError:
        return None


def text(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


# ---------------- 날씨 ----------------
def weather_regions(old=None):
    """WX_REGIONS 의 기본 지역 말고 나머지 날씨. 못 가져온 곳은 지난번 것(old)으로 채움."""
    old = old or {}
    todo = [r[0] for r in WX_REGIONS if r[0] != CONFIG["region"]]

    def one(code):
        try:
            return code, weather(code)
        except Exception as e:
            return code, {"error": str(e)[:120]}
    with ThreadPoolExecutor(6) as ex:
        out = dict(ex.map(one, todo))
    bad = [c for c, w in out.items() if "error" in w]
    for c in bad:
        if isinstance(old.get(c), dict) and "error" not in old[c]:
            out[c] = old[c]
    print("지역 날씨", len(todo) - len(bad), "/", len(todo), "곳 성공", ("실패: " + ", ".join(bad)) if bad else "")
    return out


def weather(code=None):
    code = code or CONFIG["region"]
    h = get(f"https://weather.naver.com/today/{code}")
    i = h.index("var blockApiResult = ") + len("var blockApiResult = ")
    d, _ = json.JSONDecoder().raw_decode(h[i:])
    r = d["results"]["choiceResult"]

    def pick(prefix):
        for k, v in r.items():
            if k.startswith(prefix):
                return v
        return {}

    syn = pick("nowSynthesisFcast")
    now = syn.get("nowFcast", {})
    air = syn.get("airFcast", {}) or {}
    hourly = pick("hourlyFcast").get("domesticHourlyFcastList", [])
    weekly = pick("weeklyFcast").get("domesticWeeklyFcastList", [])
    region = now.get("lareaNm", "") + " " + now.get("mareaNm", "") + " " + now.get("sareaNm", "")
    sel = (pick("selectedRegion").get("naverRegion") or {})  # 위도·경도 (현재 위치에서 가까운 곳 찾기용)
    # 일출·일몰 (오늘부터 사흘): "073800" → "07:38"
    hm = lambda t: f"{t[:2]}:{t[2:4]}" if t and len(t) >= 4 else None
    sun = [{"ymd": x.get("aplYmd"), "rise": hm(x.get("sriseTm")), "set": hm(x.get("ssetTm"))}
           for x in (pick("sunRiseSet").get("sunRiseSetList") or syn.get("sunRiseSetList") or [])]
    # 생활·보건 지수 (기상청 생활기상지수, 네이버 날씨 화면 그대로): 자외선·감기·꽃가루(철일 때만) 등
    life = []
    for x in (pick("lifeIndex") if isinstance(pick("lifeIndex"), list) else []):
        L = x.get("lifeIndexData") or {}
        if not L.get("lifeIndexName"):
            continue
        legend = x.get("legendDataList") or []
        life.append({"code": L.get("lifeIndexCode"), "name": L.get("lifeIndexName"), "grade": L.get("grade"),
                     "label": L.get("labelText"), "figure": L.get("figure") or "", "max": legend[0].get("maxGrade") if legend else None,
                     "guide": L.get("guideTextSummary") or "", "at": L.get("aplYmdt")})
    air_daily = {}
    try:
        ha = get(f"https://weather.naver.com/air/{code}")
        ia = ha.index("var blockApiResult = ") + len("var blockApiResult = ")
        da, _ = json.JSONDecoder().raw_decode(ha[ia:])
        aw = next((v for k, v in da["results"]["choiceResult"].items() if k.startswith("airWeeklyFcast")), {}) or {}
        for kind in ("pm10", "pm25"):
            for half in ("am", "pm"):
                for x in (aw.get(kind) or {}).get(half) or []:
                    air_daily.setdefault(x.get("aplYmd"), {}).setdefault(kind, {})[half] = x.get("legend")
    except Exception:
        air_daily = {}
    return {
        "region": region.strip(),
        "regionCode": code,
        "lat": sel.get("latitude"), "lon": sel.get("longitude"),
        "now": {
            "temp": now.get("tmpr"), "feels": now.get("stmpr"), "text": now.get("wetrTxt"), "code": now.get("wetrCd"),
            "humidity": now.get("humd"), "wind": now.get("windSpd"), "windDir": now.get("windDrctn"),
            "rain1h": num(now.get("oneHourRainAmt")), "vsYesterday": now.get("ytmpr"),
            "at": now.get("lastUdtYmdt"),
        },
        "air": {
            "station": air.get("stationName"), "pm10": air.get("stationPM10"), "pm10Grade": air.get("stationPM10Legend1"),
            "pm25": air.get("stationPM25"), "pm25Grade": air.get("stationPM25Legend1"), "at": air.get("aplYmdt"),
        },
        "hourly": [
            {
                "ymdt": x.get("aplYmdt"), "temp": x.get("tmpr"), "feels": x.get("stmpr"), "text": x.get("wetrTxt"),
                "code": x.get("wetrCd"), "rainProb": num(x.get("rainProb")), "rain": x.get("rainAmt"), "snow": x.get("snowAmt"),
                "wind": x.get("windSpd"), "windDir": x.get("windDrctnName"), "humidity": x.get("humd"),
            }
            for x in hourly
        ],
        "airDaily": air_daily,
        "sun": sun,
        "life": life,
        "weekly": [
            {
                "ymd": x.get("aplYmd"), "dow": x.get("dayString"), "min": x.get("minTmpr"), "max": x.get("maxTmpr"),
                "amText": x.get("amWetrTxt"), "pmText": x.get("pmWetrTxt"), "amRain": x.get("amRainProb"), "pmRain": x.get("pmRainProb"),
            }
            for x in weekly
        ],
        "source": f"https://weather.naver.com/today/{code}",
    }


# ---------------- 주식 ----------------
def spark(kind, code):
    try:
        if kind in ("kr_index", "kr_stock"):
            u = f"https://api.stock.naver.com/chart/domestic/{'index' if kind == 'kr_index' else 'item'}/{code}?periodType=dayCandle"
        else:
            u = f"https://api.stock.naver.com/chart/foreign/{'index' if kind == 'us_index' else 'item'}/{code}?periodType=dayCandle"
        p = get(u, True).get("priceInfos", [])[-30:]
        return [x["closePrice"] for x in p]
    except Exception:
        return []


def quote(kind, code):
    try:
        if kind == "kr_index":
            d = get(f"https://m.stock.naver.com/api/index/{code}/basic", True)
            name, url = d.get("stockName"), f"https://m.stock.naver.com/domestic/index/{code}"
        elif kind == "kr_stock":
            d = get(f"https://m.stock.naver.com/api/stock/{code}/basic", True)
            name, url = d.get("stockName"), f"https://m.stock.naver.com/domestic/stock/{code}"
        elif kind == "us_index":
            d = get(f"https://api.stock.naver.com/index/{code}/basic", True)
            name, url = d.get("indexName"), f"https://m.stock.naver.com/worldstock/index/{code}"
        else:
            d = get(f"https://api.stock.naver.com/stock/{code}/basic", True)
            name, url = d.get("stockName"), f"https://m.stock.naver.com/worldstock/stock/{code}"
        direction = (d.get("compareToPreviousPrice") or {}).get("name", "")
        sign = -1 if direction in ("FALLING", "LOWER_LIMIT") else 1
        return {
            "code": code, "name": name, "price": d.get("closePrice"),
            "change": sign * abs(num(d.get("compareToPreviousClosePrice")) or 0),
            "rate": sign * abs(num(d.get("fluctuationsRatio")) or 0),
            "status": d.get("marketStatus"), "at": d.get("localTradedAt"), "url": url,
            "spark": spark(kind, code),
        }
    except Exception as e:
        return {"code": code, "error": str(e)[:120]}


def fx(code="FX_USDKRW", name="원/달러 환율", category="exchange"):
    # category: exchange(환율) / metals(금 등). 네이버 증권 시장지표 같은 API를 씀.
    try:
        d = get(f"https://m.stock.naver.com/front-api/marketIndex/productDetail?category={category}&reutersCode={code}", True)["result"]
        sign = -1 if d.get("fluctuationsType", {}).get("name") == "FALLING" else 1
        return {"code": code, "name": name, "unit": d.get("unit") if category != "exchange" else (d.get("fullName") or d.get("name")),
                "price": d.get("closePrice"),
                "change": sign * abs(num(d.get("fluctuations")) or 0),
                "rate": sign * abs(num(d.get("fluctuationsRatio")) or 0), "at": d.get("localTradedAt"),
                "url": f"https://m.stock.naver.com/marketindex/{category}/{code}", "spark": fx_spark(code, category)}
    except Exception as e:
        return {"code": code, "name": name, "error": str(e)[:120]}


def fx_spark(code, category="exchange"):  # 최근 30일 종가 (오래된 것 → 최신)
    try:
        p = get(f"https://api.stock.naver.com/marketindex/{category}/{code}/prices?page=1&pageSize=30", True)
        return [num(x.get("closePrice")) for x in reversed(p) if num(x.get("closePrice")) is not None]
    except Exception:
        return []


def stocks():
    jobs = [("kr_index", c) for c in CONFIG["kr_indices"]] + [("kr_stock", c) for c in CONFIG["kr_stocks"]] \
         + [("us_index", c) for c in CONFIG["us_indices"]] + [("us_stock", c) for c in CONFIG["us_stocks"]]
    with ThreadPoolExecutor(8) as ex:
        res = list(ex.map(lambda j: (j[0], quote(*j)), jobs))
    out = {"kr": {"indices": [], "stocks": []}, "us": {"indices": [], "stocks": []}}
    for kind, q in res:
        mkt, typ = kind.split("_")
        out[mkt]["indices" if typ == "index" else "stocks"].append(q)
    out["fx"] = fx()
    out["fxs"] = [out["fx"], fx("FX_JPYKRW", "원/엔 환율 (100엔)")]
    out["gold"] = fx("M04020000", "국내 금 (KRX 금시장, 원/g)", "metals")
    return out


# ---------------- 뉴스 ----------------
ITEM_RE = re.compile(r'<li class="sa_item[^"]*"[^>]*>(.*?)</li>\s*(?=<li class="sa_item|</ul>)', re.S)


def parse_items(block):
    items = []
    for m in ITEM_RE.finditer(block):
        b = m.group(1)
        t = re.search(r'<a href="([^"]+)" class="sa_text_title[^"]*"[^>]*>\s*<strong class="sa_text_strong">(.*?)</strong>', b, re.S)
        if not t:
            continue
        press = re.search(r'<div class="sa_text_press">(.*?)</div>', b, re.S)
        lede = re.search(r'<div class="sa_text_lede">(.*?)</div>', b, re.S)
        cl = re.search(r'<span class="sa_text_cluster_num">(\d+)</span>', b)
        when = re.search(r'<div class="sa_text_datetime[^"]*">\s*<b>(.*?)</b>', b, re.S)
        url = t.group(1)
        if not url.startswith("https://"):
            continue
        items.append({
            "title": text(t.group(2)), "url": url, "press": text(press.group(1)) if press else "",
            "lede": text(lede.group(1))[:140] if lede else "", "related": int(cl.group(1)) if cl else 0,
            "time": text(when.group(1)) if when else "",
        })
    return items


def section_headlines(sid, name):
    h = get(f"https://news.naver.com/section/{sid}")
    s = h.find('data-template-id="SECTION_HEADLINE"')
    e = h.find("</ul>", s)
    items = parse_items(h[s:e + 5]) if s >= 0 else []
    for it in items:
        it["section"] = name
    return items


def accidents():
    h = get("https://news.naver.com/breakingnews/section/102/249")
    items = parse_items(h)
    seen, out = set(), []
    for it in items:
        if it["title"] not in seen:
            seen.add(it["title"]); out.append(it)
    return out[:10]


# ---------- 경기 남부(성남·용인·수원) 뉴스: 네이버 뉴스 검색 ----------
REGION_WORDS = ["용인", "수원", "성남", "분당", "수지", "기흥", "처인", "판교", "광교", "영통", "팔달", "권선", "장안구", "중원구", "수정구", "동탄"]
ACC_WORDS = ["사고", "화재", "불길", "불 ", "숨져", "숨진", "사망", "부상", "다쳐", "경찰", "체포", "검거", "구속", "추락", "충돌", "실종", "폭행", "살인", "흉기", "범죄", "사기", "입건", "송치", "소방", "119", "붕괴", "누출", "음주", "피의자", "혐의"]

def search_news(get, q, sort, pd=4):
    u = "https://search.naver.com/search.naver?where=news&query=" + urllib.parse.quote(q) + f"&sort={sort}&pd={pd}"
    h = get(u)
    out, head = [], None
    for m in re.finditer(r'<a nocr="1" class="[^"]*" href="([^"]+)" target="_blank" data-heatmap-target="\.tit"><span[^>]*>(.*?)</span>', h, re.S):
        before = h[max(0, m.start() - 6000):m.start()]
        press = re.findall(r'data-heatmap-target="\.prof"><span[^>]*>(.*?)</span>', before)
        times = re.findall(r'<span class="[^"]*">(\d+(?:분|시간|일) 전|\d{4}\.\d{2}\.\d{2}\.)</span>', before)
        nlink = re.search(r'href="(https://n\.news\.naver\.com/mnews/article/[^"]+)"', h[m.end():m.end() + 3000])
        # 같은 기사 묶음의 하위 기사는 언론사 프로필이 바로 앞에 없음
        last_prof = before.rfind('data-heatmap-target=".prof"')
        last_tit = before.rfind('data-heatmap-target=".tit"')
        is_child = last_tit > last_prof
        url = nlink.group(1) if nlink else m.group(1)
        if not url.startswith("https://"):
            url = m.group(1) if m.group(1).startswith("https://") else ""
        item = {"title": html.unescape(re.sub(r"<[^>]+>", "", m.group(2))).strip(), "url": url,
                "press": html.unescape(re.sub(r"<[^>]+>", "", press[-1])).strip() if press and not is_child else "",
                "time": times[-1] if times else "", "related": 1}
        nxt = h.find('data-heatmap-target=".tit"', m.end())
        body = re.search(r'data-heatmap-target="\.body"><span[^>]*>(.*?)</span>', h[m.end():nxt if nxt > 0 else m.end() + 3000], re.S)
        if body:  # 기사 첫머리 (제목을 누르면 펼쳐 보여 줌)
            item["lede"] = html.unescape(re.sub(r"<[^>]+>", "", body.group(1))).strip()[:200]
        if is_child and head is not None:
            head["related"] += 1
            continue
        head = item
        out.append(item)
    return out

def in_region(t):
    return any(w in t for w in REGION_WORDS)

ACC_EXCLUDE = ["훈련", "대비", "예방", "점검", "캠페인", "교육", "시의원", "의원", "의회", "보험", "날씨", "문화재", "안내", "대응"]


def is_acc(t):
    return any(w in t for w in ACC_WORDS) and not any(w in t for w in ACC_EXCLUDE)

def minutes_ago(t):
    m = re.match(r"(\d+)(분|시간|일) 전", t or "")
    if not m:
        return 99999
    n = int(m.group(1)); return n * {"분": 1, "시간": 60, "일": 1440}[m.group(2)]

def _words(t):
    return {w for w in re.findall(r"[가-힣A-Za-z0-9]{2,}", t)}


def dedupe(items):
    """제목이 비슷한 기사(같은 사건 다른 언론사)는 하나만 남김"""
    kept = []
    for x in items:
        if not x["url"]:
            continue
        w = _words(x["title"])
        if any(len(w & k[1]) / max(1, min(len(w), len(k[1]))) >= 0.5 for k in kept):
            continue
        kept.append((x, w))
    return [k[0] for k in kept]


def regional(get):
    cities = ["용인", "수원", "성남"]
    jobs = [(c + "시", 0) for c in cities] + [(c + "시", 1) for c in cities] \
         + [(f"{c} {k}", 0) for c in cities for k in ("사고", "화재", "경찰", "숨져", "검거")]
    def run(j):
        try:
            return j, search_news(get, j[0], j[1], pd=1 if " " in j[0] else 4)  # 사건사고는 최근 1주(관련도순), 나머지는 1일
        except Exception:
            return j, []
    with ThreadPoolExecutor(6) as ex:
        res = list(ex.map(run, jobs))
    rel, latest, acc = [], [], []
    for (q, sort), items in res:
        items = [x for x in items if in_region(x["title"])]
        if " " in q:
            acc += [x for x in items if is_acc(x["title"])]
        elif sort == 0:
            rel += items
        else:
            latest += items
    hot = dedupe(sorted(rel, key=lambda x: (-x["related"], minutes_ago(x["time"]))))
    hot = [x for x in hot if x["related"] >= 2][:8]
    hot_keys = {x["url"] for x in hot}
    main = dedupe(sorted(latest + rel, key=lambda x: minutes_ago(x["time"])))
    main = [x for x in main if x["url"] not in hot_keys and not is_acc(x["title"])][:8]
    accs = dedupe(sorted(acc + [x for x in latest + rel if is_acc(x["title"])], key=lambda x: minutes_ago(x["time"])))[:8]
    return {"main": main, "accidents": accs, "hot": hot}


# ---------- 커뮤니티 인기글 ----------
def community(get):
    """인기 커뮤니티 글 (출처 이름은 저장하지 않음). 자동 수집을 막는 곳(에펨코리아·더쿠)은 제외."""
    def num_of(s):
        s = re.sub(r"[^0-9]", "", s or "")
        return int(s) if s else 0

    def dc():
        h = get("https://gall.dcinside.com/board/lists/?id=dcbest")
        out = []
        for m in re.finditer(r'<tr class="ub-content us-post[^"]*"[^>]*>(.*?)</tr>', h, re.S):
            b = m.group(1)
            no = re.search(r'<td class="gall_num">\s*(\d+)\s*</td>', b)
            a = re.search(r'<td class="gall_tit[^"]*">\s*<a\s+href="([^"]+)"[^>]*>(.*?)</a>', b, re.S)
            if not no or not a:
                continue
            title = text(re.sub(r'<div class="thumimg">.*?</div>|<em[^>]*></em>', "", a.group(2), flags=re.S))
            title = re.sub(r"^\[[^\]]{1,5}갤\]\s*|^\[카연\]\s*", "", title)
            href = a.group(1)
            url = "https://gall.dcinside.com" + href if href.startswith("/") else href
            rep = re.search(r'<span class="reply_num">\[(\d+)', b)
            cnt = re.search(r'<td class="gall_count">([\d,]+)</td>', b)
            out.append({"title": title, "url": url, "comments": num_of(rep.group(1)) if rep else 0, "views": num_of(cnt.group(1)) if cnt else 0})
        return out

    def rw():
        h = get("https://bbs.ruliweb.com/best/all?orderby=recommend&range=24h")
        out = []
        for m in re.finditer(r'<tr class="table_body blocktarget[^"]*">(.*?)</tr>', h, re.S):
            b = m.group(1)
            a = re.search(r'<a class="subject_link[^"]*" href="([^"]+)"[^>]*>.*?class="text_over">(.*?)</(?:span|strong)>', b, re.S)
            if not a or "/best/board/" not in a.group(1):
                continue
            href = a.group(1)
            url = "https://bbs.ruliweb.com" + href if href.startswith("/") else href
            rep = re.search(r'<span class="num_reply[^"]*">\s*\((\d+)\)', b)
            hit = re.search(r'<td class="hit">\s*([\d,]+)\s*</td>', b)
            rec = re.search(r'<td class="recomd">\s*([\d,]+)', b)
            out.append({"title": text(a.group(2)), "url": url, "comments": num_of(rep.group(1)) if rep else 0,
                        "views": num_of(hit.group(1)) if hit else 0, "_rec": num_of(rec.group(1)) if rec else 0})
        out.sort(key=lambda x: -x["_rec"])
        for x in out:
            x.pop("_rec", None)
        return out

    lists = []
    for fn in (dc, rw):
        try:
            got = [x for x in fn() if x["url"].startswith("https://") and x["title"]]
            if fn is dc:
                got.sort(key=lambda x: -x["views"])
            lists.append(got[:10])
        except Exception:
            lists.append([])
    # 두 곳을 번갈아 섞음 (어느 곳 글인지 드러내지 않음)
    merged = []
    for i in range(10):
        for lst in lists:
            if i < len(lst):
                merged.append(lst[i])
    return merged[:12]


def news():
    def one(kv):
        try:
            return section_headlines(*kv)
        except Exception:
            return []
    with ThreadPoolExecutor(6) as ex:
        secs = list(ex.map(one, CONFIG["news_sections"].items()))
    main = []
    for lst in secs:
        main.extend(lst[:3])
    allh = [x for lst in secs for x in lst]
    hot = sorted(allh, key=lambda x: -x["related"])[:8]
    try:
        acc = accidents()
    except Exception:
        acc = []
    if not main and not acc:
        raise RuntimeError("뉴스 페이지를 하나도 읽지 못함")
    try:
        region = regional(get)
    except Exception as e:
        region = {"error": str(e)[:120]}
    try:
        comm = community(get)
    except Exception:
        comm = []
    return {"main": main, "accidents": acc, "hot": hot, "region": region, "community": comm}


def catalog():
    out = []
    srcs = [("kr", "KOSPI", f"https://m.stock.naver.com/api/stocks/marketValue/KOSPI?page={p}&pageSize=100") for p in (1, 2, 3)] \
         + [("kr", "KOSDAQ", f"https://m.stock.naver.com/api/stocks/marketValue/KOSDAQ?page={p}&pageSize=100") for p in (1, 2)] \
         + [("us", "NASDAQ", f"https://api.stock.naver.com/stock/exchange/NASDAQ/marketValue?page={p}&pageSize=100") for p in (1, 2)] \
         + [("us", "NYSE", f"https://api.stock.naver.com/stock/exchange/NYSE/marketValue?page={p}&pageSize=100") for p in (1, 2)]

    def load(src):
        mkt, ex, url = src
        try:
            rows = get(url, True).get("stocks", [])
        except Exception:
            return []
        res = []
        for r in rows:
            code = r.get("itemCode") if mkt == "kr" else r.get("reutersCode")
            if not code:
                continue
            direction = (r.get("compareToPreviousPrice") or {}).get("name", "")
            sign = -1 if direction in ("FALLING", "LOWER_LIMIT") else 1
            res.append({"m": mkt, "x": ex, "c": code, "s": r.get("symbolCode") or "", "n": r.get("stockName") or "",
                        "e": r.get("stockNameEng") or "", "p": r.get("closePrice"),
                        "ch": sign * abs(num(r.get("compareToPreviousClosePrice")) or 0),
                        "r": sign * abs(num(r.get("fluctuationsRatio")) or 0)})
        return res

    with ThreadPoolExecutor(6) as ex:
        for part in ex.map(load, srcs):
            out.extend(part)
    return out


# ---------------- 미디어: 영화(박스오피스·개봉예정·OTT) + 드라마(순위·신규·OTT) ----------------
# OTT 키, 화면 이름, 네이버 신작 드라마 검색용 이름들, 키노라이츠 서비스 번호·주소
OTT = [("netflix", "넷플릭스", ["넷플릭스"]), ("tving", "티빙", ["TVING", "티빙"]), ("coupang", "쿠팡플레이", ["쿠팡플레이"]),
       ("disney", "디즈니플러스", ["디즈니+", "디즈니플러스"]), ("wavve", "웨이브", ["웨이브", "wavve", "Wavve"])]
KINO = {"netflix": (4, "netflix"), "tving": (10, "tving"), "coupang": (14, "coupangplay"), "disney": (17, "disneyplus"), "wavve": (8, "wavve")}
KINDS = {}   # 키노라이츠 작품 번호 -> [종류들, 연도, 장르들]. 지난 media.json 에서 이어받아 새 작품만 찾아봄
DRAMA_SKIP = {"예능", "다큐멘터리", "다큐", "키즈", "스포츠", "애니메이션", "교양", "시사"}


def get_gz(url, tries=2):
    """키노라이츠처럼 큰 페이지는 압축해서 받음"""
    import gzip, time
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "ko-KR,ko", "Accept-Encoding": "gzip"})
            with urllib.request.urlopen(req, timeout=30) as r:
                b = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    b = gzip.decompress(b)
            return b.decode("utf-8", "replace")
        except Exception as e:
            last = e
            time.sleep(2 * (i + 1))
    raise last


def rsc(h):
    """Next.js 페이지 안에 실린 데이터(self.__next_f.push) 를 한 문자열로"""
    out = []
    for c in re.findall(r'self\.__next_f\.push\(\[1,"(.*?)"\]\)</script>', h, re.S):
        try:
            out.append(json.loads('"' + c + '"'))
        except Exception:
            pass
    return "".join(out)


def kino_rank(key):
    """키노라이츠 OTT별 인기 순위 (그 서비스에서 볼 수 있는 작품, 키노라이츠 이용자가 많이 찾는 순)"""
    pid, slug = KINO[key]
    s = rsc(get_gz("https://kinolights.com/ranking/" + slug))
    i = s.find('"initialRankings":')
    if i < 0:
        raise ValueError("키노라이츠 순위 데이터 없음: " + slug)
    obj, _ = json.JSONDecoder().raw_decode(s, i + len('"initialRankings":'))
    out, rows = [], obj["data"]["contentRankingsV2"]
    def deref(v):  # 앞 작품과 같은 값은 "$23:2:props:...:contentRankingsV2:6:content:vodOfferItems:0" 같은 참조로 옴 → 그 값을 찾아 씀
        m = re.search(r"contentRankingsV2:(\d+):content:vodOfferItems:(\d+)$", v) if isinstance(v, str) else None
        try:
            return rows[int(m.group(1))]["content"]["vodOfferItems"][int(m.group(2))] if m else v
        except Exception:
            return v
    for x in rows:
        # 작품마다 모양이 조금씩 다를 수 있음 (값 대신 글자가 오는 칸이 있으면 그 칸만 건너뜀)
        if not isinstance(x, dict) or not isinstance(x.get("content"), dict):
            continue
        c = x["content"]
        offers = [v.get("monetizationType") for v in map(deref, c.get("vodOfferItems") or []) if isinstance(v, dict) and v.get("providerId") == pid]
        if not c.get("id") or not c.get("titleKr"):
            continue
        pi = c.get("posterImage")
        out.append({"id": str(c["id"]), "title": c["titleKr"], "sub": "streaming" in offers or not offers,
                    "img": (pi.get("pathUrl") if isinstance(pi, dict) else "") or "", "isNew": bool(x.get("isNew"))})
    return out


def kino_kind(cid):
    """작품 페이지에서 종류(영화/드라마/예능…)·연도·장르 읽기"""
    h = get_gz("https://kinolights.com/season/" + cid)
    s = h.replace('\\"', '"')
    ty = re.search(r'"contentTypes":\[(.*?)\]', s)
    ge = re.search(r'"genres":\[(.*?)\]', s)
    yr = re.search(r'"openYear":(\d{4})', s) or re.search(r'"(?:dateCreated|datePublished|startDate)":"((?:19|20)\d\d)', s)
    types = re.findall(r'"([^"]+)"', ty.group(1)) if ty else []
    if not types:
        ld = re.search(r'"@type":"(Movie|TVSeries)"', s)
        types = (["영화"] if ld.group(1) == "Movie" else ["시리즈"]) if ld else []
    if not types:
        raise ValueError("종류 모름")
    return [types, yr.group(1) if yr else "", re.findall(r'"([^"]+)"', ge.group(1))[:3] if ge else []]


def coupang_top():
    """쿠팡플레이 공식 '이번 주 TOP 20' (홈페이지에 공개된 목록)"""
    h = get("https://www.coupangplay.com/")
    m = re.search(r'<script[^>]*id="__NEXT_DATA__"[^>]*>(.*?)</script>', h, re.S)  # 속성 순서·추가 속성이 바뀌어도 찾음
    if not m:
        raise ValueError("쿠팡플레이 페이지 데이터(__NEXT_DATA__) 없음")
    rail = json.loads(m.group(1))["props"]["pageProps"]["top20Rail"]
    movies, dramas = [], []
    for x in rail.get("data") or []:
        if not isinstance(x, dict):
            continue
        tags = [(t.get("label") or t.get("tag")) if isinstance(t, dict) else t for t in x.get("tags") or []]
        tags = [t for t in tags if isinstance(t, str) and t]
        imgs = x.get("images") if isinstance(x.get("images"), dict) else {}
        it = {"id": "cp-" + str(x.get("id", ""))[:8], "title": x.get("title") or "", "year": str(x.get("releaseYear") or x.get("release_year") or ""),
              "genres": tags[:3], "img": imgs.get("poster_url") or imgs.get("poster") or "", "sub": True}
        if not it["title"] or "몰아보기" in it["title"]:  # 몰아보기 같은 편집본은 순위에서 뺌
            continue
        if x.get("sub_type") == "MOVIE":
            movies.append(it)
        elif x.get("sub_type") == "TVSHOW" and not DRAMA_SKIP.intersection(tags):
            dramas.append(it)
    if not movies and not dramas:
        raise ValueError("쿠팡플레이 TOP 20 비어 있음")
    return {"movie": movies, "drama": dramas, "name": rail.get("row_name") or "이번 주 TOP 20"}


def ott_charts():
    """OTT별 영화·드라마 순위. 반환: ({key: [영화]}, {key: [드라마]}, {key: 출처})"""
    with ThreadPoolExecutor(5) as ex:
        kino = dict(zip(KINO, ex.map(lambda k: safe(lambda: kino_rank(k)), KINO)))
    try:
        cp = coupang_top()
    except Exception as e:
        print("쿠팡플레이 공식 TOP 20 실패 → 키노라이츠 사용:", e)
        cp = None
    # 처음 보는 작품만 종류를 찾아봄 (한 번에 최대 120개, 나머지는 다음 갱신 때)
    need = []
    for k, lst in kino.items():
        if isinstance(lst, list) and not (k == "coupang" and cp):
            need += [x["id"] for x in lst if x["id"] not in KINDS and x["id"] not in need]
    with ThreadPoolExecutor(6) as ex:
        for cid, kd in zip(need[:120], ex.map(lambda c: safe(lambda: kino_kind(c)), need[:120])):
            if isinstance(kd, list):
                KINDS[cid] = kd
    movies, dramas, src = {}, {}, {}
    for key, name, _ in OTT:
        if key == "coupang" and cp:
            mv, dr, src[key] = cp["movie"], cp["drama"], "coupang"
        else:
            lst = kino.get(key)
            if not isinstance(lst, list):
                print(name, "순위 실패:", lst)
                continue
            mv, dr, src[key] = [], [], "kino"
            for x in lst:
                kd = KINDS.get(x["id"])
                if not kd:
                    continue
                x = dict(x, year=kd[1], genres=kd[2])
                if "영화" in kd[0]:
                    mv.append(x)
                elif "드라마" in kd[0] or ("시리즈" in kd[0] and not DRAMA_SKIP.intersection(kd[2])):
                    dr.append(x)
        for lst, out, kw in ((mv, movies, "영화 "), (dr, dramas, "드라마 ")):
            out[key] = []
            for i, x in enumerate(lst[:10]):
                out[key].append({"rank": i + 1, "id": x["id"], "title": x["title"], "year": x.get("year", ""),
                                 "genres": x.get("genres", []), "sub": x.get("sub", True), "isNew": x.get("isNew", False),
                                 "img": x.get("img", ""), "url": "https://search.naver.com/search.naver?where=nexearch&query=" + urllib.parse.quote(kw + x["title"])})
    return movies, dramas, src

def media():
    import base64
    def orig_of(img):  # 네이버 썸네일 주소면 원본 주소를 꺼내고, 아니면(키노라이츠·쿠팡플레이) 그대로
        img = html.unescape(img or "")
        if "pstatic.net/common" in img:
            return urllib.parse.parse_qs(urllib.parse.urlparse(img).query).get("src", [""])[0]
        if img.startswith("https://search1.daumcdn.net/thumb/"):  # 다음 검색 썸네일 → 원본 주소 (작게 줄이는 건 위와 같은 네이버 썸네일 서버로)
            return urllib.parse.parse_qs(urllib.parse.urlparse(img).query).get("fname", [""])[0]
        return img if img.startswith("https://") else ""
    def poster(orig):
        try:
            if not orig:
                return ""
            u = "https://search.pstatic.net/common?type=f&size=84x120&quality=50&direct=true&src=" + urllib.parse.quote(orig, safe="")
            req = urllib.request.Request(u, headers={"User-Agent": UA, "Referer": "https://search.naver.com/"})
            with urllib.request.urlopen(req, timeout=20) as r:
                b = r.read()
            return "data:image/jpeg;base64," + base64.b64encode(b).decode() if len(b) < 12000 else ""
        except Exception:
            return ""
    def page(q, mark=None):
        # 네이버 검색이 가끔(다른 수집과 겹칠 때) 결과판 없는 화면을 줌 → 필요한 상자가 없으면 잠깐 쉬고 다시 (최대 3번)
        h = ""
        for i in range(3):
            try:
                h = get("https://search.naver.com/search.naver?where=nexearch&query=" + urllib.parse.quote(q))
            except Exception:
                h = ""
            if h and (not mark or mark in h):
                return h
            time.sleep(3 * (i + 1))
        print("네이버 검색 결과판 없음:", q)
        return h
    def link(q, os_id=None):
        u = "https://search.naver.com/search.naver?where=nexearch&query=" + urllib.parse.quote(q)
        return u + (f"&os={os_id}&pkid=68" if os_id else "")
    def osid(blk):
        m = re.search(r'os=(\d+)', blk)
        return m.group(1) if m else ""
    def cards(h):  # 현재상영영화 / 개봉예정영화 카드
        out = []
        for blk in re.split(r'<div class="card_item">', h)[1:]:
            mid = osid(blk)
            t = re.search(r'class="this_text _text">(.*?)</a>', blk, re.S)
            if not (mid and t):
                continue
            ov = re.search(r'<dt>개요</dt>(.*?)</dl>', blk, re.S)
            dd = [text(x) for x in re.findall(r'<dd>(.*?)</dd>', ov.group(1))] if ov else []
            op = re.search(r'<dt>개봉</dt>\s*<dd>(.*?)</dd>', blk, re.S)
            rt = re.search(r'class="num">([\d.]+)<', blk)
            cast = re.search(r'<dt>출연</dt>.*?<span class="_text">(.*?)</span>', blk, re.S)
            img = re.search(r'<img[^>]*src="([^"]+)"', blk)
            title = text(t.group(1))
            out.append({"id": mid, "title": title, "genre": dd[0] if dd else "", "runtime": dd[1] if len(dd) > 1 else "",
                        "open": text(op.group(1)).rstrip(".") if op else "", "rating": float(rt.group(1)) if rt else None,
                        "cast": text(cast.group(1)) if cast else "", "img": img.group(1) if img else "", "url": link("영화 " + title, mid)})
        return out
    def rec(h):  # "이런 ○○ 어때요?" 많이 찾는 순 목록 (8개)
        i = h.find('어때요?')
        if i < 0:
            return []
        out = []
        for blk in re.split(r'<li class="info_box">', h[i:i + 80000])[1:9]:
            t = re.search(r'class="_text" title="([^"]+)"', blk)
            if not t:
                continue
            info = [text(m) for m in re.findall(r'<span class="info_txt">(.*?)</span>', blk, re.S)]
            img = re.search(r'<img[^>]*src="([^"]+)"', blk)
            title = html.unescape(t.group(1))
            rating = next((float(x) for x in info if re.fullmatch(r"\d\.\d\d", x)), None)
            year = next((x for x in info if re.fullmatch(r"(19|20)\d\d", x)), "")
            others = [x for x in info if x and x != year and not re.fullmatch(r"\d\.\d\d", x)]
            country = others[0] if others else ""
            out.append({"id": osid(blk), "title": title, "country": "" if country == "기타" else country, "year": year,
                        "channel": others[1] if len(others) > 1 else "", "rating": rating,
                        "tags": [text(m).lstrip("#") for m in re.findall(r'<span class="tag_txt"[^>]*>(.*?)</span>', blk)][:3],
                        "img": img.group(1) if img else ""})
        return out
    def bc(h):  # 방영예정 드라마 편성 목록
        out = []
        for blk in re.split(r'<li class="info_box _info_box_57">', h)[1:]:
            t = re.search(r'class="_text">(.*?)</a>', blk, re.S)
            if not t:
                continue
            info = [text(m) for m in re.findall(r'<span class="info_txt">(.*?)</span>', blk, re.S)]
            ch = re.search(r'class="broadcaster">(.*?)</a>', blk)
            chs = text(ch.group(1)) if ch else ""
            sched = re.sub(r"\s+", " ", info[0].replace(chs, "", 1)).strip() if info else ""
            st = next((re.sub(r"[.\s~]+$", "", x) for x in info if re.match(r"\d{4}\.\d{2}", x)), "")
            img = re.search(r'<img[^>]*src="([^"]+)"', blk)
            out.append({"id": osid(blk), "title": text(t.group(1)), "channel": chs, "when": sched, "start": st, "img": img.group(1) if img else ""})
        return out

    queries = {"box": "박스오피스", "cur": "현재상영영화", "up": "개봉예정영화", "drank": "드라마 순위", "dsoon": "방영예정 드라마"}
    marks = {"box": "_panel_popular", "cur": "card_item", "up": "card_item", "drank": "어때요?", "dsoon": "_info_box_57"}
    for key, name, _ in OTT:
        queries["new_" + key] = name + " 신작 드라마"
        marks["new_" + key] = "어때요?"
    with ThreadPoolExecutor(6) as ex:
        charts = ex.submit(safe, ott_charts)
        soon = ex.submit(safe, ott_soon)
        pages = dict(zip(queries, ex.map(lambda k: page(queries[k], marks[k]), queries)))
    charts = charts.result()
    soon = soon.result()
    if not isinstance(soon, list):
        print("OTT 공개예정 실패:", soon)
        soon = []
    if isinstance(charts, dict):  # 통째로 실패
        print("OTT 순위 실패:", charts)
        charts = ({}, {}, {})
    ott, dott, osrc = charts

    # 박스오피스(개봉중)
    hb = pages["box"]
    a = hb.find("_panel_popular"); b = hb.find("_tab_content", a + 20)
    info = {c["id"]: c for c in cards(pages["cur"])}
    box = []
    for m in re.finditer(r'os=(\d+).*?<img[^>]*src="([^"]+)"[^>]*alt="([^"]*)".*?class="name">(.*?)</strong>\s*<span class="sub_text">(.*?)</span>\s*<span class="blind">(.*?)</span>', hb[a:b] if a >= 0 else "", re.S):
        mid, title = m.group(1), html.unescape(m.group(3)).strip() or text(m.group(4))
        c = info.get(mid, {})
        total = re.sub(r"\D", "", m.group(6))
        box.append({"rank": len(box) + 1, "id": mid, "title": title, "daily": text(m.group(5)),
                    "total": int(total) if total else None, "genre": c.get("genre", ""), "runtime": c.get("runtime", ""),
                    "open": c.get("open", ""), "rating": c.get("rating"), "img": m.group(2), "url": link("영화 " + title, mid)})
        if len(box) >= 10:
            break
    upcoming = cards(pages["up"])[:8]
    # 드라마 순위: 많이 찾는 드라마 (TV·OTT 전체)
    drank = rec(pages["drank"])
    for i, x in enumerate(drank):
        x["rank"] = i + 1
        x["url"] = link("드라마 " + x["title"])
    # 드라마 신규: 방영 예정(TV) + 올해 OTT 오리지널 신작
    this_year = str(datetime.datetime.now(KST).year)
    dnew, seen = [], set()
    for x in bc(pages["dsoon"])[:10]:
        base = x["title"].split(" - ")[0].strip()  # 단막극 묶음(…스페셜 - 편 제목)은 첫 편만
        if x["title"] in seen or base in seen:
            continue
        seen.update({x["title"], base})
        x.update({"kind": "soon", "url": link("드라마 " + x["title"])})
        dnew.append(x)
    for key, name, names in OTT:
        for x in rec(pages["new_" + key]):
            if x["year"] == this_year and any(n in x["channel"] for n in names) and x["title"] not in seen:
                seen.add(x["title"])
                dnew.append({"kind": "ott", "id": x["id"], "title": x["title"], "channel": name if name != "디즈니플러스" else "디즈니+",
                             "country": x["country"], "tags": x["tags"], "img": x["img"], "url": link("드라마 " + x["title"])})

    # 포스터: 같은 이미지는 한 번만 받아 posters 표에 넣고 항목엔 키만
    groups = [box, upcoming, drank, dnew, soon] + list(ott.values()) + list(dott.values())
    srcs = {}
    for g in groups:
        for x in g:
            q = orig_of(x.pop("img", ""))
            x["p"] = q[-60:] if q else ""
            if q:
                srcs.setdefault(x["p"], q)
    with ThreadPoolExecutor(8) as ex:
        got = dict(zip(srcs, ex.map(poster, srcs.values())))
    posters = {k: v for k, v in got.items() if v}
    if not box and not drank and not any(ott.values()):
        raise ValueError("미디어 목록을 찾지 못함")
    names = {k: n for k, n, _ in OTT}
    return {"movies": {"boxoffice": box, "upcoming": upcoming, "ott": ott, "ottNames": names, "ottSrc": osrc},
            "drama": {"rank": drank, "new": dnew, "ott": dott, "ottNames": names, "ottSrc": osrc},
            "ottSoon": soon, "posters": posters, "kinds": KINDS}


# ---------------- 도서: 알라딘 주간 베스트셀러 (인문·소설·에세이 × 한국·일본·해외 작가) ----------------
BOOK_GENRES = [("hum", "인문", "656"), ("nov", "소설", "1"), ("ess", "에세이", "55889")]
BOOK_KR_NOVEL = "50917"   # 한국소설 (소설/시/희곡 안에는 시·희곡도 섞여 있어서 한국 소설은 이 분류로)
BOOK_ORIGINS = [("kr", "한국"), ("jp", "일본"), ("for", "해외")]
NOVEL_SKIP = re.compile(r"판타지/환상문학|무협|라이트 ?노벨")   # 소설 순위에서 빼는 장르 (JJ 요청: 판타지 같은 장르소설)
BOOK_KINDS = {}   # 알라딘 상품번호 -> [나라(kr/jp/for), 분류 경로]. 번역서만 책 페이지에서 한 번 확인하고 기억


def aladin_list(cid, page=1):
    u = f"https://www.aladin.co.kr/shop/common/wbest.aspx?BestType=Bestseller&BranchType=1&CID={cid}&page={page}&cnt=1000&SortOrder=1"
    h = get_gz(u)
    out = []
    for blk in re.split(r'<div class="ss_book_box"', h)[1:] or re.split(r'name="chkCart\.', h)[1:]:
        t = re.search(r'href="(https://www\.aladin\.co\.kr/shop/wproduct\.aspx\?ItemId=(\d+))" class="bo3">(.*?)</a>', blk, re.S)
        if not t:
            continue
        lis = re.findall(r'<li>(.*?)</li>', blk, re.S)
        who = next((text(x) for x in lis if "(지은이)" in x or "(옮긴이)" in x or "(엮은이)" in x or "(글)" in x), "")
        parts = [p.strip() for p in who.split("|")]
        people = parts[0] if parts else ""
        author = re.split(r"\s*\((?:지은이|글|엮은이|저자)\)", people)[0].strip() if people else ""
        img = re.search(r'<img src="(https://image\.aladin\.co\.kr/product/[^"]+/cover\d*/[^"]+)"', blk)
        star = re.search(r'class="star_score">([\d.]+)<', blk)
        out.append({"id": t.group(2), "title": text(t.group(3)), "author": author.split(",")[0].strip() + (" 외" if "," in author else ""),
                    "translated": bool(re.search(r"\([^)]*(?:옮|역|원작|원저)[^)]*\)", who)),
                    "adapted": not re.search(r"\([^)]*(?:옮|역)[^)]*\)", who), "pub": parts[1] if len(parts) > 1 else "",
                    "date": parts[2] if len(parts) > 2 else "", "star": float(star.group(1)) if star and float(star.group(1)) > 0 else None,
                    "img": img.group(1) if img else "", "url": t.group(1)})
    return out


def aladin_origin(item_id, adapted=False):
    """번역서의 원작 나라: 분류 경로에 '일본'이 있거나 원제에 일본 글자(가나)가 있으면 일본.
    adapted = 옮긴이 없이 '원작'만 있는 책(엮은 책) → 원제도 외국 분류도 없으면 한국 책으로 봄"""
    h = get_gz("https://www.aladin.co.kr/shop/wproduct.aspx?ItemId=" + item_id)
    i = h.find('id="ulCategory"')
    blk = h[i:h.find("</ul>", i)] if i >= 0 else ""
    paths = []
    for li in re.findall(r'<li[^>]*>(.*?)</li>', blk, re.S):
        segs = [text(a) for a in re.findall(r"<a href='[^']*'>(.*?)</a>", li, re.S)]
        if len(segs) > 1:
            paths.append(" > ".join(segs))
    paths = paths[:4]
    orig = re.search(r'원제\s*:\s*([^<(]+)', h)
    orig = orig.group(1).strip() if orig else ""
    path_txt = " / ".join(paths)
    if re.search(r"한국고전|우리나라 옛글", path_txt) and not orig:
        origin = "kr"
    elif adapted and not orig and not re.search(r"외국|서양|세계|영미|독일|프랑스|일본|중국|러시아|스페인", path_txt):
        origin = "kr"
    elif "일본" in path_txt or re.search(r"[぀-ヿ]", orig):
        origin = "jp"
    elif orig and re.search(r"[一-鿿]", orig) and not re.search(r"[A-Za-z가-힣]", orig) and "중국" not in path_txt:
        origin = "jp"   # 한자만 있는 원제는 대개 일본 책 (중국 분류가 아니면)
    else:
        origin = "for"
    return [origin, path_txt[:160]]


def books():
    lists = {}
    # 일본 작가 인문·에세이는 상위권에 적어서 150위까지 봄
    jobs = [(g, cid, p) for g, _, cid in BOOK_GENRES for p in ((1, 2) if g == "nov" else (1, 2, 3))] + [("krnov", BOOK_KR_NOVEL, p) for p in (1, 2)]
    with ThreadPoolExecutor(4) as ex:
        got = list(ex.map(lambda j: safe(lambda: aladin_list(j[1], j[2])), jobs))
    for (g, _, _), lst in zip(jobs, got):
        if isinstance(lst, list):
            lists.setdefault(g, []).extend(lst)
    if not any(lists.values()):
        raise ValueError("알라딘 베스트셀러를 찾지 못함")
    need, adapted = [], {}
    native = set()   # 옮긴이 없는 한국 책: 나라는 한국, 분류(장르)만 확인
    for g in ("nov", "krnov", "hum", "ess"):
        for x in lists.get(g, []):
            # 번역서는 나라 확인용, 소설은 판타지 같은 장르를 빼려고 분류 확인
            if (x["translated"] or g in ("nov", "krnov")) and x["id"] not in BOOK_KINDS and x["id"] not in need:
                need.append(x["id"]); adapted[x["id"]] = x["adapted"]
                if not x["translated"]:
                    native.add(x["id"])
    with ThreadPoolExecutor(6) as ex:
        for bid, kd in zip(need[:250], ex.map(lambda b: safe(lambda: aladin_origin(b, adapted[b])), need[:250])):
            if isinstance(kd, list):
                BOOK_KINDS[bid] = ["kr", kd[1]] if bid in native else kd
    def genre_ok(x):  # 소설: 분류를 확인했고 판타지·무협·라이트노벨이 아닌 책만
        kd = BOOK_KINDS.get(x["id"])
        return bool(kd) and not NOVEL_SKIP.search(kd[1])
    out = {}
    for g, name, _ in BOOK_GENRES:
        res = {"kr": [], "jp": [], "for": []}
        seen = set()
        for x in lists.get(g, []):
            if x["id"] in seen:
                continue
            seen.add(x["id"])
            if not x["translated"]:
                if g == "nov":
                    continue          # 한국 소설은 한국소설 목록에서
                o = "kr"
            else:
                kd = BOOK_KINDS.get(x["id"])
                if not kd:
                    continue
                o = kd[0]
                if g == "nov" and (o == "kr" or (kd[1] and all(re.search(r"소설/시/희곡 ?> ?(시|희곡)\b", p) for p in kd[1].split(" / ")))):
                    continue          # 소설 목록에서 시집·희곡은 뺌
            if g == "nov" and not genre_ok(x):
                continue
            res[o].append(x)
        if g == "nov":
            res["kr"] = [x for x in lists.get("krnov", []) if genre_ok(x)]
        for o in res:
            res[o] = [dict(x, rank=i + 1) for i, x in enumerate(res[o][:10])]
        out[g] = res
    # 표지: 네이버 썸네일 주소로 작게 줄여 data URI
    posters, srcs = {}, {}
    for g in out.values():
        for lst in g.values():
            for x in lst:
                img = x.pop("img", "")
                x.pop("translated", None); x.pop("adapted", None)
                x["p"] = img[-60:] if img else ""
                if img:
                    srcs.setdefault(x["p"], img)
    def thumb(orig):
        try:
            u = "https://search.pstatic.net/common?type=f&size=84x120&quality=50&direct=true&src=" + urllib.parse.quote(orig, safe="")
            req = urllib.request.Request(u, headers={"User-Agent": UA, "Referer": "https://search.naver.com/"})
            with urllib.request.urlopen(req, timeout=20) as r:
                b = r.read()
            return "data:image/jpeg;base64," + __import__("base64").b64encode(b).decode() if 500 < len(b) < 12000 else ""
        except Exception:
            return ""
    with ThreadPoolExecutor(8) as ex:
        for k, v in zip(srcs, ex.map(thumb, srcs.values())):
            if v:
                posters[k] = v
    return {"lists": out, "genres": {g: n for g, n, _ in BOOK_GENRES}, "origins": dict(BOOK_ORIGINS),
            "posters": posters, "kinds": BOOK_KINDS}

# ---------------- 주유소 (근처 최저가) ----------------
# 네이버 검색 '수지구 휘발유 최저가' 결과 안의 주유소 목록(가격은 오피넷 자료)을 씀. 키 필요 없음.
# 한 번에 6곳씩 나와서 지역마다 휘발유 순·경유 순·둘 다 세 번 찾아 합침. 전국 평균은 네이버 증권 유가(오피넷).
GAS_BRAND = r"^(SK엔크린|SK에너지|S-OIL|S-Oil|HD현대오일뱅크|현대오일뱅크|GS칼텍스|EX-OIL|NH-OIL|알뜰)\s+"


def gas_search(q, tries=4):
    import time
    for i in range(tries):  # 다른 수집과 겹치면 네이버가 주유소 목록 없는 화면을 줄 때가 있어 잠깐 쉬고 다시
        h = get("https://search.naver.com/search.naver?" + urllib.parse.urlencode({"query": q}))
        m = re.search(r"__APOLLO_STATE__ = (\{.*?\});\s*\n", h)
        if m and "gasOilInfo" in m.group(1):
            break
        print("주유소 검색 다시:", q, len(h), (re.findall(r"<title>(.*?)</title>", h) or [""])[0][:60])
        time.sleep(5 * (i + 1))
    else:
        return []
    st = json.loads(m.group(1))
    out = []
    for k, v in st.items():
        if not k.startswith("PlaceListBusinessesItem") or not v.get("gasOilInfo"):
            continue
        prices = {o.get("name"): num(o.get("price")) for o in v["gasOilInfo"] if num(o.get("price"))}
        name = v.get("name") or ""
        for _ in range(3):
            short = re.sub(GAS_BRAND, "", name)
            if short == name or not short.strip():
                break
            name = short
        out.append({"id": str(v.get("id")), "name": name.strip(), "full": v.get("name"),
                    "brand": (v.get("gasRefinery") or {}).get("name") or "", "code": (v.get("gasRefinery") or {}).get("code") or "",
                    "addr": v.get("roadAddress") or v.get("address") or "",
                    "tags": [a.get("name") for a in (v.get("gasAdditionalInfo") or []) if a.get("name")],
                    "prices": prices, "url": f"https://map.naver.com/p/entry/place/{v.get('id')}"})
    return out


def gas_avg(code):
    try:
        d = get(f"https://api.stock.naver.com/marketindex/energy/{code}", True)
        sign = -1 if (d.get("fluctuationsType") or {}).get("name") == "FALLING" else 1
        return {"price": num(d.get("closePrice")), "change": sign * abs(num(d.get("fluctuations")) or 0), "at": d.get("localTradedAt")}
    except Exception:
        return None


def gas():
    areas = CONFIG["gas_area"] if isinstance(CONFIG["gas_area"], list) else [CONFIG["gas_area"]]
    area = "·".join(areas)
    qs = [f"{a} {k} 최저가" for a in areas for k in ("주유소", "휘발유", "경유")]
    found = [safe(lambda: gas_search(q)) for q in qs]  # 한 번에 하나씩 (동시에 많이 부르면 목록이 빠짐)
    st = {}
    for lst in found:
        if not isinstance(lst, list):
            continue
        for x in lst:
            if x["id"] in st:
                st[x["id"]]["prices"].update(x["prices"])
            else:
                st[x["id"]] = x
    if not st:
        raise RuntimeError("주유소 목록 없음")
    lists = {}
    for fuel in ("gasoline", "diesel"):
        rows = sorted((x for x in st.values() if x["prices"].get(fuel)), key=lambda x: (x["prices"][fuel], x["name"]))
        lists[fuel] = [{k: x[k] for k in ("id", "name", "brand", "code", "addr", "tags", "url")} | {"price": x["prices"][fuel], "other": x["prices"].get("diesel" if fuel == "gasoline" else "gasoline")} for x in rows[:8]]
    return {"area": area, "lists": lists, "avg": {"gasoline": gas_avg("OIL_GSL"), "diesel": gas_avg("OIL_LO")},
            "more": "https://search.naver.com/search.naver?" + urllib.parse.urlencode({"query": f"{areas[0]} 주유소 최저가"})}


# ---------------- 복권 (로또 6/45 · 연금복권720+ 최신 회차) ----------------
# 네이버 검색 '로또 당첨번호' / '연금복권720 당첨번호' 결과 안의 당첨번호 상자(동행복권 자료)를 읽음. 키 필요 없음.
# 로또는 토요일 20:35, 연금복권은 목요일 19:05 추첨 → 그날 21:52 갱신부터 새 회차가 보임.
def lot_panel(q, kind, tries=3):
    for n in range(tries):  # 네이버가 가끔 당첨번호 상자 없는 화면을 줌 → 잠깐 쉬고 다시
        h = get("https://search.naver.com/search.naver?" + urllib.parse.urlencode({"query": q}))
        i = h.find(f"win_area type_{kind}")
        if i >= 0:
            break
        print("복권 검색 다시:", q, len(h))
        time.sleep(5 * (n + 1))
    if i < 0:
        raise RuntimeError("당첨번호 상자 없음")
    rd = re.search(r">(\d+)회차 \((\d{4})\.(\d{1,2})\.(\d{1,2})\.?\)<", h[:i])
    if not rd:
        raise RuntimeError("회차 없음")
    url = "https://search.naver.com/search.naver?" + urllib.parse.urlencode({"query": q})
    return h[i:], int(rd.group(1)), f"{rd.group(2)}-{int(rd.group(3)):02d}-{int(rd.group(4)):02d}", url


def lot_stores(b):
    """당첨판매점 > 1등 배출점 목록 (첫 번째 판매점 상자). 이름·주소·1등 게임 수·네이버 지도 주소."""
    parts = b.split('_store_panel"')
    if len(parts) < 2:
        return []
    out = []
    for li in re.findall(r"<li>\s*<div class=\"card_inner\">(.*?)</dl>", parts[1], re.S):
        name = text((re.search(r'class="card_title"[^>]*>(.*?)</strong>', li, re.S) or [None, ""])[1])
        addr = text((re.search(r"<dt>장소</dt>\s*<dd[^>]*>(.*?)</dd>", li, re.S) or [None, ""])[1])
        cnt = re.search(r"1등 당첨게임 수\s*<strong>\s*(\d+)", li)
        if cnt is None and re.search(r"[2-9]등 당첨게임", li):
            continue
        mu = re.search(r'href="(https://map\.naver\.com/[^"]+)"', li)
        if name:
            out.append({"name": name, "addr": addr, "count": int(cnt.group(1)) if cnt else 1, "url": html.unescape(mu.group(1)) if mu else ""})
    merged = {}
    for x in out:  # 같은 판매점이 두 번 나오면 합침
        k = (x["name"], x["addr"])
        if k in merged:
            merged[k]["count"] += x["count"]
        else:
            merged[k] = x
    return sorted(merged.values(), key=lambda x: (-x["count"], x["name"]))


# 복권 당첨금 세금 (소득세법 기준, 2023년부터): 한 장(게임) 당첨금 200만원 이하 비과세,
# 넘으면 (당첨금 - 구입비 1,000원)에 3억까지 22%(소득세 20% + 지방소득세 2%), 3억 넘는 부분 33%.
# 연금복권 연금식 당첨금은 매달 받는 금액마다 22%. 세법이 바뀌면 여기만 고치면 됨.
def lot_after_tax(prize, cost=1000):
    if prize is None:
        return None
    if prize <= 2_000_000:
        return prize
    base = max(0, prize - cost)
    tax = min(base, 3e8) * 0.22 + max(0, base - 3e8) * 0.33
    return int(prize - int(tax // 10 * 10))


def lot_ranks(b):
    """로또 '등수별 당첨금액' 표에서 1~3등 (1게임 당첨금·당첨 게임 수·세후) + 1등 자동/수동."""
    out, how = [], None
    for rk, body in re.findall(r'<th scope="row" rowspan="\d">(\d)등</th>(.*?)(?=<th scope="row"|</tbody>)', b, re.S):
        cells = dict((text(k), text(v)) for k, v in re.findall(r'<td class="sub_title">(.*?)</td>\s*<td>(.*?)</td>', body, re.S))
        if rk == "1" and cells.get("자동/수동/당첨여부"):
            how = cells["자동/수동/당첨여부"]
        if int(rk) <= 3:
            each = num((cells.get("1개당 당첨금") or "").replace("원", ""))
            cnt = num((cells.get("당첨게임 수") or "").replace("개", ""))
            out.append({"rank": int(rk), "each": each, "count": int(cnt) if cnt is not None else None, "net": lot_after_tax(each)})
    return out, how


PENSION_UNITS = {"억": 100_000_000, "천만": 10_000_000, "백만": 1_000_000, "십만": 100_000, "만": 10_000, "천": 1_000}


def pension_amount(t):
    """'월 700만원 X 20년' → (월 금액, 년수), '1백만원' → (일시금, None)"""
    t = re.sub(r"\s+", "", t or "")
    m = re.match(r"(월)?(\d+)(억|천만|백만|십만|만|천)?원(?:[Xx×](\d+)년)?", t)
    if not m:
        return None, None
    v = int(m.group(2)) * PENSION_UNITS.get(m.group(3) or "", 1)
    return v, (int(m.group(4)) if m.group(4) else None)


def pension_ranks(b):
    out = []
    for rk, amt, cnt in re.findall(r'<td class="sub_title">(\d)등</td>\s*<td[^>]*>([^<]+)</td>\s*<td[^>]*>\s*([\d,]+)\s*매', b):
        if int(rk) > 3:
            continue
        v, years = pension_amount(amt)
        net = None if v is None else (int(v * 0.78) if years else lot_after_tax(v, cost=0))
        out.append({"rank": int(rk), "text": amt.strip(), "each": v, "years": years, "net": net, "count": int(num(cnt))})
    return out


def lotto645():
    b, rnd, date, url = lot_panel("로또 당첨번호", "lotto")
    win = re.findall(r'class="ball[^"]*">(\d+)<', re.search(r'class="winning_number">(.*?)</div>', b, re.S).group(1))
    bon = re.findall(r'class="ball[^"]*">(\d+)<', re.search(r'class="bonus_number">(.*?)</div>', b, re.S).group(1))
    if len(win) != 6 or len(bon) != 1:
        raise RuntimeError(f"번호 개수 이상: {win} {bon}")
    wt = text((re.search(r'class="win_text">(.*?)</p>', b, re.S) or [None, ""])[1])
    prize = re.search(r"([\d,]+)원", wt); cnt = re.search(r"당첨게임 수\s*([\d,]+)", wt)
    res = {"round": rnd, "date": date, "nums": [int(x) for x in win], "bonus": int(bon[0]),
            "prize": num(prize.group(1)) if prize else None, "winners": int(num(cnt.group(1))) if cnt else None, "url": url,
            "stores": safe_list(lambda: lot_stores(b))}
    try:
        res["ranks"], res["how"] = lot_ranks(b)
    except Exception as e:
        print("로또 등수별 당첨금 실패:", e)
    return res


def pension720():
    b, rnd, date, url = lot_panel("연금복권720 당첨번호", "pension")
    win = re.findall(r'class="ball unit(\d)">(\d+)<', re.search(r'class="winning_number">(.*?)</div>', b, re.S).group(1))
    if len(win) != 7 or win[0][0] != "1":
        raise RuntimeError(f"번호 개수 이상: {win}")
    rows = {r[0].strip(): "".join(re.findall(r'type_bold">([^<]+)<', r[2])) for r in
            re.findall(r'<td class="sub_title">([^<]+)</td>\s*<td class="sub_title">([^<]+)</td>(.*?)</tr>', b, re.S)}
    bonus = rows.get("보너스", "")
    w1 = re.search(r'<td class="sub_title">1등</td>\s*<td[^>]*>[^<]*</td>\s*<td[^>]*>\s*([\d,]+)\s*매', b)
    wt = text((re.search(r'class="win_text">(.*?)</p>', b, re.S) or [None, ""])[1])
    return {"round": rnd, "date": date, "group": int(win[0][1]), "nums": "".join(d for _, d in win[1:]),
            "bonus": bonus if re.fullmatch(r"\d{6}", bonus) else None, "prize": re.sub(r"^1등\s*|\s*지급$", "", wt), "url": url,
            "winners": int(num(w1.group(1))) if w1 else None, "stores": safe_list(lambda: lot_stores(b)),
            "ranks": safe_list(lambda: pension_ranks(b))}


def safe_list(fn):
    try:
        return fn()
    except Exception as e:
        print("판매점 목록 실패:", e)
        return []


def lottery():
    out = {"lotto": safe(lotto645), "pension": safe(pension720)}
    if all("error" in v for v in out.values()):
        raise RuntimeError(out["lotto"]["error"])
    return out


# ---------------- 오늘의 운세 (띠별) ----------------
# 네이버 검색 '쥐띠 운세' 등 12번(하나씩 차례로). 첫 결과판 = 오늘의 운세: 띠 전체 한 문단 + 출생년도별 한 줄.
ZODIAC = ["쥐띠", "소띠", "호랑이띠", "토끼띠", "용띠", "뱀띠", "말띠", "양띠", "원숭이띠", "닭띠", "개띠", "돼지띠"]


def fortune_one(z, tries=2):
    for i in range(tries):
        try:
            h = get("https://search.naver.com/search.naver?" + urllib.parse.urlencode({"query": z + " 운세"}))
            j = h.find("_cs_fortune_text")
            if j < 0:
                raise RuntimeError("운세 상자 없음")
            dm = re.search(r'_cs_fortune_time">[^<]*?(\d{4})\.(\d{1,2})\.(\d{1,2})', h[max(0, j - 600):j + 50])
            t = re.search(r'_cs_fortune_text">(.*?)</p>', h[j - 40:], re.S)
            lst = h[j:j + 6000].split("</dl>")[0]
            years = {m.group(1): text(m.group(2)) for m in re.finditer(r"<dt>\s*<em>(\d{2})</em>년생</dt>\s*<dd>(.*?)</dd>", lst, re.S)}
            return {"date": f"{dm.group(1)}-{int(dm.group(2)):02d}-{int(dm.group(3)):02d}" if dm else None,
                    "text": text(t.group(1)) if t else "", "years": years}
        except Exception as e:
            if i == tries - 1:
                return {"error": f"{type(e).__name__}: {str(e)[:100]}"}
            time.sleep(1.5)


def fortune():
    out = {}
    for z in ZODIAC:
        out[z] = fortune_one(z)
        time.sleep(0.4)
    if all("error" in v for v in out.values()):
        raise RuntimeError(out["쥐띠"]["error"])
    return out


# ---------------- 오늘의 한 문장 (명언) ----------------
# 네이버 검색 '오늘의 명언' 결과판(명언 정보: 한국어 + 영어 원문 + 말한 사람). 브리핑 한 줄에 맞게 짧은 것만 고르고,
# 하루 동안은 같은 문장이 보이도록 날짜로 하나를 고름 (하루 네 번 갱신해도 안 바뀜).
def daily_quote():
    h = get("https://search.naver.com/search.naver?" + urllib.parse.urlencode({"query": "오늘의 명언"}))
    i = h.find('class="wise_sy')
    if i < 0:
        raise RuntimeError("명언 상자 없음")
    out = []
    for b in h[i:i + 200000].split('<div class="viewlst">')[1:]:
        kr = re.search(r'class="lngkr">(.*?)</p>', b, re.S)
        en = re.search(r'class="lngeng">(.*?)</p>', b, re.S)
        by = re.search(r'<dt>\s*<a[^>]*>(.*?)</a>', b, re.S)
        k = " ".join(text(kr.group(1)).split()) if kr else ""
        if k and len(k) <= 60:
            out.append({"kr": k, "en": " ".join(text(en.group(1)).split()) if en else "", "by": text(by.group(1)) if by else ""})
    if not out:
        raise RuntimeError("짧은 명언 없음")
    today = datetime.datetime.now(KST).date()
    q = out[today.toordinal() % len(out)]
    return dict(q, date=today.isoformat())


# ---------------- OTT 공개 예정작 ----------------
# 다음(Daum) 검색 'OTT 공개예정' 결과판: 넷플릭스·티빙·쿠팡플레이·웨이브·디즈니+·왓챠 등 공개일 가까운 순 (제목·OTT·공개일·포스터).
# 네이버에는 OTT 공개 예정 목록이 없어서 다음 검색을 씀.
def ott_soon():
    h = get("https://search.daum.net/search?" + urllib.parse.urlencode({"w": "tot", "q": "OTT 공개예정", "rtmaxcoll": "OTT", "DA": "OTT"}))
    i = h.find('class="c-list-contents"')
    if i < 0:
        raise RuntimeError("공개예정 목록 없음")
    out, seen = [], set()
    for b in h[i:].split('<div class="c-item-content">')[1:]:
        t = re.search(r'class="tit-g[^"]*">\s*<a [^>]*>(.*?)</a>', b, re.S)
        ott = re.search(r'class="conts-desc[^"]*">(.*?)</p>', b, re.S)
        dt = re.search(r'class="conts-subdesc[^"]*">\s*(\d{4})\.(\d{1,2})\.(\d{1,2})', b)
        if not (t and dt):
            continue
        title = text(t.group(1))
        date = f"{dt.group(1)}-{int(dt.group(2)):02d}-{int(dt.group(3)):02d}"
        if (title, date) in seen:
            continue
        seen.add((title, date))
        href = re.search(r'<a href="([^"]+)"', b)
        img = re.search(r'data-original-src="([^"]+)"', b)
        img = html.unescape(img.group(1)) if img else ""
        out.append({"title": title, "date": date, "otts": [x.strip() for x in text(ott.group(1) if ott else "").split(",") if x.strip()],
                    "kind": "movie" if href and "irt=movie" in href.group(1) else "tv",
                    "img": img if img.startswith("https://") and not img.endswith("fname=") else "",
                    "url": "https://search.naver.com/search.naver?where=nexearch&query=" + urllib.parse.quote(title)})
    if not out:
        raise RuntimeError("공개예정 작품 없음")
    return out


def safe(fn):
    try:
        return fn()
    except Exception as e:
        return {"error": f"{type(e).__name__}: {str(e)[:150]}"}


def main():
    import os
    outdir = sys.argv[1] if len(sys.argv) > 1 else "."
    os.makedirs(outdir, exist_ok=True)
    if len(sys.argv) > 2 and os.path.exists(sys.argv[2]):
        try:
            wl = json.load(open(sys.argv[2], encoding="utf-8"))
            wl = wl.get("data", wl)  # ArtifactData get 결과를 통째로 저장한 경우도 허용
            if isinstance(wl.get("kr"), list):
                CONFIG["kr_stocks"] = [str(x) for x in wl["kr"]][:30]
            if isinstance(wl.get("us"), list):
                CONFIG["us_stocks"] = [str(x) for x in wl["us"]][:30]
        except Exception as e:
            print("watchlist 무시:", e)
    now = datetime.datetime.now(KST).isoformat(timespec="seconds")
    prev = sys.argv[3] if len(sys.argv) > 3 else None
    def prev_file(name):
        try:
            return json.load(open(os.path.join(prev, name), encoding="utf-8")) if prev else None
        except Exception:
            return None
    try:  # 지난번 미디어 데이터: 작품 종류 기억 + OTT 순위가 이번에 실패하면 채우는 용도
        old_med = json.loads(prev_file("media.json")["payload"])
        KINDS.update(old_med.get("kinds") or {})
    except Exception:
        old_med = {}
    try:  # 지난번 도서 데이터: 번역서 원작 나라 기억 + 실패하면 채우는 용도
        old_bk = json.loads(prev_file("books.json")["payload"])
        BOOK_KINDS.update(old_bk.get("kinds") or {})
    except Exception:
        old_bk = {}
    with ThreadPoolExecutor(6) as ex:
        w, s, n, c, md = ex.submit(safe, weather), ex.submit(safe, stocks), ex.submit(safe, news), ex.submit(safe, catalog), ex.submit(safe, media)
        bk = ex.submit(safe, books)
        data = {"updatedAt": now, "weather": w.result(), "stocks": s.result(), "news": n.result()}
        med = md.result()
        cat = c.result()
        bks = bk.result()
    data["gas"] = safe(gas)  # 주유소는 다른 수집이 끝난 뒤 따로 (네이버 검색을 동시에 많이 부르면 목록이 빠짐)
    data["lottery"] = safe(lottery)  # 복권도 네이버 검색이라 따로
    data["fortune"] = safe(fortune)  # 띠별 운세도 네이버 검색 (12번, 하나씩)
    data["quote"] = safe(daily_quote)  # 오늘의 한 문장 (네이버 검색 '오늘의 명언')
    data["wxRegions"] = [{"c": r[0], "n": r[1], "g": r[2], "lat": r[3], "lon": r[4]} for r in WX_REGIONS]
    data["wxHome"] = CONFIG["region"]
    try:  # 위치 바꾸기용 다른 지역 날씨 → weather.json (여기서 무슨 일이 나도 나머지 데이터는 그대로 저장)
        try:
            old_wx = (json.loads(prev_file("weather.json")["payload"]) or {}).get("regions") or {}
        except Exception:
            old_wx = {}
        wx = weather_regions(old_wx)
        wp = json.dumps({"updatedAt": now, "regions": wx}, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(outdir, "weather.json"), "w", encoding="utf-8") as f:
            json.dump({"payload": wp, "updatedAt": now}, f, ensure_ascii=False)
        print("weather.json", len(wp.encode()), "bytes")
    except Exception as e:
        print("지역 날씨 실패:", e)
        if prev_file("weather.json"):
            json.dump(prev_file("weather.json"), open(os.path.join(outdir, "weather.json"), "w", encoding="utf-8"), ensure_ascii=False)
    old = prev_file("latest.json")
    if old:  # 이번에 실패한 부분(날씨·주식·뉴스)은 지난번 데이터로 채움
        try:
            od = json.loads(old["payload"])
            if "error" in data["quote"] and isinstance(od.get("quote"), dict) and "error" not in od["quote"]:
                data["quote"] = od["quote"]  # 날짜가 지난 문장이면 화면에서 안 보임
            elif isinstance(od.get("quote"), dict) and od["quote"].get("date") == data["quote"].get("date") and od["quote"].get("kr"):
                data["quote"] = od["quote"]  # 같은 날엔 아침에 고른 문장 그대로
            for k in ("weather", "stocks", "news", "gas"):
                if isinstance(data[k], dict) and "error" in data[k] and isinstance(od.get(k), dict) and "error" not in od[k]:
                    print(k, "실패 → 지난 데이터 사용:", data[k]["error"])
                    data[k] = od[k]
            ol = od.get("lottery") if isinstance(od.get("lottery"), dict) else {}
            if "error" in data["lottery"]:
                data["lottery"] = {}
            for k in ("lotto", "pension"):  # 로또·연금복권도 실패한 쪽만 지난번 것으로
                if (not isinstance(data["lottery"].get(k), dict) or "error" in data["lottery"][k]) and isinstance(ol.get(k), dict) and "error" not in ol[k]:
                    print("복권", k, "실패 → 지난 데이터 사용")
                    data["lottery"][k] = ol[k]
            of = od.get("fortune") if isinstance(od.get("fortune"), dict) else {}
            if "error" in data["fortune"]:
                data["fortune"] = {}
            for z in ZODIAC:  # 실패한 띠만 지난번 것으로 (날짜가 다르면 화면에서 안 보임)
                if (not isinstance(data["fortune"].get(z), dict) or "error" in data["fortune"][z]) and isinstance(of.get(z), dict) and "error" not in of[z]:
                    data["fortune"][z] = of[z]
        except Exception as e:
            print("이전 데이터 무시:", e)
    payload = json.dumps(data, ensure_ascii=False)
    with open(os.path.join(outdir, "latest.json"), "w", encoding="utf-8") as f:
        json.dump({"payload": payload, "updatedAt": now}, f, ensure_ascii=False)
    errs = [k for k in ("weather", "stocks", "news", "gas", "lottery") if isinstance(data[k], dict) and "error" in data[k]]
    print("latest.json", len(payload.encode()), "bytes", "errors:", errs or "none")
    # 미디어(영화·드라마)는 포스터 때문에 별도 파일 media.json. 너무 커지면(휴대폰 로딩) 포스터를 줄임
    if isinstance(med, dict) and "error" not in med:
        # OTT 순위 중 이번에 못 가져온 서비스는 지난번 것으로 채움
        for cat_key in ("movies", "drama"):
            cur, old_g = med[cat_key], (old_med.get(cat_key) or {})
            for k in list(cur.get("ottNames", {})):
                if not cur["ott"].get(k) and (old_g.get("ott") or {}).get(k):
                    print(cat_key, k, "순위 실패 → 지난 데이터 사용")
                    cur["ott"][k] = old_g["ott"][k]
                    cur["ottSrc"][k] = (old_g.get("ottSrc") or {}).get(k, "kino")
                    for x in cur["ott"][k]:
                        if x.get("p") and x["p"] in (old_med.get("posters") or {}):
                            med["posters"].setdefault(x["p"], old_med["posters"][x["p"]])
        # 박스오피스·개봉예정·드라마 순위·신규 중 이번에 비어 있는 목록도 지난번 것으로
        for cat_key, k in (("movies", "boxoffice"), ("movies", "upcoming"), ("drama", "rank"), ("drama", "new")):
            ol = (old_med.get(cat_key) or {}).get(k)
            if not med[cat_key].get(k) and ol:
                print(cat_key, k, "비어 있음 → 지난 데이터 사용")
                med[cat_key][k] = ol
                for x in ol:
                    if x.get("p") in (old_med.get("posters") or {}):
                        med["posters"].setdefault(x["p"], old_med["posters"][x["p"]])
        if not med.get("ottSoon") and old_med.get("ottSoon"):  # OTT 공개예정을 못 가져오면 지난번 것 (지난 날짜는 화면에서 걸러짐)
            print("OTT 공개예정 실패 → 지난 데이터 사용")
            med["ottSoon"] = old_med["ottSoon"]
            for x in med["ottSoon"]:
                if x.get("p") in (old_med.get("posters") or {}):
                    med["posters"].setdefault(x["p"], old_med["posters"][x["p"]])
        if len(med.get("kinds", {})) > 800:  # 작품 종류 기억은 최근 800개만
            med["kinds"] = dict(list(med["kinds"].items())[-800:])
        mp = json.dumps({"updatedAt": now, **med}, ensure_ascii=False, separators=(",", ":"))
        if len(mp.encode()) > 700000:
            keep = set()
            for g in [med["movies"]["boxoffice"], med["drama"]["rank"], med["movies"]["upcoming"], med["drama"]["new"], med.get("ottSoon") or []]:
                keep.update(x.get("p") for x in g)
            med["posters"] = {k: v for k, v in med["posters"].items() if k in keep}
            mp = json.dumps({"updatedAt": now, **med}, ensure_ascii=False, separators=(",", ":"))
        if len(mp.encode()) > 700000:
            med["posters"] = {}
            mp = json.dumps({"updatedAt": now, **med}, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(outdir, "media.json"), "w", encoding="utf-8") as f:
            json.dump({"payload": mp, "updatedAt": now}, f, ensure_ascii=False)
        print("media.json", len(mp.encode()), "bytes", len(med["posters"]), "posters")
    else:
        print("media 실패:", med)
        if prev_file("media.json"):
            json.dump(prev_file("media.json"), open(os.path.join(outdir, "media.json"), "w", encoding="utf-8"), ensure_ascii=False)
    # 도서: 실패한 목록은 지난번 것으로 채움
    if isinstance(bks, dict) and "error" not in bks:
        for g, lists in (old_bk.get("lists") or {}).items():
            for o, lst in lists.items():
                if lst and not bks["lists"].get(g, {}).get(o):
                    print("도서", g, o, "비어 있음 → 지난 데이터 사용")
                    bks["lists"].setdefault(g, {})[o] = lst
                    for x in lst:
                        if x.get("p") in (old_bk.get("posters") or {}):
                            bks["posters"].setdefault(x["p"], old_bk["posters"][x["p"]])
        if len(bks["kinds"]) > 1500:
            bks["kinds"] = dict(list(bks["kinds"].items())[-1500:])
        bp = json.dumps({"updatedAt": now, **bks}, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(outdir, "books.json"), "w", encoding="utf-8") as f:
            json.dump({"payload": bp, "updatedAt": now}, f, ensure_ascii=False)
        print("books.json", len(bp.encode()), "bytes", len(bks["posters"]), "covers", {g: {o: len(v) for o, v in d.items()} for g, d in bks["lists"].items()})
    else:
        print("도서 실패:", bks)
        if prev_file("books.json"):
            json.dump(prev_file("books.json"), open(os.path.join(outdir, "books.json"), "w", encoding="utf-8"), ensure_ascii=False)
    if isinstance(cat, list) and len(cat) > 100:
        cp = json.dumps(cat, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(outdir, "catalog.json"), "w", encoding="utf-8") as f:
            json.dump({"payload": cp, "updatedAt": now, "count": len(cat)}, f, ensure_ascii=False)
        print("catalog.json", len(cat), "items", len(cp.encode()), "bytes")
    else:
        print("catalog 실패:", cat if not isinstance(cat, list) else len(cat))
        if prev_file("catalog.json"):
            json.dump(prev_file("catalog.json"), open(os.path.join(outdir, "catalog.json"), "w", encoding="utf-8"), ensure_ascii=False)
    page_files(outdir)


def page_files(outdir):
    """페이지가 빨리 열리게 큰 파일을 나눔. 원래 파일은 다음 수집 때 '지난 데이터'로 쓰이므로 그대로 둠.
    media.json · books.json → media-list.json · books-list.json (글자만) + posters/*.jpg, weather.json → wx/지역코드.json"""
    import base64, hashlib, os
    def payload(name):
        with open(os.path.join(outdir, name), encoding="utf-8") as f:
            return json.loads(json.load(f)["payload"])
    def save(name, v):
        with open(os.path.join(outdir, name), "w", encoding="utf-8") as f:
            json.dump(v, f, ensure_ascii=False, separators=(",", ":"))
    for d in ("posters", "wx"):
        os.makedirs(os.path.join(outdir, d), exist_ok=True)
    for name in ("media", "books"):
        try:
            v = payload(name + ".json")
            v.pop("kinds", None)  # 수집기만 쓰는 기억
            for k, src in (v.get("posters") or {}).items():
                if not src.startswith("data:image/jpeg;base64,"):
                    continue
                img = base64.b64decode(src.split(",", 1)[1])
                path = "posters/" + hashlib.md5(img).hexdigest()[:16] + ".jpg"
                with open(os.path.join(outdir, path), "wb") as f:
                    f.write(img)
                v["posters"][k] = path
            save(name + "-list.json", v)
        except Exception as e:  # 목록 파일이 없으면 페이지는 원래 파일을 읽음
            print(name, "나누기 실패:", e)
    try:
        for code, w in payload("weather.json")["regions"].items():
            save("wx/%s.json" % code, w)
    except Exception as e:
        print("지역 날씨 나누기 실패:", e)


if __name__ == "__main__":
    main()
