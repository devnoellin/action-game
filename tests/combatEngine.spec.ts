import { describe, expect, it } from 'vitest';
import { arcadeAudio } from '@/engine/core/audioSynth';
import { DualInputManager } from '@/engine/core/inputBuffer';
import { getStageZBoundsAtX } from '@/engine/combat/combatPhysics';
import { STAGES_DATA } from '@/engine/data/stagesData';
import { GameWorld } from '@/engine/stage/gameWorld';
import {
  DEFAULT_KEY_BINDINGS,
  formatKeyCodeLabel,
  loadKeyBindings,
  saveKeyBindings,
} from '@/engine/storage/keyBindings';
import { loadLocalRecords, saveLocalRecords } from '@/engine/storage/localRecords';
import type { MatchConfig } from '@/engine/types';

describe('經典必殺技輸入緩衝與衝刺偵測（InputBuffer）', () => {
  it('能正確偵測 防禦 + 前 + 攻（赤霄炎浪）與雙擊衝刺', () => {
    const input = new DualInputManager();

    // 雙擊 D 觸發衝刺
    input.p1.onKeyDown('KeyD', 100, 1);
    input.p1.onKeyUp('KeyD');
    input.p1.onKeyDown('KeyD', 240, 1);
    const runFrame = input.p1.sampleFrame(250, 1);
    expect(runFrame.isRunning).toBe(true);
    expect(runFrame.moveX).toBe(1);

    input.p1.clearAll();

    // 經典必殺技輸入：防禦(L) -> 前(D) -> 攻擊(J)
    input.p1.onKeyDown('KeyL', 500, 1);
    input.p1.onKeyUp('KeyL');
    input.p1.onKeyDown('KeyD', 580, 1);
    input.p1.onKeyDown('KeyJ', 630, 1);

    const specialFrame = input.p1.sampleFrame(640, 1);
    expect(specialFrame.specialTriggered).toBe('fwd_atk');
    expect(specialFrame.isAttackPressed).toBe(false);
  });

  it('能正確偵測 D + 上 + 跳（範圍必殺技）', () => {
    const input = new DualInputManager();
    input.p1.onKeyDown('KeyL', 1000, 1);
    input.p1.onKeyDown('KeyW', 1060, 1);
    input.p1.onKeyDown('KeyK', 1100, 1);
    const frame = input.p1.sampleFrame(1110, 1);
    expect(frame.specialTriggered).toBe('up_jmp');
  });
});

