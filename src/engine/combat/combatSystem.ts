import { t } from '@/core/i18n';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { arcadeAudio } from '@/engine/core/audioSynth';
import { isWithin25DStrikeBox } from '@/engine/combat/combatPhysics';
import { spawnCrateLoot, throwHeldWeapon } from '@/engine/combat/itemInteraction';
import { spawnBurstSparks } from '@/engine/combat/specialMoves';
import type {
  FighterEntity,
  FighterKindId,
  FloatingNumber,
  ParticleEffect,
  ProjectileEntity,
  PropItemEntity,
} from '@/engine/types';

export { throwHeldWeapon, tryPickupNearbyItem } from '@/engine/combat/itemInteraction';

export interface CombatEventCallbacks {
  particles: ParticleEffect[];
  floatingNumbers: FloatingNumber[];
  projectiles: ProjectileEntity[];
  items: PropItemEntity[];
  nextUid: () => string;
  onHitstop: (seconds: number) => void;
  onShake: (intensity: number) => void;
  onComboIncrement: (attacker: FighterEntity) => void;
  onKoRecorded: (attacker: FighterEntity, victim: FighterEntity) => void;
}

interface LightShotConfig {
  kind: ProjectileEntity['kind'];
  speed: number;
  damageMultiplier: number;
  radius: number;
  freezeDuration: number;
  audioElement: 'fire' | 'ice' | 'wind' | 'thunder';
}

const LIGHT_SHOT_CONFIGS: Partial<Record<FighterKindId, LightShotConfig>> = {
  frost: { kind: 'ice_bolt', speed: 580, damageMultiplier: 1.08, radius: 19, freezeDuration: 0.65, audioElement: 'ice' },
  zephyr: { kind: 'wind_blade', speed: 610, damageMultiplier: 0.92, radius: 24, freezeDuration: 0, audioElement: 'wind' },
  volt: { kind: 'thunder_wave', speed: 460, damageMultiplier: 0.92, radius: 24, freezeDuration: 0, audioElement: 'thunder' },
};

const DEFAULT_LIGHT_SHOT: LightShotConfig = {
  kind: 'fireball',
  speed: 530,
  damageMultiplier: 0.92,
  radius: 19,
  freezeDuration: 0,
  audioElement: 'fire',
};

const WEAPON_MELEE_STATS: Record<'sword' | 'bat', { bonusDamage: number; reachX: number }> = {
  sword: { bonusDamage: 24, reachX: 125 },
  bat: { bonusDamage: 16, reachX: 112 },
};

const BASE_MELEE_REACH_X = 92;
const FINISHER_DAMAGE_MULTIPLIER = 1.45;
const BLOCKED_DAMAGE_MULTIPLIER = 0.22;
const HEAVY_HIT_DAMAGE_THRESHOLD = 65;
const HEAVY_HIT_LAUNCH_THRESHOLD = -280;

function handleBlockedImpact(
  target: FighterEntity,
  pushDir: 1 | -1,
  knockbackX: number,
  finalDamage: number,
  callbacks: CombatEventCallbacks,
): void {
  target.vx = pushDir * knockbackX * 0.35;
  arcadeAudio.playBlock();
  spawnBurstSparks(callbacks.particles, target.x, target.y - 50, target.z, 0x9ed8ec, 6);
  callbacks.floatingNumbers.push({
    x: target.x,
    y: target.y - 98,
    z: target.z,
    text: t('battle.floating.blocked', { damage: finalDamage }),
    color: '#9ED8EC',
    life: 0.65,
    maxLife: 0.65,
    isCritical: false,
  });
}

function dropHeldWeaponOnKnockdown(
  target: FighterEntity,
  pushDir: 1 | -1,
  callbacks: CombatEventCallbacks,
): void {
  if (!target.heldItemKind) {
    return;
  }
  const droppedWeapon = target.heldItemKind;

  target.heldItemKind = null;
  target.heldItemDurability = 0;
  callbacks.items.push({
    uid: callbacks.nextUid(),
    kind: droppedWeapon,
    x: target.x - pushDir * 24,
    y: -48,
    z: target.z,
    vy: -220,
    hp: 1,
    isCollected: false,
    bobPhase: 0,
  });
}

function applyPostHitReaction(
  attacker: FighterEntity,
  target: FighterEntity,
  pushDir: 1 | -1,
  knockbackX: number,
  launchY: number,
  isHeavyHit: boolean,
  callbacks: CombatEventCallbacks,
): void {
  if (target.hp <= 0) {
    target.state = 'ko';
    target.stateTimer = 2.0;
    target.vx = pushDir * Math.max(280, knockbackX);
    target.vy = Math.min(-340, launchY);
    target.heldItemKind = null;
    attacker.kills += 1;
    callbacks.onKoRecorded(attacker, target);

    return;
  }

  const isArmoredArchetype = target.kindId === 'knight' || target.kindId === 'boss';
  const isActing = target.state === 'attack' || target.state === 'skill';

  if (isArmoredArchetype && isActing && !isHeavyHit) {
    return;
  }

  if (isHeavyHit || target.y < -15) {
    target.state = 'knockdown';
    target.stateTimer = 0.95;
    target.vx = pushDir * knockbackX;
    target.vy = Math.min(-240, launchY);
    dropHeldWeaponOnKnockdown(target, pushDir, callbacks);

    return;
  }

  target.state = 'hurt';
  target.stateTimer = 0.24;
  target.vx = pushDir * knockbackX * 0.55;
}

