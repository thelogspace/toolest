"""Validate js/lib/astro.js against PyEphem (libastro / VSOP87-based).
Usage: python compare_ephem.py <dumped_dom.html>
The DOM comes from: chrome --headless --dump-dom http://localhost:PORT/tests/astro.html
"""
import json, re, sys, html, math
from datetime import datetime, timezone
import ephem

dom = open(sys.argv[1], encoding="utf-8").read()
data = json.loads(html.unescape(re.search(r'<pre id="out">(.*?)</pre>', dom, re.S).group(1)))

def ang(a, b):
    d = (a - b + 180) % 360 - 180
    return abs(d)

def sep(ra1, de1, ra2, de2):
    r = math.radians
    c = math.sin(r(de1)) * math.sin(r(de2)) + math.cos(r(de1)) * math.cos(r(de2)) * math.cos(r(ra1 - ra2))
    return math.degrees(math.acos(max(-1, min(1, c))))

worst = {}
def track(key, val):
    worst[key] = max(worst.get(key, 0), val)

bodies = {"sun": ephem.Sun, "moon": ephem.Moon, "mercury": ephem.Mercury, "venus": ephem.Venus, "mars": ephem.Mars,
          "jupiter": ephem.Jupiter, "saturn": ephem.Saturn, "uranus": ephem.Uranus, "neptune": ephem.Neptune}
for p in data["pos"]:
    d = ephem.Date(datetime.fromisoformat(p["iso"].replace("Z", "+00:00")).replace(tzinfo=None))
    for key, js in [("sun", p["sun"]), ("moon", p["moon"])] + list(p["planets"].items()):
        b = bodies[key](); b.compute(d)
        s = sep(js[0], js[1], math.degrees(b.g_ra), math.degrees(b.g_dec))
        track(f"pos/{key} (deg)", s)
    m = ephem.Moon(); m.compute(d)
    track("moon illumination (fraction)", abs(p["illum"] - m.moon_phase))

places = {"istanbul": (41.0082, 28.9784), "tromso": (69.6492, 18.9553), "sydney": (-33.8688, 151.2093)}
for t in data["times"]:
    lat, lon = places[t["name"]]
    for body, h, ev in [("sun", "-0:34", t["sun"]), ("moon", "-0:34", t["moon"])]:
        for kind, iso in ev:
            o = ephem.Observer(); o.lat, o.lon = str(lat), str(lon); o.pressure = 0; o.horizon = h; o.elevation = 0
            js = datetime.fromisoformat(iso.replace("Z", "+00:00")).replace(tzinfo=None)
            o.date = ephem.Date(js) - 3 * ephem.hour
            b = bodies[body]()
            try:
                ref = (o.next_rising(b) if kind == "rise" else o.next_setting(b)).datetime()
                track(f"{body} {kind} (min)", abs((ref - js).total_seconds()) / 60)
            except (ephem.AlwaysUpError, ephem.NeverUpError):
                track(f"{body} {kind} (polar mismatch count)", 1)

fn = [ephem.next_new_moon, ephem.next_first_quarter_moon, ephem.next_full_moon, ephem.next_last_quarter_moon]
for typ, iso in data["phases"]:
    js = datetime.fromisoformat(iso.replace("Z", "+00:00")).replace(tzinfo=None)
    ref = fn[typ](ephem.Date(js) - 2).datetime()
    track(f"phase type {typ} (min)", abs((ref - js).total_seconds()) / 60)

for k in sorted(worst):
    print(f"{k:38s} worst = {worst[k]:.4f}")
