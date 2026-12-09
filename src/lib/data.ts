import { idb } from './db'
import { getSettings, setSettings, resetSettings, type Settings } from './settings'
import { createInitialState, flushState, getState, migrateState, setState } from './state'
import { refreshDaily } from './progress'

export interface ExportFile {
  app: 'gamevault'
  exportVersion: 1
  exportedAt: string
  state: unknown
  settings: Settings
  worlds: Record<string, unknown>
}

export async function exportAll(): Promise<ExportFile> {
  await flushState()
  const worlds: Record<string, unknown> = {}
  try {
    const keys = await idb.keys('worlds')
    for (const k of keys) worlds[String(k)] = await idb.get('worlds', String(k))
  } catch {
    /* worlds unavailable */
  }
  return { app: 'gamevault', exportVersion: 1, exportedAt: new Date().toISOString(), state: getState(), settings: getSettings(), worlds }
}

export async function importAll(json: string) {
  const data = JSON.parse(json) as Partial<ExportFile>
  if (data.app !== 'gamevault' || data.exportVersion !== 1) throw new Error('Keine gültige GAMEVAULT-Sicherung')
  const state = migrateState(data.state) // validate before touching anything
  if (data.worlds && typeof data.worlds === 'object') {
    await idb.clear('worlds')
    for (const [k, v] of Object.entries(data.worlds)) await idb.set('worlds', k, v)
  }
  setState(state)
  await flushState()
  if (data.settings) setSettings(data.settings)
  refreshDaily()
}

export async function deleteAllData() {
  try {
    await idb.clear('worlds')
    await idb.clear('kv')
  } catch {
    /* ignore */
  }
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('gv-')) localStorage.removeItem(k)
  } catch {
    /* ignore */
  }
  setState(createInitialState())
  await flushState()
  resetSettings()
  refreshDaily()
}
