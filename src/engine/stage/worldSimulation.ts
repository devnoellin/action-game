import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { arcadeAudio } from '@/engine/core/audioSynth';
import {
  clampFighterToBounds,
  isWithin25DStrikeBox,
  stepFighterVerticalPhysics,
} from '@/engine/combat/combatPhysics';
import { spawnBurstSparks, tryCastSpecialMove } from '@/engine/combat/specialMoves';
import {
  applyDamageToTarget,
  fireLightRangedShot,
  performBasicMeleeAttack,
  throwHeldWeapon,
  tryPickupNearbyItem,
  type CombatEventCallbacks,
} from '@/engine/combat/combatSystem';
import type {
  FighterArchetype,
  FighterEntity,
  FloatingNumber,
  HazardZoneEntity,
  HudBannerPayload,
  InputActionFrame,
  ParticleEffect,
  ProjectileEntity,
  PropItemEntity,
  StageConfig,
} from '@/engine/types';

export { stepProjectilesAndHazards } from '@/engine/stage/projectileHazardSystem';

const BOSS_MP_REGEN_PER_SEC = 42;
const HERO_MP_REGEN_PER_SEC = 34;
const BOSS_PHASE_TWO_HP_RATIO = 0.5;
const FREEZE_SPEED_FACTOR = 0.52;
const BOSS_PHASE_TWO_SPEED_BOOST = 1.24;
const LIGHT_RANGED_MP_COST = 18;

export interface WorldStepContext {
  stage: StageConfig;
  fighters: FighterEntity[];
  projectiles: ProjectileEntity[];
  hazards: HazardZoneEntity[];
  items: PropItemEntity[];
  particles: ParticleEffect[];
  floatingNumbers: FloatingNumber[];
  nextUid: () => string;
  combatCallbacks: CombatEventCallbacks;
  onShake: (intensity: number) => void;
  onBanner: (banner: HudBannerPayload, duration?: number) => void;
}

function createSpecialCastContext(stepContext: WorldStepContext) {
  return {
    projectiles: stepContext.projectiles,
    hazards: stepContext.hazards,
    particles: stepContext.particles,
    floatingNumbers: stepContext.floatingNumbers,
    nextUid: stepContext.nextUid,
    onShake: stepContext.onShake,
    onBanner: (banner: HudBannerPayload) => stepContext.onBanner(banner, 1.8),
    applyAreaHit: (
      attacker: FighterEntity,
      rangeX: number,
      zTolerance: number,
      damage: number,
      knockbackX: number,
      launchY: number,
      isCentered: boolean,
      freezeSeconds: number,
    ) => {
      for (const target of stepContext.fighters) {
        if (target.uid === attacker.uid || target.team === attacker.team) {
          continue;
        }
        if (isWithin25DStrikeBox(attacker, target, rangeX, zTolerance, isCentered)) {
          applyDamageToTarget(
            attacker,
            target,
            damage,
            knockbackX,
            launchY,
            freezeSeconds,
            stepContext.combatCallbacks,
          );
        }
      }
    },
  };
}

function tickFighterTimersAndBossPhase(
  fighter: FighterEntity,
  dt: number,
  stepContext: WorldStepContext,
): void {
  fighter.hitFlashTimer = Math.max(0, fighter.hitFlashTimer - dt);
  fighter.invincibleTimer = Math.max(0, fighter.invincibleTimer - dt);
  fighter.freezeTimer = Math.max(0, fighter.freezeTimer - dt);
  fighter.comboWindow = Math.max(0, fighter.comboWindow - dt);
  if (fighter.comboWindow === 0) {
    fighter.comboStep = 0;
  }

  if (fighter.state !== 'ko') {
    const mpRegen = fighter.kindId === 'boss' ? BOSS_MP_REGEN_PER_SEC : HERO_MP_REGEN_PER_SEC;

    fighter.mp = Math.min(fighter.maxMp, fighter.mp + mpRegen * dt);
  }

  const shouldTriggerPhaseTwo =
    fighter.kindId === 'boss' &&
    !fighter.isBossPhaseTwo &&
    fighter.hp > 0 &&
    fighter.hp <= fighter.maxHp * BOSS_PHASE_TWO_HP_RATIO;

  if (shouldTriggerPhaseTwo) {
    fighter.isBossPhaseTwo = true;
    fighter.invincibleTimer = 0.8;
    stepContext.onShake(14);
    arcadeAudio.playSpecial('dark');
    spawnBurstSparks(stepContext.particles, fighter.x, fighter.y - 60, fighter.z, 0xc8433b, 26);
    stepContext.onBanner({ key: 'battle.banner.bossPhaseTwo' }, 2.4);
  }
}

