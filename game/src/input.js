// Mouse and keyboard input handling, hover detection, and inventory hit-testing
import { CANVAS_HEIGHT, CANVAS_WIDTH, INVENTORY_BAR_Y } from './config.js';

export function getInventorySlotRects(count) {
  const slotW = 240;
  const slotH = 74;
  const gap = 18;
  const totalW = 4 * slotW + 3 * gap;
  const startX = (CANVAS_WIDTH - totalW) / 2;
  const y = INVENTORY_BAR_Y + 13;
  const rects = [];
  for (let i = 0; i < 4; i++) {
    rects.push({
      index: i,
      x: startX + i * (slotW + gap),
      y,
      w: slotW,
      h: slotH,
      occupied: i < count,
    });
  }
  return rects;
}

export function attachInput(canvas, world) {
  const toCanvasCoords = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  };

  const state = {
    mouseX: 640,
    mouseY: 360,
  };

  canvas.addEventListener('mousemove', (e) => {
    const pos = toCanvasCoords(e.clientX, e.clientY);
    state.mouseX = pos.x;
    state.mouseY = pos.y;

    if (world.mode !== 'playing') {
      world.hoverHotspot = null;
      world.hoverItem = null;
      canvas.style.cursor = 'pointer';
      return;
    }

    if (pos.y >= INVENTORY_BAR_Y) {
      world.hoverHotspot = null;
      const slots = getInventorySlotRects(world.inventory.length);
      const hit = slots.find((s) => s.occupied && pos.x >= s.x && pos.x <= s.x + s.w && pos.y >= s.y && pos.y <= s.y + s.h);
      world.hoverItem = hit ? hit.index : null;
      canvas.style.cursor = hit ? 'pointer' : 'default';
    } else {
      world.hoverItem = null;
      const hs = world.getHotspotAt(pos.x, pos.y);
      world.hoverHotspot = hs;
      canvas.style.cursor = hs ? 'pointer' : 'default';
    }
  });

  canvas.addEventListener('click', (e) => {
    const pos = toCanvasCoords(e.clientX, e.clientY);

    if (world.mode === 'title') {
      world.startGame();
      return;
    }
    if (world.mode === 'won') {
      world.reset();
      world.startGame();
      return;
    }

    if (pos.y >= INVENTORY_BAR_Y) {
      const slots = getInventorySlotRects(world.inventory.length);
      const hit = slots.find((s) => s.occupied && pos.x >= s.x && pos.x <= s.x + s.w && pos.y >= s.y && pos.y <= s.y + s.h);
      if (hit) {
        world.sound.unlock();
        world.selectInventoryIndex(hit.index);
      }
      return;
    }

    world.handleSceneClick(pos.x, pos.y);
  });

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === '1' || key === '2' || key === '3' || key === '4') {
      world.sound.unlock();
      world.selectInventoryIndex(Number(key) - 1);
    } else if (key === 'escape') {
      world.deselectItem();
    } else if (key === 'm') {
      world.sound.unlock();
      const muted = world.sound.toggleMute();
      if (world.mode === 'playing') {
        world.setDialogue('System', muted ? 'Audio muted.' : 'Audio unmuted.');
      }
    } else if (key === 'r') {
      world.reset();
      world.startGame();
    } else if ((key === 'enter' || key === ' ') && world.mode === 'title') {
      world.startGame();
    }
  });

  return state;
}
