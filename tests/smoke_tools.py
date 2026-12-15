"""Smoke test: open every implemented tool via deep link in real Chrome, collect console errors, screenshot.
Usage: python -m http.server 8765 (in repo root), then: python tests/smoke_tools.py <outdir>
Requires: pip install playwright (uses the installed Google Chrome)."""
import sys, os, time, json
from playwright.sync_api import sync_playwright
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
URL = "http://127.0.0.1:8765/"
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"])
    ctx = b.new_context(viewport={"width": 412, "height": 915}, device_scale_factor=1.5, permissions=["geolocation"], geolocation={"latitude": 41.0082, "longitude": 28.9784, "accuracy": 12})
    page = ctx.new_page(); logs = []
    page.on("console", lambda m: logs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: logs.append(f"PAGEERROR: {e}"))
    page.goto(URL + "?skipintro"); time.sleep(1.0)
    ids = page.evaluate("(async()=>{const m=await import('./js/registry.js');return m.TOOLS.map(t=>t.id)})()")
    for tid in ids:
        logs.clear()
        page.goto(URL + "#/t/" + tid); time.sleep(0.25)
        page.reload(); time.sleep(1.1)
        mounted = page.evaluate("!!document.querySelector('#tool .tool-body') && !document.getElementById('tool').hidden")
        failed = page.evaluate("[...document.querySelectorAll('#tool h3')].some(h=>h.textContent.includes('başlatılamadı'))")
        n = page.evaluate("document.querySelectorAll('#tool .tool-body > *').length")
        res[tid] = {"mounted": mounted, "failed": failed, "cards": n, "logs": [l for l in logs if '404' not in l or 'favicon' not in l]}
        if mounted: page.screenshot(path=os.path.join(out, f"t_{tid.replace('.','_')}.png"))
    b.close()
json.dump(res, open(os.path.join(out, "result.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
ok = [k for k, v in res.items() if v["mounted"] and not v["failed"] and not v["logs"]]
print("implemented+clean:", len(ok), "of", len(res))
for k, v in res.items():
    if v["mounted"] and (v["failed"] or v["logs"]): print(k, v)
print("not mounted (hidden/unimplemented):", [k for k, v in res.items() if not v["mounted"]])
