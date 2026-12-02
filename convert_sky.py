"""하늘 레이어(구름·원경 실루엣) -> 알파 픽셀 스프라이트 WebP."""
import os
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "assets_raw")
DST = os.path.join(ROOT, "assets")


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


def bands(rgba, min_gap=6):
    """세로로 떨어진 스프라이트 띠들을 잘라 낸다."""
    a = rgba[:, :, 3] > 30
    rows = a.sum(axis=1)
    out, start, gap = [], None, 0
    for y, v in enumerate(rows):
        if v > 2:
            if start is None:
                start = y
            gap = 0
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                out.append((start, y - gap + 1))
                start, gap = None, 0
    if start is not None:
        out.append((start, len(rows) - 1))
    res = []
    for y0, y1 in out:
        sub = rgba[y0:y1 + 1]
        cols = np.where((sub[:, :, 3] > 30).sum(axis=0) > 2)[0]
        if len(cols) < 20:
            continue
        res.append(sub[:, max(0, cols.min() - 2):cols.max() + 3])
    return res


def fit(rgba, w, h, pad=1.0):
    sh, sw = rgba.shape[:2]
    s = min(w * pad / sw, h * pad / sh)
    nw, nh = max(1, int(sw * s)), max(1, int(sh * s))
    im = Image.fromarray(rgba, "RGBA").resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    canvas.paste(im, ((w - nw) // 2, (h - nh) // 2), im)
    return canvas


def pixelize(im, colors=40):
    arr = np.array(im)
    rgb = Image.fromarray(arr[:, :, :3], "RGB")
    q = rgb.quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")
    out = np.array(q)
    alpha = np.where(arr[:, :, 3] > 110, 255, 0).astype(np.uint8)
    alpha = cv2.erode(alpha, np.ones((2, 2), np.uint8), iterations=1)
    return Image.fromarray(np.dstack([out, alpha]), "RGBA")


def save(name, small_w, small_h, mult=2, colors=44):
    rgba = chroma(os.path.join(SRC, name + ".png"))
    sq = fit(rgba, small_w, small_h, pad=1.0)
    px = pixelize(sq, colors=colors)
    big = px.resize((small_w * mult, small_h * mult), Image.NEAREST)
    p = os.path.join(DST, name + ".webp")
    big.save(p, "WEBP", quality=88, method=6, lossless=True)
    print(name, big.size, round(os.path.getsize(p) / 1024, 1), "KB", flush=True)


# 구름 시트 -> 3개 띠
raw = chroma(os.path.join(SRC, "sky_clouds.png"))
for i, band in enumerate(bands(raw)):
    name = "sky_cloud_%s" % "abc"[i]
    w = [340, 300, 250][i] if i < 3 else 240
    h = [116, 100, 82][i] if i < 3 else 70
    sq = fit(band, w, h, pad=1.0)
    px = pixelize(sq, colors=44)
    big = px.resize((w * 2, h * 2), Image.NEAREST)
    p = os.path.join(DST, name + ".webp")
    big.save(p, "WEBP", quality=88, method=6, lossless=True)
    print(name, big.size, round(os.path.getsize(p) / 1024, 1), "KB", flush=True)

# 지평선 실루엣
save("sky_isle_a", 520, 150, mult=2, colors=40)
save("sky_isle_b", 520, 150, mult=2, colors=36)

# 얇은 구름 줄기 -> 2개
raw = chroma(os.path.join(SRC, "sky_wisp.png"))
for i, band in enumerate(bands(raw)):
    name = "sky_wisp_%s" % "ab"[i]
    w, h = [(330, 60), (300, 52)][i] if i < 2 else (280, 46)
    sq = fit(band, w, h, pad=1.0)
    px = pixelize(sq, colors=40)
    big = px.resize((w * 2, h * 2), Image.NEAREST)
    p = os.path.join(DST, name + ".webp")
    big.save(p, "WEBP", quality=88, method=6, lossless=True)
    print(name, big.size, round(os.path.getsize(p) / 1024, 1), "KB", flush=True)
print("DONE")
