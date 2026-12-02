import os, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "file://" + os.path.join(ROOT, "index.html")
SHOTS = os.path.join(ROOT, "shots")
errs = []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: errs.append('PAGE:' + str(e)))
    page.on('console', lambda m: errs.append('CONS:' + m.text) if m.type == 'error' else None)
    page.goto(URL + "#dev", wait_until="load")
    page.wait_for_timeout(400)
    page.evaluate("() => localStorage.clear()")
    page.reload(wait_until="load"); page.wait_for_timeout(400)
    page.evaluate("""() => {
      UI.meta.seenCoach = true; UI.meta.seenTutorial = true;
      UI.meta.settings.sound=false; UI.meta.settings.music=false;
      __sb.startRun('amberstone', 0);
      const run = UI.run;
      run.weapons = [{id:'w_cannon',powered:true},{id:'w_ionizer',powered:true},{id:'w_swivel',powered:true}];
      run.power.gun = 5;
      __sb.beginBattle('e_skiff', {});
      UI.battle.enemy.ward = 0;
      UI.battle.weapons.forEach(w => (w.charge = 9));
      __sb.render();
    }""")
    page.wait_for_timeout(300)
    page.click('[data-act="volley"]')
    for i, ms in enumerate([60, 60, 60, 60, 60, 120, 200, 300]):
        page.wait_for_timeout(ms)
        page.screenshot(path=f"{SHOTS}/fx2_{i}.png")
    st = page.evaluate("() => ({phase: UI.battle && UI.battle.phase, fxLock: UI.fxLock - Date.now(), hull: UI.battle && UI.battle.enemy.hull, log: UI.battle && UI.battle.log.slice(-5).map(l=>l.msg)})")
    print(json.dumps(st, ensure_ascii=False))
    page.close(); b.close()
print("ERRORS", len(errs))
for e in errs[:8]:
    print(" ", e)
