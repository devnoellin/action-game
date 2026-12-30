import {
  DEFAULT_KEY_BINDINGS,
  type DualKeyBindingsConfig,
  type PlayerKeyConfig,
} from '@/engine/storage/keyBindings';
import type { InputActionFrame, SpecialMoveSlot } from '@/engine/types';

interface KeyMapping {
  up: string[];
  down: string[];
  left: string[];
  right: string[];
  attack: string[];
  ranged: string[];
  jump: string[];
  defend: string[];
}

function buildMappingFromConfig(
  playerConfig: PlayerKeyConfig,
  fallbackExtras: Partial<KeyMapping> = {},
): KeyMapping {
  return {
    up: [playerConfig.up, 'GP_UP', ...(fallbackExtras.up ?? [])],
    down: [playerConfig.down, 'GP_DOWN', ...(fallbackExtras.down ?? [])],
    left: [playerConfig.left, 'GP_LEFT', ...(fallbackExtras.left ?? [])],
    right: [playerConfig.right, 'GP_RIGHT', ...(fallbackExtras.right ?? [])],
    attack: [playerConfig.attack, 'GP_ATK', ...(fallbackExtras.attack ?? [])],
    ranged: [playerConfig.ranged, 'GP_RANGED', ...(fallbackExtras.ranged ?? [])],
    jump: [playerConfig.jump, 'GP_JMP', ...(fallbackExtras.jump ?? [])],
    defend: [playerConfig.defend, 'GP_DEF', ...(fallbackExtras.defend ?? [])],
  };
}

const P2_LAPTOP_FALLBACKS: Partial<KeyMapping> = {
  attack: ['KeyN'],
  ranged: ['KeyB', 'Period'],
  jump: ['KeyM'],
  defend: ['Comma'],
};

export const PLAYER_ONE_KEYS: KeyMapping = buildMappingFromConfig(DEFAULT_KEY_BINDINGS.p1);
export const PLAYER_TWO_KEYS: KeyMapping = buildMappingFromConfig(
  DEFAULT_KEY_BINDINGS.p2,
  P2_LAPTOP_FALLBACKS,
);

const GAMEPAD_AXIS_DEADZONE = 0.38;

function isGamepadButtonPressed(pad: Gamepad | null, index: number): boolean {
  return Boolean(pad?.buttons[index]?.pressed);
}

function buildGamepadButtonStates(pad: Gamepad | null): Array<[string, boolean]> {
  const axisX = pad?.axes[0] ?? 0;
  const axisY = pad?.axes[1] ?? 0;

  return [
    ['GP_LEFT', isGamepadButtonPressed(pad, 14) || axisX < -GAMEPAD_AXIS_DEADZONE],
    ['GP_RIGHT', isGamepadButtonPressed(pad, 15) || axisX > GAMEPAD_AXIS_DEADZONE],
    ['GP_UP', isGamepadButtonPressed(pad, 12) || axisY < -GAMEPAD_AXIS_DEADZONE],
    ['GP_DOWN', isGamepadButtonPressed(pad, 13) || axisY > GAMEPAD_AXIS_DEADZONE],
    ['GP_ATK', isGamepadButtonPressed(pad, 2)],
    ['GP_RANGED', isGamepadButtonPressed(pad, 3)],
    ['GP_JMP', isGamepadButtonPressed(pad, 0)],
    ['GP_DEF', isGamepadButtonPressed(pad, 1) || isGamepadButtonPressed(pad, 5)],
  ];
}

function resolveSpecialSlot(
  isAttackPressed: boolean,
  isJumpPressed: boolean,
  hasUp: boolean,
  hasVertical: boolean,
  hasForward: boolean,
): SpecialMoveSlot | null {
  if (isAttackPressed) {
    if (hasUp) {
      return 'up_atk';
    }

    return hasForward ? 'fwd_atk' : null;
  }
  if (isJumpPressed) {
    if (hasVertical) {
      return 'up_jmp';
    }

    return hasForward ? 'fwd_jmp' : null;
  }

  return null;
}

interface BufferedToken {
  token: 'D' | 'F' | 'B' | 'U' | 'DN';
  timeMs: number;
}

class PlayerInputChannel {
  private mapping: KeyMapping;
  private readonly heldCodes = new Set<string>();
  private readonly justPressedCodes = new Set<string>();
  private readonly buffer: BufferedToken[] = [];
  private lastTapDir: -1 | 0 | 1 = 0;
  private lastTapTimeMs = 0;
  private runningDir: -1 | 0 | 1 = 0;
  private readonly doubleTapWindowMs = 260;
  private readonly specialWindowMs = 340;

  constructor(mapping: KeyMapping) {
    this.mapping = mapping;
  }

