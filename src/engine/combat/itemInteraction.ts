import { arcadeAudio } from '@/engine/core/audioSynth';
import type { CombatEventCallbacks } from '@/engine/combat/combatSystem';
import type { FighterEntity, FloatingNumber, ItemKind, PropItemEntity } from '@/engine/types';

interface ThrownWeaponSpec {
  projectileKind: 'boulder' | 'thrown_sword' | 'thrown_bat';
  offsetX: number;
  offsetY: number;
  speedX: number;
  launchVy: number;
  radius: number;
  damage: number;
  knockbackX: number;
  launchY: number;
  lifeSeconds: number;
  color: number;
}

const THROWN_WEAPON_SPECS: Record<'boulder' | 'sword' | 'bat', ThrownWeaponSpec> = {
  boulder: {
    projectileKind: 'boulder',
    offsetX: 42,
    offsetY: -68,
    speedX: 440,
    launchVy: -210,
    radius: 34,
    damage: 96,
    knockbackX: 390,
    launchY: -340,
    lifeSeconds: 1.3,
    color: 0x9ba8c0,
  },
  sword: {
    projectileKind: 'thrown_sword',
    offsetX: 44,
    offsetY: -54,
    speedX: 620,
    launchVy: -65,
    radius: 30,
    damage: 78,
    knockbackX: 320,
    launchY: -260,
    lifeSeconds: 1.05,
    color: 0x9ed8ec,
  },
  bat: {
    projectileKind: 'thrown_bat',
    offsetX: 44,
    offsetY: -54,
    speedX: 540,
    launchVy: -65,
    radius: 30,
    damage: 66,
    knockbackX: 320,
    launchY: -260,
    lifeSeconds: 1.05,
    color: 0xd4a84f,
  },
};

const CRATE_LOOT_TABLE: Array<{ threshold: number; kind: ItemKind }> = [
  { threshold: 0.38, kind: 'milk' },
  { threshold: 0.68, kind: 'potion' },
  { threshold: 0.85, kind: 'sword' },
  { threshold: 1.0, kind: 'bat' },
];

const PICKUP_RANGE_X = 58;
const PICKUP_RANGE_Z = 42;
const MILK_HEAL_RATIO = 0.36;
const POTION_MP_RATIO = 0.5;
const WEAPON_DURABILITY: Record<'bat' | 'sword' | 'boulder', number> = {
  boulder: 1,
  sword: 10,
  bat: 10,
};

export function throwHeldWeapon(
  attacker: FighterEntity,
  callbacks: CombatEventCallbacks,
): boolean {
  const heldWeapon = attacker.heldItemKind;

  if (!heldWeapon) {
    return false;
  }

  const spec = THROWN_WEAPON_SPECS[heldWeapon];

  attacker.heldItemKind = null;
  attacker.heldItemDurability = 0;
  arcadeAudio.playHit(true);

  callbacks.projectiles.push({
    uid: callbacks.nextUid(),
    ownerUid: attacker.uid,
    team: attacker.team,
    kind: spec.projectileKind,
    x: attacker.x + attacker.facing * spec.offsetX,
    y: attacker.y + spec.offsetY,
    z: attacker.z,
    vx: attacker.facing * spec.speedX,
    vy: spec.launchVy,
    vz: 0,
    radius: spec.radius,
    damage: spec.damage,
    knockbackX: spec.knockbackX,
    launchY: spec.launchY,
    life: spec.lifeSeconds,
    maxLife: spec.lifeSeconds,
    color: spec.color,
    isPiercing: false,
    isHoming: false,
    freezeDuration: 0,
    hitUids: [],
  });

  return true;
}

export function spawnCrateLoot(crate: PropItemEntity, callbacks: CombatEventCallbacks): void {
  const roll = Math.random();
  const matchedEntry = CRATE_LOOT_TABLE.find((entry) => roll < entry.threshold);
  const dropKind: ItemKind = matchedEntry?.kind ?? 'bat';

  callbacks.items.push({
    uid: callbacks.nextUid(),
    kind: dropKind,
    x: crate.x,
    y: -26,
    z: crate.z,
    vy: -240,
    hp: 1,
    isCollected: false,
    bobPhase: 0,
  });
}

export function tryPickupNearbyItem(
  fighter: FighterEntity,
  items: PropItemEntity[],
  floatingNumbers: FloatingNumber[],
): boolean {
  for (const item of items) {
    if (item.isCollected || item.kind === 'crate') {
      continue;
    }
    if (Math.abs(item.x - fighter.x) > PICKUP_RANGE_X || Math.abs(item.z - fighter.z) > PICKUP_RANGE_Z) {
      continue;
    }

    if (item.kind === 'milk') {
      item.isCollected = true;
      const healAmount = Math.round(fighter.maxHp * MILK_HEAL_RATIO);

      fighter.hp = Math.min(fighter.maxHp, fighter.hp + healAmount);
      arcadeAudio.playPickup();
      floatingNumbers.push({
        x: fighter.x,
        y: fighter.y - 100,
        z: fighter.z,
        text: `+${healAmount} HP`,
        color: '#62B39B',
        life: 0.9,
        maxLife: 0.9,
        isCritical: false,
      });

      return true;
    }

    if (item.kind === 'potion') {
      item.isCollected = true;
      const mpGain = Math.round(fighter.maxMp * POTION_MP_RATIO);

      fighter.mp = Math.min(fighter.maxMp, fighter.mp + mpGain);
      arcadeAudio.playPickup();
      floatingNumbers.push({
        x: fighter.x,
        y: fighter.y - 100,
        z: fighter.z,
        text: `+${mpGain} MP`,
        color: '#7BC2E6',
        life: 0.9,
        maxLife: 0.9,
        isCritical: false,
      });

      return true;
    }

    if (!fighter.heldItemKind && (item.kind === 'bat' || item.kind === 'sword' || item.kind === 'boulder')) {
      item.isCollected = true;
      fighter.heldItemKind = item.kind;
      fighter.heldItemDurability = WEAPON_DURABILITY[item.kind];
      arcadeAudio.playPickup();

      return true;
    }
  }

  return false;
}
