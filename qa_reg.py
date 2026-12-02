import os, sys, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/work/sky-breaker/index.html"
errs = []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: errs.append('PAGE:' + str(e)))
    page.on('console', lambda m: errs.append('CONS:' + m.text) if m.type == 'error' else None)
    page.goto(URL + "#dev", wait_until="load")
    page.wait_for_timeout(400)
    page.evaluate("() => localStorage.clear()")

    # 1) 모든 아트 참조 확인
    miss = page.evaluate("""() => {
      const out = [];
      const chk = (kind, id, name) => { if (name && !SB.assetMap[name]) out.push(kind + ':' + id + ' -> ' + name); };
      Object.values(SB.WEAPONS).forEach(w => chk('weapon', w.id, w.icon));
      Object.values(SB.RELICS).forEach(r => chk('relic', r.id, r.icon));
      Object.values(SB.ENEMIES).forEach(e => chk('enemy', e.id, e.sprite));
      Object.values(SB.BOSSES).forEach(e => chk('boss', e.id, e.sprite));
      SB.SHIPS.forEach(s => chk('ship', s.id, s.sprite));
      SB.ACH.forEach(a => chk('ach', a.id, a.icon));
      SB.EVENTS.forEach(e => chk('event', e.id, e.art));
      SB.SECTORS.forEach(s => chk('sector', s.id, s.bg));
      SB.ROOMS.forEach(r => chk('room', r.id, r.icon));
      Object.values(SB.CREW_CLASSES).forEach(c => chk('crew', c.id, c.icon));
      return out;
    }""")
    print("MISSING ASSETS", len(miss), miss[:10])

    # 2) 저장/이어하기
    page.evaluate("() => { UI.meta.seenTutorial = true; UI.shipPick='gull'; UI.asc=3; __sb.startRun(false, 'reg-1', 'gull'); }")
    page.wait_for_timeout(200)
    before = page.evaluate("() => ({scrap: UI.run.scrap, hull: UI.run.hull, seed: UI.run.seed, asc: UI.run.asc, sector: UI.run.map.sector.id})")
    page.evaluate("() => { UI.run.scrap = 123; __sb.go('map'); }")
    page.wait_for_timeout(200)
    saved = page.evaluate("() => localStorage.getItem('skybreaker_run_v1') ? true : false")
    page.reload(wait_until="load")
    page.wait_for_timeout(500)
    cont = page.evaluate("""() => { const ok = (function(){ try { UI.meta = Object.assign(UI.meta, {}); } catch(e){} return true; })(); return ok; }""")
    page.click('[data-act="continue"]')
    page.wait_for_timeout(400)
    after = page.evaluate("() => UI.run ? ({scrap: UI.run.scrap, hull: UI.run.hull, seed: UI.run.seed, asc: UI.run.asc, sector: UI.run.map.sector.id, screen: UI.screen}) : {none:true}")
    print("SAVE", json.dumps({"before": before, "saved": saved, "after": after}, ensure_ascii=False))

    # 3) 오늘의 항해
    d = page.evaluate("""() => { const seed = 'daily-' + new Date().toISOString().slice(0,10);
      __sb.startRun('amberstone', 0, {daily:true});
      return {daily: UI.run.daily, mods: (UI.run.dailyMods||[]).map(m=>m.name), scrap: UI.run.scrap}; }""")
    print("DAILY", json.dumps(d, ensure_ascii=False))

    # 4) 자동 진행
    page.evaluate("""() => { __sb.startRun(false, 'auto-1', 'ironside'); UI.battle=null; __sb.beginBattle('e_patrol', {}); UI.auto = false; __sb.render(); }""")
    page.wait_for_timeout(200)
    page.evaluate("() => { document.querySelector('[data-act=auto]').click(); }")
    page.wait_for_timeout(5000)
    auto = page.evaluate("() => ({screen: UI.screen, tick: UI.battle ? UI.battle.tick : null, enemyHull: UI.battle ? UI.battle.enemy.hull : 'none'})")
    print("AUTO", json.dumps(auto, ensure_ascii=False))

    # 5) 보스 격노 무기 + 신규 적 등장 여부
    e = page.evaluate("""() => ({
      squallInS2: SB.SECTORS[1].enemies.includes('e_squall'),
      wardenInS3: SB.SECTORS[2].enemies.includes('e_warden'),
      poolS2: SB.weaponPool(SB.newRun('amberstone', 0), 2).map(w=>w.id).length,
      relicPool: SB.rollRelicChoices(SB.newRun('amberstone',0), 3).length,
      eventPool: SB.rollEvent ? 'n/a' : 'n/a'
    })""")
    print("POOLS", json.dumps(e, ensure_ascii=False))
    page.close(); b.close()
print("ERRORS", len(errs))
for x in errs[:10]:
    print(" ", x)
