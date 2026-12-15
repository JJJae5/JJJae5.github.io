import sys, re, json
sys.path.insert(0, ".")
import collect
for u in ["https://kinolights.com/new?tab=upcoming", "https://kinolights.com/new"]:
    try:
        h = collect.get_gz(u)
    except Exception as e:
        print(u, "ERR", e); continue
    s = collect.rsc(h)
    print("==", u, len(h), "rsc", len(s))
    for kw in ["R.J.", "데커", "노트북", "releaseDate", "openDate", "upcoming", "Upcoming", "providerId"]:
        print(kw, [m.start() for m in re.finditer(re.escape(kw), s)][:5], [m.start() for m in re.finditer(re.escape(kw), h)][:5])
    i = s.find("노트북")
    if i < 0: i = h.find("노트북"); print("HTML ctx:", h[max(0,i-1500):i+1500])
    else: print("RSC ctx:", s[max(0,i-2500):i+2500])
    keys = sorted(set(re.findall(r'"([a-zA-Z]+)":', s)))
    print("keys:", keys[:400])
