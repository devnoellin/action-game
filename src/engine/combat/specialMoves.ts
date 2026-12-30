import { t } from '@/core/i18n';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { arcadeAudio } from '@/engine/core/audioSynth';
import type {
  FighterEntity,
  FighterKindId,
  FloatingNumber,
  HazardZoneEntity,
  HudBannerPayload,
  ParticleEffect,
  ProjectileEntity,
  SpecialMoveDef,
  SpecialMoveSlot,
} from '@/engine/types';

export interface SpecialMoveContext {
  projectiles: ProjectileEntity[];
  hazards: HazardZoneEntity[];
  particles: ParticleEffect[];
  floatingNumbers?: FloatingNumber[];
  nextUid: () => string;
  onShake: (intensity: number) => void;
  onBanner: (banner: HudBannerPayload) => void;
  applyAreaHit: (
    attacker: FighterEntity,
    rangeX: number,
    zTolerance: number,
    damage: number,
    knockbackX: number,
    launchY: number,
    isCentered: boolean,
    freezeSeconds: number,
  ) => void;
}

interface SignatureProjectileSpec {
  kind: ProjectileEntity['kind'];
  speed: number;
  radius: number;
  isPiercing: boolean;
  isHoming: boolean;
  freezeDuration: number;
}

const ELEMENT_AUDIO_BY_FIGHTER: Record<FighterKindId, 'fire' | 'ice' | 'wind' | 'thunder' | 'dark'> = {
  chixiao: 'fire',
  frost: 'ice',
  zephyr: 'wind',
  volt: 'thunder',
  bandit: 'dark',
  archer: 'dark',
  knight: 'dark',
  boss: 'dark',
};

const SIGNATURE_PROJECTILE_SPECS: Partial<Record<FighterKindId, SignatureProjectileSpec>> = {
  frost: { kind: 'ice_shard', speed: 460, radius: 22, isPiercing: false, isHoming: true, freezeDuration: 1.6 },
  zephyr: { kind: 'wind_crescent', speed: 610, radius: 30, isPiercing: true, isHoming: false, freezeDuration: 0 },
  volt: { kind: 'thunder_wave', speed: 430, radius: 34, isPiercing: true, isHoming: false, freezeDuration: 0 },
  archer: { kind: 'arrow', speed: 640, radius: 16, isPiercing: false, isHoming: false, freezeDuration: 0 },
  boss: { kind: 'dark_orb', speed: 450, radius: 30, isPiercing: false, isHoming: false, freezeDuration: 0 },
};

const DEFAULT_SIGNATURE_PROJECTILE: SignatureProjectileSpec = {
  kind: 'fireball',
  speed: 520,
  radius: 26,
  isPiercing: false,
  isHoming: false,
  freezeDuration: 0,
};

const BOSS_PHASE_TWO_ORB_SPEED = 540;
const BOSS_HAZARD_OFFSETS = [
  { dx: -210, dz: -45 },
  { dx: 210, dz: 45 },
  { dx: 0, dz: 75 },
];

export function tryCastSpecialMove(
  fighter: FighterEntity,
  slot: SpecialMoveSlot,
  stepContext: SpecialMoveContext,
): boolean {
  const archetype = FIGHTER_ARCHETYPES[fighter.kindId];
  const move = archetype.specials.find((item) => item.slot === slot);

  if (!move || fighter.mp < move.mpCost) {
    return false;
  }

  fighter.mp = Math.max(0, fighter.mp - move.mpCost);
  fighter.state = 'skill';
  fighter.activeSkillSlot = slot;
  fighter.hasHitCurrentSwing = false;
  fighter.stateTimer = move.kind === 'dash_strike' ? 0.38 : 0.34;
  fighter.vx = move.kind === 'dash_strike' ? fighter.facing * 520 : 0;
  fighter.vz = 0;

  arcadeAudio.playSpecial(ELEMENT_AUDIO_BY_FIGHTER[fighter.kindId]);

  if (stepContext.floatingNumbers && archetype.isPlayable) {
    stepContext.floatingNumbers.push({
      x: fighter.x,
      y: fighter.y - 128,
      z: fighter.z,
      text: t('battle.floating.specialCast', { move: t(move.nameKey) }),
      color: move.accentHex,
      life: 0.95,
      maxLife: 0.95,
      isCritical: true,
    });
  }

  executeSpecialEffect(fighter, move, stepContext);

  return true;
}

