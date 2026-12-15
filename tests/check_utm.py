"""Validate js/lib/geo.js UTM conversion against PROJ (pyproj).
Usage: python tests/check_utm.py   (needs: pip install pyproj, and Node.js on PATH)"""
import json, random, subprocess, pathlib, tempfile, os
import pyproj
root = pathlib.Path(__file__).resolve().parent.parent
random.seed(7)
pts = [(41.0082, 28.9784), (48.8583701, 2.2944813), (-33.8688, 151.2093), (69.6496, 18.9560), (60.0, 5.5), (78.2, 15.6), (-54.8, -68.3), (0.001, -0.001)]
pts += [(random.uniform(-79, 83), random.uniform(-179.9, 179.9)) for _ in range(300)]
ref = []
for lat, lon in pts:
    z = int((lon + 180) // 6) + 1
    if 56 <= lat < 64 and 3 <= lon < 12: z = 32
    if 72 <= lat < 84:
        z = 31 if 0 <= lon < 9 else 33 if 9 <= lon < 21 else 35 if 21 <= lon < 33 else 37 if 33 <= lon < 42 else z
    t = pyproj.Transformer.from_crs('EPSG:4326', pyproj.CRS.from_dict({'proj': 'utm', 'zone': z, 'south': lat < 0, 'ellps': 'WGS84'}), always_xy=True)
    E, N = t.transform(lon, lat); ref.append([lat, lon, z, E, N])
js = f"""
const g = await import({json.dumps((root / 'js/lib/geo.js').as_uri())});
const ref = {json.dumps(ref)}; let mE = 0, mR = 0, zb = 0;
for (const [lat, lon, z, E, N] of ref) {{ const u = g.toUTM(lat, lon); if (u.zone !== z) zb++; mE = Math.max(mE, Math.hypot(u.E - E, u.N - N)); const b = g.fromUTM(u.zone, u.hemi, u.E, u.N); mR = Math.max(mR, Math.hypot(b.lat - lat, b.lon - lon) * 111320); }}
console.log(JSON.stringify({{ n: ref.length, zoneMismatch: zb, maxForwardErr_m: mE, maxRoundTripErr_m: mR }}));
"""
f = tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False); f.write(js); f.close()
try: r = json.loads(subprocess.check_output(['node', f.name], text=True))
finally: os.unlink(f.name)
print(r); assert r['zoneMismatch'] == 0 and r['maxForwardErr_m'] < 0.001 and r['maxRoundTripErr_m'] < 0.01, 'UTM validation FAILED'
print('UTM OK')
