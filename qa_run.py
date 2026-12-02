import os, sys, json, random
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "file:///workspace/downloads/sky-breaker.html"


def play(page, ship="amberstone", asc=0):
    page.evaluate("""() => {
      localStorage.clear();
      UI.meta.ach=[]; UI.meta.unlocked=['amberstone','gull','ironside','swan'];
      UI.meta.settings.auto=false;
    }""")
    page.evaluate(f"() => {{ UI.shipPick='{ship}'; UI.asc={asc}; }}")
    page.evaluate("""() => { const b=document.querySelector('[data-act="nav:shipselect"]')||document.querySelector('[data-act="again"]'); if(b) b.click(); else if(UI.screen!=='shipselect') location.reload(); }""")
    page.wait_for_timeout(80)
    page.wait_for_timeout(60)
    print("   prescreen", page.evaluate("() => UI.screen"))
    page.evaluate("() => { const b=document.querySelector('[data-act=\"startrun\"]'); if(b) b.click(); else console.log('NO START', UI.screen); }")
    page.wait_for_timeout(120)
    battles = []
    cur = None
    guard = 0
    while guard < 600:
        guard += 1
        page.evaluate("() => { const m=document.querySelector('.modal-wrap:not([hidden]) [data-act=\"modal:0\"]'); if(m) m.click(); }")
        st = page.evaluate("() => ({screen:UI.screen, phase:UI.battle?UI.battle.phase:null, tick:UI.battle?UI.battle.tick:0, enemy:UI.battle?UI.battle.enemy.name:null, eh:UI.battle?UI.battle.enemy.hull:0, hull:UI.battle?UI.battle.hull:0})")
        s = st["screen"]
        if s == "map":
            if cur: battles.append(cur); cur = None
            n = page.evaluate("""() => { const ns=[...document.querySelectorAll('.node.avail')]; if(!ns.length) return null;
                ns[0].click(); return true; }""")
            if not n:
                # 구역 전환 대기
                page.wait_for_timeout(60)
            page.wait_for_timeout(40)
        elif s == "battle":
            if cur is None:
                cur = {"enemy": st["enemy"], "ticks": 0, "start": st["hull"]}
                page.evaluate("""() => {
                  const need = UI.run.weapons.reduce((s,w)=>s+SB.WEAPONS[w.id].power,0);
                  const give=()=>{ while(SB.freePower(UI.run)>0 && SB.gunPool(UI.run)<SB.effCap(UI.run,'gun') && UI.run.power.gun<need) SB.allocate(UI.run,'gun',1); };
                  for (const sys of ['boiler','workshop','helm']) { let g=0; while(gunNeed(need) && UI.run.power[sys]>0 && g++<6) SB.allocate(UI.run,sys,-1); }
                  function gunNeed(n){ return UI.run.power.gun < n; }
                  give(); SB.autoPowerWeapons(UI.run); UI.run.weapons.forEach(w=>{ if(!w.powered){} });
                }""")
            if st["phase"] == "plan":
                page.evaluate("() => { const v=document.querySelector('[data-act=\"volley\"]'); if(v) v.click(); }")
                page.wait_for_timeout(35)
                cur["ticks"] = max(cur["ticks"], st["tick"])
            else:
                page.wait_for_timeout(80)
        elif s == "reward":
            page.evaluate("""() => {
              const full = UI.run.weapons.length >= UI.run.slots;
              const b = document.querySelector('[data-act^="pickrelic"]') || (full ? null : document.querySelector('[data-act^="pickweapon"]')) || document.querySelector('[data-act="skipreward"]');
              if (b) b.click();
            }""")
            page.wait_for_timeout(60)
            page.evaluate("""() => { const m=document.querySelector('.modal-wrap:not([hidden]) [data-act="modal:0"]'); if(m) m.click(); }""")
        elif s == "event":
            page.evaluate("""() => { const cs=[...document.querySelectorAll('.choice:not(.locked)')]; if(cs.length) cs[Math.floor(Math.random()*cs.length)].click(); }""")
            page.wait_for_timeout(70)
        elif s in ("shop", "repair"):
            page.evaluate("""() => {
              const buy=(sel)=>{const b=document.querySelector(sel); if(b && !b.disabled){b.click(); return true;} return false;};
              let guard=0;
              while(guard++<20 && UI.run.hull < UI.run.hullMax && UI.run.scrap >= 30) { if(!buy('[data-act="rep:hull"]') && !buy('[data-act="buyheal"]')) break; }
              guard=0;
              while(guard++<10 && buy('[data-act="rep:fix"]')) {}
              if(UI.run.scrap > 90) { buy('[data-act="rep:cap:gun"]'); buy('[data-act="rep:reactor"]'); }
              const b=document.querySelector('[data-act="leaveshop"]')||document.querySelector('[data-act="leaverepair"]'); if(b) b.click();
            }""")
            page.wait_for_timeout(80)
        elif s == "result":
            break
        else:
            page.wait_for_timeout(80)
    if cur: battles.append(cur)
    res = page.evaluate("() => ({won:UI.result?UI.result.won:null, sector:UI.run?UI.run.sectorIndex:0, hull:UI.run?UI.run.hull:0, stats:UI.run?UI.run.stats:null})")
    return battles, res


errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: errs.append('PAGE:' + str(e)))
    page.on('console', lambda m: errs.append('CONS:' + m.text) if m.type == 'error' else None)
    page.goto(URL, wait_until='load')
    page.wait_for_timeout(500)
    for ship, asc in [("amberstone", 0), ("gull", 1), ("ironside", 3), ("swan", 0)]:
        battles, res = play(page, ship, asc)
        print("==", ship, "asc", asc, "->", "WON" if res["won"] else "lost", "sector", res["sector"] + 1, "hull", res["hull"])
        print("   battles", [(x["enemy"], x["ticks"]) for x in battles])
        if res["stats"]:
            print("   stats", {k: res["stats"][k] for k in ("kills", "ticks", "dmgDealt", "dmgTaken", "blocked", "dodges")})
    b.close()
print("ERRORS", len(errs))
for e in errs[:20]: print(" ", e)
