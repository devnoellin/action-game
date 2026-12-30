import { Assets, Texture } from 'pixi.js';
import {
  ITEM_ART_PATHS,
  PORTRAIT_ART_PATHS,
  SPRITE_ART_PATHS,
  STAGE_SEGMENT_PATHS,
} from '@/engine/assets/artPaths';
import type { FighterKindId, GameMode, MatchConfig, StageId } from '@/engine/types';

export * from '@/engine/assets/artPaths';

const textureCache = new Map<string, Texture>();
const inFlightLoads = new Map<string, Promise<void>>();

function collectCombatFighterKinds(config: MatchConfig): FighterKindId[] {
  const kinds = new Set<FighterKindId>();

  for (const slot of config.slots) {
    if (slot.isEnabled) {
      kinds.add(slot.heroId);
    }
  }
  if (config.mode === 'stage') {
    kinds.add('bandit');
    kinds.add('archer');
    if (config.stageId !== 'stage-01') {
      kinds.add('knight');
    }
    if (config.stageId === 'stage-04') {
      kinds.add('boss');
    }
  } else if (config.mode === 'survival') {
    kinds.add('bandit');
    kinds.add('archer');
    kinds.add('knight');
    kinds.add('boss');
  }

  return Array.from(kinds);
}

async function loadMissingTextures(paths: string[]): Promise<void> {
  const toLoad: string[] = [];
  const pendingPromises: Promise<void>[] = [];

  for (const assetPath of paths) {
    if (textureCache.has(assetPath)) {
      continue;
    }
    const inflight = inFlightLoads.get(assetPath);

    if (inflight) {
      pendingPromises.push(inflight);
    } else {
      toLoad.push(assetPath);
    }
  }

  if (toLoad.length > 0) {
    const batchPromise = Assets.load<Texture>(toLoad).then((loaded) => {
      for (const path of toLoad) {
        const tex = loaded[path];

        if (tex) {
          textureCache.set(path, tex);
        }
        inFlightLoads.delete(path);
      }
    });

    for (const path of toLoad) {
      inFlightLoads.set(path, batchPromise);
    }
    pendingPromises.push(batchPromise);
  }

  if (pendingPromises.length > 0) {
    await Promise.all(pendingPromises);
  }
}

/** 僅載入當前關卡與參戰角色所需貼圖，避免進戰前一次下載全部 4 關全景圖 */
export async function preloadMatchTextures(config: MatchConfig): Promise<void> {
  const uniquePaths = new Set<string>([
    ...STAGE_SEGMENT_PATHS[config.stageId],
    ...Object.values(ITEM_ART_PATHS),
  ]);

  const activeKinds = collectCombatFighterKinds(config);

  for (const kind of activeKinds) {
    uniquePaths.add(PORTRAIT_ART_PATHS[kind]);
    for (const posePath of Object.values(SPRITE_ART_PATHS[kind])) {
      uniquePaths.add(posePath);
    }
  }

  await loadMissingTextures(Array.from(uniquePaths));
}

export async function preloadStageTextures(stageId: StageId, mode: GameMode): Promise<void> {
  const uniquePaths = new Set<string>(STAGE_SEGMENT_PATHS[stageId]);

  if (mode === 'stage' && stageId === 'stage-04') {
    for (const posePath of Object.values(SPRITE_ART_PATHS.boss)) {
      uniquePaths.add(posePath);
    }
  }
  await loadMissingTextures(Array.from(uniquePaths));
}

export function getCachedTexture(path: string): Texture {
  return textureCache.get(path) ?? Texture.EMPTY;
}
