import os, sys, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/work/sky-breaker/index.html"
TAG = sys.argv[2] if len(sys.argv) > 2 else "sky"
SHOTS = os.path.join(ROOT, "shots")
SIZES = [(360, 640, "360"), (390, 844, "390"), (1280, 800, "1280")]
errs = []

def boot(page):
    page.goto(URL + "#dev", wait_until="load")
    page.wait_for_timeout(400)
    page.evaluate("""() => {
      localStorage.clear();
      UI.meta.ach = []; UI.meta.unlocked = ['amberstone','gull','ironside','swan'];
      UI.meta.settings.auto = false; UI.meta.settings.music = false; UI.meta.settings.sound = false;
      UI.meta.seenTutorial = true;
    }""")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    for w, h, tag in SIZES:
        page = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
        page.on('pageerror', lambda e, t=tag: errs.append(t + ' PAGE:' + str(e)))
        page.on('console', lambda m, t=tag: errs.append(t + ' CONS:' + m.text) if m.type == 'error' else None)
        boot(page)
        page.evaluate("() => { __sb.startRun('amberstone', 0); }")
        page.wait_for_timeout(250)
        # 1구역 전투
        page.evaluate("""() => { UI.run.hull = UI.run.hullMax; __sb.beginBattle('e_patrol', {}); }""")
        page.wait_for_timeout(700)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_s1.png")
        # 2구역 전투
        page.evaluate("""() => { UI.run.map.sector = SB.SECTORS ? SB.SECTORS[1] : UI.run.map.sector; }""")
        page.evaluate("""() => {
          const s = UI.run.map.sector; if (s.id === 1) { s.id = 2; s.name = '천둥 협곡'; s.bg = 'bg_s2'; }
          UI.run.hull = UI.run.hullMax; __sb.beginBattle('e_stormship', {});
        }""")
        page.wait_for_timeout(700)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_s2.png")
        # 3구역 전투
        page.evaluate("""() => {
          const s = UI.run.map.sector; s.id = 3; s.name = '황동 심연'; s.bg = 'bg_s3';
          UI.run.hull = UI.run.hullMax; __sb.beginBattle('e_dread', {});
        }""")
        page.wait_for_timeout(700)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_s3.png")
        # 전투 토스트
        page.evaluate("() => { __sb.toast('포대가 파손되었습니다 — 선원을 포대로 보내 수리하세요', 4000); }")
        page.wait_for_timeout(150)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_battle_toast.png")
        box = page.evaluate("""() => { const t=document.getElementById('toast').getBoundingClientRect();
            const e=document.querySelector('.enemy-panel').getBoundingClientRect();
            const l=document.querySelector('.lane').getBoundingClientRect();
            return {toast:[Math.round(t.top),Math.round(t.bottom)], enemy:[Math.round(e.top),Math.round(e.bottom)], lane:[Math.round(l.top),Math.round(l.bottom)], screen:UI.screen}; }""")
        print(tag, 'toast', json.dumps(box))
        # 지도 토스트
        page.evaluate("() => { UI.battle=null; __sb.go('map'); }")
        page.wait_for_timeout(300)
        page.evaluate("() => { __sb.toast('출항! 항로를 고르세요', 4000); }")
        page.wait_for_timeout(150)
        page.screenshot(path=f"{SHOTS}/{TAG}_{tag}_map_toast.png")
        box = page.evaluate("""() => { const t=document.getElementById('toast').getBoundingClientRect();
            const s=document.querySelector('.status-bar').getBoundingClientRect();
            return {toast:[Math.round(t.top),Math.round(t.bottom)], status:[Math.round(s.top),Math.round(s.bottom)], overlap: t.top < s.bottom}; }""")
        print(tag, 'map toast', json.dumps(box))
        page.close()
    b.close()
print("ERRORS:", len(errs))
for e in errs[:20]:
    print(" ", e)
