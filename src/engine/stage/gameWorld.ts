import { t } from '@/core/i18n';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { STAGES_DATA } from '@/engine/data/stagesData';
import { arcadeAudio } from '@/engine/core/audioSynth';
import { VIEWPORT_WIDTH } from '@/engine/combat/combatPhysics';
import { computeAiInputFrame } from '@/engine/combat/aiController';
import type { CombatEventCallbacks } from '@/engine/combat/combatSystem';
import type { DualInputManager } from '@/engine/core/inputBuffer';
import { stepAmbientParticles, stepWorldItemsAndEffects } from '@/engine/stage/worldEffectsUpdater';
import {
  buildHudSnapshot,
  createFighterEntity,
  dropRewardItems,
  spawnStageZoneEnemies,
  spawnSurvivalEnemies,
} from '@/engine/stage/worldSpawners';
import {
  stepFighterState,
  stepProjectilesAndHazards,
  type WorldStepContext,
} from '@/engine/stage/worldSimulation';
import type {
  ControllerType,
  FighterEntity,
  FighterKindId,
  FloatingNumber,
  HazardZoneEntity,
  HudBannerPayload,
  InputActionFrame,
  MatchConfig,
  ParticleEffect,
  ProjectileEntity,
  PropItemEntity,
  StageConfig,
  TeamId,
  WorldHudSnapshot,
} from '@/engine/types';

const CONTROLLER_PREFIX: Record<ControllerType, string> = {
  p1: '1P ',
  p2: '2P ',
  ai: 'AI ',
};

const WORLD_HORIZONTAL_MARGIN = 48;
const POST_MATCH_SHAKE_DECAY = 42;
const ACTIVE_SHAKE_DECAY = 28;
const SHAKE_STOP_EPSILON = 0.25;
const CAMERA_LERP_SPEED = 6.5;
const SURVIVAL_WAVE_REST_SECONDS = 1.5;

export class GameWorld {
  public readonly config: MatchConfig;
  public readonly stage: StageConfig;
  public readonly fighters: FighterEntity[] = [];
  public readonly projectiles: ProjectileEntity[] = [];
  public readonly items: PropItemEntity[] = [];
  public readonly hazards: HazardZoneEntity[] = [];
  public readonly particles: ParticleEffect[] = [];
  public readonly floatingNumbers: FloatingNumber[] = [];

  public cameraX = 0;
  public shakeIntensity = 0;
  public elapsedSeconds = 0;
  public outcome: WorldHudSnapshot['outcome'] = 'playing';

  private uidCounter = 1;
  private hitstopTimer = 0;
  private zoneIndex = 0;
  private hasZoneSpawned = false;
  private shouldShowGoArrow = false;
  private survivalWave = 1;
  private survivalRestTimer = 0;
  private bannerPayload: HudBannerPayload | null = null;
  private bannerTimer = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private comboLabel = '';
  private comboAttackerKindId: FighterKindId | null = null;
  private comboAttackerController: ControllerType | null = null;
  private ambientTimer = 0;
  private readonly onKoTotalCallback?: () => void;

  constructor(config: MatchConfig, onKoTotalCallback?: () => void) {
    this.config = config;
    this.stage = STAGES_DATA[config.stageId];
    this.onKoTotalCallback = onKoTotalCallback;
    this.setupInitialEntities();
  }

  public nextUid = (): string => {
    this.uidCounter += 1;

    return `ent-${this.uidCounter}`;
  };