  public updateMapping(nextMapping: KeyMapping): void {
    this.mapping = nextMapping;
    this.clearAll();
  }

  public onKeyDown(code: string, nowMs: number, facing: 1 | -1): void {
    if (this.heldCodes.has(code)) {
      return;
    }
    this.heldCodes.add(code);
    this.justPressedCodes.add(code);

    if (this.matches(code, this.mapping.left)) {
      this.handleHorizontalTap(-1, nowMs);
      this.pushToken(facing === -1 ? 'F' : 'B', nowMs);
    } else if (this.matches(code, this.mapping.right)) {
      this.handleHorizontalTap(1, nowMs);
      this.pushToken(facing === 1 ? 'F' : 'B', nowMs);
    } else if (this.matches(code, this.mapping.up)) {
      this.pushToken('U', nowMs);
    } else if (this.matches(code, this.mapping.down)) {
      this.pushToken('DN', nowMs);
    } else if (this.matches(code, this.mapping.defend)) {
      this.pushToken('D', nowMs);
    }
  }

  public onKeyUp(code: string): void {
    this.heldCodes.delete(code);
    if (this.matches(code, this.mapping.left) && this.runningDir === -1) {
      this.runningDir = 0;
    }
    if (this.matches(code, this.mapping.right) && this.runningDir === 1) {
      this.runningDir = 0;
    }
  }

  public clearAll(): void {
    this.heldCodes.clear();
    this.justPressedCodes.clear();
    this.buffer.length = 0;
    this.runningDir = 0;
  }

  /** 將標準手把（Xbox / PS / Switch）按鍵與搖桿映射至共用輸入通道，完整支援雙擊衝刺與必殺技指令緩衝 */
  public syncGamepad(pad: Gamepad | null, nowMs: number, facing: 1 | -1): void {
    const states = buildGamepadButtonStates(pad);

    for (const [code, isPressed] of states) {
      const wasHeld = this.heldCodes.has(code);

      if (isPressed && !wasHeld) {
        this.onKeyDown(code, nowMs, facing);
      } else if (!isPressed && wasHeld) {
        this.onKeyUp(code);
      }
    }
  }

  public sampleFrame(nowMs: number, _facing?: 1 | -1): InputActionFrame {
    this.pruneBuffer(nowMs);

    const isLeftHeld = this.isAnyHeld(this.mapping.left);
    const isRightHeld = this.isAnyHeld(this.mapping.right);
    const isUpHeld = this.isAnyHeld(this.mapping.up);
    const isDownHeld = this.isAnyHeld(this.mapping.down);
    const isDefendHeld = this.isAnyHeld(this.mapping.defend);

    const moveX = Number(isRightHeld) - Number(isLeftHeld);
    const moveZ = Number(isDownHeld) - Number(isUpHeld);

    if (moveX === 0 || moveX !== this.runningDir) {
      this.runningDir = 0;
    }

    const isAttackPressed = this.consumeAnyPressed(this.mapping.attack);
    const isRangedPressed = this.consumeAnyPressed(this.mapping.ranged);
    const isJumpPressed = this.consumeAnyPressed(this.mapping.jump);

    let specialTriggered: SpecialMoveSlot | null = null;

    if (isAttackPressed || isJumpPressed) {
      specialTriggered = this.detectSpecial(
        nowMs,
        moveX,
        moveZ,
        isDefendHeld,
        isAttackPressed,
        isJumpPressed,
      );
    }

    this.justPressedCodes.clear();

    return {
      moveX,
      moveZ,
      isRunning: this.runningDir !== 0,
      isAttackPressed: specialTriggered ? false : isAttackPressed,
      isRangedPressed: specialTriggered ? false : isRangedPressed,
      isJumpPressed: specialTriggered ? false : isJumpPressed,
      isDefendHeld,
      specialTriggered,
    };
  }

  private detectSpecial(
    nowMs: number,
    moveX: number,
    moveZ: number,
    isDefendHeld: boolean,
    isAttackPressed: boolean,
    isJumpPressed: boolean,
  ): SpecialMoveSlot | null {
    const sinceMs = nowMs - this.specialWindowMs;

    if (!isDefendHeld && !this.hasTokenSince('D', sinceMs)) {
      return null;
    }

    const hasForward = moveX !== 0 || this.hasTokenSince('F', sinceMs);
    const hasUp = moveZ < 0 || this.hasTokenSince('U', sinceMs);
    const hasVertical = hasUp || moveZ > 0 || this.hasTokenSince('DN', sinceMs);

    const triggered = resolveSpecialSlot(isAttackPressed, isJumpPressed, hasUp, hasVertical, hasForward);

    if (triggered) {
      this.buffer.length = 0;
    }

    return triggered;
  }

