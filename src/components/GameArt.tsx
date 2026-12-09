import { GAME_MAP } from '../games/catalog'

// Original vector/pixel artwork for every game card. No external assets.
function Px({ x, y, w = 1, h = 1, c }: { x: number; y: number; w?: number; h?: number; c: string }) {
  return <rect x={x} y={y} width={w} height={h} fill={c} />
}

function Motif({ id }: { id: string }) {
  switch (id) {
    case 'snake':
      return (
        <g>
          {Array.from({ length: 8 }).map((_, i) => Array.from({ length: 5 }).map((__, j) => <circle key={`${i}-${j}`} cx={20 + i * 22} cy={18 + j * 22} r={1.4} fill="#fff" opacity={0.15} />))}
          <path d="M28 92 C 50 92, 50 60, 80 60 S 110 30, 140 40" stroke="#5dffb2" strokeWidth={12} fill="none" strokeLinecap="round" />
          <path d="M28 92 C 50 92, 50 60, 80 60 S 110 30, 140 40" stroke="#0b3d2c" strokeWidth={2} strokeDasharray="2 10" fill="none" strokeLinecap="round" />
          <circle cx={143} cy={39} r={8} fill="#7dffc4" />
          <circle cx={146} cy={36} r={2} fill="#06281c" />
          <circle cx={168} cy={84} r={6} fill="#ffd35c" />
          <circle cx={168} cy={84} r={11} fill="#ffd35c" opacity={0.25} />
        </g>
      )
    case 'blockdrop': {
      const cells: [number, number, string][] = [
        [0, 4, '#8065ff'], [1, 4, '#8065ff'], [2, 4, '#31b8ff'], [3, 4, '#31b8ff'], [4, 4, '#ff5c8a'], [5, 4, '#ffb547'], [6, 4, '#3ddc97'], [7, 4, '#3ddc97'],
        [0, 3, '#8065ff'], [2, 3, '#31b8ff'], [3, 3, '#31b8ff'], [4, 3, '#ff5c8a'], [5, 3, '#ff5c8a'], [7, 3, '#3ddc97'],
        [4, 0, '#ffb547'], [4, 1, '#ffb547'], [5, 1, '#ffb547'], [5, 2, '#ffb547'],
      ]
      return (
        <g transform="translate(36 12)">
          {cells.map(([x, y, c], i) => (
            <g key={i}>
              <rect x={x * 16} y={y * 16 + 14} width={15} height={15} rx={3} fill={c} />
              <rect x={x * 16 + 2} y={y * 16 + 16} width={11} height={4} rx={1.5} fill="#fff" opacity={0.3} />
            </g>
          ))}
        </g>
      )
    }
    case 'brickbreaker':
      return (
        <g>
          {['#ff5c8a', '#ff9f43', '#ffd35c', '#3ddc97'].map((c, r) =>
            Array.from({ length: 7 }).map((_, i) => <rect key={`${r}-${i}`} x={14 + i * 25} y={14 + r * 11} width={22} height={8} rx={2} fill={c} opacity={r === 1 && i === 3 ? 0.15 : 1} />),
          )}
          <circle cx={98} cy={78} r={5} fill="#fff" />
          <path d="M98 78 L 80 60" stroke="#fff" strokeOpacity={0.25} strokeWidth={4} strokeLinecap="round" />
          <rect x={72} y={100} width={56} height={7} rx={3.5} fill="#fff" />
        </g>
      )
    case 'pong':
      return (
        <g>
          <line x1={100} y1={8} x2={100} y2={112} stroke="#fff" strokeOpacity={0.3} strokeWidth={2} strokeDasharray="6 6" />
          <rect x={22} y={34} width={7} height={40} rx={3.5} fill="#31b8ff" />
          <rect x={22} y={34} width={7} height={40} rx={3.5} fill="#31b8ff" opacity={0.4} filter="blur(4px)" />
          <rect x={171} y={52} width={7} height={40} rx={3.5} fill="#ff4fd8" />
          <circle cx={124} cy={54} r={6} fill="#fff" />
          <text x={70} y={30} fontSize={18} fontWeight={800} fill="#fff" opacity={0.5} fontFamily="monospace">2</text>
          <text x={120} y={30} fontSize={18} fontWeight={800} fill="#fff" opacity={0.5} fontFamily="monospace">1</text>
        </g>
      )
    case 'grid2048': {
      const tiles: [number, number, string, string][] = [
        [0, 0, '2', '#eee4da'], [1, 0, '4', '#ede0c8'], [2, 0, '8', '#f2b179'], [3, 0, '16', '#f59563'],
        [0, 1, '32', '#f67c5f'], [1, 1, '64', '#f65e3b'], [2, 1, '128', '#edcf72'], [3, 1, '2048', '#8065ff'],
      ]
      return (
        <g transform="translate(30 26)">
          {tiles.map(([x, y, n, c]) => (
            <g key={n}>
              <rect x={x * 36} y={y * 36} width={32} height={32} rx={6} fill={c} />
              <text x={x * 36 + 16} y={y * 36 + 21} textAnchor="middle" fontSize={n.length > 3 ? 9 : 12} fontWeight={800} fill={Number(n) > 4 ? '#fff' : '#5c4a3a'}>{n}</text>
            </g>
          ))}
        </g>
      )
    }
    case 'minesweeper': {
      const nums: Record<string, string> = { '1-1': '1', '2-1': '2', '3-2': '1', '1-3': '3', '4-1': '1' }
      const colors: Record<string, string> = { '1': '#31b8ff', '2': '#3ddc97', '3': '#ff5c7a' }
      return (
        <g transform="translate(46 12)">
          {Array.from({ length: 6 }).map((_, x) =>
            Array.from({ length: 5 }).map((__, y) => {
              const k = `${x}-${y}`
              const open = (x + y) % 3 !== 0
              return (
                <g key={k}>
                  <rect x={x * 18} y={y * 18} width={16} height={16} rx={3} fill={open ? '#1c2438' : '#3a4766'} />
                  {nums[k] && <text x={x * 18 + 8} y={y * 18 + 12} textAnchor="middle" fontSize={11} fontWeight={800} fill={colors[nums[k]]}>{nums[k]}</text>}
                </g>
              )
            }),
          )}
          <circle cx={81} cy={81} r={5} fill="#111" stroke="#ff5c7a" strokeWidth={2} />
          <path d="M26 46 v-10 l8 3 -8 3" fill="#ff5c7a" stroke="#ff5c7a" strokeWidth={1.5} />
        </g>
      )
    }
    case 'memory':
      return (
        <g>
          <rect x={54} y={22} width={48} height={70} rx={8} fill="#2a2150" stroke="#fff" strokeOpacity={0.3} transform="rotate(-10 78 57)" />
          <rect x={98} y={24} width={48} height={70} rx={8} fill="#fff" transform="rotate(8 122 59)" />
          <path d="M122 42 l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1z" fill="#ff5c8a" transform="rotate(8 122 59)" />
          <circle cx={78} cy={57} r={10} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={3} transform="rotate(-10 78 57)" />
        </g>
      )
    case 'reaction':
      return (
        <g>
          <circle cx={100} cy={64} r={36} fill="none" stroke="#fff" strokeWidth={6} />
          <rect x={92} y={16} width={16} height={8} rx={2} fill="#fff" />
          <path d="M100 64 L 100 40" stroke="#3ddc97" strokeWidth={5} strokeLinecap="round" />
          <path d="M100 64 L 118 74" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
          <circle cx={100} cy={64} r={4} fill="#fff" />
          <path d="M156 30 l-14 24 h10 l-6 22 18 -30 h-10 l6 -16z" fill="#ffd35c" />
        </g>
      )
    case 'colorrush':
      return (
        <g>
          <text x={100} y={60} textAnchor="middle" fontSize={30} fontWeight={900} fill="#31b8ff" letterSpacing={2}>ROT</text>
          {['#ff5c7a', '#31b8ff', '#3ddc97', '#ffd35c'].map((c, i) => (
            <rect key={c} x={40 + i * 32} y={78} width={26} height={26} rx={8} fill={c} />
          ))}
        </g>
      )
    case 'tictactoe':
      return (
        <g transform="translate(64 14)">
          <path d="M24 0 v92 M48 0 v92 M0 30 h72 M0 61 h72" stroke="#fff" strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
          <path d="M4 4 l16 18 M20 4 l-16 18" stroke="#31b8ff" strokeWidth={5} strokeLinecap="round" />
          <circle cx={36} cy={46} r={9} stroke="#ff5c8a" strokeWidth={5} fill="none" />
          <path d="M52 66 l16 18 M68 66 l-16 18" stroke="#31b8ff" strokeWidth={5} strokeLinecap="round" />
          <path d="M28 35 l16 18 M44 35 l-16 18" stroke="#31b8ff" strokeWidth={5} strokeLinecap="round" opacity={0} />
          <circle cx={60} cy={13} r={9} stroke="#ff5c8a" strokeWidth={5} fill="none" />
          <path d="M2 2 L70 88" stroke="#ffd35c" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
        </g>
      )
    case 'spacedodger':
      return (
        <g>
          {[[20, 20], [60, 100], [150, 16], [180, 70], [40, 60], [120, 96], [170, 104]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.3} fill="#fff" opacity={0.7} />)}
          <path d="M140 30 l12 -4 8 8 -2 12 -12 4 -8 -8z" fill="#6b5a8e" stroke="#a594d0" strokeWidth={1.5} />
          <path d="M40 24 l9 -2 6 6 -2 9 -9 2 -6 -6z" fill="#6b5a8e" stroke="#a594d0" strokeWidth={1.5} />
          <path d="M100 52 l14 34 -14 -7 -14 7z" fill="#e9f1ff" />
          <path d="M100 52 l6 16 h-12z" fill="#31b8ff" />
          <path d="M94 82 l6 18 6 -18" fill="#ffb547" opacity={0.9} />
          <path d="M160 86 l5 -9 5 9 -5 9z" fill="#5dffe1" />
        </g>
      )
    case 'pixelrunner':
      return (
        <g shapeRendering="crispEdges">
          <Px x={0} y={96} w={200} h={24} c="#6b3f2a" />
          <Px x={0} y={92} w={200} h={6} c="#3fae5a" />
          <Px x={130} y={76} w={16} h={16} c="#b07a3c" />
          <Px x={132} y={78} w={12} h={2} c="#d9a35f" />
          <Px x={160} y={84} w={4} h={8} c="#d0d6e6" />
          <Px x={166} y={80} w={4} h={12} c="#d0d6e6" />
          {/* runner */}
          <Px x={62} y={52} w={12} h={10} c="#ffd0a8" />
          <Px x={60} y={48} w={16} h={6} c="#3b2a6b" />
          <Px x={70} y={56} w={2} h={2} c="#111" />
          <Px x={60} y={62} w={14} h={14} c="#31b8ff" />
          <Px x={56} y={76} w={6} h={10} c="#2b3352" />
          <Px x={70} y={76} w={6} h={8} c="#2b3352" />
          <circle cx={104} cy={56} r={6} fill="#ffd35c" />
          <circle cx={120} cy={46} r={6} fill="#ffd35c" />
        </g>
      )
    case 'pixelworlds':
      return (
        <g shapeRendering="crispEdges">
          <Px x={0} y={0} w={200} h={120} c="#7ec8ff" />
          <Px x={0} y={0} w={200} h={40} c="#5aa7f0" />
          <circle cx={160} cy={24} r={11} fill="#fff3b0" />
          <path d="M0 70 L30 40 L52 62 L80 34 L110 66 L140 44 L170 64 L200 46 V80 H0z" fill="#5a8bb8" opacity={0.6} />
          {Array.from({ length: 25 }).map((_, i) => {
            const h = 74 + Math.round(Math.sin(i * 0.7) * 4)
            return (
              <g key={i}>
                <Px x={i * 8} y={h} w={8} h={4} c="#4cc35a" />
                <Px x={i * 8} y={h + 4} w={8} h={2} c="#2f8f3e" />
                <Px x={i * 8} y={h + 6} w={8} h={40} c="#8a5a35" />
              </g>
            )
          })}
          <Px x={0} y={100} w={200} h={20} c="#5d6273" />
          <Px x={40} y={104} w={6} h={4} c="#ffcf4a" />
          <Px x={120} y={108} w={6} h={4} c="#7ef0ff" />
          <Px x={160} y={102} w={6} h={4} c="#c58bff" />
          {/* tree */}
          <Px x={26} y={52} w={6} h={22} c="#6b4426" />
          <Px x={16} y={34} w={26} h={20} c="#2e9b48" />
          <Px x={20} y={30} w={18} h={6} c="#3dbb5a" />
          {/* cabin */}
          <Px x={120} y={52} w={34} h={22} c="#9a6a3c" />
          <Px x={116} y={44} w={42} h={8} c="#6b3f24" />
          <Px x={134} y={62} w={8} h={12} c="#4a2c18" />
          <Px x={124} y={58} w={6} h={6} c="#ffd56a" />
          {/* hero */}
          <Px x={78} y={60} w={8} h={6} c="#ffd0a8" />
          <Px x={77} y={57} w={10} h={4} c="#6b3a1f" />
          <Px x={77} y={66} w={10} h={6} c="#d9483b" />
          <Px x={78} y={72} w={3} h={3} c="#2b3352" />
          <Px x={83} y={72} w={3} h={3} c="#2b3352" />
          <Px x={88} y={58} w={2} h={10} c="#8a5a35" />
          <Px x={86} y={56} w={8} h={3} c="#c9d2e3" />
        </g>
      )
    default:
      return null
  }
}

export function GameArt({ id, className = '' }: { id: string; className?: string }) {
  const meta = GAME_MAP[id]
  const [a, b] = meta?.colors ?? ['#8065ff', '#31b8ff']
  const gid = `ga-${id}`
  return (
    <svg viewBox="0 0 200 120" className={className} preserveAspectRatio="xMidYMid slice" role="img" aria-label={meta?.title}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={a} stopOpacity={0.55} />
          <stop offset="100%" stopColor={b} stopOpacity={0.35} />
        </linearGradient>
        <radialGradient id={`${gid}-r`} cx="0.5" cy="0.4" r="0.7">
          <stop offset="0%" stopColor="#fff" stopOpacity={0.12} />
          <stop offset="100%" stopColor="#000" stopOpacity={0.35} />
        </radialGradient>
      </defs>
      <rect width={200} height={120} fill="#0d1120" />
      <rect width={200} height={120} fill={`url(#${gid})`} />
      <Motif id={id} />
      <rect width={200} height={120} fill={`url(#${gid}-r)`} />
    </svg>
  )
}
