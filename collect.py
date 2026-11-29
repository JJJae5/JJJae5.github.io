#!/usr/bin/env python3
"""JJ 대시보드 데이터 수집기.
네이버 날씨·증권·뉴스·영화·드라마에서 데이터를 모아 JSON 한 개로 저장합니다.
사용법: python3 collect.py 출력폴더 [watchlist.json] [이전데이터폴더]
  (GitHub Actions 에서 실행. 이전데이터폴더가 있으면, 이번에 실패한 부분은 지난번 데이터로 채움)
  출력폴더/latest.json  -> db 문서 dash/latest 에 그대로 set ({payload, updatedAt})
  출력폴더/catalog.json -> db 문서 dash/catalog 에 그대로 set (종목 검색용 목록)
  출력폴더/media.json   -> db 문서 dash/media 에 그대로 set (영화·OTT·드라마, 포스터 포함)
watchlist.json 은 db 문서 dash/watchlist 의 내용 {"kr": [...], "us": [...]} (없으면 CONFIG 기본값).
지역은 아래 CONFIG["region"] 에서 바꿉니다.
"""
import json, re, sys, html, datetime, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

CONFIG = {
    # 네이버 날씨 지역 코드 (02465510 = 경기 용인시 수지구 풍덕천1동)
    "region": "02465510",
    "kr_indices": ["KOSPI", "KOSDAQ"],
    "kr_stocks": ["005930", "000660", "373220", "005380", "035420", "035720"],
    "us_indices": [".INX", ".IXIC", ".DJI"],
    "us_stocks": ["AAPL.O", "MSFT.O", "NVDA.O", "TSLA.O", "GOOGL.O", "AMZN.O"],
    "news_sections": {"100": "정치", "101": "경제", "102": "사회", "103": "생활", "104": "세계", "105": "IT"},
}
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
def weather():
    h = get(f"https://weather.naver.com/today/{CONFIG['region']}")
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
    air_daily = {}
    try:
        ha = get(f"https://weather.naver.com/air/{CONFIG['region']}")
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
        "regionCode": CONFIG["region"],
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
        "weekly": [
            {
                "ymd": x.get("aplYmd"), "dow": x.get("dayString"), "min": x.get("minTmpr"), "max": x.get("maxTmpr"),
                "amText": x.get("amWetrTxt"), "pmText": x.get("pmWetrTxt"), "amRain": x.get("amRainProb"), "pmRain": x.get("pmRainProb"),
            }
            for x in weekly
        ],
        "source": f"https://weather.naver.com/today/{CONFIG['region']}",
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


def fx(code="FX_USDKRW", name="원/달러 환율"):
    try:
        d = get(f"https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode={code}", True)["result"]
        sign = -1 if d.get("fluctuationsType", {}).get("name") == "FALLING" else 1
        return {"code": code, "name": name, "unit": d.get("fullName") or d.get("name"), "price": d.get("closePrice"),
                "change": sign * abs(num(d.get("fluctuations")) or 0),
                "rate": sign * abs(num(d.get("fluctuationsRatio")) or 0), "at": d.get("localTradedAt"),
                "url": f"https://m.stock.naver.com/marketindex/exchange/{code}"}
    except Exception as e:
        return {"code": code, "name": name, "error": str(e)[:120]}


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


# ---------------- 미디어: 영화(박스오피스·개봉예정·OTT) + 드라마(순위·신규), 네이버 검색 ----------------
OTT = [("netflix", "넷플릭스", ["넷플릭스"]), ("tving", "티빙", ["TVING", "티빙"]), ("coupang", "쿠팡플레이", ["쿠팡플레이"]),
       ("disney", "디즈니플러스", ["디즈니+", "디즈니플러스"]), ("wavve", "웨이브", ["웨이브", "wavve", "Wavve"])]

