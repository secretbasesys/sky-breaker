"""원화 -> 픽셀 아트(다운샘플 + 팔레트 양자화 + NEAREST 업스케일) -> WebP."""
import os, sys
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "assets_raw")
DST = os.path.join(ROOT, "assets")
os.makedirs(DST, exist_ok=True)


def chroma(path):
    img = Image.open(path).convert("RGB")
    a = np.array(img).astype(np.int16)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    mask = (g > 110) & (g - r > 40) & (g - b > 40)
    alpha = np.where(mask, 0, 255).astype(np.uint8)
    alpha = cv2.erode(alpha, np.ones((3, 3), np.uint8), iterations=1)
    rgba = np.dstack([np.array(img), alpha])
    ys, xs = np.where(alpha > 30)
    if len(xs) == 0:
        raise SystemExit("empty cutout " + path)
    pad = 4
    x0, x1 = max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + 1 + pad)
    return rgba[y0:y1, x0:x1]


def fit(rgba, w, h, pad=1.0):
    sh, sw = rgba.shape[:2]
    s = min(w * pad / sw, h * pad / sh)
    nw, nh = max(1, int(sw * s)), max(1, int(sh * s))
    im = Image.fromarray(rgba, "RGBA").resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    canvas.paste(im, ((w - nw) // 2, (h - nh) // 2), im)
    return canvas


def pixelize(im, colors=48):
    arr = np.array(im)
    rgb = Image.fromarray(arr[:, :, :3], "RGB")
    q = rgb.quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    out = np.array(q)
    alpha = np.where(arr[:, :, 3] > 110, 255, 0).astype(np.uint8)
    alpha = cv2.erode(alpha, np.ones((2, 2), np.uint8), iterations=1)
    return Image.fromarray(np.dstack([out, alpha]), "RGBA")


def save_sprite(name, w, h, mult=3, colors=52, pad=0.98):
    rgba = chroma(os.path.join(SRC, name + ".png"))
    sq = fit(rgba, w, h, pad=pad)
    px = pixelize(sq, colors=colors)
    big = px.resize((w * mult, h * mult), Image.NEAREST)
    p = os.path.join(DST, name + ".webp")
    big.save(p, "WEBP", quality=88, method=6, lossless=True)
    return os.path.getsize(p)


def save_scene(name, w=1280, h=720, q=76):
    img = Image.open(os.path.join(SRC, name + ".png")).convert("RGB")
    iw, ih = img.size
    t = w / h
    if iw / ih > t:
        nw = int(ih * t)
        img = img.crop(((iw - nw) // 2, 0, (iw - nw) // 2 + nw, ih))
    else:
        nh = int(iw / t)
        img = img.crop((0, (ih - nh) // 2, iw, (ih - nh) // 2 + nh))
    # 가로 해상도를 살짝 낮춰 픽셀감 유지
    small = img.resize((w // 2, h // 2), Image.LANCZOS)
    qimg = small.quantize(colors=110, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    up = qimg.resize((w, h), Image.NEAREST)
    p = os.path.join(DST, name + ".webp")
    up.save(p, "WEBP", quality=q, method=6)
    return os.path.getsize(p)


SHIPS = ["ship_amberstone", "ship_gull", "ship_ironside", "ship_swan"]
CREW = ["c_engineer", "c_gunner", "c_helm", "c_medic", "c_marine", "c_lookout"]
ENEMIES = ["e_patrol", "e_skiff", "e_kite", "e_gull", "e_jelly", "e_ram", "e_stormship",
           "e_whale", "e_manta", "e_wasp", "e_automaton", "e_dread", "e_zeppelin", "e_corsair",
           "e_squall", "e_warden"]
BOSSES = ["b_corsairking", "b_tempest", "b_leviathan", "b_stormlord"]
ICONS = ["s_helm", "s_ward", "s_gun", "s_boiler", "s_workshop", "s_hull",
         "w_mortar", "w_cannon", "w_beam", "w_flame", "w_torpedo", "w_chain", "w_harpoon",
         "w_bolt", "w_swivel", "w_bomb",
         "r_compass", "r_gear", "r_crystal", "r_bell", "r_lantern", "r_anchor", "r_feather",
         "r_hourglass", "r_bottle", "r_mask", "r_coin", "r_wing", "r_spyglass", "r_heart",
         "r_hammer", "r_rope",
         "n_battle", "n_elite", "n_event", "n_shop", "n_repair", "n_boss", "ui_emblem",
         "r_lens", "r_flame", "r_skull", "r_wheel", "r_scale", "r_key", "r_book", "r_star",
         "r_cannonball", "r_furnace", "r_horn", "r_ram", "r_teapot", "r_hook", "r_patch", "r_jammer",
         "d_scout", "d_bomber", "d_ward", "w_flare",
         "w_ion", "w_scatter", "w_cinder", "w_grapple",
         "r_buoy", "r_thermo", "r_lodestone", "r_pennant"]
SCENES = ["bg_title", "bg_map", "bg_s1", "bg_s2", "bg_s3", "bg_boss", "bg_ending", "bg_shop"]
EVENTS = None  # auto: ev_*

names = sys.argv[1:]
if not names:
    names = SHIPS + CREW + ENEMIES + BOSSES + ICONS + SCENES + sorted(
        f[:-4] for f in os.listdir(SRC) if f.startswith("ev_") and f.endswith(".png"))

for n in names:
    path = os.path.join(SRC, n + ".png")
    if not os.path.exists(path):
        print("MISSING", n); continue
    if n in SHIPS:
        sz = save_sprite(n, 300, 156, mult=3, colors=56)
    elif n in CREW:
        sz = save_sprite(n, 116, 156, mult=3, colors=56, pad=0.99)
    elif n in ENEMIES:
        sz = save_sprite(n, 236, 132, mult=3, colors=56)
    elif n in BOSSES:
        sz = save_sprite(n, 288, 188, mult=3, colors=60, pad=0.99)
    elif n in ICONS:
        sz = save_sprite(n, 40, 40, mult=4, colors=36, pad=0.94)
    elif n in SCENES:
        sz = save_scene(n)
    else:
        sz = save_scene(n, 880, 495, q=74)
    print(n, round(sz / 1024, 1), "KB", flush=True)
print("DONE")
