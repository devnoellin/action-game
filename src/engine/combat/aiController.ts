import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import type {
  FighterEntity,
  FighterKindId,
  InputActionFrame,
  PropItemEntity,
  SpecialMoveSlot,
} from '@/engine/types';

const AI_MELEE_REACH_BY_KIND: Partial<Record<FighterKindId, number>> = {
  boss: 115,
  knight: 102,
};
const DEFAULT_AI_MELEE_REACH = 84;
const HEAL_SEEK_HP_RATIO = 0.48;
const HEAL_SEEK_MAX_DISTANCE = 340;
const FOLLOW_LEADER_MIN_DX = 160;
const FOLLOW_LEADER_RUN_DX = 260;

function createIdleInputFrame(): InputActionFrame {
  return {
    moveX: 0,
    moveZ: 0,
    isRunning: false,
    isAttackPressed: false,
    isRangedPressed: false,
    isJumpPressed: false,
    isDefendHeld: false,
    specialTriggered: null,
  };
}

function tryComputeHealSeekFrame(
  fighter: FighterEntity,
  items: PropItemEntity[],
  idleFrame: InputActionFrame,
): InputActionFrame | null {
  if (fighter.hp >= fighter.maxHp * HEAL_SEEK_HP_RATIO) {
    return null;
  }
  const milkItem = findNearestHealingItem(fighter, items);

  if (!milkItem) {
    return null;
  }
  const dx = milkItem.x - fighter.x;
  const dz = milkItem.z - fighter.z;

  return {
    ...idleFrame,
    moveX: Math.abs(dx) > 16 ? Math.sign(dx) : 0,
    moveZ: Math.abs(dz) > 14 ? Math.sign(dz) : 0,
    isRunning: Math.abs(dx) > 120,
    isAttackPressed: Math.abs(dx) < 42 && Math.abs(dz) < 32,
  };
}

function computeFollowLeaderFrame(
  fighter: FighterEntity,
  fighters: FighterEntity[],
  idleFrame: InputActionFrame,
): InputActionFrame {
  const leader = fighters.find(
    (candidate) => candidate.controller === 'p1' && candidate.state !== 'ko',
  );

  if (!leader || fighter.team !== leader.team) {
    return idleFrame;
  }
  const deltaX = leader.x - fighter.x;

  if (Math.abs(deltaX) <= FOLLOW_LEADER_MIN_DX) {
    return idleFrame;
  }

  return {
    ...idleFrame,
    moveX: Math.sign(deltaX),
    moveZ: Math.abs(leader.z - fighter.z) > 45 ? Math.sign(leader.z - fighter.z) : 0,
    isRunning: Math.abs(deltaX) > FOLLOW_LEADER_RUN_DX,
  };
}

function computeArcherFrame(
  fighter: FighterEntity,
  dx: number,
  dz: number,
  absDx: number,
  absDz: number,
  idleFrame: InputActionFrame,
): InputActionFrame {
  if (absDx < 150) {
    return {
      ...idleFrame,
      moveX: dx >= 0 ? -1 : 1,
      moveZ: absDz > 24 ? Math.sign(dz) : 0,
      isRunning: absDx < 90,
    };
  }
  if (absDz > 26) {
    return { ...idleFrame, moveZ: Math.sign(dz) };
  }
  if (absDx < 480 && fighter.aiCooldown <= 0 && fighter.mp >= 50) {
    fighter.facing = dx >= 0 ? 1 : -1;
    fighter.aiCooldown = 1.45;

    return { ...idleFrame, specialTriggered: 'fwd_atk' };
  }

  return { ...idleFrame, moveX: absDx > 380 ? Math.sign(dx) : 0 };
}

function shouldGuardIncomingAttack(
  fighter: FighterEntity,
  target: FighterEntity,
  absDx: number,
  absDz: number,
  isPlayableArchetype: boolean,
): boolean {
  const isTargetAttacking = target.state === 'attack' || target.state === 'skill';

  if (!isTargetAttacking || absDx >= 115 || absDz >= 44) {
    return false;
  }
  const guardChance = fighter.kindId === 'knight' || isPlayableArchetype ? 0.24 : 0.08;

  return Math.random() < guardChance;
}

function tryComputeSpecialFrame(
  fighter: FighterEntity,
  dx: number,
  absDx: number,
  absDz: number,
  hasSpecials: boolean,
  idleFrame: InputActionFrame,
): InputActionFrame | null {
  if (fighter.aiCooldown > 0 || !hasSpecials || absDz >= 48) {
    return null;
  }
  const chosenSpecial = pickAiSpecial(fighter, absDx);

  if (!chosenSpecial) {
    return null;
  }
  fighter.facing = dx >= 0 ? 1 : -1;
  const bossCooldown = fighter.isBossPhaseTwo ? 1.15 : 1.75;

  fighter.aiCooldown = fighter.kindId === 'boss' ? bossCooldown : 1.9;

  return { ...idleFrame, specialTriggered: chosenSpecial };
}

