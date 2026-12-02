"""스프라이트의 투명 여백을 잘라 실제 그림이 화면에서 더 크게 보이게 한다.
픽셀 격자(NEAREST 3x 업스케일)를 깨지 않도록 자르기 좌표를 배수에 맞춘다."""
import os
import sys
from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.abspath(__file__))
DST = os.path.join(ROOT, "assets")
NAMES = [f[:-5] for f in sorted(os.listdir(DST))
         if f.endswith(".webp") and (f.startswith("ship_") or f.startswith("e_") or f.startswith("b_"))]

def grid(n, g, up=False):
    return (n + g - 1) // g * g if up else n // g * g

total_before = total_after = 0
for n in NAMES:
    p = os.path.join(DST, n + ".webp")
    im = Image.open(p).convert("RGBA")
    bbox = im.getbbox()
    if not bbox:
        print("SKIP empty", n); continue
    g = 3  # 다운샘플 1px = 업스케일 3px
    x0 = max(0, grid(bbox[0], g) - g)
    y0 = max(0, grid(bbox[1], g) - g)
    x1 = min(im.width, grid(bbox[2], g, up=True) + g)
    y1 = min(im.height, grid(bbox[3], g, up=True) + g)
    w, h = x1 - x0, y1 - y0
    if w < im.width * 0.9 or h < im.height * 0.9:
        crop = im.crop((x0, y0, x1, y1))
        total_before += os.path.getsize(p)
        crop.save(p, "WEBP", quality=88, method=6, lossless=True)
        total_after += os.path.getsize(p)
        print(f"{n:18s} {im.width}x{im.height} -> {w}x{h}  ratio {w/h:.2f}")
print("done", total_before // 1024, "KB ->", total_after // 1024, "KB")
