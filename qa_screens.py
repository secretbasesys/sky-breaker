import os, sys
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "file:///workspace/downloads/sky-breaker.html#dev"
SHOTS = os.path.join(ROOT, "shots")
os.makedirs(SHOTS, exist_ok=True)
TAG = sys.argv[1] if len(sys.argv) > 1 else "390"
W, H = {"360": (360, 640), "390": (390, 844), "1280": (1280, 800)}[TAG]

errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    page = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
    page.on('pageerror', lambda e: errs.append('PAGE:' + str(e)))
    page.on('console', lambda m: errs.append('CONS:' + m.text) if m.type == 'error' else None)
    page.goto(URL, wait_until='load')
    page.wait_for_timeout(500)

    def shot(name):
        page.wait_for_timeout(260)
        page.screenshot(path=f"{SHOTS}/s_{TAG}_{name}.png")

    shot("title")
    page.click('[data-act="nav:shipselect"]'); shot("ships")
    page.click('[data-act="startrun"]'); shot("map")

    # 전투: 첫 노드
    page.evaluate("() => document.querySelector('.node.avail').click()")
    page.wait_for_timeout(500)
    page.evaluate("() => { const m=document.querySelector('.modal-wrap:not([hidden]) [data-act=\"modal:0\"]'); if(m) m.click(); }")
    page.wait_for_timeout(200)
    shot("battle")
    for i in range(3):
        page.evaluate("() => { const v=document.querySelector('[data-act=\"volley\"]'); if(v) v.click(); }")
        page.wait_for_timeout(500)
    shot("battle3")

    # 사건
    page.evaluate("() => { __sb.UI.event = __sb.SB.EVENTS[0]; __sb.UI.eventNode = __sb.UI.run.node; __sb.go('event'); }")
    shot("event")

    # 상점
    page.evaluate("() => { const n = __sb.UI.run.map.cols[2][0]; n.shop=null; __sb.enterShop(n); }")
    shot("shop")

    # 정비소
    page.evaluate("() => { __sb.enterRepair(__sb.UI.run.node); }")
    shot("repair")

    # 보상
    page.evaluate("""() => {
      __sb.UI.reward = {scrap: 24, weapons: __sb.SB.rollWeaponChoices(__sb.UI.run, 3), relics: null, isBoss: false, title: "전투 승리"};
      __sb.go('reward');
    }""")
    shot("reward")

    # 유물 보상
    page.evaluate("""() => {
      __sb.UI.reward = {scrap: 55, weapons: [], relics: __sb.SB.rollRelicChoices(__sb.UI.run, 3), isBoss: true, title: "보스 격침"};
      __sb.go('reward');
    }""")
    shot("relic")

    # 결과
    page.evaluate("""() => {
      __sb.UI.run.stats.kills = 12; __sb.UI.run.stats.bosses = 2; __sb.UI.run.stats.dmgDealt = 420;
      __sb.UI.result = {won: true, ach: ["first_blood", "win_1"]};
      __sb.go('result');
    }""")
    shot("result")

    page.evaluate("() => __sb.go('codex')"); shot("codex")
    page.evaluate("() => __sb.go('ach')"); shot("ach")
    page.evaluate("() => __sb.go('settings')"); shot("settings")

    # 오버플로
    for name in ["title", "battle3", "shop"]:
        ov = page.evaluate("() => ({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, sh:document.documentElement.scrollHeight, ch:document.documentElement.clientHeight})")
        print(TAG, name, ov)
        break
    b.close()
print("ERRORS", len(errs))
for e in errs[:20]: print(" ", e)
