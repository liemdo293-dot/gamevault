import { Suspense } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Spinner } from '../components/ui/Card'
import { GAME_MAP } from '../games/catalog'
import { GameShell } from '../games/GameShell'
import { STANDALONE_COMPONENTS } from '../games/registry'
import NotFound from './NotFound'

export default function Play() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const meta = GAME_MAP[id]
  if (!meta) return <NotFound />
  if (meta.standalone) {
    const Comp = STANDALONE_COMPONENTS[id]
    return (
      <Suspense
        fallback={
          <div className="grid h-dvh place-items-center bg-bg">
            <Spinner />
          </div>
        }
      >
        <Comp onExit={() => navigate(`/game/${id}`)} />
      </Suspense>
    )
  }
  return <GameShell key={id} meta={meta} />
}
