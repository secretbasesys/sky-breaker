import os, sys, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/downloads/sky-breaker.html"
SHOTS = os.path.join(ROOT, "shots")
os.makedirs(SHOTS, exist_ok=True)
SIZES = [(360, 640, "360"), (390, 844, "390"), (1280, 800, "1280")]

errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    for w, h, tag in SIZES:
        page = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
        page.on('pageerror', lambda e, t=tag: errs.append(t + ' PAGE:' + str(e)))
        page.on('console', lambda m, t=tag: errs.append(t + ' CONS:' + m.text) if m.type == 'error' else None)
        page.goto(URL, wait_until='load')
        page.wait_for_timeout(600)
        page.screenshot(path=f"{SHOTS}/q_{tag}_title.png")
        page.click('[data-act="nav:shipselect"]')
        page.wait_for_timeout(250)
        page.screenshot(path=f"{SHOTS}/q_{tag}_ships.png")
        page.click('[data-act="startrun"]')
        page.wait_for_timeout(400)
        page.screenshot(path=f"{SHOTS}/q_{tag}_map.png")
        node = page.query_selector(".node.avail")
        if node:
            node.click()
            page.wait_for_timeout(700)
            page.evaluate("() => { const m=document.querySelector('.modal-wrap:not([hidden]) [data-act=\"modal:0\"]'); if(m) m.click(); }")
            page.wait_for_timeout(200)
            page.screenshot(path=f"{SHOTS}/q_{tag}_battle.png")
            for i in range(4):
                btn = page.query_selector('[data-act="volley"]')
                if btn:
                    btn.click()
                    page.wait_for_timeout(420)
            page.screenshot(path=f"{SHOTS}/q_{tag}_battle4.png")
        ov = page.evaluate("() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight})")
        print(tag, "overflow", ov)
        box = page.evaluate("""() => { const a=document.querySelector('.actions'); if(!a) return null; const r=a.getBoundingClientRect(); return {bottom:Math.round(r.bottom), vh:innerHeight}; }""")
        print(tag, "actions", box)
        page.close()
    b.close()
print("ERRORS:", len(errs))
for e in errs[:30]:
    print(" ", e)
