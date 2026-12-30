import { GRAVITY, VIEWPORT_WIDTH } from '@/engine/combat/combatPhysics';
import type { FloatingNumber, ParticleEffect, PropItemEntity, StageConfig } from '@/engine/types';

const ITEM_BOB_SPEED = 4;
const SPARK_GRAVITY = 420;
const FLOATING_TEXT_RISE_SPEED = 42;
const AMBIENT_SPAWN_INTERVAL = 0.28;
const MAX_AMBIENT_PARTICLES = 90;

export function stepWorldItemsAndEffects(
  items: PropItemEntity[],
  particles: ParticleEffect[],
  floatingNumbers: FloatingNumber[],
  dt: number,
): void {
  for (let idx = items.length - 1; idx >= 0; idx -= 1) {
    const item = items[idx];

    if (!item) {
      continue;
    }

    if (item.isCollected) {
      items.splice(idx, 1);
      continue;
    }
    item.bobPhase += dt * ITEM_BOB_SPEED;
    if (item.y < 0 || item.vy !== 0) {
      item.vy += GRAVITY * dt;
      item.y += item.vy * dt;
      if (item.y >= 0) {
        item.y = 0;
        item.vy = 0;
      }
    }
  }

  for (let idx = particles.length - 1; idx >= 0; idx -= 1) {
    const particle = particles[idx];

    if (!particle) {
      continue;
    }

    particle.life -= dt;
    if (particle.life <= 0) {
      particles.splice(idx, 1);
      continue;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    if (particle.kind === 'spark') {
      particle.vy += SPARK_GRAVITY * dt;
    }
  }

  for (let idx = floatingNumbers.length - 1; idx >= 0; idx -= 1) {
    const floatingText = floatingNumbers[idx];

    if (!floatingText) {
      continue;
    }

    floatingText.life -= dt;
    floatingText.y -= FLOATING_TEXT_RISE_SPEED * dt;
    if (floatingText.life <= 0) {
      floatingNumbers.splice(idx, 1);
    }
  }
}

export function stepAmbientParticles(
  stage: StageConfig,
  cameraX: number,
  particles: ParticleEffect[],
  ambientTimer: number,
  dt: number,
): number {
  const nextTimer = ambientTimer + dt;

  if (nextTimer < AMBIENT_SPAWN_INTERVAL || particles.length > MAX_AMBIENT_PARTICLES) {
    return nextTimer;
  }

  const kind = stage.ambientParticle;

  particles.push({
    x: cameraX + Math.random() * VIEWPORT_WIDTH,
    y: kind === 'ember' ? -10 : -480 - Math.random() * 140,
    z: stage.zMin + Math.random() * (stage.zMax - stage.zMin),
    vx: kind === 'leaf' ? -45 - Math.random() * 40 : (Math.random() - 0.5) * 24,
    vy: kind === 'ember' ? -40 - Math.random() * 50 : 32 + Math.random() * 28,
    size: kind === 'leaf' ? 6 : 3.5,
    color: stage.ambientTint,
    life: 2.8,
    maxLife: 2.8,
    kind,
    rotation: Math.random() * Math.PI,
  });

  return 0;
}
