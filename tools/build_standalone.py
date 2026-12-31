"""Build a single-file offline copy of the app for Windows (or any PC).

Inlines css/app.css and every js/*.js script into one HTML file, then zips it
with plain-language instructions.  Run from the repo root:

    python3 tools/build_standalone.py
"""
import pathlib, re, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
NAME = "Wards-Diet-Helper"

html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "css/app.css").read_text(encoding="utf-8")
html = re.sub(r'<link rel="stylesheet" href="css/app\.css(\?v=[^"]*)?">', lambda m: "<style>\n" + css + "\n</style>", html)

def inline(m):
    src = (ROOT / m.group(1)).read_text(encoding="utf-8").replace("</script", "<\\/script")
    return "<script>\n" + src + "\n</script>"

html = re.sub(r'<script src="(js/[^"?]+)(?:\?v=[^"]*)?"></script>', inline, html)
import base64
ico = base64.b64encode((ROOT / "icons/icon.svg").read_bytes()).decode()
html = html.replace('href="icons/icon.svg"', 'href="data:image/svg+xml;base64,' + ico + '"')
html = re.sub(r'<link rel="(?:icon|apple-touch-icon|manifest)" href="(?:icons/[^"]+\.png|manifest\.webmanifest)"[^>]*>\n', "", html)
assert 'src="js/' not in html and 'href="css/' not in html

DIST.mkdir(exist_ok=True)
out = DIST / (NAME + ".html")
out.write_text(html, encoding="utf-8")

steps = (ROOT / "tools/HOW-TO-OPEN.txt").read_text(encoding="utf-8")
with zipfile.ZipFile(DIST / (NAME + ".zip"), "w", zipfile.ZIP_DEFLATED) as z:
    z.write(out, NAME + "/" + out.name)
    z.writestr(NAME + "/HOW-TO-OPEN.txt", steps.replace("\n", "\r\n"))
print("built", out, "and", DIST / (NAME + ".zip"))
