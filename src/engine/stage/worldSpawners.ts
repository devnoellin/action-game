import { t } from '@/core/i18n';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { STAGES_DATA } from '@/engine/data/stagesData';
import { VIEWPORT_WIDTH } from '@/engine/combat/combatPhysics';
import type {
  ControllerType,
  EnemyId,
  FighterEntity,
  FighterHudSnapshot,
  FighterKindId,
  GameMode,
  HudBannerPayload,
  ItemKind,
  PropItemEntity,
  StageConfig,
  TeamId,
  WorldHudSnapshot,
} from '@/engine/types';

const SPAWN_INVINCIBLE_SECONDS = 0.4;
const STAGE_EDGE_MARGIN = 70;
const MAX_SURVIVAL_WAVE_ENEMIES = 6;
const MAX_HUD_FIGHTERS = 8;

export function createFighterEntity(
  uid: string,
  kindId: FighterKindId,
  displayName: string,
  team: TeamId,
  controller: FighterEntity['controller'],
  x: number,
  z: number,
  facing: 1 | -1,
): FighterEntity {
  const archetype = FIGHTER_ARCHETYPES[kindId];

  return {
    uid,
    kindId,
    displayName,
    team,
    controller,
    x,
    y: 0,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    facing,
    hp: archetype.maxHp,
    maxHp: archetype.maxHp,
    mp: archetype.maxMp,
    maxMp: archetype.maxMp,
    state: 'idle',
    stateTimer: 0,
    comboStep: 0,
    comboWindow: 0,
    hitFlashTimer: 0,
    invincibleTimer: SPAWN_INVINCIBLE_SECONDS,
    freezeTimer: 0,
    hasHitCurrentSwing: false,
    activeSkillSlot: null,
    heldItemKind: null,
    heldItemDurability: 0,
    isBossPhaseTwo: false,
    aiCooldown: 0.5 + Math.random() * 0.5,
    aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
    aiTargetUid: null,
    kills: 0,
    damageDealt: 0,
  };
}

export function spawnStageZoneEnemies(
  stage: StageConfig,
  zoneIndex: number,
  fighters: FighterEntity[],
  nextUid: () => string,
): boolean {
  const zone = stage.zones[zoneIndex];

  if (!zone) {
    return false;
  }

  let spawnOffset = 0;

  for (const wave of zone.waves) {
    for (let idx = 0; idx < wave.count; idx += 1) {
      const isFromRight = spawnOffset % 2 === 0 || zone.lockX === 0;
      const x = isFromRight
        ? Math.min(stage.worldWidth - STAGE_EDGE_MARGIN, zone.lockX + VIEWPORT_WIDTH - 90 - (spawnOffset % 3) * 55)
        : Math.max(STAGE_EDGE_MARGIN, zone.lockX + 85);
      const zRange = Math.max(80, stage.zMax - stage.zMin - 70);
      const z = stage.zMin + 45 + ((spawnOffset * 53) % zRange);
      const archetype = FIGHTER_ARCHETYPES[wave.kindId];

      fighters.push(
        createFighterEntity(nextUid(), wave.kindId, t(archetype.nameKey), 'red', 'ai', x, z, isFromRight ? -1 : 1),
      );
      spawnOffset += 1;
    }
  }

  return true;
}

export function spawnSurvivalEnemies(
  stage: StageConfig,
  waveNumber: number,
  cameraX: number,
  fighters: FighterEntity[],
  nextUid: () => string,
): void {
  for (let idx = fighters.length - 1; idx >= 0; idx -= 1) {
    const fighter = fighters[idx];

    if (fighter && fighter.team === 'red' && fighter.state === 'ko') {
      fighters.splice(idx, 1);
    }
  }

  const isBossWave = waveNumber % 4 === 0;
  const enemyPool: EnemyId[] = isBossWave ? ['boss', 'bandit', 'archer'] : ['bandit', 'archer', 'knight'];
  const totalCount = Math.min(MAX_SURVIVAL_WAVE_ENEMIES, 2 + waveNumber);

  for (let idx = 0; idx < totalCount; idx += 1) {
    const kindId: EnemyId =
      isBossWave && idx === 0 ? 'boss' : (enemyPool[idx % enemyPool.length] ?? 'bandit');
    const isFromRight = idx % 2 === 0;
    const rawX = isFromRight ? cameraX + VIEWPORT_WIDTH - 75 - idx * 32 : cameraX + 75 + idx * 32;
    const x = Math.max(STAGE_EDGE_MARGIN, Math.min(stage.worldWidth - STAGE_EDGE_MARGIN, rawX));
    const z = stage.zMin + 45 + ((idx * 58) % Math.max(70, stage.zMax - stage.zMin - 65));
    const archetype = FIGHTER_ARCHETYPES[kindId];

    fighters.push(
      createFighterEntity(nextUid(), kindId, t(archetype.nameKey), 'red', 'ai', x, z, isFromRight ? -1 : 1),
    );
  }
}

