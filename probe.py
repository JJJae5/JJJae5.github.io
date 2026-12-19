import json, sys, re
sys.path.insert(0, ".")
import collect as C
s = C.rsc(C.get_gz("https://kinolights.com/ranking/tving"))
i = s.find('"initialRankings":')
obj, _ = json.JSONDecoder().raw_decode(s, i + len('"initialRankings":'))
lst = obj["data"]["contentRankingsV2"]
print("tving items", len(lst))
for n, x in enumerate(lst):
    if not isinstance(x, dict):
        print("item", n, "not dict:", repr(x)[:200]); continue
    c = x.get("content")
    if not isinstance(c, dict):
        print("item", n, "content not dict:", repr(c)[:200]); continue
    for k in ("posterImage",):
        if not isinstance(c.get(k), (dict, type(None))):
            print("item", n, k, repr(c.get(k))[:200])
    for v in c.get("vodOfferItems") or []:
        if not isinstance(v, dict):
            print("item", n, "offer", repr(v)[:200])
r = C.kino_rank("tving")
print("kino tving ok", len(r), [x["title"] for x in r[:12]])
cp = C.coupang_top()
print("coupang", cp["name"], "movies", len(cp["movie"]), [ (x["title"],x["year"],x["genres"],bool(x["img"])) for x in cp["movie"][:5]])
print("coupang dramas", len(cp["drama"]), [ (x["title"],x["year"],x["genres"],bool(x["img"])) for x in cp["drama"][:10]])
h = C.get("https://www.coupangplay.com/")
m = re.search(r'<script[^>]*id="__NEXT_DATA__"[^>]*>', h); print("tag", m.group(0))
d = json.loads(re.search(r'<script[^>]*id="__NEXT_DATA__"[^>]*>(.*?)</script>', h, re.S).group(1))["props"]["pageProps"]["top20Rail"]["data"][0]
print("keys", list(d)); print("tags", d.get("tags"), "images", list((d.get("images") or {}).keys()), d.get("releaseYear"))
mv, dr, src = C.ott_charts()
print({k: len(v) for k, v in mv.items()}, {k: len(v) for k, v in dr.items()}, src)
print("tving movies", [x["title"] for x in mv.get("tving", [])]); print("tving drama", [x["title"] for x in dr.get("tving", [])])
