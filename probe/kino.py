import sys, json
sys.path.insert(0, ".")
import collect
r = collect.ott_soon()
print("N", len(r))
for x in r[:60]: print("IT", json.dumps(x, ensure_ascii=False)[:260])
