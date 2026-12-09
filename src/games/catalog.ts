// Pure game metadata (no React), shared by the UI, progression and tests.
export type Category = 'Arcade' | 'Puzzle' | 'Action' | 'Strategy' | 'Reaction' | 'Classic' | 'Casual' | 'Sandbox'
export type Difficulty = 'Leicht' | 'Mittel' | 'Schwer'

export interface GameOption {
  id: string
  label: string
  choices: { value: string; label: string }[]
  default: string
}

export interface GameMeta {
  id: string
  title: string
  tagline: string
  description: string
  rules: string[]
  controls: string[]
  category: Category
  difficulty: Difficulty
  quick: boolean
  isNew?: boolean
  /** desc: higher is better. asc: lower is better (times), only won rounds count. */
  scoreOrder: 'desc' | 'asc'
  scoreUnit?: 'ms' | 's' | 'pts' | 'moves'
  /** show a 3-2-1 countdown before play */
  countdown?: boolean
  options?: GameOption[]
  colors: [string, string]
  /** Large standalone game with its own menus (Pixel Worlds) */
  standalone?: boolean
}

export const CATEGORIES: Category[] = ['Arcade', 'Puzzle', 'Action', 'Strategy', 'Reaction', 'Classic', 'Casual', 'Sandbox']

