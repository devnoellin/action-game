import { Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import { getCachedTexture } from '@/engine/assets/artManifest';
import { ITEM_ART_PATHS, SPRITE_ART_PATHS } from '@/engine/assets/artPaths';
import { FIGHTER_ARCHETYPES } from '@/engine/data/fightersData';
import type { FighterEntity, FighterState, SpritePose } from '@/engine/types';

export const SHADOW_BASE_RX = 48;
export const SHADOW_BASE_RY = 16;

const BASE_SPRITE_SCALE = 0.68;
const HELD_WEAPON_SCALE: Record<'boulder' | 'sword' | 'bat', number> = {
  boulder: 0.54,
  sword: 0.54,
  bat: 0.52,
};

const POSE_BY_STATE: Partial<Record<FighterState, SpritePose>> = {
  hurt: 'hurt',
  skill: 'skill',
  attack: 'attack',
  dash_attack: 'attack',
  defend: 'guard',
  jump: 'jump',
  run: 'run',
  walk: 'run',
};

const BADGE_STYLE_BY_CONTROLLER: Record<
  FighterEntity['controller'],
  { label: string; fill: string; badgeColor: number | null }
> = {
  p1: { label: '1P', fill: '#E3C37D', badgeColor: 0xd4a84f },
  p2: { label: '2P', fill: '#7BC2E6', badgeColor: 0x5288d8 },
  ai: { label: 'BOSS', fill: '#E08B89', badgeColor: null },
};

const MINI_HP_BAR_WIDTH = 54;
const MINI_HP_REDRAW_EPSILON = 0.005;

export interface FighterVisualNode {
  wrapper: Container;
  shadow: Sprite;
  invincibleRing: Sprite;
  afterimage: Sprite;
  sprite: Sprite;
  badge: Graphics;
  miniHpBar: Graphics;
  weaponSprite: Sprite;
  nameTag: Text;
  lastHpRatio: number;
}

export function resolveSpritePose(fighter: FighterEntity): SpritePose {
  if (fighter.state === 'ko') {
    return fighter.y < -12 ? 'hurt' : 'down';
  }
  if (fighter.state === 'knockdown') {
    return fighter.y < -10 ? 'hurt' : 'down';
  }

  return POSE_BY_STATE[fighter.state] ?? 'idle';
}

export function createFighterNode(
  fighter: FighterEntity,
  shadowTexture: Texture,
  ringTexture: Texture,
): FighterVisualNode {
  const wrapper = new Container();

  const shadow = new Sprite(shadowTexture);

  shadow.anchor.set(0.5);
  shadow.y = 2;

  const invincibleRing = new Sprite(ringTexture);

  invincibleRing.anchor.set(0.5);
  invincibleRing.y = 2;
  invincibleRing.visible = false;

  const idleTexture = getCachedTexture(SPRITE_ART_PATHS[fighter.kindId].idle);
  const afterimage = new Sprite(idleTexture);

  afterimage.anchor.set(0.5, 0.93);
  afterimage.visible = false;

  const sprite = new Sprite(idleTexture);

  sprite.anchor.set(0.5, 0.93);

  const weaponSprite = new Sprite();

  weaponSprite.anchor.set(0.5, 0.5);
  weaponSprite.visible = false;

  const badgeSpec = BADGE_STYLE_BY_CONTROLLER[fighter.controller];
  const badge = new Graphics();

  if (badgeSpec.badgeColor !== null) {
    badge.moveTo(0, 0).lineTo(-6, -8).lineTo(6, -8).closePath().fill({ color: badgeSpec.badgeColor, alpha: 0.95 });
  } else {
    badge.visible = false;
  }

  const miniHpBar = new Graphics();

  miniHpBar.visible = false;

  const nameTag = new Text({
    text: badgeSpec.label,
    style: new TextStyle({
      fontFamily: '"JetBrains Mono", sans-serif',
      fontSize: 12,
      fontWeight: '700',
      fill: badgeSpec.fill,
      stroke: { color: '#0B0E16', width: 3 },
    }),
  });

  nameTag.anchor.set(0.5, 1);

  wrapper.addChild(shadow, invincibleRing, miniHpBar, afterimage, sprite, weaponSprite, badge, nameTag);

  return {
    wrapper,
    shadow,
    invincibleRing,
    afterimage,
    sprite,
    badge,
    miniHpBar,
    weaponSprite,
    nameTag,
    lastHpRatio: -1,
  };
}

function computeWalkBob(fighter: FighterEntity, pose: SpritePose, time: number): number {
  if (pose === 'down' || pose === 'hurt' || pose === 'jump') {
    return 0;
  }
  if (fighter.state === 'walk') {
    return Math.abs(Math.sin(time * 13)) * -5;
  }
  if (fighter.state === 'run') {
    return Math.abs(Math.sin(time * 19)) * -7;
  }

  return Math.sin(time * 4) * -1.8;
}

function computeSquashY(state: FighterState): number {
  if (state === 'run') {
    return 0.96;
  }
  if (state === 'attack' || state === 'skill') {
    return 1.04;
  }

  return 1.0;
}

function updateShadowAndInvincibleRing(
  node: FighterVisualNode,
  fighter: FighterEntity,
  spriteScale: number,
  isLyingFlat: boolean,
): void {
  const airScale = Math.max(0.38, 1 + fighter.y / 280);
  const shadowRx = (isLyingFlat ? 48 : 34) * spriteScale * airScale;
  const shadowRy = (isLyingFlat ? 13 : 11) * spriteScale * airScale;

  node.shadow.scale.set(shadowRx / SHADOW_BASE_RX, shadowRy / SHADOW_BASE_RY);

  if (fighter.invincibleTimer > 0 && fighter.state !== 'ko') {
    node.invincibleRing.visible = true;
    node.invincibleRing.alpha = Math.min(0.65, fighter.invincibleTimer * 0.95);
    node.invincibleRing.scale.set((shadowRx + 7) / SHADOW_BASE_RX, (shadowRy + 3) / SHADOW_BASE_RY);
  } else {
    node.invincibleRing.visible = false;
  }
}

function updateAfterimageAndTint(
  node: FighterVisualNode,
  fighter: FighterEntity,
  elementColor: number,
  poseTexture: Texture,
): void {
  const shouldShowAfterimage =
    fighter.state === 'dash_attack' ||
    (fighter.state === 'skill' && Math.abs(fighter.vx) > 220);

  node.afterimage.visible = shouldShowAfterimage;
  if (shouldShowAfterimage) {
    if (node.afterimage.texture !== poseTexture) {
      node.afterimage.texture = poseTexture;
    }
    node.afterimage.x = -fighter.facing * 26;
    node.afterimage.y = node.sprite.y;
    node.afterimage.scale.set(node.sprite.scale.x, node.sprite.scale.y);
    node.afterimage.tint = elementColor;
    node.afterimage.alpha = 0.36;
  }

  if (fighter.hitFlashTimer > 0) {
    node.sprite.tint = 0xffb4a8;
    node.sprite.alpha = 1;
  } else if (fighter.freezeTimer > 0) {
    node.sprite.tint = 0x8fd6f2;
    node.sprite.alpha = 1;
  } else if (fighter.isBossPhaseTwo) {
    node.sprite.tint = 0xffb3ad;
    node.sprite.alpha = 1;
  } else {
    node.sprite.tint = 0xffffff;
    node.sprite.alpha = fighter.state === 'ko' ? 0.88 : 1;
  }
}

function updateHeldWeaponVisual(
  node: FighterVisualNode,
  fighter: FighterEntity,
  spriteScale: number,
  pose: SpritePose,
  walkBob: number,
): void {
  const heldItem = fighter.heldItemKind;

  if (!heldItem || pose === 'down' || pose === 'hurt') {
    node.weaponSprite.visible = false;

    return;
  }

  node.weaponSprite.visible = true;
  const weaponTexture = getCachedTexture(ITEM_ART_PATHS[heldItem]);

  if (node.weaponSprite.texture !== weaponTexture) {
    node.weaponSprite.texture = weaponTexture;
  }
  const weaponScale = HELD_WEAPON_SCALE[heldItem] * spriteScale;

  if (heldItem === 'boulder') {
    node.weaponSprite.anchor.set(0.5, 0.5);
    node.weaponSprite.scale.set(weaponScale);
    node.weaponSprite.x = fighter.facing * 4;
    node.weaponSprite.y = fighter.y - 108 * spriteScale + walkBob;
    node.weaponSprite.rotation = 0;

    return;
  }

  const isSwinging = fighter.state === 'attack' || fighter.state === 'dash_attack';

  node.weaponSprite.anchor.set(0.22, 0.78);
  node.weaponSprite.scale.set(weaponScale * fighter.facing, weaponScale);
  node.weaponSprite.x = fighter.facing * (isSwinging ? 28 : 18);
  node.weaponSprite.y = fighter.y - (isSwinging ? 46 : 40) + walkBob;
  node.weaponSprite.rotation = fighter.facing * (isSwinging ? 1.28 : -0.14);
}

function updateEnemyMiniHpBar(
  node: FighterVisualNode,
  fighter: FighterEntity,
  isBoss: boolean,
): void {
  const shouldShowEnemyBar =
    fighter.team === 'red' &&
    !isBoss &&
    fighter.state !== 'ko' &&
    fighter.hp < fighter.maxHp;

  node.miniHpBar.visible = shouldShowEnemyBar;
  if (!shouldShowEnemyBar) {
    return;
  }

  const ratio = Math.max(0, fighter.hp / Math.max(1, fighter.maxHp));

  if (Math.abs(ratio - node.lastHpRatio) > MINI_HP_REDRAW_EPSILON) {
    node.lastHpRatio = ratio;
    node.miniHpBar.clear();
    node.miniHpBar
      .rect(-MINI_HP_BAR_WIDTH / 2 - 1, 12, MINI_HP_BAR_WIDTH + 2, 6)
      .fill({ color: 0x0b0e16, alpha: 0.84 });
    node.miniHpBar
      .rect(-MINI_HP_BAR_WIDTH / 2, 13, MINI_HP_BAR_WIDTH * ratio, 4)
      .fill({ color: 0xd45852, alpha: 0.95 });
  }
}

export function updateFighterVisualNode(
  node: FighterVisualNode,
  fighter: FighterEntity,
  camX: number,
  time: number,
): void {
  const archetype = FIGHTER_ARCHETYPES[fighter.kindId];
  const pose = resolveSpritePose(fighter);
  const poseTexture = getCachedTexture(SPRITE_ART_PATHS[fighter.kindId][pose]);

  if (node.sprite.texture !== poseTexture) {
    node.sprite.texture = poseTexture;
  }

  node.wrapper.x = fighter.x - camX;
  node.wrapper.y = fighter.z;
  node.wrapper.zIndex = Math.round(fighter.z);

  updateShadowAndInvincibleRing(node, fighter, archetype.spriteScale, pose === 'down');

  const baseScale = BASE_SPRITE_SCALE * archetype.spriteScale;
  const walkBob = computeWalkBob(fighter, pose, time);
  const squashY = computeSquashY(fighter.state);

  node.sprite.x = 0;
  node.sprite.y = fighter.y + walkBob;
  node.sprite.scale.set(baseScale * fighter.facing, baseScale * squashY);
  node.sprite.rotation = fighter.state === 'dash_attack' ? fighter.facing * 0.06 : 0;

  updateAfterimageAndTint(node, fighter, archetype.elementColor, poseTexture);
  updateHeldWeaponVisual(node, fighter, archetype.spriteScale, pose, walkBob);

  node.nameTag.visible = fighter.controller === 'p1' || fighter.controller === 'p2' || Boolean(archetype.isBoss);
  node.nameTag.y = fighter.y - 118 * archetype.spriteScale;
  if (node.badge.visible) {
    node.badge.y = fighter.y - 102;
  }

  updateEnemyMiniHpBar(node, fighter, Boolean(archetype.isBoss));
}
