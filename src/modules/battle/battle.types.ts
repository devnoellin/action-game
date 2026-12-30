import type {
  BattleRankGrade,
  BattleResultFighterRow,
  BattleResultSummary,
} from './hud/battleHudHelpers';
import type { GameWorld } from '@/engine/stage/gameWorld';
import type { WorldHudSnapshot } from '@/engine/types';

export interface BattleLoopState {
  world: GameWorld | null;
  rafId: number;
  lastFrameMs: number;
  accumulator: number;
  hudSyncTimer: number;
  hasRecordedOutcome: boolean;
  hasRenderedFrozenFrame: boolean;
  isDisposed: boolean;
}

export type { BattleRankGrade, BattleResultFighterRow, BattleResultSummary, WorldHudSnapshot };