function stepRecoveringState(
  fighter: FighterEntity,
  dt: number,
  minX: number,
  maxX: number,
  stepContext: WorldStepContext,
): void {
  fighter.stateTimer -= dt;
  fighter.x += fighter.vx * dt;
  fighter.vx *= Math.pow(0.06, dt);
  stepFighterVerticalPhysics(fighter, dt);
  clampFighterToBounds(fighter, stepContext.stage, minX, maxX);

  if (fighter.stateTimer > 0 || fighter.y < 0) {
    return;
  }
  if (fighter.state === 'knockdown') {
    fighter.state = 'getup';
    fighter.stateTimer = 0.25;
    fighter.invincibleTimer = 0.75;
  } else {
    fighter.state = 'idle';
  }
}

function stepAttackOrSkillState(
  fighter: FighterEntity,
  dt: number,
  minX: number,
  maxX: number,
  stepContext: WorldStepContext,
): void {
  fighter.stateTimer -= dt;
  fighter.x += fighter.vx * dt;
  fighter.vx *= Math.pow(0.15, dt);
  stepFighterVerticalPhysics(fighter, dt);
  clampFighterToBounds(fighter, stepContext.stage, minX, maxX);

  const isMeleeSwing = fighter.state === 'attack' || fighter.state === 'dash_attack';

  if (isMeleeSwing && !fighter.hasHitCurrentSwing && fighter.stateTimer <= 0.16) {
    fighter.hasHitCurrentSwing = true;
    performBasicMeleeAttack(fighter, stepContext.fighters, stepContext.combatCallbacks);
  }

  if (fighter.stateTimer <= 0) {
    fighter.state = fighter.y < 0 ? 'jump' : 'idle';
    fighter.activeSkillSlot = null;
  }
}

function stepLockedActionState(
  fighter: FighterEntity,
  dt: number,
  minX: number,
  maxX: number,
  stepContext: WorldStepContext,
): boolean {
  if (fighter.state === 'ko') {
    fighter.x += fighter.vx * dt;
    fighter.vx *= Math.pow(0.08, dt);
    stepFighterVerticalPhysics(fighter, dt);
    clampFighterToBounds(fighter, stepContext.stage, minX, maxX);

    return true;
  }

  if (fighter.state === 'hurt' || fighter.state === 'knockdown' || fighter.state === 'getup') {
    stepRecoveringState(fighter, dt, minX, maxX, stepContext);

    return true;
  }

  if (fighter.state === 'attack' || fighter.state === 'dash_attack' || fighter.state === 'skill') {
    stepAttackOrSkillState(fighter, dt, minX, maxX, stepContext);

    return true;
  }

  return false;
}

function tryHandleRangedInput(fighter: FighterEntity, stepContext: WorldStepContext): boolean {
  if (fighter.heldItemKind) {
    fighter.state = 'attack';
    fighter.stateTimer = 0.28;
    fighter.hasHitCurrentSwing = true;
    fighter.vx = 0;
    fighter.vz = 0;
    throwHeldWeapon(fighter, stepContext.combatCallbacks);

    return true;
  }

  if (tryCastSpecialMove(fighter, 'fwd_atk', createSpecialCastContext(stepContext))) {
    return true;
  }

  if (fireLightRangedShot(fighter, stepContext.combatCallbacks, LIGHT_RANGED_MP_COST)) {
    fighter.state = 'skill';
    fighter.stateTimer = 0.26;
    fighter.vx = 0;
    fighter.vz = 0;

    return true;
  }

  return false;
}

function startMeleeAttackSwing(fighter: FighterEntity, archetype: FighterArchetype): void {
  const isDash = fighter.state === 'run';

  fighter.state = isDash ? 'dash_attack' : 'attack';
  fighter.stateTimer = isDash ? 0.3 : 0.24;
  fighter.hasHitCurrentSwing = false;
  fighter.comboStep = fighter.comboWindow > 0 ? Math.min(3, fighter.comboStep + 1) : 1;
  fighter.comboWindow = 0.65;
  fighter.vx = isDash ? fighter.facing * archetype.runSpeed * 0.92 : fighter.facing * 55;
  fighter.vz = 0;
}

