# Finca Cerrillo – Redesign 2026

Statische Website (HTML, CSS, JavaScript – ohne Frameworks). Öffnen: `index.html`
im Browser, oder besser über einen kleinen lokalen Server, damit Seitenübergänge
und Videos überall funktionieren.

## Seiten
- `index.html` – Start mit Video-Bogen, Angebot, Pferde-Strecke, Zahlen
- `angebot.html` – Ausritte, Dressur, Unterkunft, Anlage, Lage, Wochenpaket, FAQ
- `pferde.html` – alle 12 Pferde mit Filter und Steckbrief (`pferde.html#africano` öffnet direkt)
- `ueber-uns.html` – Team, Bedeutung des Namens, Hofhunde und -katzen
- `kontakt.html` – Anfrage, Infos, Karte (lädt erst nach Klick), Work & Travel
- `impressum.html` – Impressum, Platz für die Datenschutzerklärung

## Kopf- und Fußzeile ändern
Kopfzeile, Fußzeile und Icons liegen einmal in `_bausteine/`. Nach einer Änderung
im Ordner `redesign` ausführen:

    python3 _bausteine/einsetzen.py

Das Skript schreibt sie in alle Seiten (zwischen die `<!--@header-->`-Markierungen).

## Vor dem Veröffentlichen
- Schriften: siehe `assets/fonts/LIZENZ.txt` (Euclid-Web-Lizenz prüfen).
- 7 Pferdefotos (Carabobeño, Pirata, Goyesco, Fandango, Dark, Caramelo, Nacar)
  werden noch direkt von finca-cerrillo.de geladen – vorher lokal speichern.
- Formulare öffnen das E-Mail-Programm (mailto). Für echtes Absenden einen
  Formular-Dienst anbinden (z. B. Netlify Forms).
- Telefonnummer Gabriela: auf der alten Seite steht sie unterschiedlich
  (693 018 015 / 693 918 015) – hier ist 693 018 015 eingetragen.
- Haftungshinweise und Datenschutzerklärung im Impressum ergänzen.
