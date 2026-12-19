import json, sys, os, re, gzip, urllib.request
sys.path.insert(0, ".")
import collect as C

def walk(o, path, out):
    if isinstance(o, dict):
        if "error" in o:
            out.append(("ERROR", path, str(o.get("error"))[:160]))
        for k, v in o.items():
            if k in ("posters", "kinds"):
                continue
            walk(v, path + "." + str(k), out)
    elif isinstance(o, list):
        if not o:
            out.append(("EMPTY", path, ""))
        for i, v in enumerate(o[:3]):
            walk(v, path + f"[{i}]", out)
    elif o in ("", None):
        out.append(("BLANK", path, ""))

def scan(folder):
    for f in sorted(os.listdir(folder)):
        if not f.endswith(".json"):
            continue
        d = json.load(open(os.path.join(folder, f), encoding="utf-8"))
        p = json.loads(d["payload"]) if "payload" in d else d
        print(f"== {folder}/{f} updatedAt={d.get('updatedAt')}")
        if f == "weather.json":
            regs = p.get("regions") or {}
            bad = [k for k, v in regs.items() if not isinstance(v, dict) or "error" in v]
            print("  regions", len(regs), "bad", bad[:10]); continue
        if f == "catalog.json":
            print("  items", len(p)); continue
        out = []
        walk(p, "", out)
        for t, path, msg in out:
            if t == "BLANK" and re.search(r"(img|p|url|sub|desc|thumb|en|by|link|note|pm25|pm10|year|genres)$", path):
                continue
            print(" ", t, path, msg)
        if f == "latest.json":
            for k in ("quote",):
                print("  quote", p.get("quote"))
            print("  fortune dates", sorted({(v or {}).get("date") for v in (p.get("fortune") or {}).values() if isinstance(v, dict)}))
            lot = p.get("lottery") or {}
            for k in ("lotto", "pension"):
                v = lot.get(k) or {}
                print("  lottery", k, {kk: v.get(kk) for kk in ("round", "drw", "date") if kk in v}, list(v)[:12])
            g = p.get("gas") or {}
            print("  gas keys", list(g)[:12])
        if f == "media.json":
            for cat in ("movies", "drama"):
                c = p.get(cat) or {}
                print(" ", cat, {k: len(v) for k, v in c.items() if isinstance(v, list)}, "ott", {k: len(v) for k, v in (c.get("ott") or {}).items()}, "src", c.get("ottSrc"))
            print("  ottSoon", len(p.get("ottSoon") or []), "dates", sorted({x.get("date") for x in p.get("ottSoon") or []})[:3], "...", sorted({x.get("date") for x in p.get("ottSoon") or []})[-3:])

for folder in sys.argv[1:]:
    if os.path.isdir(folder):
        scan(folder)

print("\n#### coupangplay probe")
try:
    h = C.get("https://www.coupangplay.com/")
    print("len", len(h), "NEXT_DATA" in h, "__next_f" in h)
    print("script ids", re.findall(r'<script id="([^"]+)"', h)[:20])
    for kw in ("top20", "TOP 20", "TOP20", "row_name", "sub_type"):
        for m in list(re.finditer(kw, h))[:2]:
            print("KW", kw, "@", m.start(), repr(h[max(0, m.start()-300):m.start()+500]))
    print("HEAD", repr(h[:1500]))
except Exception as e:
    print("coupang err", repr(e))

print("\n#### kinolights probe")
for slug in ("tving", "netflix"):
    try:
        s = C.rsc(C.get_gz("https://kinolights.com/ranking/" + slug))
        i = s.find('"initialRankings":')
        print(slug, "rsc len", len(s), "idx", i)
        print(repr(s[i:i+2500]))
        obj, _ = json.JSONDecoder().raw_decode(s, i + len('"initialRankings":'))
        print("type", type(obj), (list(obj) if isinstance(obj, dict) else obj)[:5] if not isinstance(obj, str) else obj[:300])
    except Exception as e:
        print(slug, "err", repr(e))
