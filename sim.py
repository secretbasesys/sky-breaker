import os, sys, json, collections
os.environ['LD_LIBRARY_PATH'] = '/workspace/.cache/sysroot/usr/lib/x86_64-linux-gnu:/workspace/.cache/sysroot/lib/x86_64-linux-gnu'
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
URL = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/downloads/sky-breaker.html"
N = int(sys.argv[2]) if len(sys.argv) > 2 else 30
ASC = int(sys.argv[3]) if len(sys.argv) > 3 else 0
SHIPS = (sys.argv[4] if len(sys.argv) > 4 else "amberstone,gull,ironside,swan").split(",")
VERBOSE = os.environ.get("SIM_VERBOSE") == "1"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.cache/chrome/chrome-linux64/chrome', args=['--no-sandbox', '--mute-audio'])
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.goto(URL, wait_until='load')
    page.add_script_tag(path=os.path.join(ROOT, 'sim_bot.js'))
    seeds = ["sim-%d" % i for i in range(N)]
    res = page.evaluate("([s, sh, asc]) => window.__sim(s, sh, asc)", [seeds, SHIPS, ASC])
    b.close()

if any('error' in r for r in res):
    for r in res:
        if 'error' in r: print("ERR", r)
    sys.exit(1)

wins = [r for r in res if r['won']]
print("ASC", ASC, "runs", len(res), "wins", len(wins), "winrate %.1f%%" % (100.0 * len(wins) / len(res)))
by_sector = collections.Counter()
by_enemy = collections.Counter()
for r in res:
    if not r['won']:
        by_sector[r['sector']] += 1
        lb = r.get('lastBattle') or {}
        by_enemy[(r['sector'], lb.get('name'), lb.get('type'))] += 1
print("deaths by sector:", dict(sorted(by_sector.items())))
print("deaths by enemy:")
for k, v in by_enemy.most_common():
    print("   ", k, v)
boss = collections.defaultdict(lambda: [0, 0])
for r in res:
    for f in (r.get('fights') or []):
        if f['type'] == 'boss':
            k = (f['sector'], f['name'])
            boss[k][1] += 1
            if f['phase'] == 'won': boss[k][0] += 1
print("boss fight win rate:", {("%d구역" % k[0], k[1]): "%d/%d" % (v[0], v[1]) for k, v in boss.items()})
by_ship = collections.defaultdict(lambda: [0, 0])
for r in res:
    by_ship[r['ship']][1] += 1
    if r['won']: by_ship[r['ship']][0] += 1
print("by ship:", {k: "%d/%d" % (v[0], v[1]) for k, v in by_ship.items()})
# sector 2 생존/사망
s2 = [r for r in res if r['sector'] == 2 and not r['won']]
print("sector2 deaths:", len(s2), "/", len(res))
if VERBOSE:
    for r in res:
        print(json.dumps({k: r[k] for k in ('won', 'sector', 'ship', 'hull', 'seed') if k in r}, ensure_ascii=False), (r.get('lastBattle') or {}).get('name'))
