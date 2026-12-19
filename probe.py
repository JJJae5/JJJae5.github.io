import json, sys
for folder in ("prev", "out"):
    p = json.loads(json.load(open(folder + "/media.json"))["payload"])
    print("==", folder, p["updatedAt"])
    for cat in ("movies", "drama"):
        c = p[cat]
        print(" ", cat, {k: len(v) for k, v in c.items() if isinstance(v, list)}, {k: len(v) for k, v in c["ott"].items()}, c["ottSrc"])
        for k in ("tving", "coupang"):
            print("   ", k, [(x["title"], x["sub"], bool(x.get("p") in p["posters"])) for x in c["ott"].get(k, [])])
    l = json.loads(json.load(open(folder + "/latest.json"))["payload"])
    print("  gas", {k: len(v) for k, v in l["gas"]["lists"].items()}, "lotto", l["lottery"]["lotto"].get("round"), "pension", l["lottery"]["pension"].get("round"))
