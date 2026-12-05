import sys; sys.path.insert(0, ".")
import collect
from concurrent.futures import ThreadPoolExecutor
items = []
for cid, pages in (("50917", (1, 2)), ("1", (1, 2))):
    for p in pages:
        for x in collect.aladin_list(cid, p):
            if x["id"] not in [i["id"] for i in items]:
                items.append(x)
with ThreadPoolExecutor(6) as ex:
    res = list(ex.map(lambda x: collect.safe(lambda: collect.aladin_origin(x["id"], x["adapted"])), items))
for x, r in zip(items, res):
    print("@@", x["title"][:30], "|", x["author"], "|", "번역" if x["translated"] else "국내", "|", r)
