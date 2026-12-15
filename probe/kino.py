import sys, re, json
sys.path.insert(0, ".")
import collect
h = collect.get_gz("https://kinolights.com/new?tab=upcoming")
s = collect.rsc(h)
for kw in ["upcoming", "initialCache", "encodedData"]:
    for m in list(re.finditer(kw, s))[:3]:
        print("RSC", kw, m.start(), repr(s[max(0, m.start()-300):m.start()+700]))
    for m in list(re.finditer(kw, h))[:2]:
        print("HTML", kw, m.start(), repr(h[max(0, m.start()-200):m.start()+400]))
# 쿠팡플레이 홈 레일 이름
try:
    hc = collect.get("https://www.coupangplay.com/")
    m = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', hc, re.S)
    pp = json.loads(m.group(1))["props"]["pageProps"]
    print("CP keys", list(pp.keys()))
    for k, v in pp.items():
        if isinstance(v, dict): print(k, v.get("row_name"), str(v)[:300])
        if isinstance(v, list): print(k, "list", len(v), str(v)[:600])
    for m in re.finditer("공개 ?예정|COMING|coming", hc): print("cp ctx", repr(hc[max(0,m.start()-200):m.start()+200])); break
except Exception as e:
    print("CP ERR", e)
for u in ["https://www.netflix.com/tudum/top10", "https://www.disneyplus.com/ko-kr", "https://www.wavve.com/", "https://www.tving.com/"]:
    try:
        x = collect.get(u, tries=1); print(u, "OK", len(x), [m.group(0) for m in re.finditer("공개 ?예정[^<\"]{0,40}", x)][:5])
    except Exception as e:
        print(u, "ERR", e)
