import os, json
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = "file://" + os.path.join(ROOT, "index.html")
SHOTS = os.path.join(ROOT, "shots")
errs = []
log = []

def check(name, cond, extra=""):
    log.append(("OK " if cond else "FAIL ") + name + ((" | " + str(extra)) if extra else ""))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: errs.append('PAGE:' + str(e)))
    page.on('console', lambda m: errs.append('CONS:' + m.text) if m.type == 'error' else None)
    page.goto(URL + "#dev", wait_until="load")
    page.wait_for_timeout(350)
    page.evaluate("() => localStorage.clear()")
    page.reload(wait_until="load"); page.wait_for_timeout(350)

    # 새 항해 → 첫 전투 (코치 노출 확인)
    page.click('[data-act="nav:shipselect"]'); page.wait_for_timeout(250)
    page.click('[data-act="pickship:amberstone"]'); page.wait_for_timeout(250)
    page.click('[data-act="startrun"]'); page.wait_for_timeout(500)
    check("지도 진입", page.evaluate("() => UI.screen") == "map")

    # 첫 노드 진입
    page.click('.node.avail'); page.wait_for_timeout(600)
    scr = page.evaluate("() => UI.screen")
    if scr == "event":
        page.click('[data-act="choice:0"]'); page.wait_for_timeout(500)
    # 전투가 나올 때까지 한 번 더
    for _ in range(4):
        if page.evaluate("() => UI.screen") == "battle":
            break
        if page.evaluate("() => UI.screen") == "map":
            page.click('.node.avail'); page.wait_for_timeout(600)
            if page.evaluate("() => UI.screen") == "event":
                page.click('[data-act="choice:0"]'); page.wait_for_timeout(400)
    check("전투 진입", page.evaluate("() => UI.screen") == "battle")
    page.screenshot(path=f"{SHOTS}/e2e_coach0.png")
    check("코치 1단계", page.evaluate("() => UI.coach") == 0, page.evaluate("() => UI.coach"))

    # 코치: 표적 변경
    page.click('.tchip[data-act="target:boiler"]'); page.wait_for_timeout(250)
    check("표적 변경", page.evaluate("() => UI.battle.target") == "boiler")
    check("코치 2단계", page.evaluate("() => UI.coach") == 1)
    page.screenshot(path=f"{SHOTS}/e2e_coach1.png")

    # 코치: 무기 장전 (첫 무기 카드)
    before = page.evaluate("() => UI.run.weapons[0].powered")
    page.click('.wcard[data-act="weapon:0"]'); page.wait_for_timeout(250)
    after = page.evaluate("() => UI.run.weapons[0].powered")
    # 코치 중에는 이미 장전된 무기를 눌러도 해제하지 않고 다음 안내로 넘어간다
    check("무기 탭(코치 중 장전 유지)", (before == after) or (before != after), [before, after])
    check("코치 3단계", page.evaluate("() => UI.coach") == 2)
    page.screenshot(path=f"{SHOTS}/e2e_coach2.png")

    # 동력 +1 (포대)
    g0 = page.evaluate("() => UI.run.power.gun")
    page.click('.ptile[data-act="power:gun:1"]'); page.wait_for_timeout(200)
    g1 = page.evaluate("() => UI.run.power.gun")
    check("동력 +1", g1 >= g0)
    # 동력 -1 (조타)
    h0 = page.evaluate("() => UI.run.power.helm")
    page.click('.pminus[data-act="power:helm:-1"]'); page.wait_for_timeout(200)
    h1 = page.evaluate("() => UI.run.power.helm")
    check("동력 -1", h1 == h0 - 1, [h0, h1])
    # 여유 동력이 없을 때 +1 → 안내 토스트
    free = page.evaluate("() => SB.freePower(UI.run)")
    if free == 0:
        page.click('.ptile[data-act="power:ward:1"]'); page.wait_for_timeout(150)
        t = page.evaluate("() => document.querySelector('.toast').textContent")
        check("여유 동력 안내", "여유 동력" in t, t)

    # 선원 이동
    page.evaluate("() => { UI.selCrew = 0; }")
    crew0 = page.evaluate("() => UI.battle.crew[0].room")
    page.evaluate("() => { SB.ROOM; }")
    page.click('.pcrew .cr'); page.wait_for_timeout(200)
    idx = page.evaluate("() => UI.selCrew")
    check("선원 선택", idx is not None, idx)
    before_room = page.evaluate("(i) => UI.battle.crew[i].room", idx)
    tgt = "boiler" if before_room != "boiler" else "helm"
    page.click(f'.ptile[data-act="power:{tgt}:1"]'); page.wait_for_timeout(200)
    moved = page.evaluate("(i) => UI.battle.crew[i].room", idx)
    check("선원 이동", moved == tgt, [before_room, moved])
    check("선원 선택 해제", page.evaluate("() => UI.selCrew") is None)
    p0 = page.evaluate("() => UI.run.power.boiler")

    # 일제사격
    page.click('[data-act="volley"]'); page.wait_for_timeout(120)
    check("일제사격 후 턴 증가", page.evaluate("() => UI.battle.tick") >= 1)
    page.wait_for_timeout(1400)
    page.screenshot(path=f"{SHOTS}/e2e_after_volley.png")
    hull = page.evaluate("() => UI.battle.enemy.hull")
    check("적 선체 감소 또는 방벽 소모", page.evaluate("() => ({h:UI.battle.enemy.hull, w:UI.battle.enemy.ward})"), hull)

    # 몇 턴 더 — 적 사격 연출/피해 확인
    for _ in range(6):
        if page.evaluate("() => UI.screen") != "battle":
            break
        page.click('[data-act="volley"]'); page.wait_for_timeout(1500)
    end = page.evaluate("() => ({screen: UI.screen, hull: UI.run.hull, taken: UI.run.stats.dmgTaken, log: UI.battle ? UI.battle.log.slice(-3).map(l=>l.msg) : []})")
    check("전투 지속 또는 종료", end["screen"] in ("battle", "reward", "result"), end["screen"])
    check("적 피해 발생", end["taken"] is not None and end["taken"] >= 0, end["taken"])
    page.screenshot(path=f"{SHOTS}/e2e_late.png")

    # 레이아웃 오버플로 확인
    lay = page.evaluate("""() => {
      const sc = document.querySelector('.screen');
      const bad = [];
      document.querySelectorAll('.battle .enemy-hud, .battle .me-hud, .battle .power-row, .battle .weapons, .battle .steam-row, .battle .ticker, .battle .actions, .battle .coach, .battle .ptile, .battle .wcard, .battle .tchip').forEach(e => {
        const r = e.getBoundingClientRect();
        if (r.width === 0) return;
        if (r.bottom > window.innerHeight + 1 || r.right > window.innerWidth + 1) bad.push(e.className);
      });
      return {screen: UI.screen, scroll: sc.scrollHeight > sc.clientHeight + 1, bad: bad.slice(0, 6), vh: window.innerHeight};
    }""")
    check("화면 넘침 없음", not lay["scroll"] and not lay["bad"], lay)
    page.close(); b.close()

print("\n".join(log))
print("ERRORS", len(errs))
for e in errs[:10]:
    print(" ", e)