function tryHandleCombatActionInput(
  fighter: FighterEntity,
  frame: InputActionFrame,
  archetype: FighterArchetype,
  stepContext: WorldStepContext,
): boolean {
  if (
    frame.specialTriggered &&
    tryCastSpecialMove(fighter, frame.specialTriggered, createSpecialCastContext(stepContext))
  ) {
    return true;
  }

  if (frame.isDefendHeld && fighter.y >= 0) {
    fighter.state = 'defend';
    fighter.vx = 0;
    fighter.vz = 0;
    if (frame.moveX !== 0) {
      fighter.facing = frame.moveX > 0 ? 1 : -1;
    }

    return true;
  }

  if (frame.isRangedPressed && tryHandleRangedInput(fighter, stepContext)) {
    return true;
  }

  if (!frame.isAttackPressed) {
    return false;
  }
  if (fighter.y >= 0 && tryPickupNearbyItem(fighter, stepContext.items, stepContext.floatingNumbers)) {
    return true;
  }
  startMeleeAttackSwing(fighter, archetype);

  return true;
}

function spawnDustBurst(
  particles: ParticleEffect[],
  fighter: FighterEntity,
  count: number,
  color: number,
  life: number,
): void {
  const halfSpan = (count - 1) / 2;

  for (let idx = 0; idx < count; idx += 1) {
    const offset = idx - halfSpan;

    particles.push({
      x: fighter.x + offset * 14,
      y: -4,
      z: fighter.z,
      vx: offset * 38,
      vy: -20 - Math.random() * 24,
      size: 6 + Math.random() * 4,
      color,
      life,
      maxLife: life,
      kind: 'dust',
      rotation: 0,
    });
  }
}

function maybeSpawnSprintDust(
  fighter: FighterEntity,
  isRunning: boolean,
  particles: ParticleEffect[],
): void {
  if (!isRunning || fighter.y < 0 || Math.random() >= 0.24) {
    return;
  }
  particles.push({
    x: fighter.x - fighter.facing * 20,
    y: -5,
    z: fighter.z,
    vx: -fighter.facing * 45,
    vy: -15 - Math.random() * 18,
    size: 5 + Math.random() * 4,
    color: 0xd2c3aa,
    life: 0.24,
    maxLife: 0.24,
    kind: 'dust',
    rotation: 0,
  });
}

function resolveLocomotionState(fighter: FighterEntity, frame: InputActionFrame): FighterEntity['state'] {
  if (fighter.y < 0) {
    return 'jump';
  }
  if (frame.moveX !== 0 || frame.moveZ !== 0) {
    return frame.isRunning ? 'run' : 'walk';
  }

  return 'idle';
}

function stepLocomotion(
  fighter: FighterEntity,
  frame: InputActionFrame,
  archetype: FighterArchetype,
  dt: number,
  minX: number,
  maxX: number,
  stepContext: WorldStepContext,
): void {
  if (frame.isJumpPressed && fighter.y >= 0) {
    fighter.vy = -archetype.jumpForce;
    fighter.state = 'jump';
    arcadeAudio.playJump();
    spawnDustBurst(stepContext.particles, fighter, 4, 0xd6c7ad, 0.28);
  }

  const slowFactor = fighter.freezeTimer > 0 ? FREEZE_SPEED_FACTOR : 1.0;
  const phaseBoost = fighter.isBossPhaseTwo ? BOSS_PHASE_TWO_SPEED_BOOST : 1.0;
  const speedX = (frame.isRunning ? archetype.runSpeed : archetype.walkSpeed) * slowFactor * phaseBoost;
  const speedZ = archetype.walkSpeed * 0.72 * slowFactor * phaseBoost;

  fighter.vx = frame.moveX * speedX;
  fighter.vz = frame.moveZ * speedZ;
  if (frame.moveX !== 0) {
    fighter.facing = frame.moveX > 0 ? 1 : -1;
  }

  fighter.x += fighter.vx * dt;
  fighter.z += fighter.vz * dt;
  const hasJustLanded = stepFighterVerticalPhysics(fighter, dt);

  clampFighterToBounds(fighter, stepContext.stage, minX, maxX);

  if (hasJustLanded) {
    spawnDustBurst(stepContext.particles, fighter, 5, 0xc8b89d, 0.3);
  }
  maybeSpawnSprintDust(fighter, frame.isRunning, stepContext.particles);
  fighter.state = resolveLocomotionState(fighter, frame);
}

export function stepFighterState(
  fighter: FighterEntity,
  frame: InputActionFrame,
  dt: number,
  minX: number,
  maxX: number,
  stepContext: WorldStepContext,
): void {
  const archetype = FIGHTER_ARCHETYPES[fighter.kindId];

  tickFighterTimersAndBossPhase(fighter, dt, stepContext);

  if (stepLockedActionState(fighter, dt, minX, maxX, stepContext)) {
    return;
  }
  if (tryHandleCombatActionInput(fighter, frame, archetype, stepContext)) {
    return;
  }

  stepLocomotion(fighter, frame, archetype, dt, minX, maxX, stepContext);
}
