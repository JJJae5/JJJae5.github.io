import json, subprocess, sys, base64, zlib
subprocess.run([sys.executable, "collect.py", "out", "watchlist.json"], check=True)
m = json.loads(json.load(open("out/media.json"))["payload"])
s = m.get("ottSoon") or []
keep = {x["p"]: m["posters"][x["p"]] for x in s if x.get("p") in m["posters"]}
blob = base64.b64encode(zlib.compress(json.dumps({"ottSoon": s, "posters": keep}, ensure_ascii=False).encode())).decode()
for i in range(0, len(blob), 3000):
    print("B64 " + blob[i:i + 3000])
print("B64END")