  private setupInitialEntities(): void {
    const enabledSlots = this.config.slots.filter((slot) => slot.isEnabled);
    let blueCount = 0;
    let redCount = 0;

    for (const slot of enabledSlots) {
      const isBlue = this.config.mode === 'vs' ? slot.team === 'blue' : true;
      const team: TeamId = isBlue ? 'blue' : 'red';
      const slotOrder = isBlue ? blueCount++ : redCount++;

      let startX = 210 + slotOrder * 78;

      if (this.config.mode === 'vs') {
        startX = isBlue ? 1420 + slotOrder * 74 : 2260 + slotOrder * 74;
      } else if (this.config.mode === 'survival') {
        startX = 1680 + slotOrder * 76;
      }

      const startZ = this.stage.zMin + 45 + (slotOrder % 3) * 52;
      const facing: 1 | -1 = isBlue ? 1 : -1;
      const archetype = FIGHTER_ARCHETYPES[slot.heroId];
      const displayName = `${CONTROLLER_PREFIX[slot.controller]}${t(archetype.nameKey)}`;

      this.fighters.push(
        createFighterEntity(this.nextUid(), slot.heroId, displayName, team, slot.controller, startX, startZ, facing),
      );
    }

    if (this.config.mode === 'vs' || this.config.mode === 'survival') {
      this.cameraX = VIEWPORT_WIDTH;
    }

    for (const item of this.stage.initialItems) {
      this.items.push({
        uid: this.nextUid(),
        kind: item.kind,
        x: item.x,
        y: 0,
        z: item.z,
        vy: 0,
        hp: item.kind === 'crate' ? 60 : 1,
        isCollected: false,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }

    if (this.config.mode === 'stage') {
      this.hasZoneSpawned = spawnStageZoneEnemies(this.stage, this.zoneIndex, this.fighters, this.nextUid);
      this.showBanner({ key: 'battle.banner.stageStart', params: { order: this.stage.order }, stageId: this.stage.id }, 2.4);
    } else if (this.config.mode === 'survival') {
      spawnSurvivalEnemies(this.stage, 1, this.cameraX, this.fighters, this.nextUid);
      this.showBanner({ key: 'battle.banner.survivalWave', params: { wave: 1 } }, 2.2);
    } else {
      this.showBanner({ key: 'battle.banner.vsStart' }, 1.8);
    }
  }

  public showBanner = (banner: HudBannerPayload, duration = 2.0): void => {
    this.bannerPayload = banner;
    this.bannerTimer = duration;
  };

  private decayActiveTimers(dt: number): void {
    this.elapsedSeconds += dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * ACTIVE_SHAKE_DECAY);
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) {
        this.bannerPayload = null;
      }
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.comboCount = 0;
        this.comboLabel = '';
        this.comboAttackerKindId = null;
        this.comboAttackerController = null;
      }
    }
  }

  private resolveFighterInput(
    fighter: FighterEntity,
    p1Frame: InputActionFrame | null,
    p2Frame: InputActionFrame | null,
    dt: number,
  ): InputActionFrame {
    if (fighter.controller === 'p1' && p1Frame) {
      return p1Frame;
    }
    if (fighter.controller === 'p2' && p2Frame) {
      return p2Frame;
    }

    return computeAiInputFrame(fighter, this.fighters, this.items, dt);
  }

  public step(dt: number, inputManager: DualInputManager): void {
    if (this.outcome !== 'playing') {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * POST_MATCH_SHAKE_DECAY);
      if (this.shakeIntensity < SHAKE_STOP_EPSILON) {
        this.shakeIntensity = 0;
      }

      return;
    }

    this.decayActiveTimers(dt);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);

      return;
    }

    this.ambientTimer = stepAmbientParticles(this.stage, this.cameraX, this.particles, this.ambientTimer, dt);

    const p1Fighter = this.fighters.find((fighter) => fighter.controller === 'p1');
    const p2Fighter = this.fighters.find((fighter) => fighter.controller === 'p2');

    inputManager.updateFacings(p1Fighter?.facing ?? 1, p2Fighter?.facing ?? -1);

    const nowMs = performance.now();
    const p1Frame = p1Fighter ? inputManager.p1.sampleFrame(nowMs, p1Fighter.facing) : null;
    const p2Frame = p2Fighter ? inputManager.p2.sampleFrame(nowMs, p2Fighter.facing) : null;

    const { minX, maxX } = this.getActiveHorizontalBounds();
    const stepContext = this.createStepContext();

    for (const fighter of this.fighters) {
      const frame = this.resolveFighterInput(fighter, p1Frame, p2Frame, dt);

      stepFighterState(fighter, frame, dt, minX, maxX, stepContext);
    }

    stepProjectilesAndHazards(dt, stepContext);
    stepWorldItemsAndEffects(this.items, this.particles, this.floatingNumbers, dt);
    this.updateCameraAndProgression(dt);
    this.checkMatchOutcome();
  }

  private getActiveHorizontalBounds(): { minX: number; maxX: number } {
    if (this.config.mode !== 'stage') {
      return { minX: WORLD_HORIZONTAL_MARGIN, maxX: this.stage.worldWidth - WORLD_HORIZONTAL_MARGIN };
    }
    const zone = this.stage.zones[this.zoneIndex];

    if (this.shouldShowGoArrow || !zone) {
      return { minX: WORLD_HORIZONTAL_MARGIN, maxX: this.stage.worldWidth - WORLD_HORIZONTAL_MARGIN };
    }
    const zoneLeft = Math.max(WORLD_HORIZONTAL_MARGIN, zone.lockX - 180);
    const zoneRight = Math.min(this.stage.worldWidth - WORLD_HORIZONTAL_MARGIN, zone.lockX + VIEWPORT_WIDTH + 540);

    return { minX: zoneLeft, maxX: zoneRight };
  }

  private smoothCameraTowards(actors: FighterEntity[], offsetRatio: number, maxCameraX: number, dt: number): void {
    if (actors.length === 0) {
      return;
    }
    const avgX = actors.reduce((sum, actor) => sum + actor.x, 0) / actors.length;
    const desiredCam = Math.max(0, Math.min(maxCameraX, avgX - VIEWPORT_WIDTH * offsetRatio));

    this.cameraX += (desiredCam - this.cameraX) * Math.min(1, dt * CAMERA_LERP_SPEED);
  }

  private updateCameraAndProgression(dt: number): void {
    const maxWorldCam = Math.max(0, this.stage.worldWidth - VIEWPORT_WIDTH);
    const humanActors = this.fighters.filter(
      (fighter) => (fighter.controller === 'p1' || fighter.controller === 'p2') && fighter.state !== 'ko',
    );
    const fallbackActors = this.fighters.filter((fighter) => fighter.team === 'blue' && fighter.state !== 'ko');
    const trackedActors = humanActors.length > 0 ? humanActors : fallbackActors;

    if (this.config.mode === 'vs') {
      this.smoothCameraTowards(trackedActors, 0.48, maxWorldCam, dt);

      return;
    }

    if (this.config.mode === 'survival') {
      this.smoothCameraTowards(trackedActors, 0.48, maxWorldCam, dt);
      const aliveEnemies = this.fighters.filter((fighter) => fighter.team === 'red' && fighter.state !== 'ko');

      if (aliveEnemies.length > 0) {
        return;
      }
      this.survivalRestTimer += dt;
      if (this.survivalRestTimer >= SURVIVAL_WAVE_REST_SECONDS) {
        this.survivalRestTimer = 0;
        this.survivalWave += 1;
        spawnSurvivalEnemies(this.stage, this.survivalWave, this.cameraX, this.fighters, this.nextUid);
        dropRewardItems(['milk', 'potion'], this.cameraX, this.stage, this.items, this.nextUid);
        this.showBanner({ key: 'battle.banner.survivalWave', params: { wave: this.survivalWave } }, 2.2);
      }

      return;
    }

    const currentZone = this.stage.zones[this.zoneIndex];
    const maxZoneCam =
      this.shouldShowGoArrow || !currentZone ? maxWorldCam : Math.min(maxWorldCam, currentZone.lockX + 540);

    this.smoothCameraTowards(trackedActors, 0.36, maxZoneCam, dt);

    const aliveEnemies = this.fighters.filter((fighter) => fighter.team === 'red' && fighter.state !== 'ko');

    if (!this.hasZoneSpawned || aliveEnemies.length > 0) {
      return;
    }

    const nextZone = this.stage.zones[this.zoneIndex + 1];

    if (!nextZone) {
      this.outcome = this.stage.order >= 4 ? 'victory' : 'stage_clear';
      arcadeAudio.playVictoryFanfare();

      return;
    }

    if (!this.shouldShowGoArrow) {
      this.shouldShowGoArrow = true;
      const currentZone = this.stage.zones[this.zoneIndex];

      if (currentZone) {
        dropRewardItems(currentZone.dropItems, this.cameraX, this.stage, this.items, this.nextUid);
      }
      this.showBanner({ key: 'battle.banner.zoneClear' }, 1.6);
    }

    const maxPlayerX = Math.max(...fallbackActors.map((actor) => actor.x), 0);

    if (maxPlayerX >= nextZone.lockX + 260) {
      this.zoneIndex += 1;
      this.shouldShowGoArrow = false;
      this.hasZoneSpawned = spawnStageZoneEnemies(this.stage, this.zoneIndex, this.fighters, this.nextUid);
    }
  }

  private checkMatchOutcome(): void {
    const aliveBlue = this.fighters.filter((fighter) => fighter.team === 'blue' && fighter.state !== 'ko');
    const aliveRed = this.fighters.filter((fighter) => fighter.team === 'red' && fighter.state !== 'ko');

    if (aliveBlue.length === 0) {
      this.outcome = 'defeat';
    } else if (this.config.mode === 'vs' && aliveRed.length === 0) {
      this.outcome = 'victory';
      arcadeAudio.playVictoryFanfare();
    }
  }

  private createStepContext(): WorldStepContext {
    const applyShake = (intensity: number): void => {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    };

    const combatCallbacks: CombatEventCallbacks = {
      particles: this.particles,
      floatingNumbers: this.floatingNumbers,
      projectiles: this.projectiles,
      items: this.items,
      nextUid: this.nextUid,
      onHitstop: (seconds) => {
        this.hitstopTimer = Math.max(this.hitstopTimer, seconds);
      },
      onShake: applyShake,
      onComboIncrement: (attacker) => {
        if (attacker.team === 'blue') {
          this.comboCount += 1;
          this.comboTimer = 2.2;
          this.comboLabel = attacker.displayName;
          this.comboAttackerKindId = attacker.kindId;
          this.comboAttackerController = attacker.controller;
        }
      },
      onKoRecorded: (attacker) => {
        if (attacker.team === 'blue' && this.onKoTotalCallback) {
          this.onKoTotalCallback();
        }
      },
    };

    return {
      stage: this.stage,
      fighters: this.fighters,
      projectiles: this.projectiles,
      hazards: this.hazards,
      items: this.items,
      particles: this.particles,
      floatingNumbers: this.floatingNumbers,
      nextUid: this.nextUid,
      combatCallbacks,
      onShake: applyShake,
      onBanner: this.showBanner,
    };
  }

  public getHudSnapshot(): WorldHudSnapshot {
    const maxCam = Math.max(1, this.stage.worldWidth - VIEWPORT_WIDTH);

    return buildHudSnapshot({
      mode: this.config.mode,
      stage: this.stage,
      fighters: this.fighters,
      zoneIndex: this.zoneIndex,
      survivalWave: this.survivalWave,
      elapsedSeconds: this.elapsedSeconds,
      cameraProgress: Math.max(0, Math.min(1, this.cameraX / maxCam)),
      shouldShowGoArrow: this.shouldShowGoArrow,
      bannerPayload: this.bannerPayload,
      comboCount: this.comboCount,
      comboLabel: this.comboLabel,
      comboAttackerKindId: this.comboAttackerKindId,
      comboAttackerController: this.comboAttackerController,
      outcome: this.outcome,
    });
  }
}
