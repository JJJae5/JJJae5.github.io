import json, subprocess, sys
subprocess.run([sys.executable, "collect.py", "out", "watchlist.json"], check=True)
l = json.loads(json.load(open("out/latest.json"))["payload"])
print("QUOTE", l.get("quote"))
print("SUN", l["weather"].get("sun"))
print("LIFE", [(x["name"], x["label"]) for x in l["weather"].get("life", [])])
m = json.loads(json.load(open("out/media.json"))["payload"])
s = m.get("ottSoon") or []
print("SOON", len(s), "with poster", sum(1 for x in s if x.get("p") in m["posters"]))
print("SOON0", s[:2])
print("OTT keys", {k: len(v) for k, v in m["movies"]["ott"].items()})
