import type { FighterKindId, HeroId, ItemKind, SpritePose, StageId } from '@/engine/types';

export const STAGE_ART_PATHS: Record<StageId, string> = {
  'stage-01': '/art/stages/stage-01-a.webp',
  'stage-02': '/art/stages/stage-02-b.webp',
  'stage-03': '/art/stages/stage-03-b.webp',
  'stage-04': '/art/stages/stage-04-c.webp',
};

export const STAGE_SEGMENT_PATHS: Record<StageId, [string, string, string]> = {
  'stage-01': [
    '/art/stages/stage-01-a.webp',
    '/art/stages/stage-01-b.webp',
    '/art/stages/stage-01-c.webp',
  ],
  'stage-02': [
    '/art/stages/stage-02-a.webp',
    '/art/stages/stage-02-b.webp',
    '/art/stages/stage-02-c.webp',
  ],
  'stage-03': [
    '/art/stages/stage-03-a.webp',
    '/art/stages/stage-03-b.webp',
    '/art/stages/stage-03-c.webp',
  ],
  'stage-04': [
    '/art/stages/stage-04-a.webp',
    '/art/stages/stage-04-b.webp',
    '/art/stages/stage-04-c.webp',
  ],
};

export const UI_ART_PATHS = {
  titleKeyArt: '/art/ui/title-keyart.webp',
  titleLogo: '/art/ui/title-logo.webp',
  panelFrame: '/art/ui/panel-frame.webp',
  buttonPlateRed: '/art/ui/button-plate-red.webp',
  buttonPlateDark: '/art/ui/button-plate-dark.webp',
  bannerVictory: '/art/ui/banner-victory.webp',
  bannerDefeat: '/art/ui/banner-defeat.webp',
  iconStage: '/art/ui/icon-stage.webp',
  iconVs: '/art/ui/icon-vs.webp',
  iconSurvival: '/art/ui/icon-survival.webp',
  iconTrophy: '/art/ui/icon-trophy.webp',
  iconScroll: '/art/ui/icon-scroll.webp',
  iconCrown: '/art/ui/icon-crown.webp',
  goEmblem: '/art/ui/go-emblem.webp',
} as const;

export const SHOWCASE_BG_PATHS: Record<HeroId, string> = {
  chixiao: '/art/ui/showcase-bg-chixiao.webp',
  frost: '/art/ui/showcase-bg-frost.webp',
  zephyr: '/art/ui/showcase-bg-zephyr.webp',
  volt: '/art/ui/showcase-bg-volt.webp',
};

export const PORTRAIT_ART_PATHS: Record<FighterKindId, string> = {
  chixiao: '/art/portraits/chixiao.webp',
  frost: '/art/portraits/frost.webp',
  zephyr: '/art/portraits/zephyr.webp',
  volt: '/art/portraits/volt.webp',
  bandit: '/art/portraits/bandit.webp',
  archer: '/art/portraits/archer.webp',
  knight: '/art/portraits/knight.webp',
  boss: '/art/portraits/boss.webp',
};

export const ITEM_ART_PATHS: Record<ItemKind, string> = {
  bat: '/art/items/bat.webp',
  sword: '/art/items/sword.webp',
  boulder: '/art/items/boulder.webp',
  crate: '/art/items/crate.webp',
  milk: '/art/items/milk.webp',
  potion: '/art/items/potion.webp',
};