export function dropRewardItems(
  drops: ItemKind[],
  cameraX: number,
  stage: StageConfig,
  items: PropItemEntity[],
  nextUid: () => string,
): void {
  drops.forEach((kind, idx) => {
    items.push({
      uid: nextUid(),
      kind,
      x: cameraX + VIEWPORT_WIDTH * 0.55 + idx * 64,
      y: -140,
      z: stage.zMin + 120 + idx * 24,
      vy: -120,
      hp: 1,
      isCollected: false,
      bobPhase: 0,
    });
  });
}

function formatBannerSnapshotText(banner: HudBannerPayload | null): string {
  if (!banner) {
    return '';
  }

  const mergedParams = banner.stageId
    ? { ...banner.params, stageName: t(STAGES_DATA[banner.stageId].nameKey) }
    : banner.params;

  return t(banner.key, mergedParams);
}

export function buildHudSnapshot(params: {
  mode: GameMode;
  stage: StageConfig;
  fighters: FighterEntity[];
  zoneIndex: number;
  survivalWave: number;
  elapsedSeconds: number;
  cameraProgress: number;
  shouldShowGoArrow: boolean;
  bannerPayload: HudBannerPayload | null;
  comboCount: number;
  comboLabel: string;
  comboAttackerKindId: FighterKindId | null;
  comboAttackerController: ControllerType | null;
  outcome: WorldHudSnapshot['outcome'];
}): WorldHudSnapshot {
  const toFighterSnapshot = (fighter: FighterEntity): FighterHudSnapshot => ({
    uid: fighter.uid,
    kindId: fighter.kindId,
    displayName: fighter.displayName,
    team: fighter.team,
    controller: fighter.controller,
    hp: Math.round(fighter.hp),
    maxHp: fighter.maxHp,
    mp: Math.round(fighter.mp),
    maxMp: fighter.maxMp,
    isKo: fighter.state === 'ko',
    isBoss: Boolean(FIGHTER_ARCHETYPES[fighter.kindId].isBoss),
    heldItemKind: fighter.heldItemKind,
    kills: fighter.kills,
    damageDealt: fighter.damageDealt,
  });

  const hudFighters = params.fighters
    .filter((fighter) => fighter.team === 'blue' || params.mode === 'vs')
    .slice(0, MAX_HUD_FIGHTERS)
    .map(toFighterSnapshot);

  const activeBoss = params.fighters.find((fighter) => fighter.kindId === 'boss' && fighter.state !== 'ko');

  return {
    mode: params.mode,
    stageId: params.stage.id,
    stageName: t(params.stage.nameKey),
    waveIndex: params.zoneIndex + 1,
    totalWaves: params.stage.zones.length,
    survivalWave: params.survivalWave,
    elapsedSeconds: Math.floor(params.elapsedSeconds),
    cameraProgress: params.cameraProgress,
    shouldShowGoArrow: params.shouldShowGoArrow,
    bannerText: formatBannerSnapshotText(params.bannerPayload),
    bannerPayload: params.bannerPayload,
    comboCount: params.comboCount,
    comboLabel: params.comboLabel,
    comboAttackerKindId: params.comboAttackerKindId,
    comboAttackerController: params.comboAttackerController,
    fighters: hudFighters,
    bossSnapshot: activeBoss ? toFighterSnapshot(activeBoss) : null,
    outcome: params.outcome,
  };
}
