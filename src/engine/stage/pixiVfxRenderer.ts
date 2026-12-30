import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { GameWorld } from '@/engine/stage/gameWorld';

export class PixiVfxLayer {
  public readonly container = new Container();
  private readonly fxGraphics = new Graphics();
  private readonly textContainer = new Container();
  private readonly textPool: Text[] = [];

  constructor() {
    this.container.addChild(this.fxGraphics);
    this.container.addChild(this.textContainer);
  }

  public sync(world: GameWorld, camX: number): void {
    const graphics = this.fxGraphics;

    graphics.clear();

    // 1. 魔王地面符文預警區
    for (const hazard of world.hazards) {
      const screenX = hazard.x - camX;
      const screenY = hazard.z;
      const progress = Math.min(1, hazard.timer / hazard.telegraphDuration);

      if (!hazard.hasExploded) {
        graphics
          .ellipse(screenX, screenY, hazard.radius, hazard.radius * 0.42)
          .fill({ color: hazard.color, alpha: 0.16 + progress * 0.24 })
          .stroke({ width: 2.5, color: 0xe3c37d, alpha: 0.65 + progress * 0.35 });
        graphics
          .ellipse(screenX, screenY, hazard.radius * progress, hazard.radius * 0.42 * progress)
          .stroke({ width: 2, color: hazard.color, alpha: 0.9 });
      } else {
        const fade = Math.max(0, 1 - (hazard.timer - hazard.telegraphDuration) / 0.35);

        graphics
          .ellipse(screenX, screenY, hazard.radius * 1.15, hazard.radius * 0.5)
          .fill({ color: hazard.color, alpha: fade * 0.55 });
        graphics
          .rect(screenX - hazard.radius * 0.45, screenY - 220 * fade, hazard.radius * 0.9, 220 * fade)
          .fill({ color: 0xe3c37d, alpha: fade * 0.45 });
      }
    }

    // 2. 多層次街機遠程投射物與投擲武器破風殘影
    this.drawProjectiles(graphics, world, camX);

    // 3. 粒子特效（銳利菱形星芒、刀光、衝擊波環、塵土、竹葉、霜霧、餘燼）
    this.drawParticles(graphics, world, camX);

    // 4. 傷害浮字與出招招式名池（零 GC 重複使用）
    this.syncFloatingNumbers(world, camX);
  }

  private drawThrownWeaponTrail(
    g: Graphics,
    kind: 'thrown_sword' | 'thrown_bat' | 'boulder',
    sx: number,
    sy: number,
    dir: number,
    t: number,
  ): void {
    if (kind === 'thrown_sword') {
      g.moveTo(sx + dir * 48, sy)
        .lineTo(sx - dir * 18, sy - 14)
        .lineTo(sx - dir * 10, sy)
        .lineTo(sx - dir * 18, sy + 14)
        .closePath()
        .fill({ color: 0x9ed8ec, alpha: 0.28 });
      g.moveTo(sx - dir * 8, sy - 6).lineTo(sx - dir * 64, sy - 6).stroke({ width: 2, color: 0xd9f4ff, alpha: 0.72 });
      g.moveTo(sx - dir * 12, sy).lineTo(sx - dir * 82, sy).stroke({ width: 3, color: 0xffffff, alpha: 0.85 });
      g.moveTo(sx - dir * 8, sy + 6).lineTo(sx - dir * 58, sy + 6).stroke({ width: 2, color: 0x9ed8ec, alpha: 0.65 });

      return;
    }
    if (kind === 'thrown_bat') {
      const spinA = t * 16 * dir;

      g.moveTo(sx + Math.cos(spinA) * 32, sy + Math.sin(spinA) * 32)
        .arc(sx, sy, 32, spinA, spinA + 2.3)
        .stroke({ width: 4, color: 0xf3d89a, alpha: 0.42 });
      g.moveTo(sx - dir * 16, sy - 10).lineTo(sx - dir * 64, sy - 10).stroke({ width: 2, color: 0xe3c37d, alpha: 0.55 });
      g.moveTo(sx - dir * 18, sy + 8).lineTo(sx - dir * 56, sy + 8).stroke({ width: 2, color: 0xf1f5f9, alpha: 0.5 });

      return;
    }
    g.moveTo(sx - dir * 26, sy - 14).lineTo(sx - dir * 72, sy - 14).stroke({ width: 3, color: 0xcbd5e1, alpha: 0.35 });
    g.moveTo(sx - dir * 30, sy + 8).lineTo(sx - dir * 68, sy + 8).stroke({ width: 3, color: 0x94a3b8, alpha: 0.35 });
  }

