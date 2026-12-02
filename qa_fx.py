import os, sys
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/work/sky-breaker/index.html"
SHOTS = os.path.join(ROOT, "shots")
errs = []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: errs.append('PAGE:' + str(e)))
    page.on('console', lambda m: errs.append('CONS:' + m.text) if m.type == 'error' else None)
    page.goto(URL + "#dev", wait_until="load")
    page.wait_for_timeout(400)
    page.evaluate("""() => { localStorage.clear(); UI.meta.seenTutorial = true; UI.meta.settings.sound=false; UI.meta.settings.music=false; UI.meta.settings.auto=false; }""")
    page.evaluate("""() => {
      __sb.startRun('ironside', 0);
      const run = UI.run;
      run.weapons = [{id:'w_ionizer',powered:true},{id:'w_grapple',powered:true}];
      run.power.gun = 4;
      __sb.beginBattle('e_manta', {});
      UI.battle.weapons.forEach(w => (w.charge = 3));
      __sb.render();
    }""")
    page.wait_for_timeout(400)
    page.click('[data-act="volley"]')
    page.wait_for_timeout(160)
    page.screenshot(path=f"{SHOTS}/fx_ion.png")
    page.wait_for_timeout(700)
    page.evaluate("""() => { UI.battle.weapons.forEach(w => (w.charge = 3)); __sb.render(); }""")
    page.wait_for_timeout(200)
    page.click('[data-act="volley"]')
    page.wait_for_timeout(160)
    page.screenshot(path=f"{SHOTS}/fx_loot.png")
    page.wait_for_timeout(400)
    st = page.evaluate("() => ({ion: UI.battle.enemy.ion, scrap: UI.run.scrap, log: UI.battle.log.slice(-4).map(l=>l.msg)})")
    print(st)
    page.close(); b.close()
print("ERRORS", len(errs))
for e in errs[:6]:
    print(" ", e)
