import json, sys, gzip, base64
raw = open(sys.argv[1], "rb").read()
d = json.loads(json.loads(raw)["payload"])
for g, lists in d["lists"].items():
    for o, v in lists.items():
        print("@@", g, o, len(v), " / ".join(f'{x["title"]}({x["author"]},{"P" if x["p"] in d["posters"] else "-"})' for x in v))
print("@@ kinds", len(d["kinds"]), "covers", len(d["posters"]))
for k, v in list(d["kinds"].items())[:40]: print("@@K", k, v)
s = base64.b64encode(gzip.compress(raw)).decode()
print("@@BEGIN books 200 0")
for i in range(0, len(s), 8000): print("@@" + s[i:i+8000])
print("@@END books")
