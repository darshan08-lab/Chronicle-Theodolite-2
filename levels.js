/**
 * levels.js
 * All 15 handcrafted illuminated manuscript engineering puzzles (Folio I – Folio XV).
 * Logical world coordinates: 1200 x 720.
 */

export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 720;

export const LEVELS = [
  // =========================================================================
  // LEVEL 1: Introduction to the theodolite
  // =========================================================================
  {
    id: 1,
    folioRoman: 'FOLIO I',
    title: 'The Brass Sight',
    subtitle: 'Introduction to the Theodolite',
    hint: 'Drag the brass scope to align the golden sight line with the East Tower anchor (0°), then tap ACTIVATE SEAL.',
    parTime: 45,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 3,
      brassComponents: 2,
      materials: 3,
      restorationInk: 1
    },
    platforms: [
      { id: 'P1', x: 90, y: 470, w: 300, h: 190, label: 'West Keep' },
      { id: 'P2', x: 780, y: 470, w: 330, h: 190, label: 'East Watchtower' }
    ],
    theodolites: [
      { id: 'T1', label: 'West Theodolite', x: 330, y: 470, initialAngleDeg: -36 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'East Anchor',
        x: 820,
        y: 442,
        deckX2: 820,
        deckY2: 470,
        radius: 26,
        cost: { parchmentEnergy: 1, materials: 1 }
      }
    ],
    obstacles: [],
    conveyors: [],
    cargo: [],
    vaults: [],
    inkZones: [],
    objectives: [
      { type: 'connect_endpoints', endpointIds: ['E1'], label: 'Align & seal the East Watchtower viaduct' }
    ]
  },

  // =========================================================================
  // LEVEL 2: Learn accurate sight alignment
  // =========================================================================
  {
    id: 2,
    folioRoman: 'FOLIO II',
    title: 'True Bearing',
    subtitle: 'Accurate Sight Alignment',
    hint: 'The ruined pillar blocks low trajectories. Sight above the stonework to connect both elevated anchors.',
    parTime: 60,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 2,
      materials: 4,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 80, y: 500, w: 270, h: 160, label: 'West Belfry' },
      { id: 'P2', x: 425, y: 340, w: 150, h: 36, label: 'Upper Arch' },
      { id: 'P3', x: 820, y: 310, w: 290, h: 350, label: 'High Spire' }
    ],
    obstacles: [
      { id: 'OBS1', type: 'rect', x: 565, y: 410, w: 72, h: 250, label: 'Ruined Pillar' }
    ],
    theodolites: [
      { id: 'T1', label: 'Belfry Scope', x: 300, y: 500, initialAngleDeg: 5 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Arch Anchor',
        x: 470,
        y: 312,
        deckX2: 470,
        deckY2: 340,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Spire Anchor',
        x: 865,
        y: 282,
        deckX2: 865,
        deckY2: 310,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 2 }
      }
    ],
    conveyors: [],
    cargo: [],
    vaults: [],
    inkZones: [],
    objectives: [
      { type: 'connect_endpoints', endpointIds: ['E1', 'E2'], label: 'Construct both elevated viaducts' }
    ]
  },

  // =========================================================================
  // LEVEL 3: Construct the first laser viaduct (functional transport)
  // =========================================================================
  {
    id: 3,
    folioRoman: 'FOLIO III',
    title: 'The First Viaduct',
    subtitle: 'Spanning the Chasm',
    hint: 'Construct the straight golden laser viaduct so the Golden Seal can roll across the chasm into the Treasury.',
    parTime: 55,
    startingResources: {
      goldenSeals: 1,
      parchmentEnergy: 3,
      brassComponents: 2,
      materials: 3,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 80, y: 480, w: 330, h: 180, label: 'West Rampart' },
      { id: 'P2', x: 750, y: 480, w: 360, h: 180, label: 'Treasury Keep' }
    ],
    theodolites: [
      { id: 'T1', label: 'Rampart Theodolite', x: 355, y: 480, initialAngleDeg: -42 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Treasury Anchor',
        x: 795,
        y: 452,
        deckX2: 795,
        deckY2: 480,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 2 }
      }
    ],
    obstacles: [],
    conveyors: [],
    cargo: [
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 165, y: 467, critical: true }
    ],
    vaults: [
      { id: 'V1', label: 'Treasury Vault', x: 985, y: 480, acceptTypes: ['goldenSeals'] }
    ],
    inkZones: [],
    objectives: [
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 1, label: 'Transport 1 Golden Seal across the chasm' }
    ]
  },

  // =========================================================================
  // LEVEL 4: Introduce resource limitations
  // =========================================================================
  {
    id: 4,
    folioRoman: 'FOLIO IV',
    title: 'Rationed Parchment',
    subtitle: 'Resource Management',
    hint: 'Avoid the costly upper decoy anchor! First bridge to the Mid Cache to earn Materials, then connect to the East Vault.',
    parTime: 75,
    startingResources: {
      goldenSeals: 1,
      parchmentEnergy: 2,
      brassComponents: 1,
      materials: 1,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 70, y: 500, w: 280, h: 160, label: 'West Gate' },
      { id: 'P2', x: 470, y: 340, w: 200, h: 36, label: 'Supply Balcony' },
      { id: 'P3', x: 840, y: 500, w: 290, h: 160, label: 'East Granary' },
      { id: 'P4', x: 860, y: 270, w: 230, h: 36, label: 'Ornamental Spire' }
    ],
    theodolites: [
      { id: 'T1', label: 'Gate Theodolite', x: 310, y: 500, initialAngleDeg: 18 }
    ],
    endpoints: [
      {
        id: 'E_decoy',
        label: 'Folly Spire (Costly)',
        x: 895,
        y: 242,
        deckX2: 895,
        deckY2: 270,
        radius: 24,
        cost: { parchmentEnergy: 2, materials: 3 }
      },
      {
        id: 'E1',
        label: 'Supply Anchor (+2 Mat, +1 Eng)',
        x: 505,
        y: 312,
        deckX2: 505,
        deckY2: 340,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 1 },
        reward: { materials: 2, parchmentEnergy: 1 }
      },
      {
        id: 'E2',
        label: 'Granary Anchor',
        x: 875,
        y: 472,
        deckX2: 875,
        deckY2: 500,
        radius: 25,
        cost: { parchmentEnergy: 2, materials: 2 }
      }
    ],
    obstacles: [],
    conveyors: [],
    cargo: [
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 145, y: 487, critical: true }
    ],
    vaults: [
      { id: 'V1', label: 'East Vault', x: 1015, y: 500, acceptTypes: ['goldenSeals'] }
    ],
    inkZones: [],
    objectives: [
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 1, label: 'Deliver the Golden Seal with rationed materials' }
    ]
  },

  // =========================================================================
  // LEVEL 5: Introduce mechanical conveyors
  // =========================================================================
  {
    id: 5,
    folioRoman: 'FOLIO V',
    title: 'The Gear-Driven Belt',
    subtitle: 'Mechanical Conveyors',
    hint: 'Connect the Quarry Conveyor to the Center Forge so Materials reach the Vault, then build the Sky Spire viaduct.',
    parTime: 80,
    startingResources: {
      goldenSeals: 1,
      parchmentEnergy: 3,
      brassComponents: 1,
      materials: 1,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 60, y: 485, w: 340, h: 175, label: 'Quarry Deck' },
      { id: 'P2', x: 540, y: 485, w: 220, h: 175, label: 'Center Forge' },
      { id: 'P3', x: 870, y: 310, w: 260, h: 350, label: 'Sky Spire' }
    ],
    theodolites: [
      { id: 'T1', label: 'Quarry Scope', x: 355, y: 485, initialAngleDeg: -25 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Forge Anchor',
        x: 575,
        y: 457,
        deckX2: 575,
        deckY2: 485,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Sky Spire Anchor',
        x: 905,
        y: 282,
        deckX2: 905,
        deckY2: 310,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 2 }
      }
    ],
    obstacles: [],
    conveyors: [
      {
        id: 'C1',
        x1: 95,
        y1: 485,
        x2: 335,
        y2: 485,
        direction: 1,
        speed: 70,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: ['T1']
      }
    ],
    cargo: [
      { id: 'mat_1', type: 'materials', amount: 2, x: 140, y: 472, critical: true, targetVaultId: 'V1' }
    ],
    vaults: [
      { id: 'V1', label: 'Forge Vault', x: 675, y: 485, acceptTypes: ['materials'], rewardToInventory: true }
    ],
    inkZones: [],
    objectives: [
      { type: 'deliver_cargo', cargoType: 'materials', count: 2, label: 'Convey 2 Materials to the Forge Vault' },
      { type: 'connect_endpoints', endpointIds: ['E2'], label: 'Construct the Sky Spire viaduct' }
    ]
  },

  // =========================================================================
  // LEVEL 6: Introduce the third-activation reversal
  // =========================================================================
  {
    id: 6,
    folioRoman: 'FOLIO VI',
    title: 'The Third Turn',
    subtitle: 'Third-Activation Reversal',
    hint: 'The conveyor runs LEFT away from the chasm! Activate the theodolite 3 times (on all three anchors) to reverse the belt.',
    parTime: 85,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 2,
      materials: 4,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 65, y: 490, w: 465, h: 170, label: 'Clockwork Terrace' },
      { id: 'P2', x: 790, y: 490, w: 330, h: 170, label: 'East Treasury' },
      { id: 'P3', x: 800, y: 270, w: 280, h: 36, label: 'Upper Gallery' },
      { id: 'P4', x: 800, y: 375, w: 280, h: 36, label: 'Middle Cloister' }
    ],
    theodolites: [
      { id: 'T1', label: 'Clockwork Scope', x: 495, y: 490, initialAngleDeg: -35 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Upper Anchor',
        x: 835,
        y: 242,
        deckX2: 835,
        deckY2: 270,
        radius: 24,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Middle Anchor',
        x: 835,
        y: 347,
        deckX2: 835,
        deckY2: 375,
        radius: 24,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E3',
        label: 'Main Viaduct Anchor',
        x: 835,
        y: 462,
        deckX2: 835,
        deckY2: 490,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 1 }
      }
    ],
    obstacles: [],
    conveyors: [
      {
        id: 'C1',
        x1: 145,
        y1: 490,
        x2: 475,
        y2: 490,
        direction: -1,
        speed: 74,
        hasLeftBumper: true,
        hasRightBumper: false,
        adjacentTheodoliteIds: ['T1']
      }
    ],
    cargo: [
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 345, y: 477, critical: true, targetVaultId: 'V1' }
    ],
    vaults: [
      { id: 'V1', label: 'Treasury Vault', x: 995, y: 490, acceptTypes: ['goldenSeals'] }
    ],
    inkZones: [],
    objectives: [
      { type: 'activations', count: 3, label: 'Activate theodolite 3 times to reverse conveyor' },
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 1, label: 'Deliver the Golden Seal across the viaduct' }
    ]
  },

  // =========================================================================
  // LEVEL 7: Introduce fading marginalia ink
  // =========================================================================
  {
    id: 7,
    folioRoman: 'FOLIO VII',
    title: 'Ephemeral Script',
    subtitle: 'Fading Marginalia Ink',
    hint: 'Marginalia ink fades over time, disabling linked anchors! Tap any fading ink zone on the parchment to restore it with Restoration Ink.',
    parTime: 85,
    startingResources: {
      goldenSeals: 1,
      parchmentEnergy: 3,
      brassComponents: 2,
      materials: 3,
      restorationInk: 3
    },
    platforms: [
      { id: 'P1', x: 75, y: 490, w: 310, h: 170, label: 'Scriptorium' },
      { id: 'P2', x: 520, y: 295, w: 175, h: 36, label: 'Archivist Perch' },
      { id: 'P3', x: 830, y: 490, w: 290, h: 170, label: 'East Library' }
    ],
    theodolites: [
      { id: 'T1', label: 'Scriptorium Scope', x: 340, y: 490, initialAngleDeg: -12 }
    ],
    inkZones: [
      {
        id: 'INK1',
        label: 'Perch Marginalia',
        x: 490,
        y: 225,
        w: 175,
        h: 115,
        fadeRate: 4.8,
        initialDurability: 80,
        linkedEndpointIds: ['E1']
      },
      {
        id: 'INK2',
        label: 'Library Marginalia',
        x: 795,
        y: 400,
        w: 185,
        h: 115,
        fadeRate: 6.5,
        initialDurability: 48,
        linkedEndpointIds: ['E2']
      }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Perch Anchor',
        x: 555,
        y: 267,
        deckX2: 555,
        deckY2: 295,
        radius: 25,
        inkZoneId: 'INK1',
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Library Anchor',
        x: 870,
        y: 462,
        deckX2: 870,
        deckY2: 490,
        radius: 25,
        inkZoneId: 'INK2',
        cost: { parchmentEnergy: 1, materials: 1 }
      }
    ],
    obstacles: [],
    conveyors: [],
    cargo: [
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 150, y: 477, critical: true }
    ],
    vaults: [
      { id: 'V1', label: 'Library Vault', x: 1005, y: 490, acceptTypes: ['goldenSeals'] }
    ],
    objectives: [
      { type: 'connect_endpoints', endpointIds: ['E1', 'E2'], label: 'Seal both marginalia anchors' },
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 1, label: 'Deliver the Golden Seal to the Library' }
    ]
  },

  // =========================================================================
  // LEVEL 8: Combine conveyors and laser construction
  // =========================================================================
  {
    id: 8,
    folioRoman: 'FOLIO VIII',
    title: 'Counter-Current Viaduct',
    subtitle: 'Conveyors & Reversal Timing',
    hint: 'Both Brass parcels wait on the left bumper. Complete 3 constructions so the belt reverses and sends them across to the East Forge.',
    parTime: 90,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 1,
      materials: 4,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 60, y: 500, w: 380, h: 160, label: 'West Foundry' },
      { id: 'P2', x: 525, y: 350, w: 205, h: 36, label: 'Signal Span' },
      { id: 'P3', x: 825, y: 265, w: 280, h: 36, label: 'Bell Crown' },
      { id: 'P4', x: 825, y: 500, w: 305, h: 160, label: 'East Forge' }
    ],
    theodolites: [
      { id: 'T1', label: 'Foundry Scope', x: 405, y: 500, initialAngleDeg: -18 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Signal Anchor',
        x: 560,
        y: 322,
        deckX2: 560,
        deckY2: 350,
        radius: 24,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Crown Anchor',
        x: 865,
        y: 237,
        deckX2: 865,
        deckY2: 265,
        radius: 24,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E3',
        label: 'Forge Anchor',
        x: 865,
        y: 472,
        deckX2: 865,
        deckY2: 500,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 1 }
      }
    ],
    obstacles: [],
    conveyors: [
      {
        id: 'C1',
        x1: 105,
        y1: 500,
        x2: 388,
        y2: 500,
        direction: -1,
        speed: 72,
        hasLeftBumper: true,
        hasRightBumper: false,
        adjacentTheodoliteIds: ['T1']
      }
    ],
    cargo: [
      { id: 'brass_1', type: 'brassComponents', amount: 1, x: 225, y: 487, critical: true },
      { id: 'brass_2', type: 'brassComponents', amount: 1, x: 300, y: 487, critical: true }
    ],
    vaults: [
      { id: 'V1', label: 'Forge Receiver', x: 1010, y: 500, acceptTypes: ['brassComponents'] }
    ],
    inkZones: [],
    objectives: [
      { type: 'build_viaducts', count: 3, label: 'Construct 3 laser viaducts' },
      { type: 'deliver_cargo', cargoType: 'brassComponents', count: 2, label: 'Deliver 2 Brass Components to East Forge' }
    ]
  },

  // =========================================================================
  // LEVEL 9: Introduce multiple platforms (Central Hub routing)
  // =========================================================================
  {
    id: 9,
    folioRoman: 'FOLIO IX',
    title: 'Archipelago of Stone',
    subtitle: 'Multi-Platform Network',
    hint: 'From the Central Hub, bridge left to receive the Seals from the West Conveyor, and bridge right to the East Sanctuary.',
    parTime: 95,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 2,
      materials: 4,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 55, y: 480, w: 270, h: 180, label: 'West Pier' },
      { id: 'P2', x: 465, y: 480, w: 230, h: 180, label: 'Central Hub' },
      { id: 'P3', x: 750, y: 280, w: 200, h: 36, label: 'North Spire' },
      { id: 'P4', x: 860, y: 480, w: 275, h: 180, label: 'East Sanctuary' }
    ],
    theodolites: [
      { id: 'T1', label: 'Hub Theodolite', x: 580, y: 480, initialAngleDeg: 180 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'West Pier Anchor',
        x: 295,
        y: 452,
        deckX1: 500,
        deckY1: 480,
        deckX2: 295,
        deckY2: 480,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'North Spire Anchor',
        x: 785,
        y: 252,
        deckX1: 580,
        deckY1: 480,
        deckX2: 785,
        deckY2: 280,
        radius: 24,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E3',
        label: 'Sanctuary Anchor',
        x: 895,
        y: 452,
        deckX1: 660,
        deckY1: 480,
        deckX2: 895,
        deckY2: 480,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 1 }
      }
    ],
    obstacles: [],
    conveyors: [
      {
        id: 'C1',
        x1: 90,
        y1: 480,
        x2: 280,
        y2: 480,
        direction: 1,
        speed: 68,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      },
      {
        id: 'C2',
        x1: 505,
        y1: 480,
        x2: 650,
        y2: 480,
        direction: 1,
        speed: 72,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      }
    ],
    cargo: [
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 120, y: 467, critical: true },
      { id: 'seal_2', type: 'goldenSeals', amount: 1, x: 185, y: 467, critical: true }
    ],
    vaults: [
      { id: 'V1', label: 'Sanctuary Vault', x: 1020, y: 480, acceptTypes: ['goldenSeals'] }
    ],
    inkZones: [],
    objectives: [
      { type: 'connect_endpoints', endpointIds: ['E1', 'E2', 'E3'], label: 'Link all three outer platforms' },
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 2, label: 'Transport 2 Golden Seals to the Sanctuary' }
    ]
  },

  // =========================================================================
  // LEVEL 10: Introduce multiple theodolites
  // =========================================================================
  {
    id: 10,
    folioRoman: 'FOLIO X',
    title: 'Twin Theodolites',
    subtitle: 'Dual Instrument Relay',
    hint: 'Tap either Theodolite directly to switch instruments! Build an upper relay over the stone monolith.',
    parTime: 95,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 2,
      materials: 4,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 60, y: 505, w: 270, h: 155, label: 'West Citadel' },
      { id: 'P2', x: 470, y: 360, w: 245, h: 36, label: 'Arch Bridgehead' },
      { id: 'P3', x: 845, y: 505, w: 290, h: 155, label: 'High Altar' }
    ],
    obstacles: [
      { id: 'OBS1', type: 'rect', x: 560, y: 418, w: 62, h: 242, label: 'Monolith' }
    ],
    theodolites: [
      { id: 'T1', label: 'West Theodolite', x: 285, y: 505, initialAngleDeg: -10 },
      { id: 'T2', label: 'Arch Theodolite', x: 680, y: 360, initialAngleDeg: 10 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Arch Anchor',
        x: 500,
        y: 332,
        deckX2: 500,
        deckY2: 360,
        radius: 25,
        allowedTheodoliteIds: ['T1'],
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Altar Anchor',
        x: 880,
        y: 477,
        deckX2: 880,
        deckY2: 505,
        radius: 25,
        allowedTheodoliteIds: ['T2'],
        cost: { parchmentEnergy: 1, materials: 2 }
      }
    ],
    conveyors: [
      {
        id: 'C1',
        x1: 95,
        y1: 505,
        x2: 270,
        y2: 505,
        direction: 1,
        speed: 70,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      },
      {
        id: 'C2',
        x1: 508,
        y1: 360,
        x2: 665,
        y2: 360,
        direction: 1,
        speed: 74,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      }
    ],
    cargo: [
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 130, y: 492, critical: true },
      { id: 'seal_2', type: 'goldenSeals', amount: 1, x: 195, y: 492, critical: true }
    ],
    vaults: [
      { id: 'V1', label: 'Altar Reliquary', x: 1020, y: 505, acceptTypes: ['goldenSeals'] }
    ],
    inkZones: [],
    objectives: [
      { type: 'connect_endpoints', endpointIds: ['E1', 'E2'], label: 'Connect both spans using twin theodolites' },
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 2, label: 'Deliver 2 Golden Seals to the High Altar' }
    ]
  },

  // =========================================================================
  // LEVEL 11: Introduce limited construction materials
  // =========================================================================
  {
    id: 11,
    folioRoman: 'FOLIO XI',
    title: 'Scarcity of Brass',
    subtitle: 'Strict Resource Budgeting',
    hint: 'You lack Brass and Materials for the main viaduct! First link the Upper Quarry so its conveyor delivers supplies down to your West Depot.',
    parTime: 95,
    startingResources: {
      goldenSeals: 1,
      parchmentEnergy: 3,
      brassComponents: 0,
      materials: 1,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 65, y: 505, w: 300, h: 155, label: 'West Depot' },
      { id: 'P2', x: 470, y: 310, w: 280, h: 36, label: 'Upper Quarry' },
      { id: 'P3', x: 840, y: 505, w: 290, h: 155, label: 'East Bastion' }
    ],
    theodolites: [
      { id: 'T1', label: 'Depot Scope', x: 325, y: 505, initialAngleDeg: -10 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Quarry Anchor',
        x: 500,
        y: 282,
        deckX2: 500,
        deckY2: 310,
        radius: 25,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Heavy Bastion Anchor',
        x: 875,
        y: 477,
        deckX2: 875,
        deckY2: 505,
        radius: 25,
        cost: { parchmentEnergy: 2, brassComponents: 2, materials: 2 }
      }
    ],
    obstacles: [],
    conveyors: [
      {
        id: 'C1',
        x1: 510,
        y1: 310,
        x2: 720,
        y2: 310,
        direction: -1,
        speed: 75,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      }
    ],
    cargo: [
      { id: 'brass_1', type: 'brassComponents', amount: 2, x: 610, y: 297, critical: true, targetVaultId: 'V_supply' },
      { id: 'mat_1', type: 'materials', amount: 2, x: 675, y: 297, critical: true, targetVaultId: 'V_supply' },
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 140, y: 492, critical: true, targetVaultId: 'V_east' }
    ],
    vaults: [
      {
        id: 'V_supply',
        label: 'Supply Depot',
        x: 245,
        y: 505,
        acceptTypes: ['brassComponents', 'materials'],
        rewardToInventory: true
      },
      {
        id: 'V_east',
        label: 'Bastion Vault',
        x: 1015,
        y: 505,
        acceptTypes: ['goldenSeals']
      }
    ],
    inkZones: [],
    objectives: [
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 1, vaultId: 'V_east', label: 'Gather Quarry supplies & send Seal East' }
    ]
  },

  // =========================================================================
  // LEVEL 12: Combine fading ink and conveyor reversals
  // =========================================================================
  {
    id: 12,
    folioRoman: 'FOLIO XII',
    title: 'Palimpsest Gears',
    subtitle: 'Fading Ink & Reversals',
    hint: 'Restore fading marginalia ink as needed, and trigger 3 activations so the conveyor reverses and sends both Seals across.',
    parTime: 100,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 2,
      materials: 4,
      restorationInk: 2
    },
    platforms: [
      { id: 'P1', x: 55, y: 500, w: 430, h: 160, label: 'Palimpsest Hall' },
      { id: 'P2', x: 805, y: 255, w: 280, h: 36, label: 'Upper Scriptorium' },
      { id: 'P3', x: 805, y: 370, w: 280, h: 36, label: 'Middle Gallery' },
      { id: 'P4', x: 805, y: 500, w: 325, h: 160, label: 'Cathedral Nave' }
    ],
    theodolites: [
      { id: 'T1', label: 'Hall Theodolite', x: 455, y: 500, initialAngleDeg: -30 }
    ],
    inkZones: [
      {
        id: 'INK1',
        label: 'Nave Marginalia',
        x: 780,
        y: 410,
        w: 185,
        h: 120,
        fadeRate: 6.2,
        initialDurability: 50,
        linkedEndpointIds: ['E3']
      }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Upper Anchor',
        x: 845,
        y: 227,
        deckX2: 845,
        deckY2: 255,
        radius: 24,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Gallery Anchor',
        x: 845,
        y: 342,
        deckX2: 845,
        deckY2: 370,
        radius: 24,
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E3',
        label: 'Nave Anchor',
        x: 845,
        y: 472,
        deckX2: 845,
        deckY2: 500,
        radius: 25,
        inkZoneId: 'INK1',
        cost: { parchmentEnergy: 1, materials: 1 }
      }
    ],
    obstacles: [],
    conveyors: [
      {
        id: 'C1',
        x1: 110,
        y1: 500,
        x2: 438,
        y2: 500,
        direction: -1,
        speed: 74,
        hasLeftBumper: true,
        hasRightBumper: false,
        adjacentTheodoliteIds: ['T1']
      }
    ],
    cargo: [
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 240, y: 487, critical: true },
      { id: 'seal_2', type: 'goldenSeals', amount: 1, x: 325, y: 487, critical: true }
    ],
    vaults: [
      { id: 'V1', label: 'Cathedral Vault', x: 1015, y: 500, acceptTypes: ['goldenSeals'] }
    ],
    objectives: [
      { type: 'activations', count: 3, label: 'Trigger 3 activations to reverse the belt' },
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 2, label: 'Deliver 2 Golden Seals to the Cathedral' }
    ]
  },

  // =========================================================================
  // LEVEL 13: Complete complex resource transportation
  // =========================================================================
  {
    id: 13,
    folioRoman: 'FOLIO XIII',
    title: 'The Grand Logistics',
    subtitle: 'Complex Transportation',
    hint: 'First route Materials left from the Upper Hub to resupply the West Depot, then reverse the Lower Conveyor on your 3rd activation to send the Golden Seals East!',
    parTime: 110,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 2,
      materials: 2,
      restorationInk: 0
    },
    platforms: [
      { id: 'P1', x: 55, y: 510, w: 280, h: 150, label: 'West Depot' },
      { id: 'P2', x: 465, y: 345, w: 250, h: 36, label: 'Upper Hub' },
      { id: 'P3', x: 455, y: 510, w: 280, h: 150, label: 'Lower Causeway' },
      { id: 'P4', x: 850, y: 510, w: 290, h: 150, label: 'East Citadel' }
    ],
    theodolites: [
      { id: 'T1', label: 'West Theodolite', x: 300, y: 510, initialAngleDeg: -22 },
      { id: 'T2', label: 'Causeway Theodolite', x: 700, y: 510, initialAngleDeg: -10 }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Upper Hub Anchor',
        x: 495,
        y: 317,
        deckX2: 495,
        deckY2: 345,
        radius: 25,
        allowedTheodoliteIds: ['T1'],
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Causeway Anchor',
        x: 485,
        y: 482,
        deckX2: 485,
        deckY2: 510,
        radius: 25,
        allowedTheodoliteIds: ['T1'],
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E3',
        label: 'Citadel Anchor',
        x: 885,
        y: 482,
        deckX2: 885,
        deckY2: 510,
        radius: 25,
        allowedTheodoliteIds: ['T2'],
        cost: { parchmentEnergy: 1, materials: 2 }
      }
    ],
    obstacles: [],
    conveyors: [
      {
        id: 'C_upper',
        x1: 505,
        y1: 345,
        x2: 695,
        y2: 345,
        direction: -1,
        speed: 76,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      },
      {
        id: 'C_lower',
        x1: 495,
        y1: 510,
        x2: 682,
        y2: 510,
        direction: -1,
        speed: 74,
        hasLeftBumper: true,
        hasRightBumper: false,
        adjacentTheodoliteIds: ['T1', 'T2']
      }
    ],
    cargo: [
      { id: 'mat_1', type: 'materials', amount: 2, x: 635, y: 332, critical: true, targetVaultId: 'V_west' },
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 550, y: 497, critical: true, targetVaultId: 'V_east' },
      { id: 'seal_2', type: 'goldenSeals', amount: 1, x: 625, y: 497, critical: true, targetVaultId: 'V_east' }
    ],
    vaults: [
      { id: 'V_west', label: 'Depot Receiver', x: 165, y: 510, acceptTypes: ['materials'], rewardToInventory: true },
      { id: 'V_east', label: 'Citadel Treasury', x: 1020, y: 510, acceptTypes: ['goldenSeals'] }
    ],
    inkZones: [],
    objectives: [
      { type: 'deliver_cargo', cargoType: 'materials', count: 2, vaultId: 'V_west', label: 'Receive 2 Materials at West Depot' },
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 2, vaultId: 'V_east', label: 'Deliver 2 Golden Seals to East Citadel' }
    ]
  },

  // =========================================================================
  // LEVEL 14: Complete a timed engineering challenge
  // =========================================================================
  {
    id: 14,
    folioRoman: 'FOLIO XIV',
    title: 'Hourglass of Vellum',
    subtitle: 'Timed Engineering Trial',
    hint: 'Race the hourglass! Restore the fading Spire ink, connect the Mid Span and both East anchors, and send both Seals across.',
    parTime: 75,
    timeLimit: 110,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 2,
      materials: 4,
      restorationInk: 2
    },
    platforms: [
      { id: 'P1', x: 55, y: 495, w: 280, h: 165, label: 'West Belfry' },
      { id: 'P2', x: 470, y: 365, w: 230, h: 36, label: 'Mid Span' },
      { id: 'P3', x: 845, y: 270, w: 265, h: 36, label: 'East Spire' },
      { id: 'P4', x: 845, y: 495, w: 290, h: 165, label: 'East Sanctuary' }
    ],
    obstacles: [
      { id: 'OBS1', type: 'rect', x: 560, y: 430, w: 56, h: 230, label: 'Stone Buttress' }
    ],
    theodolites: [
      { id: 'T1', label: 'West Scope', x: 300, y: 495, initialAngleDeg: -10 },
      { id: 'T2', label: 'Mid Span Scope', x: 670, y: 365, initialAngleDeg: 0 }
    ],
    inkZones: [
      {
        id: 'INK1',
        label: 'Sanctuary Marginalia',
        x: 815,
        y: 405,
        w: 185,
        h: 120,
        fadeRate: 6.5,
        initialDurability: 50,
        linkedEndpointIds: ['E2']
      }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Mid Span Anchor',
        x: 500,
        y: 337,
        deckX2: 500,
        deckY2: 365,
        radius: 25,
        allowedTheodoliteIds: ['T1'],
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Sanctuary Anchor',
        x: 880,
        y: 467,
        deckX2: 880,
        deckY2: 495,
        radius: 25,
        allowedTheodoliteIds: ['T2'],
        inkZoneId: 'INK1',
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E3',
        label: 'Spire Anchor',
        x: 880,
        y: 242,
        deckX2: 880,
        deckY2: 270,
        radius: 25,
        allowedTheodoliteIds: ['T2'],
        cost: { parchmentEnergy: 1, materials: 1 }
      }
    ],
    conveyors: [
      {
        id: 'C1',
        x1: 95,
        y1: 495,
        x2: 282,
        y2: 495,
        direction: 1,
        speed: 82,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      },
      {
        id: 'C2',
        x1: 510,
        y1: 365,
        x2: 655,
        y2: 365,
        direction: 1,
        speed: 82,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      }
    ],
    cargo: [
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 135, y: 482, critical: true },
      { id: 'seal_2', type: 'goldenSeals', amount: 1, x: 205, y: 482, critical: true }
    ],
    vaults: [
      { id: 'V1', label: 'Sanctuary Vault', x: 1020, y: 495, acceptTypes: ['goldenSeals'] }
    ],
    objectives: [
      { type: 'connect_endpoints', endpointIds: ['E1', 'E2', 'E3'], label: 'Complete all 3 viaducts before time runs out' },
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 2, label: 'Deliver 2 Golden Seals to the Sanctuary' }
    ]
  },

  // =========================================================================
  // LEVEL 15: Complete the ultimate manuscript puzzle (Opus Magnum)
  // =========================================================================
  {
    id: 15,
    folioRoman: 'FOLIO XV',
    title: 'Opus Magnum',
    subtitle: 'The Chronicle Viaduct',
    hint: '1) Connect West to Central Crown to collect Materials & Brass. 2) Seal the Belltower Spire. 3) Restore Cathedral ink & seal the Grand Viaduct on Activation 3 to reverse the Crown belt and send the Master Seals across!',
    parTime: 135,
    startingResources: {
      goldenSeals: 2,
      parchmentEnergy: 4,
      brassComponents: 1,
      materials: 2,
      restorationInk: 2
    },
    platforms: [
      { id: 'P1', x: 50, y: 510, w: 285, h: 150, label: 'West Bastion' },
      { id: 'P2', x: 445, y: 375, w: 280, h: 36, label: 'Central Crown' },
      { id: 'P3', x: 865, y: 245, w: 265, h: 36, label: 'Belltower Spire' },
      { id: 'P4', x: 855, y: 510, w: 295, h: 150, label: 'Grand Cathedral' }
    ],
    obstacles: [
      { id: 'OBS1', type: 'rect', x: 550, y: 435, w: 64, h: 225, label: 'Ancient Obelisk' }
    ],
    theodolites: [
      { id: 'T1', label: 'Bastion Theodolite', x: 300, y: 510, initialAngleDeg: -10 },
      { id: 'T2', label: 'Crown Theodolite', x: 695, y: 375, initialAngleDeg: -5 }
    ],
    inkZones: [
      {
        id: 'INK1',
        label: 'Crown Marginalia',
        x: 420,
        y: 285,
        w: 165,
        h: 115,
        fadeRate: 4.0,
        initialDurability: 85,
        linkedEndpointIds: ['E1']
      },
      {
        id: 'INK2',
        label: 'Cathedral Marginalia',
        x: 825,
        y: 415,
        w: 185,
        h: 120,
        fadeRate: 6.0,
        initialDurability: 45,
        linkedEndpointIds: ['E3']
      }
    ],
    endpoints: [
      {
        id: 'E1',
        label: 'Crown Anchor',
        x: 470,
        y: 347,
        deckX2: 470,
        deckY2: 375,
        radius: 25,
        allowedTheodoliteIds: ['T1'],
        inkZoneId: 'INK1',
        cost: { parchmentEnergy: 1, materials: 1 }
      },
      {
        id: 'E2',
        label: 'Belltower Anchor',
        x: 900,
        y: 217,
        deckX2: 900,
        deckY2: 245,
        radius: 25,
        allowedTheodoliteIds: ['T2'],
        cost: { parchmentEnergy: 1, materials: 1, brassComponents: 1 }
      },
      {
        id: 'E3',
        label: 'Grand Cathedral Anchor',
        x: 890,
        y: 482,
        deckX2: 890,
        deckY2: 510,
        radius: 25,
        allowedTheodoliteIds: ['T2'],
        inkZoneId: 'INK2',
        cost: { parchmentEnergy: 1, materials: 2, brassComponents: 1 }
      }
    ],
    conveyors: [
      {
        id: 'C_west',
        x1: 85,
        y1: 510,
        x2: 282,
        y2: 510,
        direction: 1,
        speed: 74,
        hasLeftBumper: true,
        hasRightBumper: true,
        adjacentTheodoliteIds: []
      },
      {
        id: 'C_crown',
        x1: 550,
        y1: 375,
        x2: 682,
        y2: 375,
        direction: -1,
        speed: 76,
        hasLeftBumper: true,
        hasRightBumper: false,
        adjacentTheodoliteIds: ['T1', 'T2']
      }
    ],
    cargo: [
      { id: 'mat_1', type: 'materials', amount: 2, x: 120, y: 497, critical: true, targetVaultId: 'V_crown' },
      { id: 'brass_1', type: 'brassComponents', amount: 1, x: 195, y: 497, critical: true, targetVaultId: 'V_crown' },
      { id: 'seal_1', type: 'goldenSeals', amount: 1, x: 585, y: 362, critical: true, targetVaultId: 'V_cathedral' },
      { id: 'seal_2', type: 'goldenSeals', amount: 1, x: 645, y: 362, critical: true, targetVaultId: 'V_cathedral' }
    ],
    vaults: [
      {
        id: 'V_crown',
        label: 'Crown Armory',
        x: 510,
        y: 375,
        acceptTypes: ['materials', 'brassComponents'],
        rewardToInventory: true
      },
      {
        id: 'V_cathedral',
        label: 'Cathedral High Vault',
        x: 1030,
        y: 510,
        acceptTypes: ['goldenSeals']
      }
    ],
    objectives: [
      { type: 'connect_endpoints', endpointIds: ['E1', 'E2', 'E3'], label: 'Construct all three royal viaducts' },
      { type: 'deliver_cargo', cargoType: 'goldenSeals', count: 2, vaultId: 'V_cathedral', label: 'Deliver both Master Seals to the Cathedral' }
    ]
  }
];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}
