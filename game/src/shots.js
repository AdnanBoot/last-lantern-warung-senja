// Deterministic ?shot=start|play|puzzle|end staging and ?demo=1 autopilot
export function applyShotOrDemoMode(world) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const demo = params.get('demo');

  if (shot === 'start') {
    world.reset();
    world.mode = 'title';
    world.setDialogue('Rani', 'One last dusk at Nenek\'s warung. I should light the brass lantern before morning.');
    return { shot, demo: false };
  }

  if (shot === 'play') {
    world.reset();
    world.mode = 'playing';
    world.flags.talkedToDarto = true;
    world.player.x = 640;
    world.player.y = 466;
    world.player.targetX = 520;
    world.player.targetY = 466;
    world.player.walking = true;
    world.player.facing = -1;
    world.setDialogue(
      'Pak Darto',
      '"Before tomorrow\'s demolition, light the old brass lantern one last time—it only takes coconut oil from the teak chest."'
    );
    return { shot, demo: false };
  }

  if (shot === 'puzzle') {
    world.reset();
    world.mode = 'playing';
    world.flags.talkedToDarto = true;
    world.flags.letterRead = true;
    world.flags.keyFound = true;
    world.flags.chestOpened = true;
    world.flags.lanternOiled = true;
    world.itemsFoundCount = 2;
    world.inventory = ['matches', 'letter'];
    world.selectedItem = 'matches';
    world.player.x = 520;
    world.player.y = 458;
    world.player.facing = 1;
    world.setDialogue(
      'Rani',
      'I poured the fragrant coconut oil into the brass reservoir. Now strike Korek Api to light the lantern!'
    );
    return { shot, demo: false };
  }

  if (shot === 'end') {
    world.reset();
    world.mode = 'won';
    world.flags.talkedToDarto = true;
    world.flags.letterRead = true;
    world.flags.keyFound = true;
    world.flags.chestOpened = true;
    world.flags.lanternOiled = true;
    world.flags.lanternLit = true;
    world.lanternGlowAnim = 1;
    world.elapsedSeconds = 42;
    world.clicks = 9;
    world.itemsFoundCount = 2;
    world.inventory = ['matches', 'letter'];
    world.player.x = 580;
    world.player.y = 464;
    world.player.facing = -1;
    world.setDialogue(
      'Pak Darto',
      '"There it is... that warm golden glow. Your grandmother would be smiling tonight, Rani. Selamat jalan, Warung Senja."'
    );
    return { shot, demo: false };
  }

  if (demo === '1') {
    return { shot: null, demo: true };
  }

  return { shot: null, demo: false };
}

export function createDemoRunner(world) {
  const steps = [
    () => world.startGame(),
    () => world.handleSceneClick(810, 320), // Talk to Pak Darto
    () => world.selectInventoryIndex(1),  // Read Surat Nenek
    () => world.handleSceneClick(1110, 280), // Go to garden
    () => world.handleSceneClick(260, 340), // Find brass key in jasmine bush
    () => world.handleSceneClick(1120, 280), // Return inside warung
    () => {
      world.selectInventoryIndex(2); // Select Kunci Kuningan
      world.handleSceneClick(510, 395); // Unlock teak chest
    },
    () => {
      world.selectInventoryIndex(2); // Select Minyak Kelapa
      world.handleSceneClick(520, 285); // Oil the brass lantern
    },
    () => {
      world.selectInventoryIndex(0); // Select Korek Api
      world.handleSceneClick(520, 285); // Light the lantern -> win!
    },
  ];

  let stepIndex = 0;
  let waitTimer = 0.35;

  return {
    update(dt) {
      if (world.mode === 'won' || stepIndex >= steps.length) return;
      if (world.player.walking) return;
      waitTimer -= dt;
      if (waitTimer <= 0) {
        steps[stepIndex]();
        stepIndex++;
        waitTimer = 0.45;
      }
    },
  };
}
