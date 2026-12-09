# GAMEVAULT

**A premium offline-first browser gaming platform.**

GAMEVAULT ist eine installierbare Progressive Web App mit 12 Minigames, einem gemeinsamen
Fortschrittssystem (XP, Level 1–100, Achievements, Daily Challenges, Statistiken) und
**Pixel Worlds**, einer prozedural generierten 2D-Pixel-Sandbox für Tablets im Querformat.
Alles läuft lokal im Browser – kein Server, kein Konto, keine Tracker.

## Live

- Web: https://liemdo293-dot.github.io/gamevault/
- Installieren: im Browser „App installieren“ (Chrome/Edge) bzw. „Zum Home-Bildschirm“ (Safari).

## Spiele

| Spiel | Genre | Steuerung |
|---|---|---|
| Snake Arena | Arcade | Pfeiltasten/WASD, Wischen, Touch-Pad |
| Block Drop | Puzzle | Pfeiltasten, Leertaste, Touch-Buttons |
| Brick Breaker | Arcade | Maus/Touch, Pfeiltasten |
| Neon Pong | Arcade | W/S bzw. Pfeiltasten, Touch-Ziehen |
| 2048 Grid | Puzzle | Pfeiltasten, Wischen, Rückgängig |
| Minesweeper | Puzzle | Klick, Rechtsklick/Langdruck = Flagge |
| Memory Flip | Gedächtnis | Klick/Tippen |
| Reaction Rush | Reaktion | Klick/Tippen/Leertaste |
| Color Rush | Reaktion | Klick/Tippen |
| Tic Tac Toe | Strategie | Klick/Tippen, KI in 3 Stufen |
| Space Dodger | Arcade | Pfeiltasten, Touch-Ziehen |
| Pixel Runner | Endless Runner | Leertaste/Tippen |

Jedes Spiel nutzt dieselbe Spielschale: Menü → Countdown → Spielen → Pause → Game Over → Ergebnis
mit XP, Bestwert und freigeschalteten Achievements. ESC/P pausiert, beim Tab-Wechsel wird automatisch pausiert.

## Pixel Worlds

Open-World-Sandbox, optimiert für Tablets im Querformat mit Multi-Touch:

- Prozedurale Welt aus Chunks (1536 × 224 Tiles) mit Seed, sechs Biomen, Höhlen, Erzen und Bäumen
- Spieler mit Animationen, Abbauen und Platzieren, Hintergrundwände, Plattformen, Türen, Fackeln
- Inventar mit Drag-and-drop und Hotbar, datengetriebenes Crafting mit Werkbank
- Gegner (u. a. Schleim, Fledermaus, Schatten), Tag-/Nacht-Zyklus, Licht und Dunkelheit
- Minimap und Weltkarte mit Erkundungsnebel
- Mehrere Speicherstände in IndexedDB mit Autosave
- Eigene GAMEVAULT-Achievements
- Im Hochformat erscheint: „Please rotate your device to landscape mode.“

Auf dem Desktop gibt es eine Tastatur-/Maus-Steuerung als Fallback (A/D laufen, Leertaste springen,
Maus abbauen/platzieren, Q platzieren, F interagieren, 1–9 Hotbar, E/I Inventar und Crafting, M Karte, ESC Pause).

## Technik

- React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons
- Canvas-Rendering für alle Spiele, eigene kleine Engine für Pixel Worlds (Fixed-Timestep-Loop, Chunk-Caches, Lichtberechnung)
- Sounds werden mit der Web Audio API synthetisiert, alle Grafiken sind programmatisch gezeichnet
- Speicherung in IndexedDB (Fallback localStorage), Export/Import als JSON in den Einstellungen
- PWA über `vite-plugin-pwa` (Workbox): offline spielbar, Update-Hinweis statt erzwungenem Reload

## Entwicklung

```bash
npm install
npm run dev        # Entwicklungsserver
npm test           # Unit-Tests (Vitest)
npm run typecheck  # TypeScript prüfen
npm run build      # Produktions-Build nach dist/
npm run preview    # Build lokal ansehen
```

Für ein Deployment unter einem Unterpfad wird `VITE_BASE` gesetzt, z. B. `VITE_BASE=/gamevault/ npm run build`.

## Deployment

Jeder Push auf `main` startet `.github/workflows/deploy.yml`: Installieren, Tests, Build und
Veröffentlichung auf GitHub Pages. In den Repository-Einstellungen muss unter
**Settings → Pages → Source** „GitHub Actions“ ausgewählt sein.

## Projektstruktur

```
src/
  components/   UI-Bausteine, Layout, Spiel-Artwork
  games/        12 Minigames, gemeinsame Spielschale, Pixel Worlds
  lib/          Zustand, Fortschritt, Achievements, Challenges, Sound, PWA, Speicher
  pages/        Dashboard, Bibliothek, Details, Profil, Statistiken, Achievements, Einstellungen
tests/          Vitest-Unit-Tests
```

## Datenschutz

Alle Daten bleiben auf dem Gerät. Es werden keine Zugangsdaten oder API-Schlüssel benötigt oder gespeichert.
