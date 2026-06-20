import { describe, it, expect } from 'vitest';
import {
  COLORS,
  MIX_RECIPES,
  LEVELS,
  TIERS,
  MODE,
  LAYOUT,
  AIM,
  getLevelRuntimeConfig
} from '../src/constants.js';

describe('COLORS', () => {
  it('has 19 colors total', () => {
    expect(COLORS).toHaveLength(19);
  });

  it('has 3 primary colors', () => {
    const primaries = COLORS.filter((c) => c.tier === TIERS.PRIMARY);
    expect(primaries).toHaveLength(3);
    expect(primaries.map((c) => c.id)).toEqual(['red', 'yellow', 'blue']);
  });

  it('has 3 secondary colors', () => {
    const secondaries = COLORS.filter((c) => c.tier === TIERS.SECONDARY);
    expect(secondaries).toHaveLength(3);
    expect(secondaries.map((c) => c.id)).toEqual(['orange', 'green', 'purple']);
  });

  it('has 6 tertiary colors', () => {
    const tertiaries = COLORS.filter((c) => c.tier === TIERS.TERTIARY);
    expect(tertiaries).toHaveLength(6);
  });

  it('has 1 neutral (white)', () => {
    const neutrals = COLORS.filter((c) => c.tier === TIERS.NEUTRAL);
    expect(neutrals).toHaveLength(1);
    expect(neutrals[0].id).toBe('white');
  });

  it('has 6 tint colors', () => {
    const tints = COLORS.filter((c) => c.tier === TIERS.TINT);
    expect(tints).toHaveLength(6);
  });

  it('each color has id, label, hex, tier', () => {
    COLORS.forEach((color) => {
      expect(color).toHaveProperty('id');
      expect(color).toHaveProperty('label');
      expect(color).toHaveProperty('hex');
      expect(color).toHaveProperty('tier');
      expect(typeof color.hex).toBe('number');
    });
  });

  it('all color ids are unique', () => {
    const ids = COLORS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('MIX_RECIPES', () => {
  it('has 15 recipes', () => {
    expect(MIX_RECIPES.size).toBe(15);
  });

  it('creates secondary colors from primaries', () => {
    expect(MIX_RECIPES.get('red+yellow')).toBe('orange');
    expect(MIX_RECIPES.get('blue+yellow')).toBe('green');
    expect(MIX_RECIPES.get('blue+red')).toBe('purple');
  });

  it('creates tertiary colors from primary+secondary', () => {
    expect(MIX_RECIPES.get('orange+red')).toBe('red-orange');
    expect(MIX_RECIPES.get('orange+yellow')).toBe('yellow-orange');
    expect(MIX_RECIPES.get('green+yellow')).toBe('yellow-green');
    expect(MIX_RECIPES.get('blue+green')).toBe('blue-green');
    expect(MIX_RECIPES.get('blue+purple')).toBe('blue-purple');
    expect(MIX_RECIPES.get('purple+red')).toBe('red-purple');
  });

  it('creates tint colors from color+white', () => {
    expect(MIX_RECIPES.get('red+white')).toBe('red-tint');
    expect(MIX_RECIPES.get('white+yellow')).toBe('yellow-tint');
    expect(MIX_RECIPES.get('blue+white')).toBe('blue-tint');
    expect(MIX_RECIPES.get('orange+white')).toBe('orange-tint');
    expect(MIX_RECIPES.get('green+white')).toBe('green-tint');
    expect(MIX_RECIPES.get('purple+white')).toBe('purple-tint');
  });

  it('all recipe values map to valid color ids', () => {
    const colorIds = new Set(COLORS.map((c) => c.id));
    for (const value of MIX_RECIPES.values()) {
      expect(colorIds.has(value)).toBe(true);
    }
  });
});

describe('LEVELS', () => {
  it('has 3 levels', () => {
    expect(LEVELS).toHaveLength(3);
  });

  it('level 1 is Primary with no mixing', () => {
    const level = LEVELS[0];
    expect(level.id).toBe(1);
    expect(level.tier).toBe(TIERS.PRIMARY);
    expect(level.mixing).toBeUndefined();
  });

  it('level 2 is Secondary with mixing enabled', () => {
    const level = LEVELS[1];
    expect(level.id).toBe(2);
    expect(level.mixing).toBe(true);
    expect(level.targetColorIds).toHaveLength(6);
  });

  it('level 3 has 18 targets', () => {
    const level = LEVELS[2];
    expect(level.targetColorIds).toHaveLength(18);
  });

  it('level 3 targets are at least as large as level 2 targets', () => {
    expect(LEVELS[2].targetRadius).toBeGreaterThanOrEqual(LEVELS[1].targetRadius);
  });

  it('level 3 outer targets fit within the lane width', () => {
    const columns = Math.ceil(LEVELS[2].targetColorIds.length / 3);
    const outerCenterX = ((columns - 1) * 0.5) * LAYOUT.targetDenseSpacingX;
    const outerEdgeX = outerCenterX + LEVELS[2].targetRadius;
    expect(outerEdgeX).toBeLessThanOrEqual(LAYOUT.laneWidth * 0.5);
  });

  it('each level has required fields', () => {
    LEVELS.forEach((level) => {
      expect(level).toHaveProperty('id');
      expect(level).toHaveProperty('label');
      expect(level).toHaveProperty('tier');
      expect(level).toHaveProperty('hardTime');
      expect(level).toHaveProperty('targetRadius');
      expect(level).toHaveProperty('bumperHeight');
      expect(typeof level.hardTime).toBe('number');
    });
  });

  it('keeps base obstacles empty', () => {
    LEVELS.forEach((level) => {
      expect(level.obstacles).toEqual([]);
    });
  });
});

describe('MODE', () => {
  it('has Easy and Hard', () => {
    expect(MODE.EASY).toBe('Easy');
    expect(MODE.HARD).toBe('Hard');
  });
});

describe('LAYOUT', () => {
  it('has all required layout properties', () => {
    expect(LAYOUT).toHaveProperty('floorY');
    expect(LAYOUT).toHaveProperty('ballRadius');
    expect(LAYOUT).toHaveProperty('laneWidth');
    expect(LAYOUT).toHaveProperty('laneLength');
    expect(LAYOUT).toHaveProperty('startLineZ');
    expect(LAYOUT).toHaveProperty('startLineDepth');
    expect(LAYOUT).toHaveProperty('targetDenseSpacingX');
    expect(LAYOUT).toHaveProperty('targetZ');
    expect(LAYOUT).toHaveProperty('mixBoxCenter');
    expect(LAYOUT).toHaveProperty('resultReturnOrigin');
    expect(LAYOUT.mixSlotPositions).toHaveLength(2);
    expect(LAYOUT.resultShelfRowSlots).toEqual([2, 4]);
    expect(LAYOUT.resultShelfRowSlots.reduce((total, slots) => total + slots, 0)).toBe(6);
    expect(LAYOUT.resultShelfSlotSpacingX).toBeCloseTo(0.36, 5);
  });
});

describe('getLevelRuntimeConfig', () => {
  it('returns a fresh easy runtime without hard overlay for every level', () => {
    LEVELS.forEach((level) => {
      const runtime = getLevelRuntimeConfig(level, MODE.EASY);

      expect(runtime).not.toBe(level);
      expect(runtime.hard).toBeUndefined();
      expect(runtime.targetLayout).toBe('fixed');
      expect(runtime.obstacles).toEqual([]);
    });
  });

  it('returns the exact hard level 1 overlay', () => {
    const runtime = getLevelRuntimeConfig(LEVELS[0], MODE.HARD);

    expect(runtime.targetLayout).toBe('fixed');
    expect(runtime.obstacles).toEqual([
      { type: 'peg', x: -0.55, z: -1.2, radius: 0.11, bounce: 0.74 },
      { type: 'peg', x: 0.55, z: -1.2, radius: 0.11, bounce: 0.74 },
      { type: 'peg', x: 0, z: -2.2, radius: 0.13, bounce: 0.76 },
      { type: 'peg', x: -0.72, z: -3.15, radius: 0.11, bounce: 0.74 },
      { type: 'peg', x: 0.72, z: -3.15, radius: 0.11, bounce: 0.74 }
    ]);
  });

  it('returns the exact hard level 2 and 3 overlays', () => {
    const level2 = getLevelRuntimeConfig(LEVELS[1], MODE.HARD);
    const level3 = getLevelRuntimeConfig(LEVELS[2], MODE.HARD);

    expect(level2.targetLayout).toBe('roulette');
    expect(level2.rouletteSpeed).toBeCloseTo(0.38, 5);
    expect(level2.rouletteCenterY).toBeCloseTo(0.95, 5);
    expect(level2.rouletteRadiusX).toBeCloseTo(0.68, 5);
    expect(level2.rouletteRadiusY).toBeCloseTo(0.68, 5);
    expect(level2.obstacles).toEqual([
      { type: 'peg', x: -0.62, z: -1.1, radius: 0.11, bounce: 0.74 },
      { type: 'peg', x: 0.62, z: -1.1, radius: 0.11, bounce: 0.74 },
      { type: 'bumper', x: 0, z: -2.0, radius: 0.16, bounce: 0.9 },
      { type: 'peg', x: -0.75, z: -3.0, radius: 0.12, bounce: 0.76 },
      { type: 'peg', x: 0.75, z: -3.0, radius: 0.12, bounce: 0.76 },
      { type: 'kicker', x: -0.38, z: -4.05, radius: 0.18, angle: Math.PI / 6, bounce: 1.22, kick: 1.8 },
      { type: 'kicker', x: 0.38, z: -4.05, radius: 0.18, angle: -Math.PI / 6, bounce: 1.22, kick: 1.8 },
      { type: 'peg', x: 0, z: -5.1, radius: 0.13, bounce: 0.76 },
      { type: 'bumper', x: 0.58, z: -5.8, radius: 0.16, bounce: 0.9 }
    ]);

    expect(level3.targetLayout).toBe('roulette');
    expect(level3.targetRadius).toBeCloseTo(0.17, 5);
    expect(level3.rouletteSpeed).toBeCloseTo(0.62, 5);
    expect(level3.rouletteCenterY).toBeCloseTo(1.2, 5);
    expect(level3.rouletteRadiusX).toBeCloseTo(1.0, 5);
    expect(level3.rouletteRadiusY).toBeCloseTo(1.0, 5);
    expect(level3.obstacles).toEqual([
      { type: 'peg', x: -0.78, z: -0.95, radius: 0.1, bounce: 0.73 },
      { type: 'peg', x: 0, z: -1.3, radius: 0.14, bounce: 0.77 },
      { type: 'peg', x: 0.78, z: -0.95, radius: 0.1, bounce: 0.73 },
      { type: 'bumper', x: -0.5, z: -2.25, radius: 0.17, bounce: 0.93 },
      { type: 'bumper', x: 0.5, z: -2.25, radius: 0.17, bounce: 0.93 },
      { type: 'peg', x: 0, z: -3.05, radius: 0.12, bounce: 0.76 },
      { type: 'kicker', x: -0.4, z: -3.85, radius: 0.18, angle: Math.PI / 6, bounce: 1.28, kick: 2.2 },
      { type: 'kicker', x: 0.4, z: -3.85, radius: 0.18, angle: -Math.PI / 6, bounce: 1.28, kick: 2.2 },
      { type: 'peg', x: -0.82, z: -4.65, radius: 0.1, bounce: 0.73 },
      { type: 'peg', x: 0.82, z: -4.65, radius: 0.1, bounce: 0.73 },
      { type: 'bumper', x: 0, z: -5.3, radius: 0.18, bounce: 0.94 },
      { type: 'kicker', x: -0.42, z: -6.05, radius: 0.18, angle: 0, bounce: 1.3, kick: 2.4 },
      { type: 'kicker', x: 0.42, z: -6.05, radius: 0.18, angle: Math.PI, bounce: 1.3, kick: 2.4 }
    ]);
  });

  it('keeps runtime obstacles and color id arrays isolated from LEVELS', () => {
    const runtime = getLevelRuntimeConfig(LEVELS[2], MODE.HARD);
    runtime.obstacles[0].x = 999;
    runtime.targetColorIds.push('bogus');
    runtime.sourceColorIds.push('bogus-source');

    const fresh = getLevelRuntimeConfig(LEVELS[2], MODE.HARD);
    const freshEasy = getLevelRuntimeConfig(LEVELS[2], MODE.EASY);

    expect(fresh.obstacles[0].x).toBe(-0.78);
    expect(fresh.targetColorIds).not.toContain('bogus');
    expect(fresh.sourceColorIds).not.toContain('bogus-source');
    expect(LEVELS[2].targetColorIds).not.toContain('bogus');
    expect(LEVELS[2].sourceColorIds).not.toContain('bogus-source');
    expect(freshEasy.sourceColorIds).toEqual(['red', 'yellow', 'blue', 'white']);
    expect(LEVELS[2].obstacles).toEqual([]);
  });

  it('clones scoringColorIds from a synthetic hard runtime config', () => {
    const syntheticLevel = {
      id: 99,
      label: 'Synthetic',
      tier: TIERS.NEUTRAL,
      hardTime: 1,
      targetRadius: 0.2,
      bumperHeight: 0.2,
      targetLayout: 'fixed',
      scoringColorIds: ['cyan', 'magenta'],
      obstacles: [],
      hard: {
        scoringColorIds: ['cyan', 'magenta'],
        obstacles: []
      }
    };

    const runtime = getLevelRuntimeConfig(syntheticLevel, MODE.HARD);
    runtime.scoringColorIds.push('yellow');

    expect(syntheticLevel.scoringColorIds).toEqual(['cyan', 'magenta']);
    expect(runtime.scoringColorIds).toEqual(['cyan', 'magenta', 'yellow']);
    expect(getLevelRuntimeConfig(syntheticLevel, MODE.HARD).scoringColorIds).toEqual([
      'cyan',
      'magenta'
    ]);
  });

  it('keeps every hard obstacle inside the lane and uses valid types', () => {
    const hardLevels = LEVELS.map((level) => getLevelRuntimeConfig(level, MODE.HARD));

    hardLevels.forEach((runtime, index) => {
      runtime.obstacles.forEach((obstacle) => {
        expect(Math.abs(obstacle.x) + obstacle.radius + LAYOUT.ballRadius).toBeLessThanOrEqual(
          LAYOUT.laneWidth / 2
        );
        expect(obstacle.z).toBeLessThan(LAYOUT.releasePoint.z - 0.75);
        expect(obstacle.z).toBeGreaterThan(LAYOUT.targetZ + 0.6);
        expect(obstacle.radius).toBeGreaterThan(0);
        if (obstacle.type === 'kicker') {
          expect(obstacle.bounce).toBeGreaterThan(1);
          expect(obstacle.bounce).toBeLessThanOrEqual(1.35);
          expect(obstacle.kick).toBeGreaterThan(0);
          expect(typeof obstacle.angle).toBe('number');
        } else {
          expect(obstacle.bounce).toBeGreaterThanOrEqual(0.72);
          expect(obstacle.bounce).toBeLessThanOrEqual(0.95);
        }
        expect(['peg', 'bumper', 'kicker']).toContain(obstacle.type);
      });

      const types = new Set(runtime.obstacles.map((obstacle) => obstacle.type));
      if (index === 0) {
        expect(types).toEqual(new Set(['peg']));
      } else {
        expect(types.has('peg')).toBe(true);
        expect(types.has('bumper')).toBe(true);
        expect(types.has('kicker')).toBe(true);
      }
    });

    expect(hardLevels[1].obstacles.filter((obstacle) => obstacle.type === 'kicker')).toHaveLength(2);
    expect(hardLevels[2].obstacles.filter((obstacle) => obstacle.type === 'kicker')).toHaveLength(4);
  });

  it('uses more hard obstacles in higher levels and raises roulette speed', () => {
    const level1 = getLevelRuntimeConfig(LEVELS[0], MODE.HARD);
    const level2 = getLevelRuntimeConfig(LEVELS[1], MODE.HARD);
    const level3 = getLevelRuntimeConfig(LEVELS[2], MODE.HARD);

    expect(level1.obstacles.length).toBeLessThan(level2.obstacles.length);
    expect(level2.obstacles.length).toBeLessThan(level3.obstacles.length);
    expect(level2.rouletteSpeed).toBeGreaterThan(0);
    expect(level3.rouletteSpeed).toBeGreaterThan(level2.rouletteSpeed);
  });
});

describe('AIM constants', () => {
  it('exposes drag-to-shoot tuning values', () => {
    expect(AIM.minDragPx).toBeGreaterThan(0);
    expect(AIM.pixelsForMaxPower).toBeGreaterThan(AIM.minDragPx);
    expect(AIM.minPower).toBeCloseTo(7.8, 5);
    expect(AIM.maxPower).toBeCloseTo(14.4, 5);
    expect(AIM.maxDirDeg).toBe(50);
    expect(AIM.launchAngleDeg).toBeGreaterThan(0);
    expect(AIM.trajectoryPoints).toBeGreaterThanOrEqual(2);
  });
});

describe('LAYOUT ball return rack', () => {
  it('moves the rack clear of the pink foul line', () => {
    expect(LAYOUT.returnOrigin.z).toBeGreaterThan(LAYOUT.startLineZ + 0.3);
  });

  it('exposes rack slot spacing and settle speed', () => {
    expect(LAYOUT.returnSlotSpacingX).toBeCloseTo(0.44, 5);
    expect(LAYOUT.returnSlotSpacingZ).toBeCloseTo(0.38, 5);
    expect(LAYOUT.returnSettleSpeed).toBeGreaterThan(0);
  });

  it('aligns source and mixed ball shelves in parallel across the lane', () => {
    expect(LAYOUT.returnOrigin.z).toBeCloseTo(LAYOUT.resultReturnOrigin.z, 5);
  });
});
