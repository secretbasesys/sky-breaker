import os, sys, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/work/sky-breaker/index.html"
TAG = sys.argv[2] if len(sys.argv) > 2 else "new"
SHOTS = os.path.join(ROOT, "shots")
errs = []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    for w, h, tag in [(390, 844, "390"), (1280, 800, "1280")]:
        page = b.new_page(viewport={'width': w, 'height': h})
        page.on('pageerror', lambda e, t=tag: errs.append(t + ' PAGE:' + str(e)))
        page.on('console', lambda m, t=tag: errs.append(t + ' CONS:' + m.text) if m.type == 'error' else None)
        page.goto(URL + "#dev", wait_until="load")
        page.wait_for_timeout(400)
        page.evaluate("""() => { localStorage.clear(); UI.meta.seenTutorial = true; UI.meta.settings.sound=false; UI.meta.settings.music=false; UI.meta.settings.auto=false; }""")
        page.evaluate("""() => {
          __sb.startRun('amberstone', 6);
          const run = UI.run;
          run.weapons = [{id:'w_ionizer',powered:true},{id:'w_scatter',powered:true},{id:'w_grapple',powered:true},{id:'w_cinder',powered:true}];
          run.power.gun = 5; run.relics = ['r_buoy','r_thermo','r_lodestone','r_pennant'];
          run.map.sector.id = 2; run.map.sector.name = '천둥 협곡'; run.map.sector.bg = 'bg_s2';
          __sb.beginBattle('e_squall', {});
          const b = UI.battle;
          b.enemy.ion = { gun: 2 }; b.enemy.fire = { boiler: { i: 2 } }; b.enemy.breach = { helm: { prog: 0 } };
          b.enemy.ward = 1;
          b.weapons.forEach((x, i) => (x.charge = 3));
          __sb.render();
        }""")
        page.wait_for_timeout(600)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_ion_battle.png")
        # 상점: 신규 무기 진열
        page.evaluate("""() => {
          UI.battle = null;
          UI.shopNode = {shop:{weapons:['w_ionizer','w_scatter','w_grapple'], relic:'r_buoy', sold:{}}};
          UI.screen = 'shop'; __sb.render();
        }""")
        page.wait_for_timeout(250)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_shop.png")
        # 도감 유물 탭
        page.evaluate("""() => { UI.codexTab='relic'; UI.screen='codex'; __sb.render(); }""")
        page.wait_for_timeout(250)
        page.screenshot(path=f"{SHOTS}/{tag}_codex.png")
        # 크라켄 사건
        page.evaluate("""() => { UI.event = SB.EVENTS.find(e=>e.id==='sky_kraken'); UI.eventNode={id:'x'}; __sb.go('event'); }""")
        page.wait_for_timeout(250)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_kraken.png")
        # 업적 화면 (신규 2종 포함 확인)
        page.evaluate("""() => { UI.screen='ach'; __sb.render(); }""")
        page.wait_for_timeout(250)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_ach.png")
        page.close()
    b.close()
print("ERRORS", len(errs))
for e in errs[:10]:
    print(" ", e)
