"""Decode QR codes produced by js/lib/qr.js with OpenCV and compare to the source text.
Usage: python check_qr.py <dumped_dom.html>   (DOM from tests/qr.html)"""
import base64, html, json, re, sys
import cv2, numpy as np

dom = open(sys.argv[1], encoding="utf-8").read()
cases = json.loads(html.unescape(re.search(r'<pre id="out">(.*?)</pre>', dom, re.S).group(1)))
det = cv2.QRCodeDetector()
ok = bad = 0
for c in cases:
    if "error" in c:
        print("ENCODE ERROR", c["req"], c["error"]); bad += 1; continue
    img = cv2.imdecode(np.frombuffer(base64.b64decode(c["png"].split(",")[1]), np.uint8), cv2.IMREAD_GRAYSCALE)
    img = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
    # The standard detector struggles with large versions; the Aruco-based one reads them.
    good = any(d.detectAndDecode(img)[0] == c["text"] for d in (det, cv2.QRCodeDetectorAruco()))
    txt = "" if good else det.detectAndDecode(img)[0]
    ok += good; bad += not good
    if not good:
        print(f"FAIL v{c['v']} {c['ecl']} mask{c['mask']} len={len(c['text'].encode())} got={txt[:30]!r}")
print(f"{ok} decoded correctly, {bad} failed; versions tested: {sorted({c.get('v') for c in cases if 'v' in c})}")
