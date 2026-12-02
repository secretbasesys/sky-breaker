import base64, os, re, sys, json

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else "/workspace/downloads/sky-breaker.html"


def data_uri(path):
    with open(os.path.join(ROOT, path), "rb") as f:
        b = base64.b64encode(f.read()).decode()
    ext = "webp" if path.endswith(".webp") else "png"
    return "data:image/" + ext + ";base64," + b


html = open(os.path.join(ROOT, "src/page.html"), encoding="utf-8").read()
css = open(os.path.join(ROOT, "src/style.css"), encoding="utf-8").read()

assets = {}
adir = os.path.join(ROOT, "assets")
for f in sorted(os.listdir(adir)):
    if f.endswith(".webp"):
        assets[f.rsplit(".", 1)[0]] = data_uri("assets/" + f)

html = html.replace('<link rel="stylesheet" href="src/style.css">', "<style>\n" + css + "\n</style>")

scripts = ["src/data.js", "src/engine.js", "src/audio.js", "src/ui.js"]
js = []
for s in scripts:
    js.append("/* ==== " + s + " ==== */\n" + open(os.path.join(ROOT, s), encoding="utf-8").read())
    html = html.replace('<script src="%s"></script>' % s, "")

asset_js = "window.SB = window.SB || {}; SB.assetMap = " + json.dumps(assets, ensure_ascii=False) + ";"
bundle = "\n<script>\n" + "\n</script>\n<script>\n".join([asset_js] + js) + "\n</script>"
html = html.replace("</body>", bundle + "\n</body>")

os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "w", encoding="utf-8").write(html)
print("built", OUT, round(os.path.getsize(OUT) / 1024 / 1024, 2), "MB | assets", len(assets))
