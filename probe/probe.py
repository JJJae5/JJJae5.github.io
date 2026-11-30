import urllib.request, sys, gzip, base64
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
for line in open(sys.argv[1]):
    line = line.strip()
    if not line or line.startswith("#"): continue
    name, u = line.split(" ", 1)
    hd = {"User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9", "Accept": "*/*"}
    try:
        req = urllib.request.Request(u, headers=hd)
        with urllib.request.urlopen(req, timeout=40) as r:
            b = r.read(); st = r.status
    except urllib.error.HTTPError as e:
        b = e.read(); st = e.code
    except Exception as e:
        b = repr(e).encode(); st = 0
    print(f"@@BEGIN {name} {st} {len(b)}")
    s = base64.b64encode(gzip.compress(b[:6000000])).decode()
    for i in range(0, len(s), 8000): print("@@" + s[i:i+8000])
    print(f"@@END {name}")
