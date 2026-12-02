import os, sys, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "file://" + os.path.join(ROOT, "index.html")
SHOTS = os.path.join(ROOT, "shots")
errs = []

def run(w, h, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
        page = b.new_page(viewport={'width': w, 'height': h})
        page.on('pageerror', lambda e: errs.append(tag + ' PAGE:' + str(e)))
        page.on('console', lambda m: errs.append(tag + ' CONS:' + m.text) if m.type == 'error' else None)
        page.goto(URL + "#dev", wait_until="load")
        page.wait_for_timeout(400)
        page.evaluate("""() => { localStorage.clear(); }""")
        page.reload(wait_until="load"); page.wait_for_timeout(400)
        page.evaluate("""() => {
          UI.meta.seenCoach = true; UI.meta.seenTutorial = true;
          UI.meta.settings.sound=false; UI.meta.settings.music=false; UI.meta.settings.auto=false;
          __sb.startRun('amberstone', 0);
          __sb.beginBattle('e_manta', {});
          UI.battle.weapons.forEach(w => (w.charge = 3));
          __sb.render();
        }""")
        page.wait_for_timeout(500)
        page.screenshot(path=f"{SHOTS}/v17_{tag}_battle.png")
        info = page.evaluate("""() => {
          const sc = document.querySelector('.screen');
          const bd = document.querySelector('.battle');
          const lane = document.querySelector('.lane');
          const us = document.querySelector('.shipbox.us');
          const th = document.querySelector('.shipbox.them');
          const r = (e) => e ? e.getBoundingClientRect() : null;
          const L = r(lane), U = r(us), T = r(th);
          const acts = r(document.querySelector('.actions'));
          return {
            screen: UI.screen,
            scrollH: sc.scrollHeight, clientH: sc.clientHeight,
            bodyScroll: document.body.scrollHeight, innerH: window.innerHeight,
            lane: L && [Math.round(L.width), Math.round(L.height), Math.round(L.top)],
            us: U && [Math.round(U.width), Math.round(U.height)],
            them: T && [Math.round(T.width), Math.round(T.height)],
            actionsTop: acts && Math.round(acts.top), actionsBottom: acts && Math.round(acts.bottom),
            rets: [...document.querySelectorAll('.ret')].map(e => { const q = e.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; }),
            tiles: [...document.querySelectorAll('.ptile')].map(e => { const q = e.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; }),
            minus: [...document.querySelectorAll('.pminus')].map(e => { const q = e.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; }),
            overflowX: document.documentElement.scrollWidth > window.innerWidth,
          };
        }""")
        print(tag, json.dumps(info, ensure_ascii=False))
        # volley + capture mid-flight
        page.click('[data-act="volley"]')
        page.wait_for_timeout(240)
        page.screenshot(path=f"{SHOTS}/v17_{tag}_fire1.png")
        page.wait_for_timeout(330)
        page.screenshot(path=f"{SHOTS}/v17_{tag}_fire2.png")
        page.wait_for_timeout(900)
        page.screenshot(path=f"{SHOTS}/v17_{tag}_after.png")
        page.close(); b.close()

for w, h, tag in [(360, 640, '360'), (390, 844, '390'), (1280, 800, '1280')]:
    run(w, h, tag)
print("ERRORS", len(errs))
for e in errs[:10]:
    print(" ", e)
