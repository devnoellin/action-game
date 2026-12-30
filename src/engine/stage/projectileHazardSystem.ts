import { arcadeAudio } from '@/engine/core/audioSynth';
import { GRAVITY } from '@/engine/combat/combatPhysics';
import { spawnBurstSparks } from '@/engine/combat/specialMoves';
import { applyDamageToTarget } from '@/engine/combat/combatSystem';
import type { WorldStepContext } from '@/engine/stage/worldSimulation';
import type { ProjectileEntity } from '@/engine/types';

const TRAIL_SPAWN_CHANCE = 0.55;
const HOMING_DETECT_RANGE_X = 420;
const HOMING_MAX_VZ = 130;
const THROWN_WEAPON_GRAVITY_FACTOR = 0.35;
const BOULDER_GRAVITY_FACTOR = 0.72;
const WORLD_ITEM_EDGE_PADDING = 60;
const HAZARD_AFTERGLOW_SECONDS = 0.35;

function spawnProjectileTrail(projectile: ProjectileEntity, stepContext: WorldStepContext): void {
  if (Math.random() >= TRAIL_SPAWN_CHANCE) {
    return;
  }

  if (projectile.kind === 'fireball' || projectile.kind === 'dark_orb') {
    stepContext.particles.push({
      x: projectile.x - Math.sign(projectile.vx) * 14,
      y: projectile.y + (Math.random() - 0.5) * 18,
      z: projectile.z,
      vx: -projectile.vx * 0.12,
      vy: -20 - Math.random() * 30,
      size: 4 + Math.random() * 4,
      color: projectile.kind === 'fireball' ? 0xf5b041 : 0xc8433b,
      life: 0.22,
      maxLife: 0.22,
      kind: 'ember',
      rotation: 0,
    });
  } else if (projectile.kind === 'ice_shard' || projectile.kind === 'ice_bolt') {
    stepContext.particles.push({
      x: projectile.x - Math.sign(projectile.vx) * 10,
      y: projectile.y + (Math.random() - 0.5) * 14,
      z: projectile.z,
      vx: -projectile.vx * 0.08,
      vy: (Math.random() - 0.5) * 24,
      size: 4 + Math.random() * 3,
      color: 0xbfeaff,
      life: 0.24,
      maxLife: 0.24,
      kind: 'frost',
      rotation: Math.random() * Math.PI,
    });
  } else if (projectile.kind === 'thunder_wave') {
    stepContext.particles.push({
      x: projectile.x,
      y: -12,
      z: projectile.z,
      vx: (Math.random() - 0.5) * 80,
      vy: -60 - Math.random() * 60,
      size: 4,
      color: 0xf7e3a1,
      life: 0.18,
      maxLife: 0.18,
      kind: 'spark',
      rotation: Math.random() * Math.PI,
    });
  }
}

function dropThrownWeaponItem(
  projectile: ProjectileEntity,
  y: number,
  vy: number,
  stepContext: WorldStepContext,
): void {
  const clampedX = Math.max(
    WORLD_ITEM_EDGE_PADDING,
    Math.min(stepContext.stage.worldWidth - WORLD_ITEM_EDGE_PADDING, projectile.x),
  );

  stepContext.items.push({
    uid: stepContext.nextUid(),
    kind: projectile.kind === 'thrown_sword' ? 'sword' : 'bat',
    x: clampedX,
    y,
    z: projectile.z,
    vy,
    hp: 1,
    isCollected: false,
    bobPhase: 0,
  });
}

function checkProjectileFighterHits(
  projectile: ProjectileEntity,
  stepContext: WorldStepContext,
): boolean {
  const owner = stepContext.fighters.find((fighter) => fighter.uid === projectile.ownerUid);

  for (const target of stepContext.fighters) {
    if (target.team === projectile.team || target.state === 'ko' || projectile.hitUids.includes(target.uid)) {
      continue;
    }
    const isInHitbox =
      Math.abs(target.x - projectile.x) <= projectile.radius + 32 &&
      Math.abs(target.z - projectile.z) <= 44 &&
      Math.abs(target.y - 46 - projectile.y) <= 72;

    if (!isInHitbox) {
      continue;
    }

    projectile.hitUids.push(target.uid);
    if (owner) {
      applyDamageToTarget(
        owner,
        target,
        projectile.damage,
        projectile.knockbackX,
        projectile.launchY,
        projectile.freezeDuration,
        stepContext.combatCallbacks,
      );
    }
    if (!projectile.isPiercing) {
      return true;
    }
  }

  return false;
}

