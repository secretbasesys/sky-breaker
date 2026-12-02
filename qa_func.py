import os, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

URL = "file:///workspace/downloads/sky-breaker.html#dev"
out = {}
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('CONS:' + m.text) if m.type == 'error' else None)
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(350)
    pg.evaluate("() => { localStorage.clear(); UI.meta.unlocked=['amberstone','gull','ironside','swan']; UI.meta.seenTutorial=true; UI.meta.settings.music=false; }")

    # 1) 함선 개조 구매 (실제 클릭)
    pg.evaluate("() => { UI.run = SB.newRun('amberstone', 0, {seed:'mod'}); UI.run.scrap = 300; UI.screen='repair'; UI.repairNode={}; __sb.render(); }")
    pg.wait_for_timeout(200)
    before = pg.evaluate("() => ({reactor:UI.run.reactor, hullMax:UI.run.hullMax, mod:!!UI.run.shipMod})")
    pg.click('[data-act="rep:shipmod"]')
    pg.wait_for_timeout(250)
    after = pg.evaluate("() => ({reactor:UI.run.reactor, hullMax:UI.run.hullMax, mod:!!UI.run.shipMod, scrap:UI.run.scrap})")
    out["shipmod"] = [before, after]

    # 2) 새 유물 보상 픽업 (실제 클릭)
    pg.evaluate("""() => {
      UI.run = SB.newRun('amberstone', 0, {seed:'relicpick'});
      UI.reward = { scrap: 10, weapons: SB.rollWeaponChoices(UI.run, 3), relics: [SB.RELICS['r_cannonball'], SB.RELICS['r_jammer'], SB.RELICS['r_horn']], isBoss: true, title: '보스 격침' };
      UI.screen = 'reward'; __sb.render();
    }""")
    pg.wait_for_timeout(200)
    pg.click('[data-act="pickrelic:0"]')
    pg.wait_for_timeout(300)
    out["relic"] = pg.evaluate("() => ({relics: UI.run.relics, screen: UI.screen, weapons: UI.run.weapons.length})")

    # 3) 새 사건 선택 (실제 클릭)
    pg.evaluate("() => { UI.run = SB.newRun('amberstone', 0, {seed:'ev'}); UI.event = SB.EVENTS.find(e=>e.id==='clocktower'); UI.eventNode={id:'z'}; __sb.go('event'); }")
    pg.wait_for_timeout(200)
    pg.screenshot(path="/workspace/work/sky-breaker/shots/final_390_clocktower.png")
    pg.click('[data-act="choice:1"]')
    pg.wait_for_timeout(300)
    out["event"] = pg.evaluate("() => ({screen: UI.screen, scrap: UI.run.scrap})")

    # 4) 드론 격납고 + 정보 모달
    pg.evaluate("""() => {
      UI.run = SB.newRun('amberstone', 0, {seed:'drone'});
      UI.run.weapons.push({id:'d_scout', powered:true});
      __sb.beginBattle('e_patrol', {});
      UI.battle._warnGunShown = true;
    }""")
    pg.wait_for_timeout(400)
    out["hangar"] = pg.evaluate("() => ({drones: document.querySelectorAll('.hangar .drone').length, rows: document.querySelectorAll('.wrow').length, ready: document.querySelectorAll('.hangar .drone.ready').length})")
    pg.click('.hangar .drone')
    pg.wait_for_timeout(250)
    out["drone_modal"] = pg.evaluate("() => ({open: !document.getElementById('modal').hidden, text: (document.querySelector('.m-body')||{}).textContent ? document.querySelector('.m-body').textContent.slice(0,40) : ''})")
    pg.screenshot(path="/workspace/work/sky-breaker/shots/final_390_drone_modal.png")
    pg.evaluate("() => { const m=document.querySelector('.modal-wrap:not([hidden]) [data-act=\"modal:0\"]'); if(m) m.click(); }")
    pg.wait_for_timeout(200)

    b.close()

print(json.dumps(out, ensure_ascii=False, indent=1))
print("ERRORS", len(errs), errs[:5])