  private drawFireOrDarkOrb(
    g: Graphics,
    isDark: boolean,
    radius: number,
    sx: number,
    sy: number,
    dir: number,
    t: number,
  ): void {
    const outerCol = isDark ? 0x9e2b34 : 0xd95338;
    const midCol = isDark ? 0xd96b43 : 0xf59e3d;
    const coreCol = isDark ? 0xffe4b5 : 0xfff8dc;
    const flutter = Math.sin(t * 36) * 4;

    g.moveTo(sx + dir * radius * 1.15, sy)
      .lineTo(sx - dir * radius * 0.4, sy - radius * 0.92)
      .lineTo(sx - dir * radius * 2.4, sy - radius * 0.52 + flutter)
      .lineTo(sx - dir * radius * 1.45, sy)
      .lineTo(sx - dir * radius * 2.55, sy + radius * 0.52 - flutter)
      .lineTo(sx - dir * radius * 0.4, sy + radius * 0.92)
      .closePath()
      .fill({ color: outerCol, alpha: 0.84 });

    g.moveTo(sx + dir * radius * 0.92, sy)
      .lineTo(sx - dir * radius * 0.25, sy - radius * 0.62)
      .lineTo(sx - dir * radius * 1.75, sy + flutter * 0.5)
      .lineTo(sx - dir * radius * 0.25, sy + radius * 0.62)
      .closePath()
      .fill({ color: midCol, alpha: 0.95 });

    g.ellipse(sx + dir * 4, sy, radius * 0.58, radius * 0.36).fill({ color: coreCol, alpha: 0.98 });
  }

  private drawIceProjectile(g: Graphics, r: number, sx: number, sy: number, dir: number): void {
    g.moveTo(sx + dir * r * 1.65, sy)
      .lineTo(sx + dir * r * 0.2, sy - r * 0.65)
      .lineTo(sx - dir * r * 1.35, sy - r * 0.28)
      .lineTo(sx - dir * r * 0.95, sy)
      .lineTo(sx - dir * r * 1.35, sy + r * 0.28)
      .lineTo(sx + dir * r * 0.2, sy + r * 0.65)
      .closePath()
      .fill({ color: 0x5da9dd, alpha: 0.88 })
      .stroke({ width: 2, color: 0xe6f8ff, alpha: 0.95 });

    g.moveTo(sx + dir * r * 1.35, sy)
      .lineTo(sx + dir * r * 0.15, sy - r * 0.34)
      .lineTo(sx - dir * r * 0.6, sy)
      .closePath()
      .fill({ color: 0xffffff, alpha: 0.78 });

    g.moveTo(sx - dir * r * 1.1, sy).lineTo(sx - dir * r * 2.4, sy).stroke({ width: 2.5, color: 0xbfeaff, alpha: 0.6 });
  }

