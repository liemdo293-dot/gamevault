import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { GameProps, StandaloneGameProps } from './types'

// Every game is code-split: it is only downloaded when first opened
// (and precached by the service worker for offline play).
export const GAME_COMPONENTS: Record<string, LazyExoticComponent<ComponentType<GameProps>>> = {
  snake: lazy(() => import('./snake/SnakeArena')),
  blockdrop: lazy(() => import('./blockdrop/BlockDrop')),
  brickbreaker: lazy(() => import('./brickbreaker/BrickBreaker')),
  pong: lazy(() => import('./pong/NeonPong')),
  grid2048: lazy(() => import('./grid2048/Grid2048')),
  minesweeper: lazy(() => import('./minesweeper/Minesweeper')),
  memory: lazy(() => import('./memory/MemoryFlip')),
  reaction: lazy(() => import('./reaction/ReactionRush')),
  colorrush: lazy(() => import('./colorrush/ColorRush')),
  tictactoe: lazy(() => import('./tictactoe/TicTacToe')),
  spacedodger: lazy(() => import('./spacedodger/SpaceDodger')),
  pixelrunner: lazy(() => import('./pixelrunner/PixelRunner')),
}

export const STANDALONE_COMPONENTS: Record<string, LazyExoticComponent<ComponentType<StandaloneGameProps>>> = {
  pixelworlds: lazy(() => import('./pixel-worlds/PixelWorlds')),
}
