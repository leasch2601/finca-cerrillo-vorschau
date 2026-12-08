#!/usr/bin/env python3
"""Setzt Kopfzeile, Fußzeile und Icons in alle Seiten ein.

Aufruf (im Terminal, im Ordner "redesign"):  python3 _bausteine/einsetzen.py

Jede Seite enthält Markierungen wie <!--@header--> ... <!--/@header-->.
Alles dazwischen wird durch den Inhalt der Datei in _bausteine/ ersetzt.
Ändere Kopf- oder Fußzeile also nur in _bausteine/ und führe das Skript aus.
"""
import re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
b = root / "_bausteine"

def paths_of(svg_file):
    txt = (root / "assets" / "logo" / svg_file).read_text(encoding="utf-8")
    return re.findall(r'<path[^>]*?\sd="([^"]+)"', txt)

word_paths = paths_of("wordmark.svg")
word = "".join(f'<path d="{d}"/>' for d in word_paths)
# Die ersten 17 Formen sind die Sonne in der Mitte, der Rest die Buchstaben
word_text = "".join(f'<path d="{d}"/>' for d in word_paths[17:])
sun = paths_of("sun.svg")
# Umriss-Version: erste Form ist der Kreis mit Pferdekopf, danach die Strahlen
sun_line = paths_of("sun-line.svg")
SUN_LINE_VB = "102.2 95.5 416.8 401"
sprite = (
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">'
    '<defs>'
    + "".join(line.strip() for line in (b / "icons.svg").read_text(encoding="utf-8").splitlines())
    + f'<symbol id="wordmark" viewBox="0 0 872.02 102.78"><g fill="currentColor">{word}</g></symbol>'
    + f'<symbol id="wordmark-text" viewBox="0 0 872.02 102.78"><g fill="currentColor">{word_text}</g></symbol>'
    + f'<symbol id="sun-core" viewBox="0 0 68.04 65.9"><path fill="currentColor" d="{sun[0]}"/></symbol>'
    + '<symbol id="sun-rays" viewBox="0 0 68.04 65.9"><g fill="currentColor">'
    + "".join(f'<path d="{d}"/>' for d in sun[1:])
    + "</g></symbol>"
    + f'<symbol id="sun-line-core" viewBox="{SUN_LINE_VB}"><path fill="currentColor" d="{sun_line[0]}"/></symbol>'
    + f'<symbol id="sun-line-rays" viewBox="{SUN_LINE_VB}"><g fill="currentColor">'
    + "".join(f'<path d="{d}"/>' for d in sun_line[1:])
    + "</g></symbol></defs></svg>"
)

parts = {
    "sprite": sprite,
    "header": (b / "header.html").read_text(encoding="utf-8").strip(),
    "footer": (b / "footer.html").read_text(encoding="utf-8").strip(),
}

for page in sorted(root.glob("*.html")):
    html = page.read_text(encoding="utf-8")
    for key, content in parts.items():
        html = re.sub(
            rf"<!--@{key}-->.*?<!--/@{key}-->",
            lambda m: f"<!--@{key}-->\n{content}\n<!--/@{key}-->",
            html,
            flags=re.S,
        )
    page.write_text(html, encoding="utf-8")
    print("✓", page.name)
