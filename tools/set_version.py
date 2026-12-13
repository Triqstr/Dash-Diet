#!/usr/bin/env python3
"""Set the app version in index.html: the app-version meta tag and the ?v= on
css/js links, so browsers fetch fresh files after each release.
Usage: python3 tools/set_version.py 0.45"""
import re, sys, pathlib
v = sys.argv[1]
p = pathlib.Path(__file__).resolve().parent.parent / "index.html"
s = p.read_text(encoding="utf-8")
s = re.sub(r'<meta name="app-version" content="[^"]*">', f'<meta name="app-version" content="{v}">', s)
s = re.sub(r'((?:src|href)="(?:js|css)/[^"?]+)(\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={v}"', s)
p.write_text(s, encoding="utf-8")
print("version", v)
