import sys, re, json, datetime, collections
sys.path.insert(0, ".")
import collect
x = collect.get("https://about.netflix.com/ko/new-to-watch", tries=1)
m = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', x, re.S)
nd = json.loads(m.group(1))
pp = nd["props"]["pageProps"]
def walk(o, path="", depth=0):
    if depth > 5: return
    if isinstance(o, dict):
        for k, v in o.items():
            if isinstance(v, (dict, list)): print("K", path + "/" + k, type(v).__name__, len(v)); walk(v, path + "/" + k, depth + 1)
    elif isinstance(o, list) and o and isinstance(o[0], (dict, list)):
        walk(o[0], path + "[0]", depth + 1)
walk(pp)
def find_data(o):
    if isinstance(o, dict):
        if isinstance(o.get("data"), list) and o["data"] and isinstance(o["data"][0], dict) and "videoID" in o["data"][0]:
            return o
        for v in o.values():
            r = find_data(v)
            if r: return r
    if isinstance(o, list):
        for v in o:
            r = find_data(v)
            if r: return r
d = find_data(pp)
print("other keys", {k: (v if not isinstance(v, list) or len(v) < 20 else len(v)) for k, v in d.items() if k != "data"})
items = d["data"]
print("n", len(items), collections.Counter(i.get("country") for i in items))
print("item keys", list(items[0].keys()))
for i in items:
    dt = datetime.datetime.fromtimestamp(i["releaseDate"] / 1000, collect.KST) if isinstance(i.get("releaseDate"), (int, float)) else i.get("releaseDate")
    if str(dt) >= "2026-12-14":
        print("IT", dt, i.get("country"), i.get("collection"), i.get("genre"), i.get("title1"), "|", i.get("title2"), {k: v for k, v in i.items() if k not in ("image", "title1", "title2", "releaseDate", "videoID", "collection", "genre", "country")})
print("query", nd.get("query"), nd.get("page"), nd.get("buildId"), nd.get("isFallback"), nd.get("gssp"), nd.get("gsp"))
print("api urls", set(re.findall(r'["\'](/api/[^"\']+|https://[^"\']*api[^"\']*)["\']', x))) 
x2 = collect.get("https://www.tving.com/", tries=1)
m2 = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', x2, re.S)
t = json.loads(m2.group(1)); tp = t["props"]["pageProps"]
print("TV keys", list(tp.keys())[:40])
s = json.dumps(tp, ensure_ascii=False)
for kw in ["prerelease", "Prerelease", "PRE_RELEASE", "공개 예정", "예정"]:
    for mm in list(re.finditer(kw, s))[:2]: print("TV", kw, repr(s[max(0, mm.start()-400):mm.start()+600]))
