export type HeroId = 'chixiao' | 'frost' | 'zephyr' | 'volt';
export type EnemyId = 'bandit' | 'archer' | 'knight' | 'boss';
export type FighterKindId = HeroId | EnemyId;

export type StageId = 'stage-01' | 'stage-02' | 'stage-03' | 'stage-04';
export type GameMode = 'stage' | 'vs' | 'survival';
export type VsPresetKey = '1v1' | '2v2' | '4v4' | 'p1p2';
export type TeamId = 'blue' | 'red';
export type ControllerType = 'p1' | 'p2' | 'ai';

export type FighterState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'attack'
  | 'dash_attack'
  | 'defend'
  | 'skill'
  | 'hurt'
  | 'knockdown'
  | 'getup'
  | 'ko';

export type SpritePose = 'idle' | 'run' | 'jump' | 'attack' | 'guard' | 'skill' | 'hurt' | 'down';

export type ItemKind = 'bat' | 'sword' | 'boulder' | 'crate' | 'milk' | 'potion';

export type SpecialMoveSlot = 'fwd_atk' | 'up_atk' | 'fwd_jmp' | 'up_jmp';

export interface SpecialMoveDef {
  slot: SpecialMoveSlot;
  nameKey: string;
  inputHintKey: string;
  mpCost: number;
  damage: number;
  rangeX: number;
  knockbackX: number;
  launchY: number;
  kind: 'projectile' | 'melee_burst' | 'dash_strike' | 'nova' | 'summon_sword';
  elementColor: number;
  accentHex: string;
}

export interface FighterArchetype {
  id: FighterKindId;
  nameKey: string;
  titleKey: string;
  combatRoleKey: string;
  quoteKey: string;
  isPlayable: boolean;
  isBoss?: boolean;
  maxHp: number;
  maxMp: number;
  walkSpeed: number;
  runSpeed: number;
  jumpForce: number;
  baseAttack: number;
  defense: number;
  accentHex: string;
  elementColor: number;
  spriteScale: number;
  zThickness: number;
  specials: SpecialMoveDef[];
}

export interface FighterEntity {
  uid: string;
  kindId: FighterKindId;
  displayName: string;
  team: TeamId;
  controller: ControllerType;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  state: FighterState;
  stateTimer: number;
  comboStep: number;
  comboWindow: number;
  hitFlashTimer: number;
  invincibleTimer: number;
  freezeTimer: number;
  hasHitCurrentSwing: boolean;
  activeSkillSlot: SpecialMoveSlot | null;
  heldItemKind: 'bat' | 'sword' | 'boulder' | null;
  heldItemDurability: number;
  isBossPhaseTwo: boolean;
  aiCooldown: number;
  aiStrafeDir: number;
  aiTargetUid: string | null;
  kills: number;
  damageDealt: number;
}

export interface ProjectileEntity {
  uid: string;
  ownerUid: string;
  team: TeamId;
  kind:
    | 'fireball'
    | 'ice_shard'
    | 'ice_bolt'
    | 'wind_crescent'
    | 'wind_blade'
    | 'thunder_wave'
    | 'arrow'
    | 'dark_orb'
    | 'boulder'
    | 'thrown_bat'
    | 'thrown_sword';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  damage: number;
  knockbackX: number;
  launchY: number;
  life: number;
  maxLife: number;
  color: number;
  isPiercing: boolean;
  isHoming: boolean;
  freezeDuration: number;
  hitUids: string[];
}

export interface PropItemEntity {
  uid: string;
  kind: ItemKind;
  x: number;
  y: number;
  z: number;
  vy: number;
  hp: number;
  isCollected: boolean;
  bobPhase: number;
}

export interface HazardZoneEntity {
  uid: string;
  ownerUid: string;
  team: TeamId;
  x: number;
  z: number;
  radius: number;
  timer: number;
  telegraphDuration: number;
  hasExploded: boolean;
  damage: number;
  color: number;
}

export interface ParticleEffect {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'ring' | 'slash' | 'dust' | 'ember' | 'leaf' | 'frost';
  rotation: number;
}

export interface FloatingNumber {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isCritical: boolean;
}

export interface WaveSpawnEntry {
  kindId: EnemyId;
  count: number;
  isBoss?: boolean;
}

export interface StageZoneLock {
  lockX: number;
  waves: WaveSpawnEntry[];
  dropItems: ItemKind[];
}

export interface StageConfig {
  id: StageId;
  order: number;
  nameKey: string;
  shortNameKey: string;
  subtitle: string;
  descriptionKey: string;
  worldWidth: number;
  zMin: number;
  zMax: number;
  narrowBridgeRange?: { startX: number; endX: number; zMin: number; zMax: number };
  ambientParticle: 'dust' | 'leaf' | 'ember';
  ambientTint: number;
  zones: StageZoneLock[];
  initialItems: Array<{ kind: ItemKind; x: number; z: number }>;
}

export interface RosterSlotConfig {
  controller: ControllerType;
  heroId: HeroId;
  team: TeamId;
  isEnabled: boolean;
}

export interface MatchConfig {
  mode: GameMode;
  stageId: StageId;
  slots: RosterSlotConfig[];
}

export interface FighterHudSnapshot {
  uid: string;
  kindId: FighterKindId;
  displayName: string;
  team: TeamId;
  controller: ControllerType;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  isKo: boolean;
  isBoss: boolean;
  heldItemKind: 'bat' | 'sword' | 'boulder' | null;
  kills: number;
  damageDealt: number;
}

export interface HudBannerPayload {
  key: string;
  params?: Record<string, string | number>;
  stageId?: StageId;
}

export interface WorldHudSnapshot {
  mode: GameMode;
  stageId: StageId;
  stageName: string;
  waveIndex: number;
  totalWaves: number;
  survivalWave: number;
  elapsedSeconds: number;
  cameraProgress: number;
  shouldShowGoArrow: boolean;
  bannerText: string;
  bannerPayload: HudBannerPayload | null;
  comboCount: number;
  comboLabel: string;
  comboAttackerKindId: FighterKindId | null;
  comboAttackerController: ControllerType | null;
  fighters: FighterHudSnapshot[];
  bossSnapshot: FighterHudSnapshot | null;
  outcome: 'playing' | 'victory' | 'defeat' | 'stage_clear';
}

export interface InputActionFrame {
  moveX: number;
  moveZ: number;
  isRunning: boolean;
  isAttackPressed: boolean;
  isRangedPressed: boolean;
  isJumpPressed: boolean;
  isDefendHeld: boolean;
  specialTriggered: SpecialMoveSlot | null;
}
