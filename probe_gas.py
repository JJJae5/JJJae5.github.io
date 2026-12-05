import json, subprocess
for n in range(2):
    subprocess.run(["python3", "collect.py", "out", "watchlist.json"], env={"TZ": "Asia/Seoul", "PATH": "/usr/bin:/bin"})
    d = json.loads(json.load(open("out/latest.json"))["payload"])
    g = d["gas"]
    print("RUN", n, g.get("error") or {k: len(v) for k, v in g["lists"].items()})
