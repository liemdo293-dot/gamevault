import { GAMES } from '../games/catalog'
import { levelInfo } from './levels'
import type { VaultState } from './state'

export type AchievementIcon =
  | 'play' | 'gamepad' | 'flame' | 'trophy' | 'puzzle' | 'compass' | 'crown' | 'zap' | 'worm' | 'grid' | 'bomb'
  | 'brain' | 'swords' | 'target' | 'calendar' | 'star' | 'clock' | 'footprints' | 'pickaxe' | 'home' | 'map' | 'gem' | 'moon'

export interface AchievementDef {
  id: string
  title: string
  desc: string
  icon: AchievementIcon
  xp: number
  group: 'Vault' | 'Games' | 'Pixel Worlds'
  progress: (s: VaultState) => [number, number]
}

const totalPlays = (s: VaultState) => Object.values(s.games).reduce((a, g) => a + g.plays, 0)
const distinctMini = (s: VaultState) => GAMES.filter((g) => !g.standalone && (s.games[g.id]?.plays ?? 0) > 0).length
const c = (s: VaultState, k: string) => s.counters[k] ?? 0
const wins = (s: VaultState, id: string) => s.games[id]?.wins ?? 0
const best = (s: VaultState, id: string) => s.games[id]?.best ?? null
const totalMs = (s: VaultState) => Object.values(s.games).reduce((a, g) => a + g.totalMs, 0)

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_game', title: 'First Game', desc: 'Schließe dein erstes Spiel ab.', icon: 'play', xp: 20, group: 'Vault', progress: (s) => [totalPlays(s), 1] },
  { id: 'arcade_beginner', title: 'Arcade Beginner', desc: 'Spiele 10 Partien.', icon: 'gamepad', xp: 40, group: 'Vault', progress: (s) => [totalPlays(s), 10] },
  { id: 'dedicated', title: 'Dedicated Player', desc: 'Spiele 100 Partien.', icon: 'flame', xp: 200, group: 'Vault', progress: (s) => [totalPlays(s), 100] },
  { id: 'highscore_hunter', title: 'Highscore Hunter', desc: 'Übertriff einen eigenen Rekord.', icon: 'trophy', xp: 50, group: 'Vault', progress: (s) => [c(s, 'records'), 1] },
  { id: 'puzzle_master', title: 'Puzzle Master', desc: 'Schließe 20 Puzzle-Runden ab.', icon: 'puzzle', xp: 120, group: 'Vault', progress: (s) => [c(s, 'puzzleRounds'), 20] },
  { id: 'game_hopper', title: 'Game Hopper', desc: 'Spiele 6 verschiedene Minigames.', icon: 'compass', xp: 60, group: 'Vault', progress: (s) => [distinctMini(s), 6] },
  { id: 'all_rounder', title: 'All-Rounder', desc: 'Spiele alle 12 Minigames.', icon: 'crown', xp: 150, group: 'Vault', progress: (s) => [distinctMini(s), 12] },
  { id: 'daily_warrior', title: 'Daily Warrior', desc: 'Schließe eine Daily Challenge ab.', icon: 'calendar', xp: 40, group: 'Vault', progress: (s) => [c(s, 'dailyDone'), 1] },
  { id: 'daily_streak', title: 'Challenge Seeker', desc: 'Schließe 10 Daily Challenges ab.', icon: 'star', xp: 150, group: 'Vault', progress: (s) => [c(s, 'dailyDone'), 10] },
  { id: 'level_10', title: 'Rising Star', desc: 'Erreiche Level 10.', icon: 'star', xp: 100, group: 'Vault', progress: (s) => [levelInfo(s.profile.xp).level, 10] },
  { id: 'marathon', title: 'Marathon', desc: 'Spiele insgesamt 1 Stunde.', icon: 'clock', xp: 100, group: 'Vault', progress: (s) => [Math.floor(totalMs(s) / 60000), 60] },
  { id: 'snake_charmer', title: 'Snake Charmer', desc: 'Erreiche 300 Punkte in Snake Arena.', icon: 'worm', xp: 50, group: 'Games', progress: (s) => [Math.min(best(s, 'snake') ?? 0, 300), 300] },
  { id: 'line_clearer', title: 'Line Clearer', desc: 'Räume 4 Reihen auf einmal in Block Drop.', icon: 'grid', xp: 60, group: 'Games', progress: (s) => [c(s, 'blockdrop_max_combo'), 4] },
  { id: 'tile_2048', title: '2048!', desc: 'Erreiche die 2048-Kachel.', icon: 'grid', xp: 150, group: 'Games', progress: (s) => [Math.min(c(s, 'grid2048_max_tile'), 2048), 2048] },
  { id: 'deminer', title: 'Deminer', desc: 'Gewinne eine Runde Minesweeper.', icon: 'bomb', xp: 50, group: 'Games', progress: (s) => [wins(s, 'minesweeper'), 1] },
  { id: 'memory_ace', title: 'Memory Ace', desc: 'Löse ein Memory-Spiel.', icon: 'brain', xp: 30, group: 'Games', progress: (s) => [wins(s, 'memory'), 1] },
  { id: 'pong_champion', title: 'Pong Champion', desc: 'Gewinne ein Match gegen die KI.', icon: 'swords', xp: 50, group: 'Games', progress: (s) => [c(s, 'pong_cpu_wins'), 1] },
  { id: 'lightning', title: 'Lightning Reflexes', desc: 'Reaktionsschnitt unter 250 ms.', icon: 'zap', xp: 80, group: 'Games', progress: (s) => [best(s, 'reaction') !== null && (best(s, 'reaction') as number) < 250 ? 1 : 0, 1] },
  { id: 'tactician', title: 'Tactician', desc: 'Besiege die Tic-Tac-Toe-KI.', icon: 'target', xp: 40, group: 'Games', progress: (s) => [c(s, 'tictactoe_cpu_wins'), 1] },
  { id: 'first_steps', title: 'First Steps', desc: 'Betrete deine erste Welt.', icon: 'footprints', xp: 20, group: 'Pixel Worlds', progress: (s) => [c(s, 'pw_entered'), 1] },
  { id: 'miner', title: 'Miner', desc: 'Baue 100 Blöcke ab.', icon: 'pickaxe', xp: 60, group: 'Pixel Worlds', progress: (s) => [c(s, 'pw_mined'), 100] },
  { id: 'builder', title: 'Builder', desc: 'Errichte dein erstes Gebäude.', icon: 'home', xp: 80, group: 'Pixel Worlds', progress: (s) => [c(s, 'pw_buildings'), 1] },
  { id: 'explorer', title: 'Explorer', desc: 'Entdecke drei Biome.', icon: 'map', xp: 60, group: 'Pixel Worlds', progress: (s) => [c(s, 'pw_biomes'), 3] },
  { id: 'collector', title: 'Collector', desc: 'Sammle 20 verschiedene Ressourcen.', icon: 'gem', xp: 100, group: 'Pixel Worlds', progress: (s) => [c(s, 'pw_resources'), 20] },
  { id: 'survivor', title: 'Survivor', desc: 'Überstehe eine Nacht.', icon: 'moon', xp: 80, group: 'Pixel Worlds', progress: (s) => [c(s, 'pw_nights'), 1] },
]

export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]))

export function isUnlockable(a: AchievementDef, s: VaultState) {
  const [cur, max] = a.progress(s)
  return cur >= max
}
