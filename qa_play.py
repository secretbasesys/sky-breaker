import os, sys, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/work/sky-breaker/index.html"
errs, steps = [], []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: errs.append('PAGE:' + str(e)))
    page.on('console', lambda m: errs.append('CONS:' + m.text) if m.type == 'error' else None)
    page.goto(URL + "#dev", wait_until="load")
    page.wait_for_timeout(500)
    page.evaluate("""() => { localStorage.clear(); UI.meta.seenTutorial = true; UI.meta.settings.sound = false; UI.meta.settings.music = false; }""")
    page.reload(wait_until="load"); page.wait_for_timeout(500)

    def screen():
        return page.evaluate("() => UI.screen")

    page.click('[data-act="nav:shipselect"]'); page.wait_for_timeout(250)
    page.click('[data-act="pickship:amberstone"]'); page.wait_for_timeout(280)
    page.click('[data-act="startrun"]'); page.wait_for_timeout(600)
    steps.append(('start', screen()))

    guard = 0
    while guard < 120:
        guard += 1
        s = screen()
        if s == 'map':
            try:
                page.click('.node.avail', timeout=4000)
            except Exception:
                page.wait_for_timeout(400); continue
            page.wait_for_timeout(550)
            if screen() == 'battle':
                page.evaluate("""() => { const m=document.querySelector('.modal-wrap:not([hidden]) [data-act="modal:0"]'); if(m) m.click(); }""")
                page.wait_for_timeout(150)
                for _ in range(220):
                    if screen() != 'battle':
                        break
                    try:
                        page.click('[data-act="volley"]', timeout=2000)
                    except Exception:
                        pass
                    page.wait_for_timeout(150)
                print('battle', screen(), flush=True)
        elif s == 'reward':
            # 무기고가 가득 차면 교체 모달이 뜬다 — 첫 무기를 버리고 계속
            if page.evaluate("() => !document.querySelector('#modal').hidden"):
                page.evaluate("() => { const b=document.querySelector('#modal [data-act=\"modal:0\"]'); if(b) b.click(); }")
                page.wait_for_timeout(250)
            for sel in ['[data-act="pickweapon:0"]', '[data-act="pickrelic:0"]', '[data-act="skipreward"]']:
                try:
                    page.click(sel, timeout=1500); break
                except Exception:
                    continue
            page.wait_for_timeout(300)
            print('reward->', screen(), flush=True)
        elif s == 'event':
            try:
                page.click('[data-act="choice:0"]', timeout=2500)
            except Exception:
                pass
            page.wait_for_timeout(400)
            print('event->', screen(), flush=True)
        elif s == 'shop':
            try:
                page.click('[data-act="leaveshop"]', timeout=2500)
            except Exception:
                pass
            page.wait_for_timeout(400)
        elif s == 'repair':
            try:
                page.click('[data-act="leaverepair"]', timeout=2500)
            except Exception:
                pass
            page.wait_for_timeout(400)
        elif s in ('result', 'title'):
            break
        else:
            page.wait_for_timeout(300)
    final = page.evaluate("() => ({screen: UI.screen, sector: UI.run ? UI.run.map.sector.id : null, hull: UI.run ? UI.run.hull : null, kills: UI.run ? UI.run.stats.kills : null, ions: UI.run ? (UI.run.stats.ions||0) : null, loot: UI.run ? (UI.run.stats.loot||0) : null})")
    print("STEPS", json.dumps(steps[:12], ensure_ascii=False))
    print("FINAL", json.dumps(final, ensure_ascii=False))
    page.screenshot(path='/workspace/work/sky-breaker/shots/play_end.png')
    page.close(); b.close()
print("ERRORS", len(errs))
for e in errs[:12]:
    print(" ", e)
