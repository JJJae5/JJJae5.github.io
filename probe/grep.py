import urllib.request, sys, re
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
pat = re.compile(sys.argv[2])
for u in open(sys.argv[1]).read().split():
    try:
        t = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=60).read().decode("utf-8", "replace")
    except Exception as e:
        print("ERR", u, e); continue
    for m in list(pat.finditer(t))[:40]:
        print("@@", u.rsplit("/",1)[-1], "|", t[max(0, m.start()-300):m.end()+1500].replace("\n"," "))