function isAttackBlocked(attacker: FighterEntity, target: FighterEntity): boolean {
  if (target.state !== 'defend') {
    return false;
  }
  const isFacingRightHit = attacker.x >= target.x && target.facing === 1;
  const isFacingLeftHit = attacker.x < target.x && target.facing === -1;

  return isFacingRightHit || isFacingLeftHit;
}

function emitDirectHitFeedback(
  attacker: FighterEntity,
  target: FighterEntity,
  finalDamage: number,
  isHeavyHit: boolean,
  callbacks: CombatEventCallbacks,
): void {
  arcadeAudio.playHit(isHeavyHit);
  callbacks.onHitstop(isHeavyHit ? 0.065 : 0.032);
  callbacks.onShake(isHeavyHit ? 9 : 4);
  callbacks.onComboIncrement(attacker);

  spawnBurstSparks(
    callbacks.particles,
    target.x,
    target.y - 56,
    target.z,
    isHeavyHit ? 0xe88b3c : 0xe3c37d,
    isHeavyHit ? 14 : 7,
  );

  callbacks.floatingNumbers.push({
    x: target.x + (Math.random() - 0.5) * 24,
    y: target.y - 102,
    z: target.z,
    text: `-${finalDamage}`,
    color: isHeavyHit ? '#E3C37D' : '#F1F5F9',
    life: 0.78,
    maxLife: 0.78,
    isCritical: isHeavyHit,
  });
}

export function applyDamageToTarget(
  attacker: FighterEntity,
  target: FighterEntity,
  rawDamage: number,
  knockbackX: number,
  launchY: number,
  freezeSeconds: number,
  callbacks: CombatEventCallbacks,
): void {
  if (target.state === 'ko' || target.invincibleTimer > 0) {
    return;
  }

  const targetArchetype = FIGHTER_ARCHETYPES[target.kindId];
  const isBlocked = isAttackBlocked(attacker, target);
  const damageFactor = isBlocked ? BLOCKED_DAMAGE_MULTIPLIER : 1.0;
  const finalDamage = Math.max(4, Math.round((rawDamage / targetArchetype.defense) * damageFactor));

  target.hp = Math.max(0, target.hp - finalDamage);
  target.mp = Math.min(target.maxMp, target.mp + (isBlocked ? 22 : 16));
  attacker.mp = Math.min(attacker.maxMp, attacker.mp + 14);
  attacker.damageDealt += finalDamage;

  const pushDir: 1 | -1 = target.x >= attacker.x ? 1 : -1;

  if (isBlocked) {
    handleBlockedImpact(target, pushDir, knockbackX, finalDamage, callbacks);

    return;
  }

  target.hitFlashTimer = 0.12;
  if (freezeSeconds > 0 && !targetArchetype.isBoss) {
    target.freezeTimer = Math.max(target.freezeTimer, freezeSeconds);
  }

  const isHeavyHit = rawDamage >= HEAVY_HIT_DAMAGE_THRESHOLD || launchY <= HEAVY_HIT_LAUNCH_THRESHOLD;

  emitDirectHitFeedback(attacker, target, finalDamage, isHeavyHit, callbacks);
  applyPostHitReaction(attacker, target, pushDir, knockbackX, launchY, isHeavyHit, callbacks);
}

export function fireLightRangedShot(
  attacker: FighterEntity,
  callbacks: CombatEventCallbacks,
  mpCost: number,
): boolean {
  if (attacker.mp < mpCost) {
    return false;
  }
  attacker.mp = Math.max(0, attacker.mp - mpCost);

  const archetype = FIGHTER_ARCHETYPES[attacker.kindId];
  const shotSpec = LIGHT_SHOT_CONFIGS[attacker.kindId] ?? DEFAULT_LIGHT_SHOT;

  arcadeAudio.playSpecial(shotSpec.audioElement);

  callbacks.projectiles.push({
    uid: callbacks.nextUid(),
    ownerUid: attacker.uid,
    team: attacker.team,
    kind: shotSpec.kind,
    x: attacker.x + attacker.facing * 44,
    y: shotSpec.kind === 'thunder_wave' ? -18 : attacker.y - 54,
    z: attacker.z,
    vx: attacker.facing * shotSpec.speed,
    vy: 0,
    vz: 0,
    radius: shotSpec.radius,
    damage: Math.round(archetype.baseAttack * shotSpec.damageMultiplier),
    knockbackX: 195,
    launchY: -120,
    life: 1.05,
    maxLife: 1.05,
    color: archetype.elementColor,
    isPiercing: false,
    isHoming: false,
    freezeDuration: shotSpec.freezeDuration,
    hitUids: [],
  });

  return true;
}

