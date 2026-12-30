import type { StageConfig, StageId } from '@/engine/types';

export const STAGE_ORDER: StageId[] = ['stage-01', 'stage-02', 'stage-03', 'stage-04'];

export const STAGES_DATA: Record<StageId, StageConfig> = {
  'stage-01': {
    id: 'stage-01',
    order: 1,
    nameKey: 'stages.stage01.name',
    shortNameKey: 'stages.stage01.shortName',
    subtitle: 'Lionheart Town Panorama',
    descriptionKey: 'stages.stage01.description',
    worldWidth: 3840,
    zMin: 495,
    zMax: 685,
    ambientParticle: 'dust',
    ambientTint: 0xe3b873,
    initialItems: [
      { kind: 'crate', x: 560, z: 560 },
      { kind: 'bat', x: 760, z: 625 },
      { kind: 'boulder', x: 1480, z: 540 },
      { kind: 'crate', x: 1860, z: 630 },
      { kind: 'sword', x: 2380, z: 565 },
      { kind: 'crate', x: 2920, z: 590 },
      { kind: 'boulder', x: 3340, z: 545 },
    ],
    zones: [
      {
        lockX: 0,
        waves: [{ kindId: 'bandit', count: 3 }],
        dropItems: ['milk'],
      },
      {
        lockX: 1280,
        waves: [
          { kindId: 'bandit', count: 3 },
          { kindId: 'archer', count: 2 },
        ],
        dropItems: ['sword', 'potion'],
      },
      {
        lockX: 2560,
        waves: [
          { kindId: 'bandit', count: 2 },
          { kindId: 'archer', count: 2 },
          { kindId: 'knight', count: 1 },
        ],
        dropItems: ['milk', 'potion'],
      },
    ],
  },
  'stage-02': {
    id: 'stage-02',
    order: 2,
    nameKey: 'stages.stage02.name',
    shortNameKey: 'stages.stage02.shortName',
    subtitle: 'Misty Bamboo Ravine Panorama',
    descriptionKey: 'stages.stage02.description',
    worldWidth: 3840,
    zMin: 500,
    zMax: 680,
    narrowBridgeRange: { startX: 1860, endX: 2620, zMin: 525, zMax: 655 },
    ambientParticle: 'leaf',
    ambientTint: 0x7cb08e,
    initialItems: [
      { kind: 'crate', x: 520, z: 575 },
      { kind: 'sword', x: 1080, z: 545 },
      { kind: 'crate', x: 1740, z: 590 },
      { kind: 'boulder', x: 2480, z: 585 },
      { kind: 'crate', x: 3180, z: 565 },
    ],
    zones: [
      {
        lockX: 0,
        waves: [
          { kindId: 'bandit', count: 2 },
          { kindId: 'archer', count: 2 },
        ],
        dropItems: ['milk'],
      },
      {
        lockX: 1280,
        waves: [
          { kindId: 'archer', count: 2 },
          { kindId: 'knight', count: 1 },
          { kindId: 'bandit', count: 2 },
        ],
        dropItems: ['potion', 'bat'],
      },
      {
        lockX: 2560,
        waves: [
          { kindId: 'archer', count: 2 },
          { kindId: 'knight', count: 2 },
        ],
        dropItems: ['milk', 'sword'],
      },
    ],
  },
  'stage-03': {
    id: 'stage-03',
    order: 3,
    nameKey: 'stages.stage03.name',
    shortNameKey: 'stages.stage03.shortName',
    subtitle: 'Ironwall Fortress Panorama',
    descriptionKey: 'stages.stage03.description',
    worldWidth: 3840,
    zMin: 500,
    zMax: 685,
    ambientParticle: 'ember',
    ambientTint: 0xd97f3e,
    initialItems: [
      { kind: 'sword', x: 540, z: 580 },
      { kind: 'crate', x: 880, z: 530 },
      { kind: 'boulder', x: 1620, z: 620 },
      { kind: 'crate', x: 2240, z: 545 },
      { kind: 'sword', x: 2880, z: 605 },
      { kind: 'crate', x: 3320, z: 550 },
    ],
    zones: [
      {
        lockX: 0,
        waves: [
          { kindId: 'knight', count: 2 },
          { kindId: 'archer', count: 2 },
        ],
        dropItems: ['milk'],
      },
      {
        lockX: 1280,
        waves: [
          { kindId: 'bandit', count: 3 },
          { kindId: 'knight', count: 2 },
          { kindId: 'archer', count: 1 },
        ],
        dropItems: ['milk', 'potion'],
      },
      {
        lockX: 2560,
        waves: [
          { kindId: 'knight', count: 3 },
          { kindId: 'archer', count: 2 },
        ],
        dropItems: ['milk', 'potion'],
      },
    ],
  },
  'stage-04': {
    id: 'stage-04',
    order: 4,
    nameKey: 'stages.stage04.name',
    shortNameKey: 'stages.stage04.shortName',
    subtitle: 'Crimson Eclipse Panorama',
    descriptionKey: 'stages.stage04.description',
    worldWidth: 3840,
    zMin: 495,
    zMax: 685,
    ambientParticle: 'ember',
    ambientTint: 0xd45852,
    initialItems: [
      { kind: 'crate', x: 520, z: 555 },
      { kind: 'sword', x: 960, z: 615 },
      { kind: 'boulder', x: 1720, z: 545 },
      { kind: 'crate', x: 2260, z: 625 },
      { kind: 'sword', x: 2960, z: 560 },
      { kind: 'crate', x: 3360, z: 620 },
    ],
    zones: [
      {
        lockX: 0,
        waves: [
          { kindId: 'knight', count: 2 },
          { kindId: 'archer', count: 2 },
        ],
        dropItems: ['milk', 'potion'],
      },
      {
        lockX: 1280,
        waves: [
          { kindId: 'knight', count: 2 },
          { kindId: 'archer', count: 2 },
          { kindId: 'bandit', count: 2 },
        ],
        dropItems: ['milk', 'potion'],
      },
      {
        lockX: 2560,
        waves: [
          { kindId: 'boss', count: 1, isBoss: true },
          { kindId: 'bandit', count: 2 },
        ],
        dropItems: ['milk', 'potion'],
      },
    ],
  },
};
