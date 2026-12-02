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
    page.evaluate("""() => { localStorage.clear(); UI.meta.seenTutorial = true; UI.meta.settings.sound=false; UI.meta.settings.music=false; }""")
    page.evaluate("() => { __sb.startRun('amberstone', 0); }")
    page.wait_for_timeout(200)

    r = page.evaluate("""() => {
      const out = {};
      // 신규 무기 4종 정의 확인
      out.weapons = ['w_ionizer','w_scatter','w_cinder','w_grapple'].map(id => ({id, ok: !!SB.WEAPONS[id], icon: SB.WEAPONS[id] && SB.WEAPONS[id].icon, tags: SB.WEAPONS[id] && SB.WEAPONS[id].tags, asset: !!(SB.assetMap[SB.WEAPONS[id].icon])}));
      out.relics = ['r_buoy','r_thermo','r_lodestone','r_pennant'].map(id => ({id, ok: !!SB.RELICS[id], asset: !!(SB.assetMap[SB.RELICS[id].icon])}));
      out.enemies = ['e_squall','e_warden'].map(id => ({id, ok: !!SB.ENEMIES[id], asset: !!(SB.assetMap[SB.ENEMIES[id].sprite])}));
      out.events = ['sky_kraken','sky_forge','sky_beacon'].map(id => { const e = SB.EVENTS.find(x=>x.id===id); return {id, ok: !!e, art: e && e.art, asset: !!(e && SB.assetMap[e.art])}; });
      out.counts = {weapons: Object.keys(SB.WEAPONS).length, relics: Object.keys(SB.RELICS).length, events: SB.EVENTS.length, enemies: Object.keys(SB.ENEMIES).length, ach: SB.ACH.length};
      return out;
    }""")
    print(json.dumps(r, ensure_ascii=False, indent=1))

    # 이온: 적 포대 봉인 확인
    t = page.evaluate("""() => {
      const run = UI.run;
      run.weapons = [{id:'w_ionizer', powered:true}];
      run.power.gun = 4;
      __sb.beginBattle('e_patrol', {});
      const b = UI.battle;
      b.target = 'gun';
      b.weapons[0].charge = 3;
      const before = {gunCells: b.enemy.cells.gun, powered: SB.enemyWeaponPowered(b, b.enemy.weapons[0])};
      SB.resolveTick(b);
      const after = {ion: JSON.parse(JSON.stringify(b.enemy.ion)), powered: SB.enemyWeaponPowered(b, b.enemy.weapons[0]), gunCells: b.enemy.cells.gun};
      SB.resolveTick(b);
      const after2 = {ion: JSON.parse(JSON.stringify(b.enemy.ion))};
      return {before, after, after2};
    }""")
    print('ION', json.dumps(t, ensure_ascii=False))

    # 산탄 + 인양
    t = page.evaluate("""() => {
      __sb.beginBattle('e_ram', {});
      const b = UI.battle, run = UI.run;
      run.weapons = [{id:'w_scatter',powered:true},{id:'w_grapple',powered:true}];
      run.power.gun = 4;
      b.weapons = [{i:0,id:'w_scatter',charge:2},{i:1,id:'w_grapple',charge:2}];
      b.target = 'gun';
      const cellsBefore = JSON.parse(JSON.stringify(b.enemy.cells));
      const scrapBefore = run.scrap;
      SB.resolveTick(b);
      return {cellsBefore, cellsAfter: b.enemy.cells, scrapBefore, scrapAfter: run.scrap, loot: run.stats.loot, log: b.log.slice(-8).map(l=>l.msg)};
    }""")
    print('SPREAD/LOOT', json.dumps(t, ensure_ascii=False))

    # 유물 효과
    t = page.evaluate("""() => {
      const run = UI.run;
      run.relics = ['r_buoy','r_thermo','r_lodestone','r_pennant'];
      __sb.beginBattle('e_patrol', {});
      const b = UI.battle;
      const r1 = {gunCells: b.enemy.cells.gun, gunMax: b.enemy.maxCells.gun, steam: b.steam, ward: b.ward};
      b.enemy.fire = {boiler:{i:2}};
      const hull0 = b.enemy.hull;
      SB.resolveTick(b);
      const r2 = {hullDrop: hull0 - b.enemy.hull};
      const dCharge = SB.chargeTicks(run, 'd_scout');
      return {start: r1, fire: r2, droneCharge: dCharge};
    }""")
    print('RELICS', json.dumps(t, ensure_ascii=False))

    # 보스 격노 신무기
    t = page.evaluate("""() => {
      __sb.beginBattle('b_tempest', {});
      const b = UI.battle;
      b.enemy.hull = Math.floor(b.enemy.hullMax * 0.4);
      SB.resolveTick(b);
      return {enraged: b.enemy.enraged, weapons: b.enemy.weapons.map(w=>w.name), log: b.log.slice(-3).map(l=>l.msg)};
    }""")
    print('ENRAGE', json.dumps(t, ensure_ascii=False))

    # 사건 선택지 적용
    t = page.evaluate("""() => {
      const run = UI.run;
      run.scrap = 200; const s0 = run.scrap;
      UI.event = SB.EVENTS.find(e=>e.id==='sky_forge'); UI.eventNode = {id:'x'}; __sb.go('event');
      document.querySelector('[data-act="choice:1"]').click();
      return {scrapBefore: s0, scrapAfter: run.scrap, wardCap: run.caps.ward, screen: UI.screen};
    }""")
    print('EVENT', json.dumps(t, ensure_ascii=False))
    page.screenshot(path='/workspace/work/sky-breaker/shots/new_content_390.png')
    page.close(); b.close()
print('ERRORS', len(errs))
for e in errs[:10]:
    print(' ', e)
