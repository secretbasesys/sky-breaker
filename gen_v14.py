import subprocess, os
ROOT = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(ROOT, "assets_raw")
PIX = ("16-bit casual pixel art, crisp chunky pixels, thick dark brown outline, limited warm palette of "
       "brass gold, copper, aged wood and deep teal, SNES-era sprite style, no anti-aliasing, no text, "
       "no letters, no watermark, no drop shadow")
CH = ", isolated on pure flat chroma key green background (#00FF00), centered, full object visible"
EV = ("wide pixel art scene, 16-bit casual pixel indie illustration, crisp chunky pixels, thick shapes, "
      "warm brass gold copper wood and deep teal palette, soft dithered sky, no text, no letters, no watermark")
JOBS = [
 ("r_cannonball", "pixel icon of a small pile of three round iron cannonballs beside a powder scoop, " + PIX + CH),
 ("r_furnace", "pixel icon of a glowing copper furnace vent with orange coals and a brass grate, " + PIX + CH),
 ("r_horn", "pixel icon of a curved brass fog horn with a teal ribbon, " + PIX + CH),
 ("r_ram", "pixel icon of a heavy brass ship ram spike with rivets, front view, " + PIX + CH),
 ("r_teapot", "pixel icon of a small round copper teapot with a wooden handle and a wisp of steam, " + PIX + CH),
 ("r_hook", "pixel icon of a rusty brass salvage hook with a short rope, " + PIX + CH),
 ("r_patch", "pixel icon of a wooden hull patch plate with brass rivets and a small hammer, " + PIX + CH),
 ("r_jammer", "pixel icon of a brass signal jammer device with a small antenna and crackling teal sparks, " + PIX + CH),
 ("ev_post", "a floating sky post office barge hung with mailbags and brass pigeon cages, a postman waving from the deck, "
             "letters fluttering in the wind, warm afternoon clouds, " + EV),
 ("ev_clocktower", "a colossal brass clocktower standing on a floating island above the clouds, giant turning gears, "
                   "a pendulum swinging between clouds, " + EV),
]
for n, pr in JOBS:
    out = os.path.join(RAW, n + ".png")
    if os.path.exists(out) and os.path.getsize(out) > 20000:
        print("skip", n, flush=True); continue
    r = subprocess.run(["images", pr, "--out", out], capture_output=True, text=True)
    print(n, r.returncode, flush=True)
print("DONE")
