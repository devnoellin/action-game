import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { getCachedTexture } from '@/engine/assets/artManifest';
import { ITEM_ART_PATHS, STAGE_SEGMENT_PATHS } from '@/engine/assets/artPaths';
import { VIEWPORT_HEIGHT, VIEWPORT_WIDTH } from '@/engine/combat/combatPhysics';
import {
  createFighterNode,
  SHADOW_BASE_RX,
  SHADOW_BASE_RY,
  updateFighterVisualNode,
  type FighterVisualNode,
} from '@/engine/stage/fighterVisualNode';
import { PixiVfxLayer } from '@/engine/stage/pixiVfxRenderer';
import type { GameWorld } from '@/engine/stage/gameWorld';
import type { ItemKind, ProjectileEntity } from '@/engine/types';

type ThrownWeaponProjectileKind = 'boulder' | 'thrown_sword' | 'thrown_bat';

interface GroundedSpriteNode {
  wrapper: Container;
  shadow: Sprite;
  sprite: Sprite;
}

interface ThrownWeaponRenderSpec {
  itemKey: 'boulder' | 'sword' | 'bat';
  spriteScale: number;
  shadowRx: number;
  spinSpeed: number;
}

const STAGE_BG_COLOR = 0x0b0e16;
const SHADOW_COLOR = 0x05070c;
const SHADOW_ALPHA = 0.46;
const INVINCIBLE_RING_COLOR = 0xebd08e;
const SHAKE_VISIBLE_THRESHOLD = 0.25;
const ITEM_BOB_AMPLITUDE = 4;
const THROWN_SHADOW_RY = 7;

const ITEM_GROUND_SCALE: Record<ItemKind, number> = {
  crate: 0.72,
  boulder: 0.5,
  sword: 0.44,
  bat: 0.44,
  milk: 0.44,
  potion: 0.44,
};

const THROWN_WEAPON_SPECS: Record<ThrownWeaponProjectileKind, ThrownWeaponRenderSpec> = {
  boulder: { itemKey: 'boulder', spriteScale: 0.54, shadowRx: 24, spinSpeed: 7 },
  thrown_sword: { itemKey: 'sword', spriteScale: 0.54, shadowRx: 18, spinSpeed: 0 },
  thrown_bat: { itemKey: 'bat', spriteScale: 0.52, shadowRx: 18, spinSpeed: 22 },
};

function isThrownWeaponProjectile(kind: ProjectileEntity['kind']): kind is ThrownWeaponProjectileKind {
  return kind === 'boulder' || kind === 'thrown_sword' || kind === 'thrown_bat';
}

export class PixiStageRenderer {
  private app: Application | null = null;
  private bgLayer: Container | null = null;
  private actorLayer: Container | null = null;
  private vfxLayer: PixiVfxLayer | null = null;
  private shadowTexture: Texture | null = null;
  private invincibleRingTexture: Texture | null = null;

  private readonly fighterNodes = new Map<string, FighterVisualNode>();
  private readonly itemSprites = new Map<string, GroundedSpriteNode>();
  private readonly thrownSprites = new Map<string, GroundedSpriteNode>();
  private readonly aliveItemUids = new Set<string>();
  private readonly aliveThrownUids = new Set<string>();
  private readonly aliveFighterUids = new Set<string>();
  private activeStageId = '';

  public async mount(hostElement: HTMLElement): Promise<void> {
    this.destroy();
    const app = new Application();

    await app.init({
      width: VIEWPORT_WIDTH,
      height: VIEWPORT_HEIGHT,
      backgroundColor: STAGE_BG_COLOR,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      autoStart: false,
    });
    app.ticker.stop();

    hostElement.replaceChildren();
    app.canvas.style.width = '100%';
    app.canvas.style.height = '100%';
    app.canvas.style.display = 'block';
    app.canvas.style.objectFit = 'contain';
    hostElement.appendChild(app.canvas);

    this.shadowTexture = this.bakeShadowTexture(app);
    this.invincibleRingTexture = this.bakeInvincibleRingTexture(app);

    this.bgLayer = new Container();
    this.actorLayer = new Container();
    this.actorLayer.sortableChildren = true;
    this.vfxLayer = new PixiVfxLayer();

    app.stage.addChild(this.bgLayer);
    app.stage.addChild(this.actorLayer);
    app.stage.addChild(this.vfxLayer.container);
    this.app = app;
  }

