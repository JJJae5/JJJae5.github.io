import sys, re, urllib.parse
sys.argv = ['x']
import collect
for q in ["수지구 주유소 최저가", "수지구 휘발유 최저가"]:
    u = "https://search.naver.com/search.naver?" + urllib.parse.urlencode({"query": q})
    try:
        h = collect.get(u)
        print(q, len(h), "APOLLO" in h, h.count("PlaceListBusinessesItem"), "gasOilInfo" in h)
        i = h.find("__APOLLO_STATE__"); print(repr(h[i:i + 400]))
        print(re.findall(r"<title>.*?</title>", h)[:1])
        for k in ("location", "selectedRegion"):
            j = h.find('naver.search.ext.nmb.salt.' + k); print(repr(h[j:j + 300]))
    except Exception as e:
        print(q, "ERR", e)

import traceback
for q in ["수지구 주유소 최저가"]:
    try: print(collect.gas_search(q)[:1])
    except Exception: traceback.print_exc()
try: print(collect.gas())
except Exception: traceback.print_exc()
