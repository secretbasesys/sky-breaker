import subprocess, os
ROOT = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(ROOT, "assets_raw")
EV = ("wide pixel art scene, 16-bit casual pixel indie illustration, crisp chunky pixels, thick shapes, "
      "warm brass gold copper wood and deep teal palette, soft dithered sky, no text, no letters, no watermark")
JOBS = [
 ("ev_caravan", "a wandering trade caravan of floating wooden wagons tied to a small airship, lanterns and crates, warm sunset, " + EV),
 ("ev_prison", "a grim floating prison barge with iron cages hanging beneath it, searchlight beams through fog, " + EV),
 ("ev_ruins", "ancient overgrown ruins on a floating island with a glowing cyan ether portal arch, " + EV),
 ("ev_kraken", "colossal sky kraken tentacles rising from the clouds around a small airship, " + EV),
 ("ev_festival", "a lantern festival on a floating island at night, paper lanterns and airships circling, " + EV),
 ("ev_smuggler", "a dark smuggling airship hold full of crates, a shadowy figure with a lantern, " + EV),
]
for n, pr in JOBS:
    out = os.path.join(RAW, n + ".png")
    if os.path.exists(out) and os.path.getsize(out) > 20000:
        print("skip", n, flush=True); continue
    r = subprocess.run(["images", pr, "--out", out], capture_output=True, text=True)
    print(n, r.returncode, flush=True)
print("DONE")