export const SPRITE_ART_PATHS: Record<FighterKindId, Record<SpritePose, string>> = {
  chixiao: {
    idle: '/art/sprites/chixiao-idle.webp',
    run: '/art/sprites/chixiao-run.webp',
    jump: '/art/sprites/chixiao-jump.webp',
    attack: '/art/sprites/chixiao-attack.webp',
    guard: '/art/sprites/chixiao-guard.webp',
    skill: '/art/sprites/chixiao-skill.webp',
    hurt: '/art/sprites/chixiao-hurt.webp',
    down: '/art/sprites/chixiao-down.webp',
  },
  frost: {
    idle: '/art/sprites/frost-idle.webp',
    run: '/art/sprites/frost-run.webp',
    jump: '/art/sprites/frost-jump.webp',
    attack: '/art/sprites/frost-attack.webp',
    guard: '/art/sprites/frost-guard.webp',
    skill: '/art/sprites/frost-skill.webp',
    hurt: '/art/sprites/frost-hurt.webp',
    down: '/art/sprites/frost-down.webp',
  },
  zephyr: {
    idle: '/art/sprites/zephyr-idle.webp',
    run: '/art/sprites/zephyr-run.webp',
    jump: '/art/sprites/zephyr-jump.webp',
    attack: '/art/sprites/zephyr-attack.webp',
    guard: '/art/sprites/zephyr-guard.webp',
    skill: '/art/sprites/zephyr-skill.webp',
    hurt: '/art/sprites/zephyr-hurt.webp',
    down: '/art/sprites/zephyr-down.webp',
  },
  volt: {
    idle: '/art/sprites/volt-idle.webp',
    run: '/art/sprites/volt-run.webp',
    jump: '/art/sprites/volt-jump.webp',
    attack: '/art/sprites/volt-attack.webp',
    guard: '/art/sprites/volt-guard.webp',
    skill: '/art/sprites/volt-skill.webp',
    hurt: '/art/sprites/volt-hurt.webp',
    down: '/art/sprites/volt-down.webp',
  },
  bandit: {
    idle: '/art/sprites/bandit-idle.webp',
    run: '/art/sprites/bandit-run.webp',
    jump: '/art/sprites/bandit-run.webp',
    attack: '/art/sprites/bandit-attack.webp',
    guard: '/art/sprites/bandit-idle.webp',
    skill: '/art/sprites/bandit-attack.webp',
    hurt: '/art/sprites/bandit-hurt.webp',
    down: '/art/sprites/bandit-down.webp',
  },
  archer: {
    idle: '/art/sprites/archer-idle.webp',
    run: '/art/sprites/archer-run.webp',
    jump: '/art/sprites/archer-run.webp',
    attack: '/art/sprites/archer-attack.webp',
    guard: '/art/sprites/archer-idle.webp',
    skill: '/art/sprites/archer-attack.webp',
    hurt: '/art/sprites/archer-hurt.webp',
    down: '/art/sprites/archer-down.webp',
  },
  knight: {
    idle: '/art/sprites/knight-idle.webp',
    run: '/art/sprites/knight-run.webp',
    jump: '/art/sprites/knight-run.webp',
    attack: '/art/sprites/knight-attack.webp',
    guard: '/art/sprites/knight-idle.webp',
    skill: '/art/sprites/knight-attack.webp',
    hurt: '/art/sprites/knight-hurt.webp',
    down: '/art/sprites/knight-down.webp',
  },
  boss: {
    idle: '/art/sprites/boss-idle.webp',
    run: '/art/sprites/boss-idle.webp',
    jump: '/art/sprites/boss-idle.webp',
    attack: '/art/sprites/boss-attack.webp',
    guard: '/art/sprites/boss-idle.webp',
    skill: '/art/sprites/boss-attack.webp',
    hurt: '/art/sprites/boss-hurt.webp',
    down: '/art/sprites/boss-down.webp',
  },
};

const prefetchedUrls = new Set<string>();

/** 在選角頁閒置時透過瀏覽器快取靜默預暖目標關卡全景圖（零 Pixi 依賴） */
export function prefetchStageBackdropImages(stageId: StageId): void {
  if (typeof window === 'undefined') {
    return;
  }
  const runPrefetch = (): void => {
    for (const url of STAGE_SEGMENT_PATHS[stageId]) {
      if (prefetchedUrls.has(url)) {
        continue;
      }
      prefetchedUrls.add(url);
      const img = new Image();

      img.decoding = 'async';
      img.src = url;
    }
  };
const PREFETCH_IDLE_TIMEOUT_MS = 1200;
const PREFETCH_FALLBACK_DELAY_MS = 250;

  const win = window as Window & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  };

  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(runPrefetch, { timeout: PREFETCH_IDLE_TIMEOUT_MS });
  } else {
    window.setTimeout(runPrefetch, PREFETCH_FALLBACK_DELAY_MS);
  }
}
