import { describe, it, expect } from 'vitest';
import { COLORS, MIX_RECIPES, LEVELS, TIERS, MODE, LAYOUT, AIM } from '../src/constants.js';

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
