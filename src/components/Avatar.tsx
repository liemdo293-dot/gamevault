// Eight original pixel-art avatars defined as 10x10 bitmaps.
const PALETTES: Record<string, { name: string; bg: string; map: string[]; colors: Record<string, string> }> = {
  astro: {
    name: 'Astronaut',
    bg: '#2a2d6b',
    colors: { w: '#e9eefc', g: '#9aa6c8', v: '#31b8ff', d: '#1b4f80', s: '#ffd0a8' },
    map: ['..wwwwww..', '.wwwwwwww.', 'wwvvvvvvww', 'wvvdvvvvvw', 'wvvvvvvdvw', 'wwvvvvvvww', '.wwwwwwww.', '..wgggggw.', '.wwwwwwww.', 'wwwwwwwwww'],
  },
  knight: {
    name: 'Ritter',
    bg: '#3a2a50',
    colors: { m: '#c9d2e3', d: '#6c7690', k: '#111', r: '#ff5c7a' },
    map: ['....rr....', '..mmrrmm..', '.mmmmmmmm.', 'mmmmmmmmmm', 'mkkkkkkkkm', 'mmmmkkmmmm', 'mmmmmmmmmm', '.mdmmmmdm.', '..mmmmmm..', 'dddddddddd'],
  },
  ninja: {
    name: 'Ninja',
    bg: '#1d2435',
    colors: { k: '#232838', s: '#ffd0a8', e: '#fff', p: '#8065ff', r: '#ff5c7a' },
    map: ['..kkkkkk..', '.kkkkkkkkr', 'kkkkkkkkkr', 'ksssssssk.', 'kseksseks.', 'kssssssss.', 'kkkkkkkkk.', '.kkkkkkkk.', '..kpppkk..', '.kkkkkkkk.'],
  },
  robot: {
    name: 'Roboter',
    bg: '#123a3a',
    colors: { m: '#8fa3b8', d: '#4c5c70', c: '#5dffe1', a: '#ffd35c' },
    map: ['....aa....', '....dd....', '.mmmmmmmm.', '.mddddddm.', '.mdcddcdm.', '.mddddddm.', '.mdccccdm.', '.mmmmmmmm.', '..dmmmmd..', '.mmmmmmmm.'],
  },
  fox: {
    name: 'Fuchs',
    bg: '#4a2a1a',
    colors: { o: '#ff8a3d', w: '#fff3e6', k: '#1a1a1a', d: '#c45a1c' },
    map: ['o........o', 'oo......oo', 'odo....odo', 'oooooooooo', 'ookooookoo', 'wwooooooww', 'wwwwkkwwww', '.wwwwwwww.', '..wwwwww..', '...dddd...'],
  },
  wizard: {
    name: 'Magier',
    bg: '#2b1f55',
    colors: { p: '#8065ff', y: '#ffd35c', s: '#ffd0a8', w: '#e9eefc', k: '#111' },
    map: ['....pp....', '...pppy...', '..pppppp..', '.pppppppp.', 'pppppppppp', '..ssssss..', '..skssks..', '.wwssssww.', '.wwwwwwww.', '..wwwwww..'],
  },
  alien: {
    name: 'Alien',
    bg: '#16402a',
    colors: { g: '#5dff8f', d: '#2a9b55', k: '#0b1a12' },
    map: ['.g......g.', '..g....g..', '..gggggg..', '.gggggggg.', 'ggkkggkkgg', 'ggkkggkkgg', 'gggggggggg', '.ggddddgg.', '..gggggg..', '...gggg...'],
  },
  cat: {
    name: 'Katze',
    bg: '#3a3550',
    colors: { c: '#c9c3e0', d: '#8a83a8', k: '#1a1a1a', p: '#ff9fb8' },
    map: ['c........c', 'cc......cc', 'cpc....cpc', 'cccccccccc', 'cckccccckc', 'cccccccccc', 'ccccppcccc', 'dcccccccd.', '.cccccccc.', '..dddddd..'],
  },
}

export const AVATARS = Object.entries(PALETTES).map(([id, p]) => ({ id, name: p.name }))

export function Avatar({ id, size = 40, className = '' }: { id: string; size?: number; className?: string }) {
  const p = PALETTES[id] ?? PALETTES.astro
  return (
    <svg width={size} height={size} viewBox="-1 -1 12 12" className={`pixelated rounded-full ${className}`} shapeRendering="crispEdges" role="img" aria-label={`Avatar ${p.name}`}>
      <rect x={-1} y={-1} width={12} height={12} fill={p.bg} />
      {p.map.map((row, y) =>
        row.split('').map((ch, x) => (p.colors[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={p.colors[ch]} /> : null)),
      )}
    </svg>
  )
}
