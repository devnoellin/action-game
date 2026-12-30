import { t } from '@/core/i18n';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { STAGES_DATA } from '@/engine/data/stagesData';
import { formatKeyCodeLabel, type PlayerKeyConfig } from '@/engine/storage/keyBindings';
import type {
  ControllerType,
  FighterKindId,
  HudBannerPayload,
  WorldHudSnapshot,
} from '@/engine/types';

export type BattleRankGrade = 'S' | 'A' | 'B' | 'C';

export interface BattleResultFighterRow {
  uid: string;
  kindId: WorldHudSnapshot['fighters'][number]['kindId'];
  displayName: string;
  kills: number;
  damageDealt: number;
  isMvp: boolean;
  damageBarPercent: number;
}

export interface BattleResultSummary {
  isVictory: boolean;
  outcomeCode: string;
  outcomeTitle: string;
  grade: BattleRankGrade;
  gradeStyles: string;
  elapsedText: string;
  totalDamage: number;
  totalKills: number;
  fighterRows: BattleResultFighterRow[];
}

export const SECONDS_PER_MINUTE = 60;
export const LAG_HP_MIN_STEP = 4;
export const LAG_HP_DECAY_RATIO = 0.22;
export const COMBO_TIER_HIGH = 10;
export const COMBO_TIER_MID = 6;
export const MP_GLOW_THRESHOLD = 90;
export const MIN_CAMERA_PROGRESS_PERCENT = 10;
export const RESULT_S_MIN_HP_RATIO = 0.72;
export const RESULT_S_MAX_SECONDS = 95;
export const RESULT_A_MIN_HP_RATIO = 0.45;
export const MIN_DAMAGE_BAR_PERCENT = 6;

export function stepLagHp(prevHp: number | undefined, currentHp: number): number {
  if (prevHp === undefined || currentHp > prevHp) {
    return currentHp;
  }
  if (currentHp < prevHp) {
    const drop = Math.max(LAG_HP_MIN_STEP, (prevHp - currentHp) * LAG_HP_DECAY_RATIO);

    return Math.max(currentHp, prevHp - drop);
  }

  return prevHp;
}

export function formatBattleClock(totalSeconds: number): string {
  const clampedSec = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clampedSec / SECONDS_PER_MINUTE);
  const seconds = clampedSec % SECONDS_PER_MINUTE;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function resolveComboRankTitle(comboCount: number): string {
  if (comboCount >= COMBO_TIER_HIGH) {
    return t('battle.hud.comboTierHigh');
  }
  if (comboCount >= COMBO_TIER_MID) {
    return t('battle.hud.comboTierMid');
  }

  return t('battle.hud.comboTierBase');
}

export function formatFighterHudName(kindId: FighterKindId, controller: ControllerType): string {
  const prefix = t(`battle.controllerPrefix.${controller}`);
  const fighterName = t(FIGHTER_ARCHETYPES[kindId].nameKey);

  return `${prefix}${fighterName}`;
}

export function resolveHudBannerText(banner: HudBannerPayload | null): string {
  if (!banner) {
    return '';
  }

  const mergedParams = banner.stageId
    ? { ...banner.params, stageName: t(STAGES_DATA[banner.stageId].nameKey) }
    : banner.params;

  return t(banner.key, mergedParams);
}

export function resolveComboAttackerName(hud: WorldHudSnapshot): string {
  if (hud.comboAttackerKindId && hud.comboAttackerController) {
    return formatFighterHudName(hud.comboAttackerKindId, hud.comboAttackerController);
  }

  return hud.comboLabel;
}

export function formatPercentBar(current: number, max: number): string {
  const ratio = (current / Math.max(1, max)) * 100;

  return `${Math.max(0, Math.min(100, ratio)).toFixed(1)}%`;
}

export function resolveFrameBorderClass(controller: string, team: string): string {
  if (controller === 'p1') {
    return 'border-champagne/85';
  }
  if (controller === 'p2') {
    return 'border-mp-bright/85';
  }

  return team === 'blue' ? 'border-arcadeLine-bright/80' : 'border-hp-deep/80';
}

export function resolveCameraProgressWidth(cameraProgress: number): string {
  const percent = Math.max(MIN_CAMERA_PROGRESS_PERCENT, Math.round(cameraProgress * 100));

  return `${percent}%`;
}

export function resolveOutcomeCopy(outcome: WorldHudSnapshot['outcome']): {
  code: string;
  title: string;
} {
  if (outcome === 'stage_clear') {
    return {
      code: t('battle.result.stageClearCode'),
      title: t('battle.result.stageClearTitle'),
    };
  }
  if (outcome === 'victory') {
    return {
      code: t('battle.result.victoryCode'),
      title: t('battle.result.victoryTitle'),
    };
  }

  return {
    code: t('battle.result.defeatCode'),
    title: t('battle.result.defeatTitle'),
  };
}

