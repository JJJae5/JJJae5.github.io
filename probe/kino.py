import sys, re, json, html, urllib.parse
sys.path.insert(0, ".")
import collect
u = "https://search.daum.net/search?" + urllib.parse.urlencode({"w": "tot", "q": "OTT 공개예정", "rtmaxcoll": "OTT", "DA": "OTT"})
x = collect.get(u, tries=2)
print("LEN", len(x), x.count("D-1"), x.count("2026.12.1"))
i = x.find("R.J.")
if i < 0: i = x.find("공개예정")
print("CTX", repr(x[max(0, i-3000):i+3000]))