  public destroy(): void {
    this.fighterNodes.clear();
    this.itemSprites.clear();
    this.thrownSprites.clear();
    this.aliveItemUids.clear();
    this.aliveThrownUids.clear();
    this.aliveFighterUids.clear();
    this.activeStageId = '';
    this.bgLayer = null;
    this.actorLayer = null;
    this.vfxLayer = null;
    if (this.shadowTexture) {
      this.shadowTexture.destroy(true);
      this.shadowTexture = null;
    }
    if (this.invincibleRingTexture) {
      this.invincibleRingTexture.destroy(true);
      this.invincibleRingTexture = null;
    }
    if (this.app) {
      this.app.destroy(true, { children: true });
      this.app = null;
    }
  }

  public render(world: GameWorld, isFrozen = false): void {
    if (!this.app || !this.bgLayer || !this.actorLayer || !this.vfxLayer) {
      return;
    }

    if (this.activeStageId !== world.stage.id) {
      this.rebuildStageBackdrop(world);
    }

    const shouldShake = !isFrozen && world.shakeIntensity > SHAKE_VISIBLE_THRESHOLD;
    const shakeX = shouldShake ? (Math.random() - 0.5) * world.shakeIntensity * 1.6 : 0;
    const shakeY = shouldShake ? (Math.random() - 0.5) * world.shakeIntensity * 1.2 : 0;
    const camX = world.cameraX;

    this.app.stage.x = shakeX;
    this.app.stage.y = shakeY;
    this.bgLayer.x = -camX;

    this.syncItems(world, camX);
    this.syncThrownWeapons(world, camX);
    this.syncFighters(world, camX);
    this.vfxLayer.sync(world, camX);
    this.app.renderer.render(this.app.stage);
  }

  private bakeShadowTexture(app: Application): Texture {
    const graphics = new Graphics();

    graphics.ellipse(0, 0, SHADOW_BASE_RX, SHADOW_BASE_RY).fill({ color: SHADOW_COLOR, alpha: SHADOW_ALPHA });
    const texture = app.renderer.generateTexture(graphics);

    graphics.destroy();

    return texture;
  }

  private bakeInvincibleRingTexture(app: Application): Texture {
    const graphics = new Graphics();

    graphics.ellipse(0, 0, SHADOW_BASE_RX, SHADOW_BASE_RY).stroke({ width: 2.5, color: INVINCIBLE_RING_COLOR, alpha: 1 });
    const texture = app.renderer.generateTexture(graphics);

    graphics.destroy();

    return texture;
  }

  private rebuildStageBackdrop(world: GameWorld): void {
    if (!this.bgLayer) {
      return;
    }
    this.bgLayer.removeChildren();
    this.activeStageId = world.stage.id;

    const segmentPaths = STAGE_SEGMENT_PATHS[world.stage.id];

    segmentPaths.forEach((segmentPath, idx) => {
      const tile = new Sprite(getCachedTexture(segmentPath));

      tile.width = VIEWPORT_WIDTH + 2;
      tile.height = VIEWPORT_HEIGHT;
      tile.x = idx * VIEWPORT_WIDTH;
      this.bgLayer?.addChild(tile);
    });
  }

  private syncItems(world: GameWorld, camX: number): void {
    const actorLayer = this.actorLayer;
    const shadowTexture = this.shadowTexture;

    if (!actorLayer || !shadowTexture) {
      return;
    }
    this.aliveItemUids.clear();

    for (const item of world.items) {
      this.aliveItemUids.add(item.uid);
      let node = this.itemSprites.get(item.uid);

      if (!node) {
        const wrapper = new Container();
        const shadow = new Sprite(shadowTexture);

        shadow.anchor.set(0.5);
        const sprite = new Sprite(getCachedTexture(ITEM_ART_PATHS[item.kind]));

        sprite.anchor.set(0.5, 0.88);
        sprite.scale.set(ITEM_GROUND_SCALE[item.kind]);
        wrapper.addChild(shadow, sprite);
        actorLayer.addChild(wrapper);
        node = { wrapper, shadow, sprite };
        this.itemSprites.set(item.uid, node);
      }

      const isConsumable = item.kind === 'milk' || item.kind === 'potion';
      const bobOffset = isConsumable ? Math.sin(item.bobPhase) * ITEM_BOB_AMPLITUDE : 0;

      node.wrapper.x = item.x - camX;
      node.wrapper.y = item.z;
      node.wrapper.zIndex = Math.round(item.z) - 2;
      node.sprite.y = item.y + bobOffset;

      const shadowScale = Math.max(0.45, 1 + item.y / 300);
      const rx = (item.kind === 'crate' ? 30 : 20) * shadowScale;
      const ry = 8 * shadowScale;

      node.shadow.scale.set(rx / SHADOW_BASE_RX, ry / SHADOW_BASE_RY);
    }

    for (const [uid, node] of this.itemSprites.entries()) {
      if (!this.aliveItemUids.has(uid)) {
        actorLayer.removeChild(node.wrapper);
        node.wrapper.destroy({ children: true });
        this.itemSprites.delete(uid);
      }
    }
  }

