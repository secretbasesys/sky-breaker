import subprocess, os
ROOT = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(ROOT, "assets_raw")
PIX = ("16-bit casual pixel art, crisp chunky pixels, thick dark brown outline, limited warm palette of "
       "brass gold, copper, aged wood and deep teal, SNES-era sprite style, no anti-aliasing, no text, "
       "no letters, no watermark, no drop shadow")
CH = ", isolated on pure flat chroma key green background (#00FF00), centered, full object visible"
JOBS = [
 ("r_lens", "pixel icon of a brass magnifying lens with a glowing blue glass, " + PIX + CH),
 ("r_flame", "pixel icon of a small eternal flame in a brass cup, " + PIX + CH),
 ("r_skull", "pixel icon of a small brass ship figurehead shaped like a stylized skull, " + PIX + CH),
 ("r_wheel", "pixel icon of a small spare brass ship wheel, " + PIX + CH),
 ("r_scale", "pixel icon of a brass balance scale with two small pans, " + PIX + CH),
 ("r_key", "pixel icon of an ornate brass key with a gear-shaped bow, " + PIX + CH),
 ("r_book", "pixel icon of a small leather ship logbook with brass clasp, " + PIX + CH),
 ("r_star", "pixel icon of a brass six-pointed navigation star with a blue gem center, " + PIX + CH),
 ("d_scout", "pixel icon of a small brass scout drone with a single propeller and a glowing blue eye lens, " + PIX + CH),
 ("d_bomber", "pixel icon of a small round brass bomb drone with two rotors and a red glowing light, " + PIX + CH),
 ("d_ward", "pixel icon of a small brass guardian drone projecting a translucent cyan shield bubble, " + PIX + CH),
]
for n, pr in JOBS:
    out = os.path.join(RAW, n + ".png")
    if os.path.exists(out) and os.path.getsize(out) > 20000:
        print("skip", n, flush=True); continue
    r = subprocess.run(["images", pr, "--out", out], capture_output=True, text=True)
    print(n, r.returncode, flush=True)
print("DONE")