describe('2.5D 關卡縱深與戰鬥世界模擬', () => {
  it('Stage 2 吊橋路段會自動收窄 Z 軸可走位範圍', () => {
    const stage2 = STAGES_DATA['stage-02'];
    const forestBounds = getStageZBoundsAtX(stage2, 600);
    const bridgeBounds = getStageZBoundsAtX(stage2, 2200);
    expect(stage2.worldWidth).toBe(3840);
    expect(bridgeBounds.zMin).toBeGreaterThan(forestBounds.zMin);
    expect(bridgeBounds.zMax).toBeLessThan(forestBounds.zMax);
  });

  it('闖關與對戰模式皆可流暢橫向捲動長卷鏡頭（不鎖死單屏）', () => {
    const world = new GameWorld({
      mode: 'stage',
      stageId: 'stage-01',
      slots: [{ controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true }],
    });
    const input = new DualInputManager();
    // 雙擊 D 衝刺向右推進
    input.p1.onKeyDown('KeyD', 10, 1);
    input.p1.onKeyUp('KeyD');
    input.p1.onKeyDown('KeyD', 120, 1);

    for (let i = 0; i < 120; i += 1) {
      world.step(1 / 60, input);
    }

    expect(world.cameraX).toBeGreaterThan(220);
    expect(world.getHudSnapshot().cameraProgress).toBeGreaterThan(0.08);
  });

  it('闖關模式清光第一區敵人後會亮起 GO 推進箭頭', () => {
    const config: MatchConfig = {
      mode: 'stage',
      stageId: 'stage-01',
      slots: [{ controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true }],
    };
    const world = new GameWorld(config);
    const input = new DualInputManager();

    // 模擬清空第一波紅隊敵人
    for (const fighter of world.fighters) {
      if (fighter.team === 'red') {
        fighter.hp = 0;
        fighter.state = 'ko';
      }
    }

    world.step(1 / 60, input);
    const hud = world.getHudSnapshot();
    expect(hud.shouldShowGoArrow).toBe(true);
    expect(hud.outcome).toBe('playing');
  });

  it('VS 模式擊倒全數紅隊敵人後宣告 victory', () => {
    const config: MatchConfig = {
      mode: 'vs',
      stageId: 'stage-03',
      slots: [
        { controller: 'p1', heroId: 'frost', team: 'blue', isEnabled: true },
        { controller: 'ai', heroId: 'volt', team: 'red', isEnabled: true },
      ],
    };
    const world = new GameWorld(config);
    const input = new DualInputManager();

    for (const fighter of world.fighters) {
      if (fighter.team === 'red') {
        fighter.hp = 0;
        fighter.state = 'ko';
      }
    }

    world.step(1 / 60, input);
    expect(world.getHudSnapshot().outcome).toBe('victory');
  });

  it('區分遠程攻擊鍵（U）與投擲手持武器為飛行投射物', () => {
    const world = new GameWorld({
      mode: 'vs',
      stageId: 'stage-01',
      slots: [
        { controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true },
        { controller: 'ai', heroId: 'volt', team: 'red', isEnabled: true },
      ],
    });
    const input = new DualInputManager();

    // 空手按 U 發射遠程氣功波
    input.p1.onKeyDown('KeyU', 100, 1);
    world.step(1 / 60, input);
    input.p1.onKeyUp('KeyU');
    expect(world.projectiles.some((p) => p.kind === 'fireball')).toBe(true);

    // 裝備鐵劍後按 U 投擲出旋轉飛劍
    const p1 = world.fighters.find((f) => f.controller === 'p1')!;
    p1.state = 'idle';
    p1.stateTimer = 0;
    p1.heldItemKind = 'sword';
    p1.heldItemDurability = 10;

    input.p1.onKeyDown('KeyU', 500, 1);
    world.step(1 / 60, input);
    expect(p1.heldItemKind).toBeNull();
    expect(world.projectiles.some((p) => p.kind === 'thrown_sword')).toBe(true);
  });

  it('戰敗或獲勝後鏡頭震動會在短時間內歸零，不會無限抖動背景', () => {
    const world = new GameWorld({
      mode: 'vs',
      stageId: 'stage-01',
      slots: [
        { controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true },
        { controller: 'ai', heroId: 'volt', team: 'red', isEnabled: true },
      ],
    });
    const input = new DualInputManager();

    // 模擬最後一擊觸發強烈震動並使玩家戰敗
    world.shakeIntensity = 14;
    const p1 = world.fighters.find((f) => f.controller === 'p1')!;
    p1.hp = 0;
    p1.state = 'ko';

    world.step(1 / 60, input);
    expect(world.outcome).toBe('defeat');
    expect(world.shakeIntensity).toBeGreaterThan(0);

    // 推進約 0.45 秒（27 幀）後震動必須完全歸零停止
    for (let i = 0; i < 27; i += 1) {
      world.step(1 / 60, input);
    }
    expect(world.shakeIntensity).toBe(0);
  });

  it('標準手把輸入（Gamepad）能正確觸發方向走位與必殺技緩衝', () => {
    const input = new DualInputManager();
    const makePad = (pressedIndices: number[], axisX = 0): Gamepad => {
      const buttons = Array.from({ length: 16 }, (_, idx) => ({
        pressed: pressedIndices.includes(idx),
        touched: pressedIndices.includes(idx),
        value: pressedIndices.includes(idx) ? 1 : 0,
      }));
      return {
        axes: [axisX, 0, 0, 0],
        buttons,
        connected: true,
        id: 'mock-gamepad',
        index: 0,
        mapping: 'standard',
        timestamp: 0,
        hapticActuators: [],
        vibrationActuator: null as unknown as GamepadHapticActuator,
      } as unknown as Gamepad;
    };

    // 先按防禦鍵（B=1）再推前搖桿 + 按攻擊鍵（X=2）
    input.p1.syncGamepad(makePad([1], 0), 100, 1);
    input.p1.syncGamepad(makePad([1, 2], 0.9), 160, 1);
    const frame = input.p1.sampleFrame(170, 1);
    expect(frame.moveX).toBe(1);
    expect(frame.specialTriggered).toBe('fwd_atk');
  });

  it('魔王血量跌破 50% 時觸發二階段覺醒，且符文預警時間到會引爆並造成傷害', () => {
    const world = new GameWorld({
      mode: 'vs',
      stageId: 'stage-04',
      slots: [{ controller: 'p1', heroId: 'chixiao', team: 'blue', isEnabled: true }],
    });
    const input = new DualInputManager();
    const hero = world.fighters[0];
    expect(hero).toBeDefined();
    if (!hero) {
      throw new Error('Expected hero fighter to be spawned');
    }
    hero.invincibleTimer = 0;
    const initialHp = hero.hp;

    // 注入赤蝕魔王（血量已低於 50%）與魔王符文預警區
    world.fighters.push({
      ...hero,
      uid: 'boss-test',
      kindId: 'boss',
      controller: 'ai',
      team: 'red',
      x: hero.x + 260,
      hp: 400,
      maxHp: 1100,
      isBossPhaseTwo: false,
    });
    world.hazards.push({
      uid: 'hz-test',
      ownerUid: 'boss-test',
      team: 'red',
      x: hero.x,
      z: hero.z,
      radius: 95,
      damage: 80,
      timer: 0.95,
      telegraphDuration: 1.0,
      hasExploded: false,
      color: 0xc8433b,
    });

    // 推進 6 幀（0.1 秒）觸發覺醒與符文引爆
    for (let i = 0; i < 6; i += 1) {
      world.step(1 / 60, input);
    }

    const boss = world.fighters.find((f) => f.uid === 'boss-test');
    expect(boss?.isBossPhaseTwo).toBe(true);
    expect(hero.hp).toBeLessThan(initialHp);
  });

  it('無盡生存模式清光當前波次敵人後會自動進入下一波並生成新敵人', () => {
    const world = new GameWorld({
      mode: 'survival',
      stageId: 'stage-03',
      slots: [{ controller: 'p1', heroId: 'zephyr', team: 'blue', isEnabled: true }],
    });
    const input = new DualInputManager();

    expect(world.getHudSnapshot().survivalWave).toBe(1);
    for (const fighter of world.fighters) {
      if (fighter.team === 'red') {
        fighter.hp = 0;
        fighter.state = 'ko';
      }
    }

    // 推進 2.5 秒讓波次倒數結束並刷出第 2 波
    for (let i = 0; i < 150; i += 1) {
      world.step(1 / 60, input);
    }

    expect(world.getHudSnapshot().survivalWave).toBe(2);
    expect(world.fighters.some((f) => f.team === 'red' && f.state !== 'ko')).toBe(true);
  });

  it('本機戰績存檔在遭遇損毀 JSON 或缺漏欄位時會安全降級為預設值', () => {
    const storageMap = new Map<string, string>();
    const prevWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => storageMap.get(k) ?? null,
          setItem: (k: string, v: string) => {
            storageMap.set(k, v);
          },
        },
      },
    });

    try {
      storageMap.set('little_brawlers_records_v1', '{invalid-json');
      const fallback = loadLocalRecords();
      expect(fallback.stagesCleared).toEqual([]);
      expect(fallback.totalWins).toBe(0);
      expect(fallback.isMuted).toBe(false);

      saveLocalRecords({
        stagesCleared: ['stage-01', 'stage-02'],
        bestSurvivalWave: 5,
        totalWins: 3,
        totalKoCount: 42,
        isMuted: true,
      });
      const loaded = loadLocalRecords();
      expect(loaded.stagesCleared).toEqual(['stage-01', 'stage-02']);
      expect(loaded.bestSurvivalWave).toBe(5);
      expect(loaded.totalKoCount).toBe(42);
      expect(loaded.isMuted).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: prevWindow,
      });
    }
  });

  it('自訂鍵位可持久化並即時套用至雙人輸入緩衝，且支援虛擬觸控按鍵', () => {
    const storageMap = new Map<string, string>();
    const prevWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => storageMap.get(key) ?? null,
          setItem: (key: string, value: string) => {
            storageMap.set(key, value);
          },
        },
      },
    });

    try {
      const customBindings = {
        p1: { ...DEFAULT_KEY_BINDINGS.p1, attack: 'KeyF', defend: 'Space' },
        p2: { ...DEFAULT_KEY_BINDINGS.p2 },
      };
      saveKeyBindings(customBindings);
      const reloaded = loadKeyBindings();
      expect(reloaded.p1.attack).toBe('KeyF');
      expect(formatKeyCodeLabel(reloaded.p1.attack)).toBe('F');
      expect(formatKeyCodeLabel(reloaded.p1.defend)).toBe('Space');

      const input = new DualInputManager();
      input.applyKeyBindings(reloaded);
      input.p1.onKeyDown('Space', 100, 1);
      input.p1.onKeyDown('KeyD', 150, 1);
      input.p1.onKeyDown('KeyF', 200, 1);
      expect(input.p1.sampleFrame(210, 1).specialTriggered).toBe('fwd_atk');

      // 驗證行動版虛擬觸控輸入走同一套緩衝管線
      input.p1.clearAll();
      input.setVirtualP1Input('GP_DEF', true, 400);
      input.setVirtualP1Input('GP_UP', true, 440);
      input.setVirtualP1Input('GP_JMP', true, 480);
      expect(input.p1.sampleFrame(490, 1).specialTriggered).toBe('up_jmp');
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: prevWindow,
      });
    }
  });

  it('音效防爆音節流會在 25ms 視窗內阻擋同類音效重複疊加', () => {
    expect(arcadeAudio.shouldThrottleSfx('test_burst', 1000)).toBe(false);
    expect(arcadeAudio.shouldThrottleSfx('test_burst', 1010)).toBe(true);
    expect(arcadeAudio.shouldThrottleSfx('test_burst', 1030)).toBe(false);
  });
});