def media():
    import base64
    def poster(src):
        try:
            q = urllib.parse.parse_qs(urllib.parse.urlparse(html.unescape(src or "")).query)
            orig = q.get("src", [""])[0]
            if not orig:
                return ""
            u = "https://search.pstatic.net/common?type=f&size=84x120&quality=50&direct=true&src=" + urllib.parse.quote(orig, safe="")
            req = urllib.request.Request(u, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=20) as r:
                b = r.read()
            return "data:image/jpeg;base64," + base64.b64encode(b).decode() if len(b) < 12000 else ""
        except Exception:
            return ""
    def page(q):
        try:
            return get("https://search.naver.com/search.naver?where=nexearch&query=" + urllib.parse.quote(q))
        except Exception:
            return ""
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
    for key, name, _ in OTT:
        queries["ott_" + key] = name + " 영화 순위"
        queries["new_" + key] = name + " 신작 드라마"
    with ThreadPoolExecutor(6) as ex:
        pages = dict(zip(queries, ex.map(page, queries.values())))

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
    # OTT 영화: 네이버에서 많이 찾는 순 (그 OTT에서 볼 수 있는 영화)
    ott = {}
    for key, name, _ in OTT:
        lst = rec(pages["ott_" + key])
        for i, x in enumerate(lst):
            x["rank"] = i + 1
            x["url"] = link("영화 " + x["title"], x["id"] or None)
        ott[key] = lst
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
    groups = [box, upcoming, drank, dnew] + [ott[k] for k, _, _ in OTT]
    srcs = {}
    for g in groups:
        for x in g:
            img = x.pop("img", "")
            q = urllib.parse.parse_qs(urllib.parse.urlparse(html.unescape(img)).query).get("src", [""])[0]
            x["p"] = q[-60:] if q else ""
            if q:
                srcs.setdefault(x["p"], img)
    with ThreadPoolExecutor(8) as ex:
        got = dict(zip(srcs, ex.map(poster, srcs.values())))
    posters = {k: v for k, v in got.items() if v}
    if not box and not drank and not any(ott.values()):
        raise ValueError("미디어 목록을 찾지 못함")
    return {"movies": {"boxoffice": box, "upcoming": upcoming, "ott": ott, "ottNames": {k: n for k, n, _ in OTT}},
            "drama": {"rank": drank, "new": dnew}, "posters": posters}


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
    with ThreadPoolExecutor(5) as ex:
        w, s, n, c, md = ex.submit(safe, weather), ex.submit(safe, stocks), ex.submit(safe, news), ex.submit(safe, catalog), ex.submit(safe, media)
        data = {"updatedAt": now, "weather": w.result(), "stocks": s.result(), "news": n.result()}
        med = md.result()
        cat = c.result()
    prev = sys.argv[3] if len(sys.argv) > 3 else None
    def prev_file(name):
        try:
            return json.load(open(os.path.join(prev, name), encoding="utf-8")) if prev else None
        except Exception:
            return None
    old = prev_file("latest.json")
    if old:  # 이번에 실패한 부분(날씨·주식·뉴스)은 지난번 데이터로 채움
        try:
            od = json.loads(old["payload"])
            for k in ("weather", "stocks", "news"):
                if isinstance(data[k], dict) and "error" in data[k] and isinstance(od.get(k), dict) and "error" not in od[k]:
                    print(k, "실패 → 지난 데이터 사용:", data[k]["error"])
                    data[k] = od[k]
        except Exception as e:
            print("이전 데이터 무시:", e)
    payload = json.dumps(data, ensure_ascii=False)
    with open(os.path.join(outdir, "latest.json"), "w", encoding="utf-8") as f:
        json.dump({"payload": payload, "updatedAt": now}, f, ensure_ascii=False)
    errs = [k for k in ("weather", "stocks", "news") if isinstance(data[k], dict) and "error" in data[k]]
    print("latest.json", len(payload.encode()), "bytes", "errors:", errs or "none")
    # 미디어(영화·드라마)는 포스터 때문에 별도 문서 dash/media. db 문서 한도 256KiB → 넘으면 포스터를 줄임
    if isinstance(med, dict) and "error" not in med:
        mp = json.dumps({"updatedAt": now, **med}, ensure_ascii=False, separators=(",", ":"))
        if len(mp.encode()) > 235000:
            keep = set()
            for g in [med["movies"]["boxoffice"], med["drama"]["rank"], med["movies"]["upcoming"], med["drama"]["new"]]:
                keep.update(x.get("p") for x in g)
            med["posters"] = {k: v for k, v in med["posters"].items() if k in keep}
            mp = json.dumps({"updatedAt": now, **med}, ensure_ascii=False, separators=(",", ":"))
        if len(mp.encode()) > 235000:
            med["posters"] = {}
            mp = json.dumps({"updatedAt": now, **med}, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(outdir, "media.json"), "w", encoding="utf-8") as f:
            json.dump({"payload": mp, "updatedAt": now}, f, ensure_ascii=False)
        print("media.json", len(mp.encode()), "bytes", len(med["posters"]), "posters")
    else:
        print("media 실패:", med)
        if prev_file("media.json"):
            json.dump(prev_file("media.json"), open(os.path.join(outdir, "media.json"), "w", encoding="utf-8"), ensure_ascii=False)
    if isinstance(cat, list) and len(cat) > 100:
        cp = json.dumps(cat, ensure_ascii=False, separators=(",", ":"))
        with open(os.path.join(outdir, "catalog.json"), "w", encoding="utf-8") as f:
            json.dump({"payload": cp, "updatedAt": now, "count": len(cat)}, f, ensure_ascii=False)
        print("catalog.json", len(cat), "items", len(cp.encode()), "bytes")
    else:
        print("catalog 실패:", cat if not isinstance(cat, list) else len(cat))
        if prev_file("catalog.json"):
            json.dump(prev_file("catalog.json"), open(os.path.join(outdir, "catalog.json"), "w", encoding="utf-8"), ensure_ascii=False)


if __name__ == "__main__":
    main()
