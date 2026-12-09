import { Database, Download, Gamepad2, Info, Palette, RotateCcw, Trash2, Upload, Volume2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Segmented, Slider, Toggle } from '../components/ui/Controls'
import { ConfirmDialog } from '../components/ui/Dialog'
import { deleteAllData, exportAll, importAll } from '../lib/data'
import { resetStatistics } from '../lib/progress'
import { promptInstall, useInstallAvailable, isStandalone } from '../lib/pwa'
import { ACCENTS, setSettings, useSettings, type TouchMode } from '../lib/settings'
import { playSound } from '../lib/sound'
import { toast } from '../lib/toast'

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4 last:border-0">
      <div className="min-w-0">
        <div className="text-sm font-semibold">{label}</div>
        {hint && <div className="text-xs text-muted">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="mb-1 flex items-center gap-2 font-bold">
        <span className="text-accent">{icon}</span> {title}
      </h2>
      {children}
    </Card>
  )
}

export default function Settings() {
  const s = useSettings()
  const fileRef = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState<null | 'reset' | 'delete' | 'import'>(null)
  const [pendingImport, setPendingImport] = useState<string | null>(null)
  const canInstall = useInstallAvailable()

  const doExport = async () => {
    const data = await exportAll()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gamevault-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast({ kind: 'success', title: 'Export erstellt', body: 'Deine Daten wurden als JSON heruntergeladen.' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-black">Einstellungen</h1>
        <p className="text-sm text-muted">Alle Einstellungen werden lokal auf diesem Gerät gespeichert.</p>
      </div>

      <Section icon={<Palette size={18} />} title="Darstellung">
        <Row label="Farbschema">
          <Segmented value={s.theme} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} onChange={(theme) => setSettings({ theme })} />
        </Row>
        <Row label="Akzentfarbe">
          <div className="flex gap-2">
            {Object.entries(ACCENTS).map(([id, a]) => (
              <button
                key={id}
                aria-label={a.name}
                aria-pressed={s.accent === id}
                onClick={() => setSettings({ accent: id })}
                className={`h-8 w-8 rounded-full ring-offset-2 ring-offset-bg transition ${s.accent === id ? 'ring-2 ring-fg' : ''}`}
                style={{ background: `linear-gradient(135deg, ${a.a}, ${a.b})` }}
              />
            ))}
          </div>
        </Row>
        <Row label="Animationen" hint="Systemeinstellung „Bewegung reduzieren“ wird immer respektiert.">
          <Toggle label="Animationen" checked={s.animations} onChange={(animations) => setSettings({ animations })} />
        </Row>
      </Section>

      <Section icon={<Volume2 size={18} />} title="Sound">
        <Row label="Soundeffekte" hint="Synthetisierte Effekte, keine Musik.">
          <Toggle label="Sound" checked={s.sound} onChange={(sound) => setSettings({ sound })} />
        </Row>
        <Row label={`Lautstärke · ${Math.round(s.volume * 100)}%`}>
          <Slider label="Lautstärke" value={s.volume} onChange={(volume) => setSettings({ volume })} />
        </Row>
        <Row label="Test">
          <Button variant="secondary" size="sm" silent onClick={() => playSound('achievement')} disabled={!s.sound}>
            Sound abspielen
          </Button>
        </Row>
      </Section>

      <Section icon={<Gamepad2 size={18} />} title="Steuerung">
        <Row label="Touch-Steuerung in Minigames" hint="Automatisch auf Touch-Geräten einblenden.">
          <Segmented<TouchMode>
            value={s.touchControls}
            options={[{ value: 'auto', label: 'Auto' }, { value: 'always', label: 'Immer' }, { value: 'never', label: 'Nie' }]}
            onChange={(touchControls) => setSettings({ touchControls })}
          />
        </Row>
        <Row label={`Pixel Worlds: Buttongröße · ${Math.round(s.pwButtonScale * 100)}%`}>
          <Slider label="Buttongröße" min={0.8} max={1.4} step={0.05} value={s.pwButtonScale} onChange={(pwButtonScale) => setSettings({ pwButtonScale })} />
        </Row>
        <Row label="Pixel Worlds: Linkshänder-Layout" hint="Joystick rechts, Aktionen links.">
          <Toggle label="Linkshänder" checked={s.pwLeftHanded} onChange={(pwLeftHanded) => setSettings({ pwLeftHanded })} />
        </Row>
      </Section>

      <Section icon={<Database size={18} />} title="Daten">
        <Row label="Daten exportieren" hint="Profil, Statistiken, Einstellungen und Welten als JSON.">
          <Button variant="secondary" onClick={() => void doExport()}>
            <Download size={16} /> Export
          </Button>
        </Row>
        <Row label="Daten importieren" hint="Ersetzt die aktuellen Daten durch eine Sicherung.">
          <>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                setPendingImport(await f.text())
                setConfirm('import')
              }}
            />
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={16} /> Import
            </Button>
          </>
        </Row>
        <Row label="Statistiken zurücksetzen" hint="Löscht Scores, XP, Achievements und Verlauf. Welten bleiben erhalten.">
          <Button variant="danger" onClick={() => setConfirm('reset')}>
            <RotateCcw size={16} /> Zurücksetzen
          </Button>
        </Row>
        <Row label="Alle lokalen Daten löschen" hint="Inklusive Pixel-Worlds-Spielstände und Einstellungen.">
          <Button variant="danger" onClick={() => setConfirm('delete')}>
            <Trash2 size={16} /> Alles löschen
          </Button>
        </Row>
      </Section>

      <Section icon={<Info size={18} />} title="App">
        <Row label="Installation" hint={isStandalone() ? 'GAMEVAULT läuft als installierte App.' : 'Installiere GAMEVAULT als App – sie funktioniert dann auch offline.'}>
          {canInstall ? (
            <Button onClick={() => void promptInstall()}>
              <Download size={16} /> Installieren
            </Button>
          ) : (
            <span className="text-xs text-muted">{isStandalone() ? 'Installiert' : 'Über das Browser-Menü installierbar'}</span>
          )}
        </Row>
        <Row label="Version">
          <span className="text-sm text-muted">GAMEVAULT {__APP_VERSION__}</span>
        </Row>
      </Section>

      <ConfirmDialog
        open={confirm === 'reset'}
        onClose={() => setConfirm(null)}
        danger
        title="Statistiken zurücksetzen?"
        text="Alle Scores, XP, Level, Achievements und Aktivitäten werden gelöscht. Dies kann nicht rückgängig gemacht werden."
        confirmLabel="Zurücksetzen"
        onConfirm={() => {
          resetStatistics()
          toast({ kind: 'info', title: 'Statistiken zurückgesetzt' })
        }}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        danger
        title="Alle Daten löschen?"
        text="Profil, Statistiken, Einstellungen und alle Pixel-Worlds-Welten werden endgültig gelöscht."
        confirmLabel="Endgültig löschen"
        onConfirm={() => void deleteAllData().then(() => toast({ kind: 'info', title: 'Alle Daten gelöscht' }))}
      />
      <ConfirmDialog
        open={confirm === 'import'}
        onClose={() => {
          setConfirm(null)
          setPendingImport(null)
        }}
        title="Sicherung importieren?"
        text="Deine aktuellen Daten werden durch die Sicherung ersetzt."
        confirmLabel="Importieren"
        onConfirm={() => {
          if (!pendingImport) return
          importAll(pendingImport)
            .then(() => toast({ kind: 'success', title: 'Import erfolgreich' }))
            .catch((e: Error) => toast({ kind: 'error', title: 'Import fehlgeschlagen', body: e.message }))
        }}
      />
    </div>
  )
}