  private syncThrownWeapons(world: GameWorld, camX: number): void {
    const actorLayer = this.actorLayer;
    const shadowTexture = this.shadowTexture;

    if (!actorLayer || !shadowTexture) {
      return;
    }
    this.aliveThrownUids.clear();

    for (const projectile of world.projectiles) {
      if (!isThrownWeaponProjectile(projectile.kind)) {
        continue;
      }
      const spec = THROWN_WEAPON_SPECS[projectile.kind];

      this.aliveThrownUids.add(projectile.uid);

      let node = this.thrownSprites.get(projectile.uid);

      if (!node) {
        const wrapper = new Container();
        const shadow = new Sprite(shadowTexture);

        shadow.anchor.set(0.5);
        shadow.scale.set(spec.shadowRx / SHADOW_BASE_RX, THROWN_SHADOW_RY / SHADOW_BASE_RY);
        const sprite = new Sprite(getCachedTexture(ITEM_ART_PATHS[spec.itemKey]));

        sprite.anchor.set(0.5, 0.5);
        wrapper.addChild(shadow, sprite);
        actorLayer.addChild(wrapper);
        node = { wrapper, shadow, sprite };
        this.thrownSprites.set(projectile.uid, node);
      }

      node.wrapper.x = projectile.x - camX;
      node.wrapper.y = projectile.z;
      node.wrapper.zIndex = Math.round(projectile.z) + 4;
      node.sprite.y = projectile.y;

      const flightDir = projectile.vx >= 0 ? 1 : -1;

      if (projectile.kind === 'thrown_sword') {
        node.sprite.scale.set(spec.spriteScale * flightDir, spec.spriteScale);
        const pitchAngle = Math.atan2(projectile.vy, Math.abs(projectile.vx));

        node.sprite.rotation = flightDir * (pitchAngle + Math.PI / 4);
      } else {
        node.sprite.scale.set(spec.spriteScale, spec.spriteScale);
        node.sprite.rotation = world.elapsedSeconds * spec.spinSpeed * flightDir;
      }
    }

    for (const [uid, node] of this.thrownSprites.entries()) {
      if (!this.aliveThrownUids.has(uid)) {
        actorLayer.removeChild(node.wrapper);
        node.wrapper.destroy({ children: true });
        this.thrownSprites.delete(uid);
      }
    }
  }

  private syncFighters(world: GameWorld, camX: number): void {
    const actorLayer = this.actorLayer;
    const shadowTexture = this.shadowTexture;
    const ringTexture = this.invincibleRingTexture;

    if (!actorLayer || !shadowTexture || !ringTexture) {
      return;
    }
    this.aliveFighterUids.clear();
    const elapsedSeconds = world.elapsedSeconds;

    for (const fighter of world.fighters) {
      this.aliveFighterUids.add(fighter.uid);
      let node = this.fighterNodes.get(fighter.uid);

      if (!node) {
        node = createFighterNode(fighter, shadowTexture, ringTexture);
        this.fighterNodes.set(fighter.uid, node);
        actorLayer.addChild(node.wrapper);
      }
      updateFighterVisualNode(node, fighter, camX, elapsedSeconds);
    }

    for (const [uid, node] of this.fighterNodes.entries()) {
      if (!this.aliveFighterUids.has(uid)) {
        actorLayer.removeChild(node.wrapper);
        node.wrapper.destroy({ children: true });
        this.fighterNodes.delete(uid);
      }
    }
  }
}