  private handleHorizontalTap(dir: -1 | 1, nowMs: number): void {
    if (this.lastTapDir === dir && nowMs - this.lastTapTimeMs <= this.doubleTapWindowMs) {
      this.runningDir = dir;
    }
    this.lastTapDir = dir;
    this.lastTapTimeMs = nowMs;
  }

  private pushToken(token: BufferedToken['token'], timeMs: number): void {
    this.buffer.push({ token, timeMs });
    if (this.buffer.length > 12) {
      this.buffer.shift();
    }
  }

  private pruneBuffer(nowMs: number): void {
    while (this.buffer.length > 0) {
      const oldest = this.buffer[0];

      if (!oldest || nowMs - oldest.timeMs <= this.specialWindowMs) {
        break;
      }
      this.buffer.shift();
    }
  }

  private hasTokenSince(token: BufferedToken['token'], sinceMs: number): boolean {
    return this.buffer.some((entry) => entry.token === token && entry.timeMs >= sinceMs);
  }

  private matches(code: string, keyCodes: string[]): boolean {
    return keyCodes.includes(code);
  }

  private isAnyHeld(keyCodes: string[]): boolean {
    return keyCodes.some((code) => this.heldCodes.has(code));
  }

  private consumeAnyPressed(keyCodes: string[]): boolean {
    return keyCodes.some((code) => this.justPressedCodes.has(code));
  }
}

export class DualInputManager {
  public readonly p1 = new PlayerInputChannel(PLAYER_ONE_KEYS);
  public readonly p2 = new PlayerInputChannel(PLAYER_TWO_KEYS);
  private boundKeyDown: ((event: KeyboardEvent) => void) | null = null;
  private boundKeyUp: ((event: KeyboardEvent) => void) | null = null;
  private boundBlur: (() => void) | null = null;
  private p1Facing: 1 | -1 = 1;
  private p2Facing: 1 | -1 = -1;

  public attach(): void {
    if (this.boundKeyDown) {
      return;
    }

    this.boundKeyDown = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      const now = performance.now();

      this.p1.onKeyDown(event.code, now, this.p1Facing);
      this.p2.onKeyDown(event.code, now, this.p2Facing);
    };

    this.boundKeyUp = (event: KeyboardEvent) => {
      this.p1.onKeyUp(event.code);
      this.p2.onKeyUp(event.code);
    };

    this.boundBlur = () => {
      this.p1.clearAll();
      this.p2.clearAll();
    };

    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
  }

  public detach(): void {
    if (this.boundKeyDown) {
      window.removeEventListener('keydown', this.boundKeyDown);
      this.boundKeyDown = null;
    }
    if (this.boundKeyUp) {
      window.removeEventListener('keyup', this.boundKeyUp);
      this.boundKeyUp = null;
    }
    if (this.boundBlur) {
      window.removeEventListener('blur', this.boundBlur);
      this.boundBlur = null;
    }
    this.p1.clearAll();
    this.p2.clearAll();
  }

  public updateFacings(p1Facing: 1 | -1, p2Facing: 1 | -1): void {
    this.p1Facing = p1Facing;
    this.p2Facing = p2Facing;
  }

  public applyKeyBindings(config: DualKeyBindingsConfig): void {
    this.p1.updateMapping(buildMappingFromConfig(config.p1));
    const isUsingDefaultP2Numpad =
      config.p2.attack === DEFAULT_KEY_BINDINGS.p2.attack &&
      config.p2.ranged === DEFAULT_KEY_BINDINGS.p2.ranged &&
      config.p2.jump === DEFAULT_KEY_BINDINGS.p2.jump &&
      config.p2.defend === DEFAULT_KEY_BINDINGS.p2.defend;

    this.p2.updateMapping(
      buildMappingFromConfig(config.p2, isUsingDefaultP2Numpad ? P2_LAPTOP_FALLBACKS : {}),
    );
  }

  public setVirtualP1Input(virtualCode: string, isPressed: boolean, nowMs = performance.now()): void {
    if (isPressed) {
      this.p1.onKeyDown(virtualCode, nowMs, this.p1Facing);
    } else {
      this.p1.onKeyUp(virtualCode);
    }
  }

  public pollGamepads(nowMs = performance.now()): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return;
    }
    const pads = navigator.getGamepads();
    const activePads: Gamepad[] = [];

    for (const pad of pads) {
      if (pad && pad.connected) {
        activePads.push(pad);
      }
    }
    this.p1.syncGamepad(activePads[0] ?? null, nowMs, this.p1Facing);
    this.p2.syncGamepad(activePads[1] ?? null, nowMs, this.p2Facing);
  }
}
