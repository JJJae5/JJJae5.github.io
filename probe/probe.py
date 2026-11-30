import urllib.request, re, sys, json, ssl
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
urls = [l.strip() for l in open(sys.argv[1]) if l.strip() and not l.startswith("#")]
for u in urls:
    print("=" * 30, u)
    try:
        req = urllib.request.Request(u, headers={"User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9", "Accept": "*/*"})
        with urllib.request.urlopen(req, timeout=25) as r:
            b = r.read(); st = r.status; ct = r.headers.get("content-type")
    except urllib.error.HTTPError as e:
        b = e.read(); st = e.code; ct = e.headers.get("content-type")
    except Exception as e:
        print("ERR", type(e).__name__, str(e)[:200]); continue
    t = b.decode("utf-8", "replace")
    print("status", st, ct, len(b))
    m = re.search(r"<title>(.*?)</title>", t, re.S)
    if m: print("title", m.group(1).strip()[:120])
    hosts = sorted(set(re.findall(r'https?://[a-zA-Z0-9.-]*(?:api|gw|gateway)[a-zA-Z0-9.-]*\.[a-z]+[^"\'\s<>]{0,80}', t)))[:40]
    for h in hosts: print("  host", h)
    for kw in ["TOP", "랭킹", "순위", "ranking", "apiKey", "apikey"]:
        for mm in list(re.finditer(kw, t))[:3]:
            print("  kw", kw, "|", re.sub(r"\s+", " ", t[max(0, mm.start()-120):mm.start()+200]))
    if "json" in (ct or "") or u.endswith(".tsv"):
        print(t[:3000])
