import os, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "file:///workspace/downloads/sky-breaker.html"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    for w, h in [(390, 844), (360, 640), (1280, 800)]:
        page = b.new_page(viewport={'width': w, 'height': h})
        page.goto(URL, wait_until='load')
        page.wait_for_timeout(400)
        page.evaluate("() => { localStorage.clear(); UI.meta.unlocked=['amberstone','gull','ironside','swan']; UI.shipPick='amberstone'; UI.asc=0; }")
        page.evaluate("() => { document.querySelector('[data-act=\"nav:shipselect\"]').click(); }")
        page.wait_for_timeout(150)
        page.evaluate("() => { document.querySelector('[data-act=\"startrun\"]').click(); }")
        page.wait_for_timeout(300)
        info = page.evaluate("""() => {
          const cv = document.querySelector('.map-canvas').getBoundingClientRect();
          const nodes = [...document.querySelectorAll('.node')].map(n => {
            const r = n.getBoundingClientRect();
            return {act:n.dataset.act, cls:n.className, x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height)};
          });
          const ov = [];
          for (let i=0;i<nodes.length;i++) for (let j=i+1;j<nodes.length;j++){
            const a=nodes[i], c=nodes[j];
            const ix = Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x);
            const iy = Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y);
            if (ix>0 && iy>0) ov.push([a.act, c.act, ix, iy]);
          }
          return {canvas:{x:cv.x,y:cv.y,w:cv.width,h:cv.height}, nodes, ov};
        }""")
        print(w, h, "canvas", info["canvas"])
        print("  overlaps:", json.dumps(info["ov"], ensure_ascii=False))
        page.screenshot(path=f"{ROOT}/shots/dbgmap_{w}.png")
        page.close()
    b.close()