function updateProjectileMotion(
  projectile: ProjectileEntity,
  isThrownWeapon: boolean,
  dt: number,
  stepContext: WorldStepContext,
): void {
  if (projectile.isHoming) {
    const target = stepContext.fighters.find(
      (fighter) =>
        fighter.team !== projectile.team &&
        fighter.state !== 'ko' &&
        Math.abs(fighter.x - projectile.x) < HOMING_DETECT_RANGE_X,
    );

    if (target) {
      projectile.vz = Math.max(-HOMING_MAX_VZ, Math.min(HOMING_MAX_VZ, (target.z - projectile.z) * 2.5));
    }
  }

  if (projectile.kind === 'boulder' || isThrownWeapon) {
    const gravityFactor = isThrownWeapon ? THROWN_WEAPON_GRAVITY_FACTOR : BOULDER_GRAVITY_FACTOR;

    projectile.vy += GRAVITY * gravityFactor * dt;
  }
  projectile.x += projectile.vx * dt;
  projectile.y += projectile.vy * dt;
  projectile.z += projectile.vz * dt;
}

function stepProjectiles(dt: number, stepContext: WorldStepContext): void {
  for (let idx = stepContext.projectiles.length - 1; idx >= 0; idx -= 1) {
    const projectile = stepContext.projectiles[idx];

    if (!projectile) {
      continue;
    }

    projectile.life -= dt;
    if (projectile.life <= 0) {
      stepContext.projectiles.splice(idx, 1);
      continue;
    }

    const isThrownWeapon = projectile.kind === 'thrown_sword' || projectile.kind === 'thrown_bat';
    const isHeavyArc = projectile.kind === 'boulder' || isThrownWeapon;

    updateProjectileMotion(projectile, isThrownWeapon, dt, stepContext);

    if (isHeavyArc && projectile.y >= 0) {
      spawnBurstSparks(stepContext.particles, projectile.x, -12, projectile.z, projectile.color, 10);
      stepContext.onShake(isThrownWeapon ? 4 : 7);
      if (isThrownWeapon) {
        dropThrownWeaponItem(projectile, -16, -140, stepContext);
      }
      stepContext.projectiles.splice(idx, 1);
      continue;
    }

    spawnProjectileTrail(projectile, stepContext);

    if (checkProjectileFighterHits(projectile, stepContext)) {
      if (isThrownWeapon) {
        dropThrownWeaponItem(projectile, -36, -190, stepContext);
      }
      stepContext.projectiles.splice(idx, 1);
    }
  }
}

function detonateHazard(hazard: WorldStepContext['hazards'][number], stepContext: WorldStepContext): void {
  hazard.hasExploded = true;
  arcadeAudio.playSpecial('dark');
  stepContext.onShake(10);
  spawnBurstSparks(stepContext.particles, hazard.x, -18, hazard.z, hazard.color, 18);

  const owner = stepContext.fighters.find((fighter) => fighter.uid === hazard.ownerUid);

  if (!owner) {
    return;
  }

  for (const target of stepContext.fighters) {
    if (target.team === hazard.team || target.state === 'ko') {
      continue;
    }
    const distance = Math.hypot(target.x - hazard.x, (target.z - hazard.z) * 1.4);

    if (distance <= hazard.radius && target.y > -55) {
      applyDamageToTarget(owner, target, hazard.damage, 300, -340, 0, stepContext.combatCallbacks);
    }
  }
}

function stepHazards(dt: number, stepContext: WorldStepContext): void {
  for (let idx = stepContext.hazards.length - 1; idx >= 0; idx -= 1) {
    const hazard = stepContext.hazards[idx];

    if (!hazard) {
      continue;
    }

    hazard.timer += dt;

    if (!hazard.hasExploded && hazard.timer >= hazard.telegraphDuration) {
      detonateHazard(hazard, stepContext);
    }

    if (hazard.timer >= hazard.telegraphDuration + HAZARD_AFTERGLOW_SECONDS) {
      stepContext.hazards.splice(idx, 1);
    }
  }
}

export function stepProjectilesAndHazards(dt: number, stepContext: WorldStepContext): void {
  stepProjectiles(dt, stepContext);
  stepHazards(dt, stepContext);
}
