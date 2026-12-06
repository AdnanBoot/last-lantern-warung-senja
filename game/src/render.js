// Canvas renderer: painted dusk/night scenes, characters, hotspots, dialogue, inventory, overlays
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DIALOGUE_BAR_HEIGHT,
  DIALOGUE_BAR_Y,
  HOTSPOT_GLOW_SPEED,
  HUD_TOP_HEIGHT,
  INVENTORY_BAR_HEIGHT,
  INVENTORY_BAR_Y,
  PALETTE,
} from './config.js';
import { getInventorySlotRects } from './input.js';
import { ITEMS } from './scenes.js';

export class GameRenderer {
  constructor(ctx, rng) {
    this.ctx = ctx;
    this.rng = rng;
    this.stars = Array.from({ length: 34 }, () => ({
      x: 40 + this.rng() * 1200,
      y: 52 + this.rng() * 210,
      r: 0.8 + this.rng() * 1.5,
      twinkle: this.rng() * Math.PI * 2,
    }));
    this.fireflies = Array.from({ length: 18 }, () => ({
      baseX: 100 + this.rng() * 1080,
      baseY: 140 + this.rng() * 280,
      phase: this.rng() * Math.PI * 2,
      speed: 0.7 + this.rng() * 0.9,
      radius: 2 + this.rng() * 1.8,
    }));
  }

  render(world, timeSec, inputState) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (world.sceneId === 'warung') {
      this.drawWarungScene(world, timeSec);
    } else {
      this.drawGardenScene(world, timeSec);
    }

    this.drawHotspotAuras(world, timeSec);
    this.drawRani(world.player, timeSec);

    if (world.flags.lanternLit && world.sceneId === 'warung') {
      this.drawLitLanternBloom(timeSec, world.lanternGlowAnim);
    }

    this.drawTopHud(world);
    this.drawDialogueBar(world);
    this.drawInventoryStrip(world);