  private drawWindProjectile(
    g: Graphics,
    isCrescent: boolean,
    radius: number,
    sx: number,
    sy: number,
    dir: number,
  ): void {
    const cx1 = sx - dir * 10;
    const r1 = radius * 1.3;
    const s1 = dir === 1 ? -1.15 : Math.PI - 1.15;
    const e1 = dir === 1 ? 1.15 : Math.PI + 1.15;

    g.moveTo(cx1 + Math.cos(s1) * r1, sy + Math.sin(s1) * r1)
      .arc(cx1, sy, r1, s1, e1)
      .stroke({ width: isCrescent ? 9 : 6, color: 0x3b8e76, alpha: 0.85 });

    const cx2 = sx - dir * 5;
    const r2 = radius * 1.08;
    const s2 = dir === 1 ? -0.95 : Math.PI - 0.95;
    const e2 = dir === 1 ? 0.95 : Math.PI + 0.95;

    g.moveTo(cx2 + Math.cos(s2) * r2, sy + Math.sin(s2) * r2)
      .arc(cx2, sy, r2, s2, e2)
      .stroke({ width: 4, color: 0xdffbf1, alpha: 0.96 });

    g.moveTo(sx - dir * 18, sy - 16).lineTo(sx - dir * 74, sy - 16).stroke({ width: 2, color: 0x9ce3cc, alpha: 0.6 });
    g.moveTo(sx - dir * 18, sy + 16).lineTo(sx - dir * 74, sy + 16).stroke({ width: 2, color: 0x9ce3cc, alpha: 0.6 });
  }

  private drawThunderOrArrow(
    g: Graphics,
    kind: 'thunder_wave' | 'arrow',
    radius: number,
    sx: number,
    sy: number,
    groundZ: number,
    dir: number,
    t: number,
  ): void {
    if (kind === 'thunder_wave') {
      g.ellipse(sx, groundZ, radius * 1.5, radius * 0.5)
        .fill({ color: 0xd4a84f, alpha: 0.3 })
        .stroke({ width: 3.5, color: 0xf7e3a1, alpha: 0.92 });

      const zig = Math.sin(t * 48) * 10;

      g.moveTo(sx - dir * 48, groundZ - 8)
        .lineTo(sx - dir * 24, groundZ - 32 + zig)
        .lineTo(sx, groundZ - 14 - zig)
        .lineTo(sx + dir * 22, groundZ - 46 + zig * 0.6)
        .lineTo(sx + dir * 36, groundZ - 10)
        .stroke({ width: 3.5, color: 0xfff4c2, alpha: 0.95 });

      return;
    }

    g.moveTo(sx - dir * 26, sy)
      .lineTo(sx + dir * 24, sy)
      .stroke({ width: 3, color: 0xe3c37d, alpha: 0.95 });
    g.moveTo(sx + dir * 28, sy)
      .lineTo(sx + dir * 18, sy - 5)
      .lineTo(sx + dir * 18, sy + 5)
      .closePath()
      .fill({ color: 0xf1f5f9, alpha: 1 });
  }

  private drawProjectiles(g: Graphics, world: GameWorld, camX: number): void {
    const t = world.elapsedSeconds;

    for (const p of world.projectiles) {
      const sx = p.x - camX;
      const sy = p.z + p.y;
      const dir = Math.sign(p.vx) || 1;

      if (p.kind === 'thrown_sword' || p.kind === 'thrown_bat' || p.kind === 'boulder') {
        this.drawThrownWeaponTrail(g, p.kind, sx, sy, dir, t);
        continue;
      }

      // 投射物地面陰影
      g.ellipse(sx, p.z, p.radius * 0.75, p.radius * 0.25).fill({ color: 0x05070c, alpha: 0.38 });

      if (p.kind === 'fireball' || p.kind === 'dark_orb') {
        this.drawFireOrDarkOrb(g, p.kind === 'dark_orb', p.radius, sx, sy, dir, t);
      } else if (p.kind === 'ice_shard' || p.kind === 'ice_bolt') {
        this.drawIceProjectile(g, p.radius, sx, sy, dir);
      } else if (p.kind === 'wind_crescent' || p.kind === 'wind_blade') {
        this.drawWindProjectile(g, p.kind === 'wind_crescent', p.radius, sx, sy, dir);
      } else if (p.kind === 'thunder_wave' || p.kind === 'arrow') {
        this.drawThunderOrArrow(g, p.kind, p.radius, sx, sy, p.z, dir, t);
      }
    }
  }

