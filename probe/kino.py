import sys, urllib.request
sys.path.insert(0, ".")
import collect
fn = "https%3A%2F%2Ft1.daumcdn.net%2Fcontentshub%2Fmovie%2Fa58fab43dc5e0582b7a8300403fd312d5a062fc2ebdab1af61ee55fbe6031430"
for size in ["C84x120.q50", "C84x120", "R84x120", "C232x324.q85", "C116x162"]:
    u = f"https://search1.daumcdn.net/thumb/{size}/?fname={fn}"
    for ref in ["https://search.daum.net/", None]:
        try:
            h = {"User-Agent": collect.UA}
            if ref: h["Referer"] = ref
            with urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=20) as r:
                b = r.read(); print("OK", size, bool(ref), r.status, r.headers.get("Content-Type"), len(b))
        except Exception as e:
            print("ERR", size, bool(ref), e)
