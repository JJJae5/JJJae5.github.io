import json, sys
d = json.loads(json.load(open(sys.argv[1], encoding="utf-8"))["payload"])
for g, lists in d["lists"].items():
    for o, v in lists.items():
        print("@@", g, o, len(v), " / ".join(f'{x["title"]}({x["author"]})' for x in v))
print("@@ kinds", len(d["kinds"]))
