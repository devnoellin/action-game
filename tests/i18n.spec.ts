import { afterEach, describe, expect, it } from 'vitest';
import { getLocale, setLocale, t, toggleLocale, useI18n } from '@/core/i18n';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import { STAGES_DATA } from '@/engine/data/stagesData';
import { GameWorld } from '@/engine/stage/gameWorld';

describe('雙語 i18n 核心層與語系即時切換', () => {
  afterEach(() => {
    setLocale('zh-TW');
  });

  it('支援 zh-TW 與 en-US 即時切換與參數插值', () => {
    const { locale } = useI18n();

    setLocale('zh-TW');
    expect(getLocale()).toBe('zh-TW');
    expect(locale.value).toBe('zh-TW');
    expect(t('modes.stage.title')).toBe('闖關模式');
    expect(t('battle.hud.stageZone', { current: 2, total: 3 })).toBe('區域 2/3');
    expect(t(FIGHTER_ARCHETYPES.chixiao.nameKey)).toBe('赤霄');
    expect(t(STAGES_DATA['stage-01'].shortNameKey)).toBe('赤獅古城');

    toggleLocale();
    expect(getLocale()).toBe('en-US');
    expect(locale.value).toBe('en-US');
    expect(t('modes.stage.title')).toBe('Stage Mode');
    expect(t('battle.hud.stageZone', { current: 2, total: 3 })).toBe('Zone 2/3');
    expect(t(FIGHTER_ARCHETYPES.chixiao.nameKey)).toBe('Chixiao');
    expect(t(STAGES_DATA['stage-01'].shortNameKey)).toBe('Lionheart');

    toggleLocale();
    expect(getLocale()).toBe('zh-TW');
  });

  it('在瀏覽器環境下會持久化語系並同步 document.documentElement.lang 與 document.title', () => {
    const storageMap = new Map<string, string>();
    const prevLocalStorage = globalThis.localStorage;
    const prevDocument = globalThis.document;
    const mockDocument = {
      documentElement: { lang: 'zh-Hant' },
      title: '',
    };

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => storageMap.get(key) ?? null,
        setItem: (key: string, value: string) => {
          storageMap.set(key, value);
        },
      },
    });
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: mockDocument,
    });

    try {
      setLocale('en-US');
      expect(storageMap.get('wulin_brawl_locale_v1')).toBe('en-US');
      expect(mockDocument.documentElement.lang).toBe('en');
      expect(mockDocument.title).toBe('MARTIAL RUMBLE — 2.5D Action Brawler');

      setLocale('zh-TW');
      expect(storageMap.get('wulin_brawl_locale_v1')).toBe('zh-TW');
      expect(mockDocument.documentElement.lang).toBe('zh-Hant');
      expect(mockDocument.title).toBe('武林大亂鬥 MARTIAL RUMBLE');
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevLocalStorage,
      });
      Object.defineProperty(globalThis, 'document', {
        configurable: true,
        value: prevDocument,
      });
    }
  });

  it('GameWorld 橫幅與 HUD 快照會依照當前語系動態輸出雙語內容', () => {
    setLocale('en-US');
    const world = new GameWorld({
      mode: 'stage',
      stageId: 'stage-01',
      slots: [{ controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true }],
    });
    const hudEn = world.getHudSnapshot();

    expect(hudEn.stageName).toBe('Lionheart Town — Grand Plaza');
    expect(hudEn.bannerText).toBe('STAGE 1 — Lionheart Town — Grand Plaza');

    setLocale('zh-TW');
    const hudZh = world.getHudSnapshot();

    expect(hudZh.stageName).toBe('赤獅古城・長街廣場');
    expect(hudZh.bannerText).toBe('STAGE 1 — 赤獅古城・長街廣場');
  });
});
