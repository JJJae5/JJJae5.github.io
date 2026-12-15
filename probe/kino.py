import sys, re, json
sys.path.insert(0, ".")
import collect
def ctx(name, x, kw, n=2, w=600):
    for m in list(re.finditer(kw, x))[:n]:
        print(name, kw, m.start(), repr(x[max(0, m.start()-w):m.start()+w]))
for u in ["https://about.netflix.com/ko/new-to-watch", "https://about.netflix.com/ko/new-to-watch?country=KR"]:
    try:
        x = collect.get(u, tries=1); print(u, "OK", len(x))
        ctx("NF", x, "축복은", 1, 1500); ctx("NF", x, "2026-12-1[5-9]", 2, 400); ctx("NF", x, "api/|apiUrl|graphql|\\.json", 5, 150)
        print("scripts:", re.findall(r'<script[^>]+src="([^"]+)"', x)[:20])
    except Exception as e:
        print(u, "ERR", e)
x = collect.get("https://www.tving.com/", tries=1)
ctx("TV", x, "공개예정", 3, 1500)
print("TV next", x.count("__NEXT_DATA__"), x.count("self.__next_f"))