function shouldFrostAutoShootRanged(
  attacker: FighterEntity,
  fighters: FighterEntity[],
): boolean {
  if (attacker.kindId !== 'frost' || attacker.heldItemKind) {
    return false;
  }

  return !fighters.some(
    (candidate) =>
      candidate.team !== attacker.team &&
      candidate.state !== 'ko' &&
      Math.abs(candidate.z - attacker.z) <= 52 &&
      (candidate.x - attacker.x) * attacker.facing >= -20 &&
      (candidate.x - attacker.x) * attacker.facing <= 112,
  );
}

function applyMeleeHitsToCrates(
  attacker: FighterEntity,
  reachX: number,
  damage: number,
  callbacks: CombatEventCallbacks,
): void {
  for (const item of callbacks.items) {
    if (item.isCollected || item.kind !== 'crate' || Math.abs(item.z - attacker.z) > 48) {
      continue;
    }
    const forwardDistance = (item.x - attacker.x) * attacker.facing;

    if (forwardDistance < -15 || forwardDistance > reachX + 10) {
      continue;
    }
    item.hp -= damage;
    arcadeAudio.playHit(false);
    spawnBurstSparks(callbacks.particles, item.x, -30, item.z, 0xc99d44, 10);
    if (item.hp <= 0) {
      item.isCollected = true;
      spawnCrateLoot(item, callbacks);
    }
  }
}

function spawnMeleeSlashParticle(
  attacker: FighterEntity,
  elementColor: number,
  callbacks: CombatEventCallbacks,
): void {
  const isSword = attacker.heldItemKind === 'sword';

  callbacks.particles.push({
    x: attacker.x + attacker.facing * 52,
    y: attacker.y - 54,
    z: attacker.z,
    vx: attacker.facing * 80,
    vy: 0,
    size: isSword ? 54 : 38,
    color: isSword ? 0x9ed8ec : elementColor,
    life: 0.14,
    maxLife: 0.14,
    kind: 'slash',
    rotation: attacker.facing === 1 ? 0 : Math.PI,
  });
}

function applyMeleeHitsToFighters(
  attacker: FighterEntity,
  fighters: FighterEntity[],
  reachX: number,
  zTolerance: number,
  damage: number,
  knockbackX: number,
  launchY: number,
  callbacks: CombatEventCallbacks,
): boolean {
  let hasLandedHit = false;

  for (const target of fighters) {
    if (target.uid === attacker.uid || target.team === attacker.team) {
      continue;
    }
    if (isWithin25DStrikeBox(attacker, target, reachX, zTolerance, false)) {
      applyDamageToTarget(attacker, target, damage, knockbackX, launchY, 0, callbacks);
      hasLandedHit = true;
    }
  }

  return hasLandedHit;
}

function consumeWeaponDurability(attacker: FighterEntity, hasLandedHit: boolean): void {
  if (!hasLandedHit || !attacker.heldItemKind) {
    return;
  }
  attacker.heldItemDurability -= 1;
  if (attacker.heldItemDurability <= 0) {
    attacker.heldItemKind = null;
  }
}

export function performBasicMeleeAttack(
  attacker: FighterEntity,
  fighters: FighterEntity[],
  callbacks: CombatEventCallbacks,
): void {
  if (attacker.heldItemKind === 'boulder') {
    throwHeldWeapon(attacker, callbacks);

    return;
  }
  if (shouldFrostAutoShootRanged(attacker, fighters)) {
    fireLightRangedShot(attacker, callbacks, 0);

    return;
  }

  const archetype = FIGHTER_ARCHETYPES[attacker.kindId];
  const weaponStats = attacker.heldItemKind ? WEAPON_MELEE_STATS[attacker.heldItemKind] : null;
  const reachX = weaponStats?.reachX ?? BASE_MELEE_REACH_X;
  const isFinisher = attacker.comboStep >= 3 || attacker.state === 'dash_attack';
  const baseWithWeapon = archetype.baseAttack + (weaponStats?.bonusDamage ?? 0);
  const damage = Math.round(baseWithWeapon * (isFinisher ? FINISHER_DAMAGE_MULTIPLIER : 1.0));
  const knockbackX = isFinisher ? 310 : 125;
  const launchY = isFinisher ? -320 : 0;

  spawnMeleeSlashParticle(attacker, archetype.elementColor, callbacks);
  const hasLandedHit = applyMeleeHitsToFighters(
    attacker,
    fighters,
    reachX,
    archetype.zThickness + 16,
    damage,
    knockbackX,
    launchY,
    callbacks,
  );

  applyMeleeHitsToCrates(attacker, reachX, damage, callbacks);

  if (attacker.kindId === 'zephyr' && isFinisher && !attacker.heldItemKind) {
    fireLightRangedShot(attacker, callbacks, 0);
  }
  consumeWeaponDurability(attacker, hasLandedHit);
}
