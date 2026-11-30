import json, sys
d = json.loads(json.load(open(sys.argv[1], encoding="utf-8"))["payload"])
for c in ("movies", "drama"):
    for k, v in d[c]["ott"].items():
        print("@@", c, k, d[c]["ottSrc"].get(k), len(v), " / ".join(f'{x["title"]}({x["year"]},{"구독" if x["sub"] else "구매"},{"P" if x["p"] in d["posters"] else "-"})' for x in v))
print("@@ kinds", len(d["kinds"]), "posters", len(d["posters"]))
print("@@ sample kinds", list(d["kinds"].items())[:15])
