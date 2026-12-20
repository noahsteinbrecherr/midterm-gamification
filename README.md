# Klausur-Quest

Statische Lern-RPG-Webapp. Kein Build, keine Abhängigkeiten.

## Hosten (GitHub Pages)

1. Neues Repo anlegen, `index.html`, `content.js` und `README.md` hochladen.
2. Settings, Pages, Branch `main`, Ordner `/ (root)`, speichern.
3. Nach ca. einer Minute läuft es unter `https://<name>.github.io/<repo>/`.

Lokal geht auch: `index.html` einfach im Browser öffnen.

## Inhalt ändern

Nur `content.js` bearbeiten. Pro Zone eine Liste aus Fragen mit `q`, `opts`, `a` (Index der richtigen Antwort) und `why`.
Gib jedem Fach eine eigene `id`, sonst teilen sich zwei Fächer denselben Spielstand.

## Regeln

- Richtig: 10 XP plus Combo-Bonus (bis +10). Schwächen-Training gibt 15 statt 10.
- Täglicher Login-Bonus, Streak zählt aufeinanderfolgende Tage.
- Boss öffnet ab 70% gemeisterten Fragen einer Zone, 3 Herzen, Sieg gibt Bonus-XP.
- Schwächen-Training zieht die Fragen, die du am häufigsten falsch hast oder noch nie gesehen hast.

## Spielstand

Liegt im `localStorage` deines Browsers, also pro Gerät und Browser. Für Wechsel oder Backup: Export und Import in der Übersicht.
