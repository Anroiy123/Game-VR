import * as THREE from 'three';

export const TIERS = {
  PRIMARY: 'Primary',
  SECONDARY: 'Secondary',
  TERTIARY: 'Tertiary',
  NEUTRAL: 'Neutral',
  TINT: 'Tint'
};

export const COLORS = [
  { id: 'red', label: 'Red', hex: 0xff2b2b, tier: TIERS.PRIMARY },
  { id: 'yellow', label: 'Yellow', hex: 0xffef00, tier: TIERS.PRIMARY },
  { id: 'blue', label: 'Blue', hex: 0x1548ff, tier: TIERS.PRIMARY },
  { id: 'orange', label: 'Orange', hex: 0xff8d00, tier: TIERS.SECONDARY },
  { id: 'green', label: 'Green', hex: 0x10c000, tier: TIERS.SECONDARY },
  { id: 'purple', label: 'Purple', hex: 0x9f27d9, tier: TIERS.SECONDARY },
  { id: 'red-orange', label: 'Red Orange', hex: 0xff5b1f, tier: TIERS.TERTIARY },
  { id: 'yellow-orange', label: 'Yellow Orange', hex: 0xffba00, tier: TIERS.TERTIARY },
  { id: 'yellow-green', label: 'Yellow Green', hex: 0x98e600, tier: TIERS.TERTIARY },
  { id: 'blue-green', label: 'Blue Green', hex: 0x0c9da5, tier: TIERS.TERTIARY },
  { id: 'blue-purple', label: 'Blue Purple', hex: 0x5f2dff, tier: TIERS.TERTIARY },
  { id: 'red-purple', label: 'Red Purple', hex: 0xcb1797, tier: TIERS.TERTIARY },
  { id: 'white', label: 'White', hex: 0xffffff, tier: TIERS.NEUTRAL },
  { id: 'red-tint', label: 'Red Tint', hex: 0xff9f9f, tier: TIERS.TINT },
  { id: 'yellow-tint', label: 'Yellow Tint', hex: 0xfff59a, tier: TIERS.TINT },
  { id: 'blue-tint', label: 'Blue Tint', hex: 0x9eb6ff, tier: TIERS.TINT },
  { id: 'orange-tint', label: 'Orange Tint', hex: 0xffc27d, tier: TIERS.TINT },
  { id: 'green-tint', label: 'Green Tint', hex: 0x9af09a, tier: TIERS.TINT },
  { id: 'purple-tint', label: 'Purple Tint', hex: 0xd6a1f2, tier: TIERS.TINT }
];

export const MIX_RECIPES = new Map([
  ['blue+red', 'purple'],
  ['blue+yellow', 'green'],
  ['red+yellow', 'orange'],
  ['blue+green', 'blue-green'],
  ['blue+purple', 'blue-purple'],
  ['orange+red', 'red-orange'],
  ['green+yellow', 'yellow-green'],
  ['orange+yellow', 'yellow-orange'],
  ['purple+red', 'red-purple'],
  ['blue+white', 'blue-tint'],
  ['green+white', 'green-tint'],
  ['orange+white', 'orange-tint'],
  ['purple+white', 'purple-tint'],
  ['red+white', 'red-tint'],
  ['white+yellow', 'yellow-tint']
]);

export const LEVELS = [
  {
    id: 1,
    label: 'Level 1 - Primary',
    tier: TIERS.PRIMARY,
    hardTime: 35,
    targetRadius: 0.34,
    bumperHeight: 0.36,
    targetLayout: 'fixed',
    obstacles: []
  },
  {
    id: 2,
    label: 'Level 2 - Mix Secondary',
    tier: TIERS.SECONDARY,
    hardTime: 70,
    targetRadius: 0.2,
    bumperHeight: 0.24,
    targetLayout: 'fixed',
    mixing: true,
    sourceTier: TIERS.PRIMARY,
    targetColorIds: ['red', 'yellow', 'blue', 'orange', 'green', 'purple'],
    obstacles: []
  },
  {
    id: 3,
    label: 'Level 3 - Mix Tertiary & Tint',
    tier: TIERS.TINT,
    hardTime: 130,
    targetRadius: 0.2,
    bumperHeight: 0.18,
    targetLayout: 'fixed',
    mixing: true,
    sourceColorIds: ['red', 'yellow', 'blue', 'white'],
    targetColorIds: [
      'red', 'yellow', 'blue', 'orange', 'green', 'purple',
      'red-orange', 'yellow-orange', 'yellow-green',
      'blue-green', 'blue-purple', 'red-purple',
      'red-tint', 'yellow-tint', 'blue-tint',
      'orange-tint', 'green-tint', 'purple-tint'
    ],
    obstacles: []
  }
];

export const MODE = {
  EASY: 'Easy',
  HARD: 'Hard'
};

export const LAYOUT = {
  floorY: 0,
  ballRadius: 0.16,
  mixSpawnLift: 0.38,
  laneWidth: 3.0,
  laneLength: 8.8,
  laneStartZ: 1.0,
  laneEndZ: -7.8,
  startLineZ: 0.68,
  startLineDepth: 0.045,
  releasePoint: new THREE.Vector3(0, 0.2, 0.68),
  returnOrigin: new THREE.Vector3(2.28, 0.33, 1.9),
  resultReturnOrigin: new THREE.Vector3(-2.08, 0.33, 1.9),
  resultShelfRowSlots: [2, 4],
  resultShelfSlotSpacingX: 0.36,
  returnSlotSpacingX: 0.44,
  returnSlotSpacingZ: 0.38,
  returnSettleSpeed: 6.0,
  resultOrigin: new THREE.Vector3(-2.5, 0.35, -0.1),
  mixBoxCenter: new THREE.Vector3(-2.3, 0.22, 0.72),
  mixSlotPositions: [
    new THREE.Vector3(-2.52, 0.43, 0.72),
    new THREE.Vector3(-2.08, 0.43, 0.72)
  ],
  targetZ: -7.25,
  targetY: 0.34,
  targetDenseSpacingX: 0.46,
  targetStackGap: 0.46,
  targetHitPadding: 0.14
};

export const AIM = {
  minDragPx: 25,
  pixelsForMaxPower: 240,
  minPower: 7.8,
  maxPower: 14.4,
  maxDirDeg: 50,
  launchAngleDeg: 7,
  trajectoryPoints: 18,
  trajectoryStep: 0.05
};
