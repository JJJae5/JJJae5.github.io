curl -sS --compressed -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0" -H "Accept-Language: ko-KR,ko;q=0.9" https://www.netflix.com/tudum/top10/south-korea -o nf.html
ls -la nf.html
python3 - <<'PY'
import gzip, base64
s = base64.b64encode(gzip.compress(open('nf.html','rb').read())).decode()
print('@@BEGIN nfko 200 0')
for i in range(0, len(s), 8000): print('@@' + s[i:i+8000])
print('@@END nfko')
PY