    if (world.mode === 'title') {
      this.drawTitleOverlay(timeSec);
    } else if (world.mode === 'won') {
      this.drawWinOverlay(world);
    } else if (world.hoverHotspot) {
      this.drawCursorTooltip(world, inputState);
    }
  }

  drawWarungScene(world, timeSec) {
    const ctx = this.ctx;

    // Dusk sky visible through rear window
    const skyGrad = ctx.createLinearGradient(0, 44, 0, 320);
    skyGrad.addColorStop(0, PALETTE.duskSkyTop);
    skyGrad.addColorStop(0.55, PALETTE.duskSkyMid);
    skyGrad.addColorStop(1, PALETTE.duskSkyLow);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 44, CANVAS_WIDTH, 350);

    // Distant silhouette palms in dusk window
    ctx.fillStyle = '#2a1828';
    ctx.fillRect(580, 210, 12, 110);
    ctx.beginPath();
    ctx.arc(586, 205, 36, Math.PI, Math.PI * 2);
    ctx.fill();

    // Main timber back wall (leaving open window x=520..730, y=95..255)
    ctx.fillStyle = PALETTE.wallWarm;
    ctx.fillRect(0, 44, 520, 355);
    ctx.fillRect(730, 44, CANVAS_WIDTH - 730, 355);
    ctx.fillRect(520, 44, 210, 52);
    ctx.fillRect(520, 252, 210, 147);

    // Window frame
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 8;
    ctx.strokeRect(520, 96, 210, 156);
    ctx.beginPath();
    ctx.moveTo(625, 96);
    ctx.lineTo(625, 252);
    ctx.stroke();

    // Subtle timber planks on walls
    ctx.strokeStyle = 'rgba(26, 14, 9, 0.42)';
    ctx.lineWidth = 2;
    for (let x = 70; x < CANVAS_WIDTH; x += 88) {
      if (x > 520 && x < 730) continue;
      ctx.beginPath();
      ctx.moveTo(x, 44);
      ctx.lineTo(x, 396);
      ctx.stroke();
    }

    // Wooden floor
    const floorGrad = ctx.createLinearGradient(0, 390, 0, DIALOGUE_BAR_Y);
    floorGrad.addColorStop(0, '#362115');
    floorGrad.addColorStop(1, '#22140c');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 390, CANVAS_WIDTH, DIALOGUE_BAR_Y - 390);
    ctx.strokeStyle = 'rgba(15, 8, 4, 0.5)';
    ctx.lineWidth = 2;
    for (let y = 415; y < DIALOGUE_BAR_Y; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // Wall shelves with kerupuk & coffee jars (left)
    ctx.fillStyle = PALETTE.woodMid;
    ctx.fillRect(76, 130, 210, 14);
    ctx.fillRect(76, 205, 210, 14);
    const jarColors = ['#d99b52', '#c86442', '#7ba37b', '#e4c991'];
    jarColors.forEach((col, i) => {
      const jx = 92 + i * 48;
      ctx.fillStyle = 'rgba(235, 240, 245, 0.25)';
      ctx.fillRect(jx, 94, 30, 36);
      ctx.fillStyle = col;
      ctx.fillRect(jx + 4, 106, 22, 22);
      ctx.fillStyle = '#5c3822';
      ctx.fillRect(jx - 2, 88, 34, 7);
    });

    // Hanging oil lamps (decorative)
    [220, 920].forEach((lx) => {
      ctx.strokeStyle = '#1b110c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, 44);
      ctx.lineTo(lx, 84);
      ctx.stroke();
      ctx.fillStyle = '#b97b38';
      ctx.beginPath();
      ctx.arc(lx, 94, 12, Math.PI, 0);
      ctx.fill();
      const g = ctx.createRadialGradient(lx, 102, 2, lx, 102, 42);
      g.addColorStop(0, 'rgba(255, 195, 95, 0.45)');
      g.addColorStop(1, 'rgba(255, 195, 95, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, 102, 42, 0, Math.PI * 2);
      ctx.fill();
    });

    // Nenek's Framed Portrait (hotspot: portrait)
    ctx.fillStyle = '#4e2e19';
    ctx.fillRect(332, 132, 94, 116);
    ctx.strokeStyle = '#c8954b';
    ctx.lineWidth = 4;
    ctx.strokeRect(336, 136, 86, 108);
    ctx.fillStyle = '#d4b895';
    ctx.fillRect(344, 144, 70, 92);
    // Grandmother figure inside portrait
    ctx.fillStyle = '#5c4b43';
    ctx.beginPath();
    ctx.arc(379, 178, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a684';
    ctx.beginPath();
    ctx.arc(379, 180, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f4230';
    ctx.beginPath();
    ctx.moveTo(356, 236);
    ctx.quadraticCurveTo(379, 198, 402, 236);
    ctx.fill();
    // Smile on portrait
    ctx.strokeStyle = '#4b2d1f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(379, 182, world.flags.lanternLit ? 6 : 4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Main Wooden Counter (left-center)
    ctx.fillStyle = PALETTE.woodMid;
    ctx.fillRect(88, 336, 540, 104);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(80, 326, 556, 16);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(88, 336, 540, 104);

    // Charcoal stove & Steaming Kettle (hotspot: kettle)
    ctx.fillStyle = '#3c3330';
    ctx.fillRect(150, 308, 66, 20);
    ctx.fillStyle = '#ff6a2b';
    ctx.fillRect(166, 314, 34, 8);
    ctx.fillStyle = '#b88244';
    ctx.beginPath();
    ctx.ellipse(184, 294, 28, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#734a20';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(184, 272, 16, Math.PI, 0);
    ctx.stroke();
    // Kettle spout
    ctx.fillStyle = '#b88244';
    ctx.beginPath();
    ctx.moveTo(208, 292);
    ctx.lineTo(226, 276);
    ctx.lineTo(222, 286);
    ctx.closePath();
    ctx.fill();
    // Steam wisps
    ctx.strokeStyle = 'rgba(245, 238, 228, 0.45)';
    ctx.lineWidth = 2.5;
    for (let s = 0; s < 3; s++) {
      const sy = 266 - ((timeSec * 22 + s * 14) % 34);
      const sx = 224 + Math.sin(timeSec * 2.5 + s) * 5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 6, sy - 8, sx - 2, sy - 16);
      ctx.stroke();
    }

    // Brass Lantern on Counter (hotspot: lantern)
    this.drawBrassLantern(520, 326, world.flags.lanternOiled, world.flags.lanternLit, timeSec);

    // Locked / Open Teak Chest under Counter (hotspot: chest)
    ctx.fillStyle = '#4f2c17';
    ctx.fillRect(465, 376, 110, 56);
    ctx.strokeStyle = '#c89b4b';
    ctx.lineWidth = 3;
    ctx.strokeRect(465, 376, 110, 56);
    if (world.flags.chestOpened) {
      ctx.fillStyle = '#2b160a';
      ctx.fillRect(471, 366, 98, 14);
      ctx.fillStyle = '#6e3f22';
      ctx.fillRect(463, 356, 114, 14);
    } else {
      ctx.fillStyle = '#d9ae57';
      ctx.fillRect(512, 392, 16, 20);
      ctx.fillStyle = '#1b0f08';
      ctx.beginPath();
      ctx.arc(520, 400, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Kembang the Cat on batik cushion (hotspot: cat)
    ctx.fillStyle = '#8b322e';
    ctx.beginPath();
    ctx.ellipse(298, 434, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0a96d';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Cat body (tortoiseshell/calico)
    ctx.fillStyle = '#d98c45';
    ctx.beginPath();
    ctx.ellipse(296, 424, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d221c';
    ctx.beginPath();
    ctx.arc(286, 422, 8, 0, Math.PI * 2);
    ctx.fill();
    // Cat head
    ctx.fillStyle = '#e69b54';
    ctx.beginPath();
    ctx.arc(316, 417, 11, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(308, 410);
    ctx.lineTo(311, 399);
    ctx.lineTo(317, 408);
    ctx.moveTo(318, 408);
    ctx.lineTo(324, 399);
    ctx.lineTo(326, 411);
    ctx.fill();
    if (world.flags.catClicks > 0) {
      ctx.fillStyle = '#ffe169';
      ctx.beginPath();
      ctx.arc(313, 416, 2, 0, Math.PI * 2);
      ctx.arc(321, 416, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pak Darto at table (hotspot: pak_darto)
    this.drawPakDarto(825, 360, timeSec);

    // Door to Back Garden (hotspot: garden_door)
    ctx.fillStyle = '#141e33';
    ctx.fillRect(1068, 152, 120, 244);
    // Stars peeking through ajar door
    ctx.fillStyle = PALETTE.firefly;
    ctx.beginPath();
    ctx.arc(1148, 220, 2.5, 0, Math.PI * 2);
    ctx.arc(1120, 275, 2, 0, Math.PI * 2);
    ctx.fill();
    // Wooden door panel slightly open
    ctx.fillStyle = '#5c3822';
    ctx.fillRect(1068, 152, 76, 244);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 4;
    ctx.strokeRect(1068, 152, 120, 244);
    ctx.fillStyle = '#d9ae57';
    ctx.beginPath();
    ctx.arc(1134, 282, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBrassLantern(x, y, oiled, lit, timeSec) {
    const ctx = this.ctx;
    // Base
    ctx.fillStyle = '#c48d3b';
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    // Reservoir
    ctx.fillStyle = oiled ? '#d9a44a' : '#9c6e2c';
    ctx.fillRect(x - 16, y - 24, 32, 18);
    // Glass chimney
    ctx.fillStyle = lit ? 'rgba(255, 232, 145, 0.92)' : 'rgba(210, 225, 235, 0.25)';
    ctx.fillRect(x - 13, y - 62, 26, 38);
    ctx.strokeStyle = '#b98334';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x - 13, y - 62, 26, 38);
    // Cap & ring
    ctx.fillStyle = '#c48d3b';
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 62);
    ctx.lineTo(x + 20, y - 62);
    ctx.lineTo(x, y - 80);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 86, 6, 0, Math.PI * 2);
    ctx.stroke();

    if (lit) {
      const flicker = 1 + Math.sin(timeSec * 9) * 0.08;
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.ellipse(x, y - 42, 5 * flicker, 11 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPakDarto(x, y, timeSec) {
    const ctx = this.ctx;
    // Wooden table
    ctx.fillStyle = PALETTE.woodMid;
    ctx.fillRect(x - 75, y + 6, 115, 12);
    ctx.fillRect(x - 65, y + 18, 10, 56);
    ctx.fillRect(x + 20, y + 18, 10, 56);
    // Coffee cup on table
    ctx.fillStyle = '#ede3d5';
    ctx.fillRect(x - 42, y - 10, 18, 16);
    ctx.strokeStyle = 'rgba(245, 238, 228, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 33, y - 14 - Math.sin(timeSec * 2) * 3);
    ctx.lineTo(x - 31, y - 26);
    ctx.stroke();

    // Stool
    ctx.fillStyle = '#472a19';
    ctx.fillRect(x + 12, y + 24, 42, 10);
    ctx.fillRect(x + 18, y + 34, 8, 40);
    ctx.fillRect(x + 40, y + 34, 8, 40);

    // Pak Darto body (batik shirt)
    ctx.fillStyle = '#5c4033';
    ctx.beginPath();
    ctx.roundRect(x + 6, y - 54, 48, 72, 10);
    ctx.fill();
    // Batik pattern dots
    ctx.fillStyle = '#c89b54';
    for (let dy = -42; dy < 10; dy += 14) {
      ctx.fillRect(x + 16, y + dy, 5, 5);
      ctx.fillRect(x + 34, y + dy + 5, 5, 5);
    }
    // Head
    ctx.fillStyle = '#c68c64';
    ctx.beginPath();
    ctx.arc(x + 28, y - 74, 18, 0, Math.PI * 2);
    ctx.fill();
    // Peci cap
    ctx.fillStyle = '#181414';
    ctx.fillRect(x + 11, y - 96, 34, 16);
    // Gentle mustache & eyes
    ctx.fillStyle = '#d9d2cb';
    ctx.fillRect(x + 17, y - 68, 14, 4);
    ctx.fillStyle = '#221712';
    ctx.beginPath();
    ctx.arc(x + 21, y - 76, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGardenScene(world, timeSec) {
    const ctx = this.ctx;
    const sky = ctx.createLinearGradient(0, 44, 0, 380);
    sky.addColorStop(0, PALETTE.nightSkyTop);
    sky.addColorStop(1, PALETTE.nightSkyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 44, CANVAS_WIDTH, 350);

    // Crescent moon
    ctx.fillStyle = '#f8ebc2';
    ctx.beginPath();
    ctx.arc(980, 118, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.nightSkyTop;
    ctx.beginPath();
    ctx.arc(992, 112, 24, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling stars
    this.stars.forEach((s) => {
      const alpha = 0.4 + 0.5 * Math.sin(timeSec * 2 + s.twinkle);
      ctx.fillStyle = `rgba(255, 248, 220, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bamboo fence
    ctx.fillStyle = '#2c3d2a';
    for (let x = 20; x < 1060; x += 28) {
      ctx.fillRect(x, 225, 16, 170);
    }
    ctx.fillStyle = '#3d5239';
    ctx.fillRect(0, 265, 1060, 10);
    ctx.fillRect(0, 340, 1060, 10);

    // Garden earth & grass
    const ground = ctx.createLinearGradient(0, 385, 0, DIALOGUE_BAR_Y);
    ground.addColorStop(0, '#182b1d');
    ground.addColorStop(1, '#0f1b13');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 385, CANVAS_WIDTH, DIALOGUE_BAR_Y - 385);

    // Jasmine Bush (hotspot: jasmine)
    ctx.fillStyle = PALETTE.leafDark;
    ctx.beginPath();
    ctx.arc(240, 360, 68, 0, Math.PI * 2);
    ctx.arc(305, 350, 56, 0, Math.PI * 2);
    ctx.arc(270, 315, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.leafMid;
    ctx.beginPath();
    ctx.arc(255, 340, 46, 0, Math.PI * 2);
    ctx.arc(298, 336, 40, 0, Math.PI * 2);
    ctx.fill();
    // White jasmine blossoms
    const blossoms = [
      [220, 322], [250, 295], [295, 312], [272, 345], [320, 348], [238, 362], [290, 368],
    ];
    blossoms.forEach(([bx, by]) => {
      ctx.fillStyle = PALETTE.jasmineWhite;
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    if (!world.flags.keyFound) {
      const glint = 0.55 + 0.45 * Math.sin(timeSec * 4.5);
      ctx.fillStyle = `rgba(255, 224, 110, ${glint})`;
      ctx.beginPath();
      ctx.arc(276, 376, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Old Stone Well (hotspot: well)
    ctx.fillStyle = '#4e555e';
    ctx.fillRect(548, 318, 126, 84);
    ctx.fillStyle = '#68717d';
    ctx.fillRect(540, 308, 142, 16);
    // Wooden roof posts
    ctx.fillStyle = PALETTE.woodMid;
    ctx.fillRect(556, 232, 10, 80);
    ctx.fillRect(656, 232, 10, 80);
    ctx.beginPath();
    ctx.moveTo(532, 240);
    ctx.lineTo(611, 200);
    ctx.lineTo(690, 240);
    ctx.closePath();
    ctx.fill();
    // Bucket
    ctx.fillStyle = '#734b2b';
    ctx.fillRect(598, 268, 24, 22);

    // Clothesline + Fireflies (hotspot: fireflies)
    ctx.strokeStyle = '#8b7e6b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(770, 220);
    ctx.quadraticCurveTo(890, 248, 1020, 214);
    ctx.stroke();
    ctx.fillStyle = '#9c5243';
    ctx.fillRect(825, 232, 42, 54);
    ctx.fillStyle = '#486b7a';
    ctx.fillRect(905, 234, 38, 48);

    this.drawFireflies(timeSec, 1);

    // Back Door to Warung (hotspot: gate_back)
    ctx.fillStyle = PALETTE.woodMid;
    ctx.fillRect(1068, 178, 124, 238);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 4;
    ctx.strokeRect(1068, 178, 124, 238);
    // Warm light spilling through door crack
    ctx.fillStyle = 'rgba(255, 185, 90, 0.72)';
    ctx.fillRect(1068, 178, 12, 238);
  }

  drawFireflies(timeSec, intensity = 1) {
    const ctx = this.ctx;
    this.fireflies.forEach((f) => {
      const x = f.baseX + Math.sin(timeSec * f.speed + f.phase) * 26;
      const y = f.baseY + Math.cos(timeSec * (f.speed * 0.8) + f.phase) * 16;
      const pulse = (0.45 + 0.55 * Math.sin(timeSec * 3.2 + f.phase)) * intensity;
      const glow = ctx.createRadialGradient(x, y, 1, x, y, f.radius * 5.5);
      glow.addColorStop(0, `rgba(230, 255, 138, ${pulse})`);
      glow.addColorStop(1, 'rgba(230, 255, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, f.radius * 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawLitLanternBloom(timeSec, anim) {
    const ctx = this.ctx;
    const lx = 520;
    const ly = 285;
    const r = (280 + Math.sin(timeSec * 4) * 14) * Math.max(0.3, anim);
    const glow = ctx.createRadialGradient(lx, ly, 12, lx, ly, r);
    glow.addColorStop(0, 'rgba(255, 240, 170, 0.72)');
    glow.addColorStop(0.35, 'rgba(255, 180, 75, 0.34)');
    glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
    this.drawFireflies(timeSec, anim);
  }

  drawRani(player) {
    const ctx = this.ctx;
    const bob = player.walking ? Math.abs(Math.sin(player.walkPhase)) * 5 : 0;
    const px = player.x;
    const py = player.y - bob;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 4, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Batik sarong skirt
    ctx.fillStyle = '#3b241d';
    ctx.beginPath();
    ctx.moveTo(px - 17, py - 46);
    ctx.lineTo(px + 17, py - 46);
    ctx.lineTo(px + 21, py);
    ctx.lineTo(px - 21, py);
    ctx.closePath();
    ctx.fill();
    // Skirt gold trim
    ctx.fillStyle = '#d49e4c';
    ctx.fillRect(px - 20, py - 8, 40, 4);

    // Kebaya tunic
    ctx.fillStyle = '#b84b39';
    ctx.beginPath();
    ctx.roundRect(px - 16, py - 92, 32, 48, 8);
    ctx.fill();

    // Arms
    const swing = player.walking ? Math.sin(player.walkPhase) * 6 : 0;
    ctx.strokeStyle = '#d69c74';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - 14, py - 84);
    ctx.lineTo(px - 19, py - 56 + swing);
    ctx.moveTo(px + 14, py - 84);
    ctx.lineTo(px + 19, py - 56 - swing);
    ctx.stroke();

    // Head & hair bun
    ctx.fillStyle = '#241815';
    ctx.beginPath();
    ctx.arc(px - player.facing * 12, py - 114, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d69c74';
    ctx.beginPath();
    ctx.arc(px, py - 110, 15, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = '#241815';
    ctx.beginPath();
    ctx.arc(px, py - 114, 15, Math.PI, Math.PI * 2);
    ctx.fill();
    // Jasmine hair pin
    ctx.fillStyle = PALETTE.jasmineWhite;
    ctx.beginPath();
    ctx.arc(px - player.facing * 8, py - 118, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye
    ctx.fillStyle = '#1b110d';
    ctx.beginPath();
    ctx.arc(px + player.facing * 6, py - 110, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHotspotAuras(world, timeSec) {
    const ctx = this.ctx;
    const scene = world.getActiveScene();
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * HOTSPOT_GLOW_SPEED);

    for (const hs of scene.hotspots) {
      const hovered = world.hoverHotspot && world.hoverHotspot.id === hs.id;
      const alpha = hovered ? 0.85 : 0.28 + pulse * 0.22;

      ctx.save();
      ctx.strokeStyle = `rgba(255, 212, 112, ${alpha})`;
      ctx.lineWidth = hovered ? 3 : 1.8;
      ctx.setLineDash(hovered ? [] : [6, 5]);
      ctx.strokeRect(hs.x, hs.y, hs.w, hs.h);
      ctx.restore();

      // Subtle pill label so hotspots read as usable in screenshots
      const labelY = Math.max(58, hs.y - 10);
      ctx.font = hovered ? 'bold 13px Georgia, serif' : '12px Georgia, serif';
      const tw = ctx.measureText(hs.label).width;
      const pw = tw + 16;
      const px = Math.max(8, Math.min(CANVAS_WIDTH - pw - 8, hs.x + hs.w / 2 - pw / 2));

      ctx.fillStyle = hovered ? 'rgba(42, 26, 16, 0.94)' : 'rgba(22, 14, 10, 0.78)';
      ctx.beginPath();
      ctx.roundRect(px, labelY - 18, pw, 20, 6);
      ctx.fill();
      ctx.strokeStyle = hovered ? PALETTE.goldBright : 'rgba(210, 165, 95, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = hovered ? PALETTE.goldBright : PALETTE.creamText;
      ctx.textAlign = 'center';
      ctx.fillText(hs.label, px + pw / 2, labelY - 4);
    }
    ctx.textAlign = 'left';
  }

  drawTopHud(world) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(18, 12, 9, 0.88)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_TOP_HEIGHT);
    ctx.strokeStyle = PALETTE.dialogueBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, HUD_TOP_HEIGHT);
    ctx.lineTo(CANVAS_WIDTH, HUD_TOP_HEIGHT);
    ctx.stroke();

    ctx.fillStyle = PALETTE.amberGlow;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(world.getActiveScene().title, 20, 28);

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = '14px Georgia, serif';
    ctx.textAlign = 'right';
    const soundLabel = world.sound.muted ? 'Audio: Muted (M)' : 'Audio: On (M)';
    ctx.fillText(`[1-4] Items   [Esc] Clear   [R] Restart   ${soundLabel}`, CANVAS_WIDTH - 20, 27);
    ctx.textAlign = 'left';
  }

  drawDialogueBar(world) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.dialogueBg;
    ctx.fillRect(0, DIALOGUE_BAR_Y, CANVAS_WIDTH, DIALOGUE_BAR_HEIGHT);
    ctx.strokeStyle = PALETTE.dialogueBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, DIALOGUE_BAR_Y);
    ctx.lineTo(CANVAS_WIDTH, DIALOGUE_BAR_Y);
    ctx.stroke();

    // Speaker pill
    ctx.fillStyle = '#3d2517';
    ctx.beginPath();
    ctx.roundRect(22, DIALOGUE_BAR_Y + 12, 138, 28, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amberGlow;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.speaker, 91, DIALOGUE_BAR_Y + 31);
    ctx.textAlign = 'left';

    // Dialogue text with simple wrapping
    ctx.fillStyle = PALETTE.creamText;
    ctx.font = '18px Georgia, serif';
    this.drawWrappedText(world.dialogue, 178, DIALOGUE_BAR_Y + 33, CANVAS_WIDTH - 210, 25);
  }

  drawInventoryStrip(world) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.invBg;
    ctx.fillRect(0, INVENTORY_BAR_Y, CANVAS_WIDTH, INVENTORY_BAR_HEIGHT);
    ctx.strokeStyle = PALETTE.invSlotBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, INVENTORY_BAR_Y);
    ctx.lineTo(CANVAS_WIDTH, INVENTORY_BAR_Y);
    ctx.stroke();

    const slots = getInventorySlotRects(world.inventory.length);
    for (const slot of slots) {
      const itemId = world.inventory[slot.index];
      const isSelected = itemId && world.selectedItem === itemId;
      const isHover = world.hoverItem === slot.index;

      ctx.fillStyle = isSelected ? '#3f2a17' : PALETTE.invSlotBg;
      ctx.beginPath();
      ctx.roundRect(slot.x, slot.y, slot.w, slot.h, 8);
      ctx.fill();

      ctx.strokeStyle = isSelected
        ? PALETTE.invSlotActive
        : isHover
          ? PALETTE.goldBright
          : PALETTE.invSlotBorder;
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.stroke();

      // Key index badge
      ctx.fillStyle = PALETTE.mutedText;
      ctx.font = '12px Georgia, serif';
      ctx.fillText(`[${slot.index + 1}]`, slot.x + 8, slot.y + 18);

      if (itemId) {
        const item = ITEMS[itemId];
        this.drawItemIcon(itemId, slot.x + 42, slot.y + 37);

        ctx.fillStyle = isSelected ? PALETTE.goldBright : PALETTE.creamText;
        ctx.font = 'bold 15px Georgia, serif';
        ctx.fillText(item.name, slot.x + 76, slot.y + 34);

        ctx.fillStyle = PALETTE.mutedText;
        ctx.font = '12px Georgia, serif';
        ctx.fillText(isSelected ? 'Selected — click target' : item.shortHint, slot.x + 76, slot.y + 54);
      } else {
        ctx.fillStyle = 'rgba(200, 179, 154, 0.25)';
        ctx.font = 'italic 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('Empty slot', slot.x + slot.w / 2, slot.y + 42);
        ctx.textAlign = 'left';
      }
    }
  }

  drawItemIcon(itemId, cx, cy) {
    const ctx = this.ctx;
    if (itemId === 'matches') {
      ctx.fillStyle = '#c44b3b';
      ctx.fillRect(cx - 14, cy - 10, 28, 20);
      ctx.fillStyle = '#f2d9a0';
      ctx.fillRect(cx - 10, cy - 6, 20, 12);
      ctx.fillStyle = '#733128';
      ctx.fillRect(cx - 14, cy + 7, 28, 4);
    } else if (itemId === 'letter') {
      ctx.fillStyle = '#f0dec0';
      ctx.fillRect(cx - 14, cy - 11, 28, 22);
      ctx.strokeStyle = '#b38e62';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 14, cy - 11, 28, 22);
      ctx.fillStyle = '#b33c32';
      ctx.beginPath();
      ctx.arc(cx, cy + 1, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (itemId === 'key') {
      ctx.strokeStyle = '#f0c45d';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx - 8, cy, 7, 0, Math.PI * 2);
      ctx.moveTo(cx - 1, cy);
      ctx.lineTo(cx + 15, cy);
      ctx.moveTo(cx + 10, cy);
      ctx.lineTo(cx + 10, cy + 6);
      ctx.moveTo(cx + 15, cy);
      ctx.lineTo(cx + 15, cy + 6);
      ctx.stroke();
    } else if (itemId === 'oil') {
      ctx.fillStyle = '#d49a3a';
      ctx.beginPath();
      ctx.roundRect(cx - 10, cy - 8, 20, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#e8c474';
      ctx.fillRect(cx - 5, cy - 16, 10, 8);
      ctx.fillStyle = '#5f8748';
      ctx.fillRect(cx - 7, cy - 1, 14, 9);
    }
  }

  drawCursorTooltip(world, inputState) {
    const ctx = this.ctx;
    const hs = world.hoverHotspot;
    const verb = world.selectedItem
      ? `${hs.useVerb} ${ITEMS[world.selectedItem].name} -> ${hs.label}`
      : `${hs.verb}: ${hs.label}`;

    ctx.font = 'bold 13px Georgia, serif';
    const w = ctx.measureText(verb).width + 18;
    const x = Math.min(CANVAS_WIDTH - w - 10, inputState.mouseX + 14);
    const y = Math.max(54, inputState.mouseY - 26);

    ctx.fillStyle = 'rgba(20, 12, 8, 0.94)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 24, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amberGlow;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillText(verb, x + 9, y + 16);
  }

  drawTitleOverlay(timeSec) {
    const ctx = this.ctx;
    const cardW = 520;
    const cardH = 142;
    const cardX = 480;
    const cardY = 56;
    const centerX = cardX + cardW / 2;

    ctx.fillStyle = 'rgba(18, 11, 8, 0.90)';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amberGlow;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 27px Georgia, serif';
    ctx.fillText('The Last Lantern of Warung Senja', centerX, cardY + 42);

    ctx.fillStyle = PALETTE.creamText;
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Light Nenek\'s brass lantern one final time before dawn.', centerX, cardY + 72);

    const pulse = 0.72 + 0.28 * Math.sin(timeSec * 3);
    ctx.fillStyle = `rgba(255, 198, 92, ${pulse})`;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('Click anywhere to begin', centerX, cardY + 104);

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = '12px Georgia, serif';
    ctx.fillText('Click to walk & interact • Keys 1-4 select items • Esc clear • M mute • R restart', centerX, cardY + 128);
    ctx.textAlign = 'left';
  }

  drawWinOverlay(world) {
    const ctx = this.ctx;
    const cardW = 460;
    const cardH = 158;
    const cardX = 56;
    const cardY = 64;

    ctx.fillStyle = 'rgba(20, 12, 8, 0.90)';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = PALETTE.goldBright;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('Senja Terakhir — Lentera Menyala', cardX + 24, cardY + 40);

    ctx.fillStyle = PALETTE.creamText;
    ctx.font = '15px Georgia, serif';
    const mins = Math.floor(world.elapsedSeconds / 60);
    const secs = Math.floor(world.elapsedSeconds % 60);
    const timeStr = `${mins}m ${String(secs).padStart(2, '0')}s`;
    ctx.fillText(`Time played: ${timeStr}   •   Clicks: ${world.clicks}   •   Items found: ${world.itemsFoundCount}/2`, cardX + 24, cardY + 76);

    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = '14px Georgia, serif';
    ctx.fillText('The warung glows warmly for one last evening.', cardX + 24, cardY + 104);

    ctx.fillStyle = PALETTE.amberGlow;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('Press R or Click to play again', cardX + 24, cardY + 136);
  }

  drawWrappedText(text, x, y, maxWidth, lineHeight) {
    const ctx = this.ctx;
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = word;
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
  }
}
