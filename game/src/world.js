// Game state, inventory, click-to-walk, puzzle logic, and NPC memory
import { ARRIVAL_DISTANCE, SCENE_FLOOR_BOTTOM, SCENE_FLOOR_TOP, WALK_SPEED } from './config.js';
import { getPakDartoLine, ITEMS, SCENES } from './scenes.js';

export class GameWorld {
  constructor(sound) {
    this.sound = sound;
    this.reset();
  }

  reset() {
    this.mode = 'title'; // 'title' | 'playing' | 'won'
    this.sceneId = 'warung';
    this.player = {
      x: 410,
      y: 468,
      targetX: 410,
      targetY: 468,
      facing: 1,
      walking: false,
      walkPhase: 0,
      stepAccum: 0,
    };
    this.pendingAction = null;

    this.inventory = ['matches', 'letter'];
    this.selectedItem = null;

    this.flags = {
      talkedToDarto: false,
      letterRead: false,
      keyFound: false,
      chestOpened: false,
      lanternOiled: false,
      lanternLit: false,
      catClicks: 0,
    };

    this.speaker = 'Rani';
    this.dialogue = 'One last dusk at Nenek\'s warung. I should light the brass lantern before morning.';

    this.elapsedSeconds = 0;
    this.clicks = 0;
    this.itemsFoundCount = 0;
    this.hoverHotspot = null;
    this.hoverItem = null;
    this.lanternGlowAnim = 0;
  }

  startGame() {
    if (this.mode === 'title') {
      this.mode = 'playing';
      this.sound.unlock();
      this.sound.playPluck(392, 0.4, 0.08);
      this.setDialogue('Rani', 'Nenek\'s warung smells of roasted coffee and clove. Let\'s talk to Pak Darto or check the lantern.');
    }
  }

  setDialogue(speaker, text) {
    this.speaker = speaker;
    this.dialogue = text;
  }

  getActiveScene() {
    return SCENES[this.sceneId];
  }

  getHotspotAt(x, y) {
    const scene = this.getActiveScene();
    for (const hs of scene.hotspots) {
      if (x >= hs.x && x <= hs.x + hs.w && y >= hs.y && y <= hs.y + hs.h) {
        return hs;
      }
    }
    return null;
  }

  selectInventoryIndex(idx) {
    if (this.mode !== 'playing') return;
    if (idx < 0 || idx >= this.inventory.length) {
      this.selectedItem = null;
      return;
    }
    const itemId = this.inventory[idx];
    if (itemId === 'letter') {
      this.flags.letterRead = true;
      this.selectedItem = null;
      this.sound.playPluck(440, 0.3, 0.06);
      this.setDialogue('Surat Nenek', ITEMS.letter.description);
      return;
    }
    if (this.selectedItem === itemId) {
      this.selectedItem = null;
      this.setDialogue('Rani', `Put ${ITEMS[itemId].name} away.`);
    } else {
      this.selectedItem = itemId;
      this.sound.playPluck(523.25, 0.2, 0.06);
      this.setDialogue('Rani', `Holding ${ITEMS[itemId].name}. Click something in the room to use it.`);
    }
  }

  deselectItem() {
    this.selectedItem = null;
  }

  walkToAndAct(targetX, targetY, action) {
    const clampedY = Math.max(SCENE_FLOOR_TOP + 20, Math.min(SCENE_FLOOR_BOTTOM - 16, targetY));
    const clampedX = Math.max(80, Math.min(1200, targetX));
    this.player.targetX = clampedX;
    this.player.targetY = clampedY;
    this.player.walking = true;
    this.pendingAction = action;
    if (Math.abs(clampedX - this.player.x) > 4) {
      this.player.facing = clampedX >= this.player.x ? 1 : -1;
    }
  }

  handleSceneClick(x, y) {
    if (this.mode === 'title') {
      this.startGame();
      return;
    }
    if (this.mode === 'won') {
      this.reset();
      this.startGame();
      return;
    }

    this.sound.unlock();
    this.clicks++;

    const hs = this.getHotspotAt(x, y);
    if (hs) {
      this.walkToAndAct(hs.walkTo.x, hs.walkTo.y, () => this.interactWithHotspot(hs.id));
    } else if (y > SCENE_FLOOR_TOP - 40 && y < 536) {
      this.walkToAndAct(x, y, null);
    }
  }

