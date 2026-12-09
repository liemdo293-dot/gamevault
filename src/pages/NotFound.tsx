import { Ghost } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'

export default function NotFound() {
  const navigate = useNavigate()
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <Ghost size={48} className="mx-auto text-accent" />
        <h1 className="mt-4 text-2xl font-black">Seite nicht gefunden</h1>
        <p className="mt-1 text-muted">Diese Seite existiert nicht.</p>
        <Button className="mt-6" onClick={() => navigate('/')}>
          Zum Dashboard
        </Button>
      </div>
    </div>
  )
}
