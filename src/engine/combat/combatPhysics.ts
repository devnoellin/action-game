import type { FighterEntity, StageConfig } from '@/engine/types';

export const GRAVITY = 1720;
export const VIEWPORT_WIDTH = 1280;
export const VIEWPORT_HEIGHT = 720;

const KNOCKDOWN_BOUNCE_MIN_VY = 220;
const KNOCKDOWN_BOUNCE_RESTITUTION = 0.34;
const KNOCKDOWN_BOUNCE_VX_DAMPING = 0.55;
const STRIKE_VERTICAL_TOLERANCE = 95;
const STRIKE_BEHIND_PADDING = -24;

export function getStageZBoundsAtX(stage: StageConfig, x: number): { zMin: number; zMax: number } {
  const bridge = stage.narrowBridgeRange;

  if (bridge && x >= bridge.startX && x <= bridge.endX) {
    return {
      zMin: bridge.zMin,
      zMax: bridge.zMax,
    };
  }

  return { zMin: stage.zMin, zMax: stage.zMax };
}

export function clampFighterToBounds(
  fighter: FighterEntity,
  stage: StageConfig,
  minX: number,
  maxX: number,
): void {
  fighter.x = Math.max(minX, Math.min(maxX, fighter.x));
  const { zMin, zMax } = getStageZBoundsAtX(stage, fighter.x);

  fighter.z = Math.max(zMin, Math.min(zMax, fighter.z));
}

export function stepFighterVerticalPhysics(fighter: FighterEntity, dt: number): boolean {
  if (fighter.y >= 0 && fighter.vy === 0) {
    return false;
  }

  fighter.vy += GRAVITY * dt;
  fighter.y += fighter.vy * dt;

  if (fighter.y < 0) {
    return false;
  }

  fighter.y = 0;
  if (fighter.state === 'knockdown' && fighter.vy > KNOCKDOWN_BOUNCE_MIN_VY) {
    fighter.vy = -fighter.vy * KNOCKDOWN_BOUNCE_RESTITUTION;
    fighter.vx *= KNOCKDOWN_BOUNCE_VX_DAMPING;

    return false;
  }

  fighter.vy = 0;

  return true;
}

export function isWithin25DStrikeBox(
  attacker: FighterEntity,
  target: FighterEntity,
  reachX: number,
  zTolerance: number,
  isCenteredAoe: boolean,
): boolean {
  if (target.state === 'ko' || target.invincibleTimer > 0) {
    return false;
  }
  if (Math.abs(attacker.z - target.z) > zTolerance) {
    return false;
  }
  if (Math.abs(attacker.y - target.y) > STRIKE_VERTICAL_TOLERANCE) {
    return false;
  }

  const dx = target.x - attacker.x;

  if (isCenteredAoe) {
    return Math.abs(dx) <= reachX;
  }

  const forwardDx = dx * attacker.facing;

  return forwardDx >= STRIKE_BEHIND_PADDING && forwardDx <= reachX;
}