export function computeResultGrade(
  hud: WorldHudSnapshot,
  isVictory: boolean,
): BattleRankGrade {
  if (!isVictory) {
    return 'C';
  }
  const aliveHeroes = hud.fighters.filter(
    (fighter) => fighter.team === 'blue' && !fighter.isKo,
  );
  const avgHpRatio =
    aliveHeroes.reduce((sum, fighter) => sum + fighter.hp / Math.max(1, fighter.maxHp), 0) /
    Math.max(1, aliveHeroes.length);

  if (avgHpRatio >= RESULT_S_MIN_HP_RATIO && hud.elapsedSeconds <= RESULT_S_MAX_SECONDS) {
    return 'S';
  }
  if (avgHpRatio >= RESULT_A_MIN_HP_RATIO) {
    return 'A';
  }

  return 'B';
}

export function resolveGradeClass(grade: BattleRankGrade): string {
  if (grade === 'S') {
    return 'border-champagne bg-gradient-to-b from-champagne/35 to-obsidian-base/90 text-champagne-soft shadow-[0_0_24px_rgba(212,168,79,0.45)]';
  }
  if (grade === 'A') {
    return 'border-jade bg-gradient-to-b from-jade/35 to-obsidian-base/90 text-jade-soft shadow-[0_0_20px_rgba(61,153,112,0.35)]';
  }
  if (grade === 'B') {
    return 'border-mp-bright/80 bg-gradient-to-b from-mp-deep/45 to-obsidian-base/90 text-mp-bright';
  }

  return 'border-hp-bright/65 bg-gradient-to-b from-hp-deep/45 to-obsidian-base/90 text-hp-bright';
}

export function findMvpFighterUid(fighters: WorldHudSnapshot['fighters']): string {
  const firstFighter = fighters[0];

  if (!firstFighter) {
    return '';
  }
  let topFighter = firstFighter;

  for (const fighter of fighters) {
    if (fighter.damageDealt > topFighter.damageDealt) {
      topFighter = fighter;
    }
  }

  return topFighter.uid;
}

export function computeMaxFighterDamage(fighters: WorldHudSnapshot['fighters']): number {
  let highest = 1;

  for (const fighter of fighters) {
    if (fighter.damageDealt > highest) {
      highest = fighter.damageDealt;
    }
  }

  return highest;
}

export function computeDamageBarPercent(damage: number, maxDamage: number): number {
  if (damage <= 0) {
    return 0;
  }

  return Math.max(MIN_DAMAGE_BAR_PERCENT, Math.round((damage / maxDamage) * 100));
}

export function buildQuickControlsHint(p1: PlayerKeyConfig): string {
  const moveKeys = `${formatKeyCodeLabel(p1.up)}${formatKeyCodeLabel(p1.left)}${formatKeyCodeLabel(p1.down)}${formatKeyCodeLabel(p1.right)}`;

  return [
    `${moveKeys} ${t('battle.hintMove')}`,
    `${formatKeyCodeLabel(p1.attack)} ${t('battle.hintAttack')}`,
    `${formatKeyCodeLabel(p1.ranged)} ${t('battle.hintRanged')}`,
    `${formatKeyCodeLabel(p1.jump)} ${t('battle.hintJump')}`,
    `${formatKeyCodeLabel(p1.defend)} ${t('battle.hintDefend')}`,
    t('battle.hintPause'),
  ].join(' · ');
}

export function buildBattleResultSummary(hud: WorldHudSnapshot): BattleResultSummary {
  const isVictory = hud.outcome === 'stage_clear' || hud.outcome === 'victory';
  const outcomeLabel = resolveOutcomeCopy(hud.outcome);
  const grade = computeResultGrade(hud, isVictory);
  const mvpUid = findMvpFighterUid(hud.fighters);
  const maxDamage = computeMaxFighterDamage(hud.fighters);
  const totalDamage = hud.fighters.reduce((sum, fighter) => sum + fighter.damageDealt, 0);
  const totalKills = hud.fighters.reduce((sum, fighter) => sum + fighter.kills, 0);

  const fighterRows: BattleResultFighterRow[] = hud.fighters.map((fighter) => ({
    uid: fighter.uid,
    kindId: fighter.kindId,
    displayName: formatFighterHudName(fighter.kindId, fighter.controller),
    kills: fighter.kills,
    damageDealt: fighter.damageDealt,
    isMvp: fighter.uid === mvpUid && fighter.damageDealt > 0,
    damageBarPercent: computeDamageBarPercent(fighter.damageDealt, maxDamage),
  }));

  return {
    isVictory,
    outcomeCode: outcomeLabel.code,
    outcomeTitle: outcomeLabel.title,
    grade,
    gradeStyles: resolveGradeClass(grade),
    elapsedText: formatBattleClock(hud.elapsedSeconds),
    totalDamage,
    totalKills,
    fighterRows,
  };
}
