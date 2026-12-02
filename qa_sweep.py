import os, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "file://" + os.path.join(ROOT, "index.html")
SHOTS = os.path.join(ROOT, "shots")
errs = []

def sweep(w, h, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
        page = b.new_page(viewport={'width': w, 'height': h})
        page.on('pageerror', lambda e: errs.append(tag + ' PAGE:' + str(e)))
        page.on('console', lambda m: errs.append(tag + ' CONS:' + m.text) if m.type == 'error' else None)
        page.goto(URL + "#dev", wait_until="load"); page.wait_for_timeout(300)
        page.evaluate("() => localStorage.clear()")
        page.reload(wait_until="load"); page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/sw_{tag}_title.png")
        page.click('[data-act="nav:shipselect"]'); page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/sw_{tag}_ships.png")
        page.click('[data-act="pickship:amberstone"]'); page.wait_for_timeout(200)
        page.click('[data-act="startrun"]'); page.wait_for_timeout(500)
        page.screenshot(path=f"{SHOTS}/sw_{tag}_map.png")
        # 상점/정비/보상 화면 강제 확인
        page.evaluate("""() => {
          const run = UI.run;
          run.scrap = 400;
          const node = { id: 'x1', type: 'shop', shop: null, next: [] };
          UI.run.stats.shops = (UI.run.stats.shops||0)+1;
          node.shop = { weapons: SB.rollWeaponChoices(UI.run,3).map(w=>w.id), relic: SB.rollRelicChoices(UI.run,1)[0].id, sold: {} };
          UI.shopNode = node; UI.screen = 'shop'; __sb.render();
        }""")
        page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/sw_{tag}_shop.png")
        page.evaluate("() => { UI.repairNode={}; UI.screen='repair'; __sb.render(); }")
        page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/sw_{tag}_repair.png")
        page.evaluate("""() => { UI.reward = {scrap:20, weapons:SB.rollWeaponChoices(UI.run,3), relics:null, title:'전투 승리'}; UI.screen='reward'; __sb.render(); }""")
        page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/sw_{tag}_reward.png")
        page.evaluate("() => { UI.screen='codex'; __sb.render(); }")
        page.wait_for_timeout(300)
        page.screenshot(path=f"{SHOTS}/sw_{tag}_codex.png")
        ov = page.evaluate("() => ({w: document.documentElement.scrollWidth, iw: window.innerWidth})")
        if ov['w'] > ov['iw']:
            errs.append(f"{tag} OVERFLOW X")
        page.close(); b.close()

for w, h, tag in [(360, 640, 's360'), (390, 844, 's390'), (1280, 800, 's1280')]:
    sweep(w, h, tag)
print("ERRORS", len(errs))
for e in errs[:10]:
    print(" ", e)
