#!/usr/bin/env python3
"""Builds Oholio Docs from src/ into one self-contained page.

    python3 build.py                 uses the saved icon set in src/sprite.svg
    python3 build.py <lucide icons>  rebuilds src/sprite.svg from a lucide-static icons folder first

Writes app/index.html (the desktop app loads this) and index.html (the same page, for the web preview).
"""
import base64, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
shell = (SRC / "shell.html").read_text()
css = (SRC / "app.css").read_text()
# AutoCorrect (and its word list, made by tools/autocorrect/build_words.py) goes before the app
js = (SRC / "autocorrect.js").read_text().replace("@@WORDS@@", (SRC / "words.b64").read_text().strip()) + "\n" + (SRC / "app.js").read_text()

names = set(re.findall(r'data-ic="([a-z0-9-]+)"', shell))
names |= set(re.findall(r"ic\('([a-z0-9-]+)'", js))
names |= set(re.findall(r"icon: '([a-z0-9-]+)'", js))
names |= {"sun", "moon", "check", "circle-check", "info", "refresh-cw", "x", "baseline", "sparkles", "star", "ellipsis", "plus", "download", "hash", "list-ordered", "pencil"}

sprite_file = SRC / "sprite.svg"
if len(sys.argv) > 1:
    icons = pathlib.Path(sys.argv[1])
    symbols, missing = [], []
    for n in sorted(names):
        f = icons / f"{n}.svg"
        if not f.exists():
            missing.append(n); continue
        inner = re.sub(r"^.*?<svg[^>]*>", "", f.read_text(), flags=re.S)
        inner = re.sub(r"\s+", " ", re.sub(r"</svg>\s*$", "", inner.strip()).strip())
        symbols.append(f'<symbol id="i-{n}" viewBox="0 0 24 24">{inner}</symbol>')
    if missing:
        sys.exit("Missing icons: " + ", ".join(missing))
    sprite_file.write_text('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + "".join(symbols) + "</defs></svg>\n")
sprite = sprite_file.read_text().strip()
have = set(re.findall(r'id="i-([a-z0-9-]+)"', sprite))
if names - have:
    sys.exit("These icons aren't in src/sprite.svg yet, rebuild it with a lucide-static folder: " + ", ".join(sorted(names - have)))

logo = "data:image/png;base64," + base64.b64encode((SRC / "logo.png").read_bytes()).decode()
out = shell.replace("/*@@CSS@@*/", css).replace("<!--@@SPRITE@@-->", sprite).replace("/*@@JS@@*/", js).replace("@@LOGO@@", logo)
(ROOT / "app").mkdir(exist_ok=True)
# The desktop app opens the file as it is, so it gets a full document around it (the web preview adds its own).
desk = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1"></head><body>\n' + out + '\n</body></html>\n')
(ROOT / "app" / "index.html").write_text(desk, encoding="utf-8")
(ROOT / "index.html").write_text(out, encoding="utf-8")
print(f"app/index.html and index.html: {len(out)/1024:.0f} KB, {len(have & names)} icons")