export const GAMES: GameMeta[] = [
  {
    id: 'pixelworlds',
    title: 'Pixel Worlds',
    tagline: 'Open-World-Sandbox für Tablets',
    description:
      'Erkunde eine prozedural generierte Pixel-Welt mit sechs Biomen, baue Ressourcen ab, crafte Werkzeuge, errichte Häuser und überstehe die Nacht. Optimiert für Tablets im Querformat mit Touch-Steuerung.',
    rules: [
      'Baue Blöcke ab, um Ressourcen zu sammeln.',
      'Crafte bessere Werkzeuge, Waffen und Bauteile.',
      'Nachts kommen gefährlichere Gegner: baue dir einen Unterschlupf.',
      'Die Welt wird automatisch gespeichert.',
    ],
    controls: ['Joystick links: laufen', 'Rechts: Springen, Abbauen, Angreifen, Platzieren', 'Antippen in der Welt: Block auswählen'],
    category: 'Sandbox',
    difficulty: 'Mittel',
    quick: false,
    isNew: true,
    scoreOrder: 'desc',
    colors: ['#3fae5a', '#2a6fd6'],
    standalone: true,
  },
  {
    id: 'snake',
    title: 'Snake Arena',
    tagline: 'Wachse, ohne dich zu beißen',
    description: 'Steuere die Neon-Schlange durch die Arena, sammle Energiekugeln und werde immer länger. Mit jeder Kugel steigt das Tempo.',
    rules: ['Jede Kugel gibt 10 Punkte (goldene: 50).', 'Wand oder eigener Körper beenden die Runde.', 'Das Tempo steigt mit der Länge.'],
    controls: ['WASD oder Pfeiltasten', 'Wischen auf Touch-Geräten', 'P / ESC: Pause'],
    category: 'Arcade',
    difficulty: 'Leicht',
    quick: true,
    scoreOrder: 'desc',
    countdown: true,
    colors: ['#22c98a', '#0f6b52'],
  },
  {
    id: 'blockdrop',
    title: 'Block Drop',
    tagline: 'Stapeln, drehen, Reihen räumen',
    description: 'Fallende geometrische Blöcke füllen das Feld. Drehe und verschiebe sie, um volle Reihen zu bilden. Mehrere Reihen auf einmal geben Bonuspunkte.',
    rules: ['Volle Reihen verschwinden.', '1/2/3/4 Reihen: 100/300/500/800 × Level.', 'Alle 10 Reihen steigt das Level und das Tempo.'],
    controls: ['← → bewegen, ↑ drehen', '↓ schneller, Leertaste: fallen lassen', 'Touch: Buttons unter dem Feld'],
    category: 'Puzzle',
    difficulty: 'Mittel',
    quick: false,
    scoreOrder: 'desc',
    countdown: true,
    colors: ['#8065ff', '#31b8ff'],
  },
  {
    id: 'brickbreaker',
    title: 'Brick Breaker',
    tagline: 'Ball, Schläger, Chaos',
    description: 'Zerlege Wand um Wand mit deinem Ball. Harte Blöcke brauchen mehrere Treffer, Power-ups verbreitern den Schläger, verlangsamen den Ball oder teilen ihn.',
    rules: ['3 Leben.', 'Power-ups fangen: breiter Schläger, Multiball, Zeitlupe, Extra-Leben.', 'Räume alle Blöcke für das nächste Level.'],
    controls: ['Maus / Finger oder ← →', 'Leertaste oder Tippen: Ball starten'],
    category: 'Arcade',
    difficulty: 'Mittel',
    quick: true,
    scoreOrder: 'desc',
    colors: ['#ff5c8a', '#ff9f43'],
  },
  {
    id: 'pong',
    title: 'Neon Pong',
    tagline: 'Best of 5 im Neonlicht',
    description: 'Das zeitlose Duell mit modernem Glow. Spiele gegen die KI oder lokal zu zweit an einer Tastatur.',
    rules: ['Wer zuerst 3 Punkte hat, gewinnt (Best of 5).', 'Der Ball wird mit jedem Treffer schneller.', 'Der Abprallwinkel hängt von der Trefferstelle ab.'],
    controls: ['Spieler 1: W / S', 'Spieler 2: ↑ / ↓', 'Touch: Finger auf deiner Seite ziehen'],
    category: 'Classic',
    difficulty: 'Leicht',
    quick: true,
    scoreOrder: 'desc',
    countdown: true,
    options: [
      { id: 'mode', label: 'Modus', choices: [{ value: 'cpu', label: 'Gegen KI' }, { value: 'pvp', label: '2 Spieler' }], default: 'cpu' },
      { id: 'level', label: 'KI-Stärke', choices: [{ value: 'easy', label: 'Leicht' }, { value: 'normal', label: 'Normal' }, { value: 'hard', label: 'Schwer' }], default: 'normal' },
    ],
    colors: ['#31b8ff', '#ff4fd8'],
  },
  {
    id: 'grid2048',
    title: '2048 Grid',
    tagline: 'Zahlen verschmelzen',
    description: 'Schiebe die Kacheln auf dem 4×4-Feld. Gleiche Zahlen verschmelzen. Erreichst du die 2048?',
    rules: ['Gleiche Kacheln verschmelzen zu ihrer Summe.', 'Nach jedem Zug erscheint eine neue 2 oder 4.', 'Kein Zug mehr möglich: Spielende.', 'Der Spielstand wird automatisch gespeichert.'],
    controls: ['Pfeiltasten / WASD', 'Wischen auf Touch-Geräten', 'U oder Button: Rückgängig'],
    category: 'Puzzle',
    difficulty: 'Mittel',
    quick: false,
    scoreOrder: 'desc',
    colors: ['#ffb547', '#ff6b4a'],
  },
  {
    id: 'minesweeper',
    title: 'Minesweeper',
    tagline: 'Logik unter Hochspannung',
    description: 'Decke alle sicheren Felder auf. Zahlen verraten, wie viele Minen angrenzen. Der erste Klick ist immer sicher.',
    rules: ['Zahl = Anzahl benachbarter Minen.', 'Rechtsklick / langes Drücken: Flagge.', 'Score = benötigte Zeit (nur bei Sieg).'],
    controls: ['Linksklick / Tippen: aufdecken', 'Rechtsklick / Flaggen-Modus: markieren'],
    category: 'Strategy',
    difficulty: 'Schwer',
    quick: false,
    scoreOrder: 'asc',
    scoreUnit: 's',
    options: [
      {
        id: 'level',
        label: 'Schwierigkeit',
        choices: [
          { value: 'easy', label: 'Leicht 9×9' },
          { value: 'medium', label: 'Mittel 16×16' },
          { value: 'hard', label: 'Schwer 16×30' },
        ],
        default: 'easy',
      },
    ],
    colors: ['#5b6b8c', '#31b8ff'],
  },
  {
    id: 'memory',
    title: 'Memory Flip',
    tagline: 'Finde alle Paare',
    description: 'Decke jeweils zwei Karten auf und finde passende Paare – mit möglichst wenigen Zügen und schnell.',
    rules: ['Zwei Karten pro Zug.', 'Passt das Paar, bleibt es offen.', 'Score = Zeit in Sekunden (nur bei Sieg).'],
    controls: ['Klick / Tippen auf eine Karte'],
    category: 'Casual',
    difficulty: 'Leicht',
    quick: true,
    scoreOrder: 'asc',
    scoreUnit: 's',
    options: [
      { id: 'size', label: 'Feld', choices: [{ value: '4x3', label: '4×3' }, { value: '4x4', label: '4×4' }, { value: '6x4', label: '6×4' }], default: '4x4' },
      { id: 'deck', label: 'Motiv', choices: [{ value: 'cosmos', label: 'Kosmos' }, { value: 'nature', label: 'Natur' }, { value: 'arcade', label: 'Arcade' }], default: 'cosmos' },
    ],
    colors: ['#8065ff', '#ff5c8a'],
  },
  {
    id: 'reaction',
    title: 'Reaction Rush',
    tagline: 'Wie schnell bist du wirklich?',
    description: 'Warte auf das grüne Signal und reagiere so schnell wie möglich. Fünf Runden, dein Durchschnitt zählt.',
    rules: ['5 Runden, Startzeit zufällig.', 'Zu früh geklickt = ungültige Runde (Fehlstart).', 'Score = Durchschnitt in ms (niedriger ist besser).'],
    controls: ['Klick, Tippen oder Leertaste'],
    category: 'Reaction',
    difficulty: 'Leicht',
    quick: true,
    scoreOrder: 'asc',
    scoreUnit: 'ms',
    colors: ['#3ddc97', '#31b8ff'],
  },
  {
    id: 'colorrush',
    title: 'Color Rush',
    tagline: 'Farbe oder Wort?',
    description: 'Ein Farbwort erscheint in einer anderen Farbe. Wähle die Farbe der Schrift, nicht das Wort – unter Zeitdruck.',
    rules: ['Wähle die Schriftfarbe.', 'Richtige Antworten bauen eine Serie auf (Multiplikator).', 'Fehler oder Zeit abgelaufen kosten ein Leben (3 Leben).'],
    controls: ['Klick / Tippen auf die Farbe', 'Tasten 1–4'],
    category: 'Reaction',
    difficulty: 'Mittel',
    quick: true,
    scoreOrder: 'desc',
    countdown: true,
    colors: ['#ff5c7a', '#ffb547'],
  },
  {
    id: 'tictactoe',
    title: 'Tic Tac Toe',
    tagline: 'Drei in einer Reihe',
    description: 'Der Klassiker gegen eine KI mit echtem Minimax-Algorithmus oder zu zweit an einem Gerät.',
    rules: ['Drei gleiche Zeichen in einer Reihe gewinnen.', 'Volle Felder ohne Sieger: Unentschieden.', 'Ein Match hat 5 Runden: Sieg 100, Unentschieden 30 Punkte.'],
    controls: ['Klick / Tippen auf ein Feld', 'Tasten 1–9'],
    category: 'Classic',
    difficulty: 'Leicht',
    quick: true,
    scoreOrder: 'desc',
    options: [
      { id: 'mode', label: 'Modus', choices: [{ value: 'cpu', label: 'Gegen KI' }, { value: 'pvp', label: '2 Spieler' }], default: 'cpu' },
      { id: 'level', label: 'KI-Stärke', choices: [{ value: 'easy', label: 'Leicht' }, { value: 'normal', label: 'Normal' }, { value: 'hard', label: 'Unschlagbar' }], default: 'normal' },
    ],
    colors: ['#31b8ff', '#8065ff'],
  },
  {
    id: 'spacedodger',
    title: 'Space Dodger',
    tagline: 'Ausweichen im Asteroidenfeld',
    description: 'Steuere dein Schiff durch ein immer dichteres Asteroidenfeld, sammle Energiekristalle und Schilde.',
    rules: ['3 Leben, kurze Unverwundbarkeit nach Treffern.', 'Kristalle +50, Überleben +10/s.', 'Das Feld wird mit der Zeit dichter und schneller.'],
    controls: ['WASD / Pfeiltasten', 'Touch: Finger ziehen'],
    category: 'Action',
    difficulty: 'Mittel',
    quick: true,
    scoreOrder: 'desc',
    countdown: true,
    colors: ['#31b8ff', '#1b2a6b'],
  },
  {
    id: 'pixelrunner',
    title: 'Pixel Runner',
    tagline: 'Laufen, springen, nicht stolpern',
    description: 'Dein Pixel-Held läuft automatisch durch eine endlose Landschaft. Springe über Kisten, Stacheln und Lücken und sammle Münzen.',
    rules: ['Score = Distanz + Münzen × 25.', 'Doppelsprung möglich.', 'Das Tempo steigt stetig.'],
    controls: ['Leertaste / ↑ / W: springen', 'Tippen: springen'],
    category: 'Action',
    difficulty: 'Mittel',
    quick: true,
    scoreOrder: 'desc',
    countdown: true,
    colors: ['#ffb547', '#3fae5a'],
  },
]

export const GAME_MAP: Record<string, GameMeta> = Object.fromEntries(GAMES.map((g) => [g.id, g]))

export function formatScore(meta: GameMeta | undefined, score: number | null | undefined): string {
  if (score === null || score === undefined) return '–'
  if (!meta) return String(score)
  switch (meta.scoreUnit) {
    case 'ms':
      return `${Math.round(score)} ms`
    case 's':
      return `${score.toFixed(1)} s`
    default:
      return score.toLocaleString('de-DE')
  }
}

export function isBetter(meta: GameMeta, score: number, best: number | null): boolean {
  if (best === null) return true
  return meta.scoreOrder === 'asc' ? score < best : score > best
}
