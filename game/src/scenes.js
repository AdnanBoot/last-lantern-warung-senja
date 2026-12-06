// Scene definitions, hotspot bounds, verbs, items, and dialogue lines
export const ITEMS = {
  matches: {
    id: 'matches',
    name: 'Korek Api',
    shortHint: 'Wooden matchbox',
    description: 'Nenek\'s old wooden matchbox. Still plenty of strike-anywhere matches inside.',
  },
  letter: {
    id: 'letter',
    name: 'Surat Nenek',
    shortHint: 'Grandmother\'s letter',
    description: '"Rani, before the walls come down, light the brass lantern at dusk. Keep the coconut oil safe in the teak chest."',
  },
  key: {
    id: 'key',
    name: 'Kunci Kuningan',
    shortHint: 'Brass key',
    description: 'A small tarnished brass key, smelling faintly of jasmine.',
  },
  oil: {
    id: 'oil',
    name: 'Minyak Kelapa',
    shortHint: 'Coconut oil bottle',
    description: 'Clear, fragrant coconut oil pressed by Nenek for her brass lantern.',
  },
};

export const SCENES = {
  warung: {
    id: 'warung',
    title: 'Warung Senja — Interior (Dusk)',
    entryPoint: { x: 410, y: 468 },
    hotspots: [
      {
        id: 'lantern',
        label: 'Brass Lantern',
        verb: 'Lihat',
        useVerb: 'Pakai',
        x: 475,
        y: 235,
        w: 92,
        h: 112,
        walkTo: { x: 520, y: 458 },
      },
      {
        id: 'chest',
        label: 'Teak Chest',
        verb: 'Buka',
        useVerb: 'Buka',
        x: 455,
        y: 358,
        w: 130,
        h: 84,
        walkTo: { x: 520, y: 468 },
      },
      {
        id: 'portrait',
        label: 'Nenek\'s Portrait',
        verb: 'Lihat',
        useVerb: 'Lihat',
        x: 325,
        y: 126,
        w: 108,
        h: 128,
        walkTo: { x: 380, y: 452 },
      },
      {
        id: 'kettle',
        label: 'Steaming Kettle',
        verb: 'Lihat',
        useVerb: 'Pakai',
        x: 138,
        y: 256,
        w: 96,
        h: 88,
        walkTo: { x: 215, y: 454 },
      },
      {
        id: 'cat',
        label: 'Kembang the Cat',
        verb: 'Bicara',
        useVerb: 'Pakai',
        x: 248,
        y: 392,
        w: 100,
        h: 62,
        walkTo: { x: 300, y: 472 },
      },
      {
        id: 'pak_darto',
        label: 'Pak Darto',
        verb: 'Bicara',
        useVerb: 'Pakai',
        x: 755,
        y: 228,
        w: 142,
        h: 210,
        walkTo: { x: 705, y: 465 },
      },
      {
        id: 'garden_door',
        label: 'Back Garden',
        verb: 'Buka',
        useVerb: 'Buka',
        x: 1058,
        y: 144,
        w: 140,
        h: 284,
        walkTo: { x: 1030, y: 456 },
      },
    ],
  },
  garden: {
    id: 'garden',
    title: 'Warung Senja — Back Garden (Night)',
    entryPoint: { x: 960, y: 462 },
    hotspots: [
      {
        id: 'jasmine',
        label: 'Jasmine Bush',
        verb: 'Ambil',
        useVerb: 'Lihat',
        x: 175,
        y: 274,
        w: 192,
        h: 158,
        walkTo: { x: 295, y: 466 },
      },
      {
        id: 'well',
        label: 'Old Stone Well',
        verb: 'Lihat',
        useVerb: 'Pakai',
        x: 525,
        y: 212,
        w: 172,
        h: 214,
        walkTo: { x: 610, y: 466 },
      },
      {
        id: 'fireflies',
        label: 'Fireflies',
        verb: 'Lihat',
        useVerb: 'Lihat',
        x: 815,
        y: 185,
        w: 170,
        h: 155,
        walkTo: { x: 870, y: 462 },
      },
      {
        id: 'gate_back',
        label: 'Warung Door',
        verb: 'Buka',
        useVerb: 'Buka',
        x: 1062,
        y: 172,
        w: 138,
        h: 258,
        walkTo: { x: 1030, y: 458 },
      },
    ],
  },
};

export function getPakDartoLine(flags) {
  if (flags.lanternLit) {
    return 'Pak Darto: "There it is... that warm golden glow. Your grandmother would be smiling tonight, Rani. Selamat jalan, Warung Senja."';
  }
  if (flags.chestOpened) {
    return 'Pak Darto: "You found the coconut oil! Pour it into the brass lantern on the counter, then strike a match."';
  }
  if (flags.keyFound) {
    return 'Pak Darto: "Aha, the brass key from the jasmine bush! Nenek always hid it among the white blossoms. Try it on the teak chest."';
  }
  if (flags.letterRead) {
    return 'Pak Darto: "I see you read Nenek\'s letter. The lantern only lights with coconut oil from that teak chest. Look near the jasmine out back for the key."';
  }
  return 'Pak Darto: "Good evening, Rani. Before tomorrow\'s demolition, light the old brass lantern one last time—it only takes coconut oil from the teak chest."';
}
