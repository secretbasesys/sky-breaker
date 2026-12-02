import os, sys, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/downloads/sky-breaker.html"
SHOTS = os.path.join(ROOT, "shots")
os.makedirs(SHOTS, exist_ok=True)
SIZES = [(360, 640, "360"), (390, 844, "390"), (1280, 800, "1280")]
TAG = sys.argv[2] if len(sys.argv) > 2 else "v14"

errs = []
report = {}

def boot(page):
    page.goto(URL + "#dev", wait_until="load")
    page.wait_for_timeout(450)
    page.evaluate("""() => {
      localStorage.clear();
      UI.meta.ach = []; UI.meta.unlocked = ['amberstone','gull','ironside','swan'];
      UI.meta.settings.auto = false; UI.meta.settings.music = false; UI.meta.seenTutorial = true;
    }""")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    for w, h, tag in SIZES:
        page = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
        page.on('pageerror', lambda e, t=tag: errs.append(t + ' PAGE:' + str(e)))
        page.on('console', lambda m, t=tag: errs.append(t + ' CONS:' + m.text) if m.type == 'error' else None)
        boot(page)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_title.png")

        page.click('[data-act="nav:shipselect"]')
        page.wait_for_timeout(220)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_ships.png")

        page.click('[data-act="startrun"]')
        page.wait_for_timeout(320)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_map.png")

        # 지도 노드 겹침 검사
        ov = page.evaluate("""() => {
          const ns=[...document.querySelectorAll('.node')].map(n=>{const r=n.getBoundingClientRect();return {a:n.dataset.act,x:r.x,y:r.y,w:r.width,h:r.height,pos:getComputedStyle(n).position}});
          const out=[]; for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++){const a=ns[i],c=ns[j];
            const ix=Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x), iy=Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y);
            if(ix>1&&iy>1) out.push([a.a,c.a,Math.round(ix),Math.round(iy)]);}
          return out; }""")
        report[tag + "_map_overlap"] = ov

        node = page.query_selector(".node.avail")
        if node:
            node.click()
            page.wait_for_timeout(650)
            page.evaluate("""() => { const m=document.querySelector('.modal-wrap:not([hidden]) [data-act="modal:0"]'); if(m) m.click(); }""")
            page.wait_for_timeout(250)
            # 드론 장착 후 전투 화면
            page.evaluate("""() => {
              if (!UI.battle) return;
              const id='d_scout';
              if (!UI.run.weapons.some(w=>w.id===id)) {
                UI.run.weapons.push({id,powered:true});
                UI.battle.weapons.push({i:UI.run.weapons.length-1,id,charge:1});
              }
              __sb.render();
            }""")
            page.wait_for_timeout(200)
            page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_battle_drone.png")
            for i in range(3):
                btn = page.query_selector('[data-act="volley"]')
                if btn:
                    btn.click()
                    page.wait_for_timeout(480)
            page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_battle3.png")

        # 보스 인트로
        page.evaluate("""() => { UI.run.hull = Math.min(UI.run.hullMax, 30); __sb.beginBattle('b_corsairking', {}); }""")
        page.wait_for_timeout(500)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_bossintro.png")
        page.wait_for_timeout(2200)

        # 사건
        page.evaluate("""() => { const ev=SB.EVENTS.find(e=>e.id==='sky_post'); UI.event=ev; UI.eventNode={id:'x'}; __sb.go('event'); }""")
        page.wait_for_timeout(200)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_event.png")

        # 상점
        page.evaluate("""() => { const ids=SB.rollWeaponChoices(UI.run,3).map(w=>w.id); UI.shopNode={shop:{weapons:ids,relic:'r_cannonball',sold:{}}}; UI.screen='shop'; __sb.render(); }""")
        page.wait_for_timeout(200)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_shop.png")

        # 정비소 (함선 개조 포함)
        page.evaluate("""() => { UI.run.scrap=200; UI.repairNode={}; UI.screen='repair'; __sb.render(); }""")
        page.wait_for_timeout(200)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_repair.png")

        # 도감 (유물 탭)
        page.evaluate("""() => { UI.codexTab='relic'; UI.screen='codex'; __sb.render(); }""")
        page.wait_for_timeout(200)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_codex.png")

        # 오버플로 / 액션바 위치
        ov2 = page.evaluate("() => ({sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight})")
        report[tag + "_overflow"] = ov2
        page.close()

    # 실제 클릭 E2E (390)
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: errs.append('E2E PAGE:' + str(e)))
    page.on('console', lambda m: errs.append('E2E CONS:' + m.text) if m.type == 'error' else None)
    boot(page)
    page.click('[data-act="nav:shipselect"]')
    page.wait_for_timeout(200)
    page.click('[data-act="pickship:gull"]')
    page.wait_for_timeout(120)
    page.click('[data-act="startrun"]')
    page.wait_for_timeout(300)
    steps = []
    node = page.query_selector(".node.avail")
    node.click()
    page.wait_for_timeout(600)
    steps.append(("battle-screen", page.evaluate("() => UI.screen")))
    page.evaluate("""() => { const m=document.querySelector('.modal-wrap:not([hidden]) [data-act="modal:0"]'); if(m) m.click(); }""")
    page.wait_for_timeout(200)
    h0 = page.evaluate("() => UI.battle ? UI.battle.hull : null")
    e0 = page.evaluate("() => UI.battle ? UI.battle.enemy.hull : null")
    for i in range(4):
        page.click('[data-act="volley"]')
        page.wait_for_timeout(420)
    h1 = page.evaluate("() => UI.battle ? UI.battle.hull : 'ended'")
    e1 = page.evaluate("() => UI.battle ? UI.battle.enemy.hull : 'ended'")
    steps.append(("hull", h0, h1))
    steps.append(("enemy", e0, e1))
    # 동력 + 실제 클릭
    page.evaluate("""() => { const b=document.querySelector('[data-act="room:gun"]'); if(b) b.click(); }""")
    page.wait_for_timeout(150)
    pw = page.evaluate("() => UI.run.power.gun")
    page.evaluate("""() => { const b=document.querySelector('[data-act="power:gun:1"]'); if(b && !b.disabled) b.click(); }""")
    page.wait_for_timeout(150)
    steps.append(("power gun", pw, page.evaluate("() => UI.run.power.gun")))
    # 적 구획 표적
    page.evaluate("""() => { const b=document.querySelector('[data-act="target:helm"]'); if(b) b.click(); }""")
    steps.append(("target", page.evaluate("() => UI.battle ? UI.battle.target : null")))
    # 토스트가 하단 액션을 가리지 않는지 (전투가 끝났으면 전투를 다시 연다)
    page.evaluate("""() => {
      if (UI.run) { UI.run.hull = UI.run.hullMax; }
      UI.battle = null;
      __sb.beginBattle('e_patrol', {});
      UI.battle._warnGunShown = true;
      __sb.toast('테스트 토스트', 3000);
    }""")
    page.wait_for_timeout(300)
    tpos = page.evaluate("""() => { const t=document.getElementById('toast').getBoundingClientRect(); const a=document.querySelector('.actions'); if(!a) return {screen:UI.screen, toast:[Math.round(t.top),Math.round(t.bottom)], actions:null, overlap:null}; const ar=a.getBoundingClientRect(); return {screen:UI.screen, toast:[Math.round(t.top),Math.round(t.bottom)], actions:[Math.round(ar.top),Math.round(ar.bottom)], overlap: t.bottom > ar.top && t.top < ar.bottom}; }""")
    steps.append(("toast_vs_actions", tpos))
    page.screenshot(path=f"{SHOTS}/{TAG}_e2e_toast.png")
    report["e2e"] = steps
    page.close()
    b.close()

print(json.dumps(report, ensure_ascii=False, indent=1))
print("ERRORS:", len(errs))
for e in errs[:30]:
    print(" ", e)