function computeEngagementFrame(
  fighter: FighterEntity,
  target: FighterEntity,
  idleFrame: InputActionFrame,
): InputActionFrame {
  fighter.aiTargetUid = target.uid;
  const dx = target.x - fighter.x;
  const dz = target.z - fighter.z;
  const absDx = Math.abs(dx);
  const absDz = Math.abs(dz);
  const archetype = FIGHTER_ARCHETYPES[fighter.kindId];

  if (shouldGuardIncomingAttack(fighter, target, absDx, absDz, archetype.isPlayable)) {
    fighter.facing = dx >= 0 ? 1 : -1;

    return { ...idleFrame, isDefendHeld: true };
  }

  if (fighter.kindId === 'archer') {
    return computeArcherFrame(fighter, dx, dz, absDx, absDz, idleFrame);
  }

  const specialFrame = tryComputeSpecialFrame(
    fighter,
    dx,
    absDx,
    absDz,
    archetype.specials.length > 0,
    idleFrame,
  );

  if (specialFrame) {
    return specialFrame;
  }

  const attackReach = AI_MELEE_REACH_BY_KIND[fighter.kindId] ?? DEFAULT_AI_MELEE_REACH;

  if (absDx <= attackReach && absDz <= 34) {
    fighter.facing = dx >= 0 ? 1 : -1;
    if (fighter.aiCooldown <= 0) {
      fighter.aiCooldown = fighter.kindId === 'bandit' ? 0.52 : 0.34;

      return { ...idleFrame, isAttackPressed: true };
    }

    return idleFrame;
  }

  const desiredOffset = dx >= 0 ? -62 : 62;
  const moveX = Math.abs(dx + desiredOffset) > 18 ? Math.sign(dx + desiredOffset) : 0;
  const moveZ = absDz > 22 ? Math.sign(dz) : 0;

  return { ...idleFrame, moveX, moveZ, isRunning: absDx > 240 };
}

export function computeAiInputFrame(
  fighter: FighterEntity,
  fighters: FighterEntity[],
  items: PropItemEntity[],
  dt: number,
): InputActionFrame {
  const idleFrame = createIdleInputFrame();

  if (fighter.state === 'ko' || fighter.state === 'knockdown' || fighter.state === 'hurt') {
    return idleFrame;
  }

  fighter.aiCooldown = Math.max(0, fighter.aiCooldown - dt);

  const healFrame = tryComputeHealSeekFrame(fighter, items, idleFrame);

  if (healFrame) {
    return healFrame;
  }

  const target = findNearestOpponent(fighter, fighters);

  if (!target) {
    return computeFollowLeaderFrame(fighter, fighters, idleFrame);
  }

  return computeEngagementFrame(fighter, target, idleFrame);
}

function pickAiSpecial(fighter: FighterEntity, absDx: number): SpecialMoveSlot | null {
  const archetype = FIGHTER_ARCHETYPES[fighter.kindId];
  const affordableMoves = archetype.specials.filter((move) => fighter.mp >= move.mpCost);

  if (affordableMoves.length === 0) {
    return null;
  }

  if (absDx > 210 && absDx < 460) {
    const projectileMove = affordableMoves.find((move) => move.kind === 'projectile');

    if (projectileMove && Math.random() < 0.45) {
      return projectileMove.slot;
    }
  }
  if (absDx > 130 && absDx <= 230) {
    const dashMove = affordableMoves.find((move) => move.kind === 'dash_strike');

    if (dashMove && Math.random() < 0.38) {
      return dashMove.slot;
    }
  }
  if (absDx <= 155) {
    const burstMove = affordableMoves.find((move) => move.kind === 'nova' || move.kind === 'melee_burst');

    if (burstMove && Math.random() < 0.35) {
      return burstMove.slot;
    }
  }

  return null;
}

function findNearestOpponent(fighter: FighterEntity, fighters: FighterEntity[]): FighterEntity | null {
  let closestOpponent: FighterEntity | null = null;
  let closestDistance = Infinity;

  for (const candidate of fighters) {
    if (candidate.team === fighter.team || candidate.state === 'ko') {
      continue;
    }
    const distance = Math.hypot(candidate.x - fighter.x, (candidate.z - fighter.z) * 1.4);

    if (distance < closestDistance) {
      closestDistance = distance;
      closestOpponent = candidate;
    }
  }

  return closestOpponent;
}

function findNearestHealingItem(fighter: FighterEntity, items: PropItemEntity[]): PropItemEntity | null {
  let closestItem: PropItemEntity | null = null;
  let closestDistance = HEAL_SEEK_MAX_DISTANCE;

  for (const item of items) {
    if (item.isCollected || item.kind !== 'milk') {
      continue;
    }
    const distance = Math.hypot(item.x - fighter.x, item.z - fighter.z);

    if (distance < closestDistance) {
      closestDistance = distance;
      closestItem = item;
    }
  }

  return closestItem;
}