function executeSpecialEffect(
  fighter: FighterEntity,
  move: SpecialMoveDef,
  stepContext: SpecialMoveContext,
): void {
  const spawnX = fighter.x + fighter.facing * 42;
  const spawnY = fighter.y - 54;

  stepContext.particles.push({
    x: fighter.x,
    y: fighter.y - 44,
    z: fighter.z,
    vx: 0,
    vy: 0,
    size: 56,
    color: move.elementColor,
    life: 0.28,
    maxLife: 0.28,
    kind: 'ring',
    rotation: 0,
  });

  if (move.kind === 'projectile') {
    spawnSignatureProjectile(fighter, move, spawnX, spawnY, stepContext);
    stepContext.onShake(4);

    return;
  }

  if (move.kind === 'melee_burst') {
    fighter.vy = -360;
    fighter.vx = fighter.facing * 180;
    stepContext.applyAreaHit(
      fighter,
      move.rangeX,
      62,
      move.damage,
      move.knockbackX,
      move.launchY,
      false,
      fighter.kindId === 'frost' ? 1.4 : 0,
    );
    spawnBurstSparks(stepContext.particles, spawnX, spawnY, fighter.z, move.elementColor, 14);
    stepContext.onShake(8);

    return;
  }

  if (move.kind === 'dash_strike') {
    stepContext.applyAreaHit(
      fighter,
      move.rangeX,
      58,
      move.damage,
      move.knockbackX,
      move.launchY,
      false,
      fighter.kindId === 'frost' ? 1.1 : 0,
    );
    spawnBurstSparks(stepContext.particles, spawnX, spawnY, fighter.z, move.elementColor, 12);
    stepContext.onShake(7);

    return;
  }

  if (move.kind === 'summon_sword') {
    fighter.heldItemKind = 'sword';
    fighter.heldItemDurability = 14;
    stepContext.applyAreaHit(fighter, move.rangeX, 82, move.damage, move.knockbackX, move.launchY, true, 1.8);
    spawnBurstSparks(stepContext.particles, fighter.x, fighter.y - 40, fighter.z, move.elementColor, 18);
    stepContext.onShake(9);

    return;
  }

  stepContext.applyAreaHit(fighter, move.rangeX, 92, move.damage, move.knockbackX, move.launchY, true, 0);
  spawnBurstSparks(stepContext.particles, fighter.x, fighter.y - 36, fighter.z, move.elementColor, 20);
  stepContext.onShake(12);

  if (fighter.kindId === 'boss') {
    spawnBossRuneHazards(fighter, stepContext);
  }
}

function spawnSignatureProjectile(
  fighter: FighterEntity,
  move: SpecialMoveDef,
  x: number,
  y: number,
  stepContext: SpecialMoveContext,
): void {
  const spec = SIGNATURE_PROJECTILE_SPECS[fighter.kindId] ?? DEFAULT_SIGNATURE_PROJECTILE;
  const speed =
    fighter.kindId === 'boss' && fighter.isBossPhaseTwo ? BOSS_PHASE_TWO_ORB_SPEED : spec.speed;
  const projectileCount = fighter.kindId === 'boss' && fighter.isBossPhaseTwo ? 3 : 1;

  for (let idx = 0; idx < projectileCount; idx += 1) {
    const zOffset = projectileCount === 3 ? (idx - 1) * 44 : 0;

    stepContext.projectiles.push({
      uid: stepContext.nextUid(),
      ownerUid: fighter.uid,
      team: fighter.team,
      kind: spec.kind,
      x,
      y: spec.kind === 'thunder_wave' ? -18 : y,
      z: fighter.z + zOffset,
      vx: fighter.facing * speed,
      vy: 0,
      vz: projectileCount === 3 ? (idx - 1) * 40 : 0,
      radius: spec.radius,
      damage: move.damage,
      knockbackX: move.knockbackX,
      launchY: move.launchY,
      life: 1.45,
      maxLife: 1.45,
      color: move.elementColor,
      isPiercing: spec.isPiercing,
      isHoming: spec.isHoming,
      freezeDuration: spec.freezeDuration,
      hitUids: [],
    });
  }
}

function spawnBossRuneHazards(boss: FighterEntity, stepContext: SpecialMoveContext): void {
  for (const offset of BOSS_HAZARD_OFFSETS) {
    stepContext.hazards.push({
      uid: stepContext.nextUid(),
      ownerUid: boss.uid,
      team: boss.team,
      x: boss.x + offset.dx,
      z: Math.max(445, Math.min(675, boss.z + offset.dz)),
      radius: 76,
      timer: 0,
      telegraphDuration: 1.15,
      hasExploded: false,
      damage: 74,
      color: 0xc8433b,
    });
  }
  stepContext.onBanner({ key: 'battle.banner.bossRuneBlast' });
}

export function spawnBurstSparks(
  particles: ParticleEffect[],
  x: number,
  y: number,
  z: number,
  color: number,
  count: number,
): void {
  for (let idx = 0; idx < count; idx += 1) {
    const angle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.4;
    const speed = 120 + Math.random() * 260;

    particles.push({
      x,
      y,
      z,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      size: 4 + Math.random() * 6,
      color,
      life: 0.25 + Math.random() * 0.22,
      maxLife: 0.45,
      kind: 'spark',
      rotation: angle,
    });
  }
}