  private drawParticles(graphics: Graphics, world: GameWorld, camX: number): void {
    for (const particle of world.particles) {
      const sx = particle.x - camX;
      const sy = particle.z + particle.y;
      const ratio = Math.max(0, particle.life / particle.maxLife);

      if (particle.kind === 'ring') {
        const radius = particle.size * (1.85 - ratio * 0.92);

        graphics
          .ellipse(sx, particle.z, radius, radius * 0.42)
          .stroke({ width: 3.5 * ratio, color: particle.color, alpha: ratio * 0.85 });
      } else if (particle.kind === 'slash') {
        const startA = particle.rotation - 0.95;
        const endA = particle.rotation + 0.95;

        graphics
          .moveTo(sx + Math.cos(startA) * particle.size, sy + Math.sin(startA) * particle.size)
          .arc(sx, sy, particle.size, startA, endA)
          .stroke({ width: 6 * ratio, color: particle.color, alpha: ratio * 0.9 });
      } else if (particle.kind === 'leaf') {
        graphics
          .ellipse(sx, sy, particle.size * 1.4, particle.size * 0.55)
          .fill({ color: particle.color, alpha: ratio * 0.75 });
      } else if (particle.kind === 'dust') {
        const radius = particle.size * (1.35 - ratio * 0.45);

        graphics.ellipse(sx, sy, radius * 1.25, radius * 0.75).fill({ color: particle.color, alpha: ratio * 0.42 });
      } else if (particle.kind === 'frost') {
        const radius = particle.size * ratio;

        graphics
          .moveTo(sx, sy - radius)
          .lineTo(sx + radius, sy)
          .lineTo(sx, sy + radius)
          .lineTo(sx - radius, sy)
          .closePath()
          .fill({ color: 0xd9f5ff, alpha: ratio * 0.85 });
      } else if (particle.kind === 'spark') {
        const radius = particle.size * (0.45 + ratio * 0.65);
        const dx = Math.cos(particle.rotation) * radius * 1.8;
        const dy = Math.sin(particle.rotation) * radius * 1.8;

        graphics
          .moveTo(sx - dx, sy - dy)
          .lineTo(sx + dx, sy + dy)
          .stroke({ width: Math.max(1.5, radius * 0.45), color: particle.color, alpha: ratio * 0.92 });
        graphics
          .moveTo(sx, sy - radius * 0.7)
          .lineTo(sx + radius * 0.5, sy)
          .lineTo(sx, sy + radius * 0.7)
          .lineTo(sx - radius * 0.5, sy)
          .closePath()
          .fill({ color: 0xfff6d6, alpha: ratio * 0.9 });
      } else {
        graphics
          .circle(sx, sy, particle.size * (0.35 + ratio * 0.5))
          .fill({ color: particle.color, alpha: ratio * 0.75 });
      }
    }
  }

  private syncFloatingNumbers(world: GameWorld, camX: number): void {
    const floatingItems = world.floatingNumbers;

    while (this.textPool.length < floatingItems.length) {
      const labelNode = new Text({
        text: '',
        style: new TextStyle({
          fontFamily: '"JetBrains Mono", "Noto Sans TC", sans-serif',
          fontSize: 20,
          fontWeight: '700',
          fill: '#FFFFFF',
          stroke: { color: '#0B0E16', width: 4 },
        }),
      });

      labelNode.anchor.set(0.5);
      this.textContainer.addChild(labelNode);
      this.textPool.push(labelNode);
    }

    for (let idx = 0; idx < this.textPool.length; idx += 1) {
      const labelNode = this.textPool[idx];

      if (!labelNode) {
        continue;
      }
      const item = floatingItems[idx];

      if (!item) {
        labelNode.visible = false;
        continue;
      }

      labelNode.visible = true;
      // 僅在文字變更時更新 Text 貼圖，顏色改用硬體 tint（徹底消除每幀 Canvas 重繪）
      if (labelNode.text !== item.text) {
        labelNode.text = item.text;
      }
      labelNode.tint = item.color;
      labelNode.x = item.x - camX;
      labelNode.y = item.z + item.y;
      labelNode.alpha = Math.min(1, (item.life / item.maxLife) * 1.45);
      labelNode.scale.set(item.isCritical ? 1.2 : 0.96);
    }
  }
}
