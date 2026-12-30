import { t } from '@/core/i18n';
import { UI_ART_PATHS } from '@/engine/assets/artPaths';
import type {
  FighterArchetype,
  GameMode,
  HeroId,
  RosterSlotConfig,
  VsPresetKey,
} from '@/engine/types';

export interface HeroStatBarItem {
  label: string;
  pips: number;
  text: string;
  pipClass: string;
}

export interface RosterModeMeta {
  title: string;
  icon: string;
}

export const STAT_SEGMENTS = 10;
export const HERO_MAX_HP_REFERENCE = 600;
export const HERO_MAX_MP_REFERENCE = 600;
export const HERO_MAX_ATTACK_REFERENCE = 52;
export const HERO_MAX_SPEED_REFERENCE = 440;
export const HERO_AURA_INITIAL_DT = 0.4;

export const VS_PRESET_OPTIONS: Array<{ key: VsPresetKey; labelKey: string }> = [
  { key: '1v1', labelKey: 'roster.preset1v1' },
  { key: '2v2', labelKey: 'roster.preset2v2' },
  { key: '4v4', labelKey: 'roster.preset4v4' },
  { key: 'p1p2', labelKey: 'roster.presetP1P2' },
];

function computeStatPips(value: number, maxReference: number): number {
  return Math.min(STAT_SEGMENTS, Math.max(1, Math.round((value / maxReference) * STAT_SEGMENTS)));
}

export function buildHeroStatBars(hero: FighterArchetype): HeroStatBarItem[] {
  return [
    {
      label: t('roster.statHp'),
      pips: computeStatPips(hero.maxHp, HERO_MAX_HP_REFERENCE),
      text: `${hero.maxHp}`,
      pipClass: 'bg-hp-bright',
    },
    {
      label: t('roster.statMp'),
      pips: computeStatPips(hero.maxMp, HERO_MAX_MP_REFERENCE),
      text: `${hero.maxMp}`,
      pipClass: 'bg-mp-bright',
    },
    {
      label: t('roster.statAttack'),
      pips: computeStatPips(hero.baseAttack, HERO_MAX_ATTACK_REFERENCE),
      text: `${hero.baseAttack}`,
      pipClass: 'bg-champagne-soft',
    },
    {
      label: t('roster.statMobility'),
      pips: computeStatPips(hero.runSpeed, HERO_MAX_SPEED_REFERENCE),
      text: `${hero.runSpeed}`,
      pipClass: 'bg-jade-soft',
    },
  ];
}

export function resolveModeMeta(mode: GameMode): { title: string; icon: string } {
  if (mode === 'stage') {
    return { title: t('modes.stage.title'), icon: UI_ART_PATHS.iconStage };
  }
  if (mode === 'vs') {
    return { title: t('modes.vs.title'), icon: UI_ART_PATHS.iconVs };
  }

  return { title: t('modes.survival.title'), icon: UI_ART_PATHS.iconSurvival };
}

export function getSlotKey(idx: number, controller: string): string {
  if (controller === 'p1' || controller === 'p2') {
    return controller;
  }

  return `ai-${idx}`;
}

export function getSlotShortTag(idx: number, controller: string): string {
  if (controller === 'p1') {
    return t('roster.p1Short');
  }
  if (controller === 'p2') {
    return t('roster.p2Short');
  }

  return t('roster.aiShort', { index: idx });
}

export function getSlotLabel(idx: number, controller: string): string {
  if (controller === 'p1') {
    return t('roster.p1Label');
  }
  if (controller === 'p2') {
    return t('roster.p2Label');
  }

  return t('roster.aiLabel', { index: idx });
}

export function getSlotJoinLabel(idx: number, controller: string): string {
  if (controller === 'p2') {
    return t('roster.joinP2Label');
  }

  return t('roster.joinAiLabel', { index: idx });
}

export function getHeroPickTags(slots: RosterSlotConfig[], heroId: HeroId): string[] {
  const tags: string[] = [];

  slots.forEach((slot, idx) => {
    if (slot.isEnabled && slot.heroId === heroId) {
      tags.push(getSlotShortTag(idx, slot.controller));
    }
  });

  return tags;
}