  interactWithHotspot(id) {
    const used = this.selectedItem;

    if (id === 'pak_darto') {
      this.flags.talkedToDarto = true;
      this.sound.playPluck(329.63, 0.35, 0.07);
      if (used === 'letter') {
        this.flags.letterRead = true;
        this.selectedItem = null;
      }
      this.setDialogue('Pak Darto', getPakDartoLine(this.flags).replace(/^Pak Darto:\s*/, ''));
      return;
    }

    if (id === 'cat') {
      this.flags.catClicks++;
      if (this.flags.catClicks === 1) {
        this.setDialogue('Kembang', '*purrs softly, curled tight on Nenek\'s batik cushion* Zzz...');
      } else {
        this.sound.playMeow();
        this.setDialogue('Kembang', 'Meow! *blinks amber eyes and watches Rani closely*');
      }
      this.selectedItem = null;
      return;
    }

    if (id === 'kettle') {
      this.sound.playKettleWhistle();
      this.setDialogue('Rani', 'The brass kettle still whistles softly over the low charcoal embers.');
      this.selectedItem = null;
      return;
    }

    if (id === 'portrait') {
      if (this.flags.lanternLit) {
        this.setDialogue('Rani', 'In the warm lantern light, Nenek\'s portrait seems to smile back.');
      } else {
        this.setDialogue('Rani', 'Nenek\'s portrait hangs beside the jars. She always lit the brass lantern at dusk.');
      }
      this.selectedItem = null;
      return;
    }

    if (id === 'garden_door') {
      this.sound.playPluck(293.66, 0.25, 0.06);
      this.sceneId = 'garden';
      this.player.x = SCENES.garden.entryPoint.x;
      this.player.y = SCENES.garden.entryPoint.y;
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      this.player.walking = false;
      this.player.facing = -1;
      this.setDialogue('Rani', 'Cool night air and the scent of melati—jasmine blossoms—fill the back garden.');
      return;
    }

    if (id === 'gate_back') {
      this.sound.playPluck(293.66, 0.25, 0.06);
      this.sceneId = 'warung';
      this.player.x = 1015;
      this.player.y = 458;
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      this.player.walking = false;
      this.player.facing = -1;
      this.setDialogue('Rani', 'Back inside the warm timber walls of Warung Senja.');
      return;
    }

    if (id === 'jasmine') {
      if (!this.flags.keyFound) {
        this.flags.keyFound = true;
        this.inventory.push('key');
        this.itemsFoundCount++;
        this.sound.playPluck(587.33, 0.45, 0.09);
        this.setDialogue('Rani', 'Beneath the white jasmine petals, something glints! Found Kunci Kuningan (Brass Key).');
      } else {
        this.setDialogue('Rani', 'The jasmine bush smells sweet in the night breeze.');
      }
      this.selectedItem = null;
      return;
    }

    if (id === 'well') {
      this.sound.playPluck(246.94, 0.35, 0.06);
      this.setDialogue('Rani', 'The old stone well echoes with cool water below, but there is no key in the bucket.');
      this.selectedItem = null;
      return;
    }

    if (id === 'fireflies') {
      this.sound.playPluck(659.25, 0.35, 0.06);
      this.setDialogue('Rani', 'Fireflies drift above the clothesline, waiting for dusk to deepen.');
      this.selectedItem = null;
      return;
    }

    if (id === 'chest') {
      if (this.flags.chestOpened) {
        this.setDialogue('Rani', 'The teak chest is open and empty now—I already took the coconut oil.');
        this.selectedItem = null;
        return;
      }
      if (used === 'key') {
        this.flags.chestOpened = true;
        this.selectedItem = null;
        this.inventory = this.inventory.filter((i) => i !== 'key');
        this.inventory.push('oil');
        this.itemsFoundCount++;
        this.sound.playPluck(523.25, 0.5, 0.09);
        this.setDialogue('Rani', 'Click! The brass key turns cleanly. Inside rests a bottle of Minyak Kelapa (Coconut Oil).');
      } else if (used) {
        this.setDialogue('Rani', `Belum bisa... ${ITEMS[used].name} won't unlock Nenek's teak chest.`);
        this.selectedItem = null;
      } else if (this.inventory.includes('key')) {
        this.setDialogue('Rani', 'The teak chest is locked. Select Kunci Kuningan from the inventory strip to open it.');
      } else {
        this.setDialogue('Rani', 'A sturdy teak chest with a brass keyhole. It\'s locked.');
      }
      return;
    }

    if (id === 'lantern') {
      if (this.flags.lanternLit) {
        this.setDialogue('Rani', 'The brass lantern burns steady and golden, warming the whole warung.');
        this.selectedItem = null;
        return;
      }
      if (used === 'oil') {
        this.flags.lanternOiled = true;
        this.selectedItem = null;
        this.inventory = this.inventory.filter((i) => i !== 'oil');
        this.sound.playPluck(493.88, 0.45, 0.09);
        this.setDialogue('Rani', 'I pour the fragrant coconut oil into the brass reservoir. Now it just needs a match.');
        return;
      }
      if (used === 'matches') {
        if (!this.flags.lanternOiled) {
          this.setDialogue('Rani', 'Belum bisa... the wick is bone dry. It needs coconut oil first.');
          this.selectedItem = null;
          return;
        }
        this.flags.lanternLit = true;
        this.selectedItem = null;
        this.mode = 'won';
        this.sound.playLanternChime();
        this.setDialogue('Rani', 'The wick catches! Warm golden light fills Warung Senja one final time.');
        return;
      }
      if (used) {
        this.setDialogue('Rani', `Belum bisa... ${ITEMS[used].name} doesn't belong in the lantern.`);
        this.selectedItem = null;
        return;
      }
      if (this.flags.lanternOiled) {
        this.setDialogue('Rani', 'The lantern is filled with coconut oil and ready. Select Korek Api to light it!');
      } else {
        this.setDialogue('Rani', 'Nenek\'s old brass lantern sits unlit on the counter. Its oil reservoir is dry.');
      }
    }
  }

  update(dt) {
    if (this.mode === 'playing') {
      this.elapsedSeconds += dt;
    }
    if (this.flags.lanternLit) {
      this.lanternGlowAnim = Math.min(1, this.lanternGlowAnim + dt * 1.4);
    }

    if (this.player.walking) {
      const dx = this.player.targetX - this.player.x;
      const dy = this.player.targetY - this.player.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= ARRIVAL_DISTANCE) {
        this.player.x = this.player.targetX;
        this.player.y = this.player.targetY;
        this.player.walking = false;
        this.player.walkPhase = 0;
        if (this.pendingAction) {
          const fn = this.pendingAction;
          this.pendingAction = null;
          fn();
        }
      } else {
        const step = Math.min(dist, WALK_SPEED * dt);
        this.player.x += (dx / dist) * step;
        this.player.y += (dy / dist) * step;
        this.player.walkPhase += dt * 12;
        this.player.stepAccum += dt;
        if (this.player.stepAccum >= 0.24) {
          this.player.stepAccum = 0;
          this.sound.playStep();
        }
      }
    }
  }
}
