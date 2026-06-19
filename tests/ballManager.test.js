import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { LAYOUT } from '../src/constants.js';
import { BallManager } from '../src/BallManager.js';

// Test pure ball position logic (same as BallManager.getBallSpawnPosition)
function getBallSpawnPosition(index, source = false, sourceCount = 3) {
  if (source) {
    const columns = sourceCount <= 3 ? sourceCount : 2;
    const row = Math.floor(index / columns);
    const col = index % columns;
    const x = (col - (columns - 1) * 0.5) * 0.44;
    const z = -row * 0.38;
    return LAYOUT.returnOrigin.clone().add(new THREE.Vector3(x, row * 0.03, z));
  }

  const row = Math.floor(index / 3);
  const col = index % 3;
  return LAYOUT.resultOrigin.clone().add(
    new THREE.Vector3(col * 0.34, row * LAYOUT.mixSpawnLift, -col * 0.28 - row * 0.12)
  );
}

describe('getBallSpawnPosition', () => {
  describe('source balls', () => {
    it('returns positions near returnOrigin for source balls', () => {
      const pos = getBallSpawnPosition(0, true, 3);
      expect(pos.x).toBeCloseTo(LAYOUT.returnOrigin.x - 0.44, 2);
      expect(pos.z).toBeCloseTo(LAYOUT.returnOrigin.z, 2);
    });

    it('lays out 3 source balls in a row', () => {
      const pos0 = getBallSpawnPosition(0, true, 3);
      const pos1 = getBallSpawnPosition(1, true, 3);
      const pos2 = getBallSpawnPosition(2, true, 3);

      expect(pos0.x).toBeLessThan(pos1.x);
      expect(pos1.x).toBeLessThan(pos2.x);
    });

    it('keeps source balls clear of the lane boundary', () => {
      const pos0 = getBallSpawnPosition(0, true, 3);
      const laneEdge = LAYOUT.laneWidth * 0.5;
      expect(pos0.x - LAYOUT.ballRadius).toBeGreaterThan(laneEdge + 0.15);
    });

    it('handles 4 source balls with 2-column layout', () => {
      const positions = [];
      for (let i = 0; i < 4; i++) {
        positions.push(getBallSpawnPosition(i, true, 4));
      }
      // Row 0: indices 0,1 | Row 1: indices 2,3
      expect(positions[0].z).toBeCloseTo(positions[1].z, 2);
      expect(positions[2].z).toBeLessThan(positions[0].z);
    });
  });

  describe('result balls', () => {
    it('returns positions near resultOrigin for result balls', () => {
      const pos = getBallSpawnPosition(0, false);
      expect(pos.x).toBeCloseTo(LAYOUT.resultOrigin.x, 2);
    });

    it('lays out result balls in a grid', () => {
      const pos0 = getBallSpawnPosition(0, false);
      const pos1 = getBallSpawnPosition(1, false);
      const pos2 = getBallSpawnPosition(2, false);

      expect(pos1.x).toBeGreaterThan(pos0.x);
      expect(pos2.x).toBeGreaterThan(pos1.x);
    });

    it('wraps to next row after 3 columns', () => {
      const pos3 = getBallSpawnPosition(3, false);
      const pos0 = getBallSpawnPosition(0, false);

      // Row 1 should have higher Y than row 0
      expect(pos3.y).toBeGreaterThan(pos0.y);
    });

    it('keeps result balls clear of the lane boundary', () => {
      const pos2 = getBallSpawnPosition(2, false);
      const laneEdge = -LAYOUT.laneWidth * 0.5;
      expect(pos2.x + LAYOUT.ballRadius).toBeLessThan(laneEdge - 0.1);
    });
  });
});

describe('BallManager visuals', () => {
  it('keeps the selected ball emissive color unchanged', () => {
    const scene = new THREE.Scene();
    const manager = new BallManager(scene, {});
    const ball = manager.createReturnBall({ id: 'red', label: 'Red', hex: 0xff2b2b, tier: 'Primary' }, 0, {
      source: true,
      sourceCount: 3
    });
    const before = ball.material.emissive.clone();

    manager.setSelectedBall(ball);

    expect(ball.material.emissive.equals(before)).toBe(true);
    manager.dispose();
  });

  it('shows a hover ring for ready balls and hides it for the selected ball', () => {
    const scene = new THREE.Scene();
    const manager = new BallManager(scene, {});
    const ball = manager.createReturnBall({ id: 'blue', label: 'Blue', hex: 0x1548ff, tier: 'Primary' }, 0, {
      source: true,
      sourceCount: 3
    });

    manager.setHoveredBall(ball);
    expect(manager.hoverRing.visible).toBe(true);
    expect(manager.hoverRing.position.x).toBeCloseTo(ball.position.x, 5);

    manager.setSelectedBall(ball);
    expect(manager.hoverRing.visible).toBe(false);
    manager.dispose();
  });
});

describe('computeRackRestX', () => {
  const spacing = LAYOUT.returnSlotSpacingX;

  it('centers a single ball at offset 0', () => {
    expect(BallManager.computeRackRestX(0, 1)).toBeCloseTo(0, 5);
  });

  it('lays three balls symmetric around center', () => {
    expect(BallManager.computeRackRestX(0, 3)).toBeCloseTo(-spacing, 5);
    expect(BallManager.computeRackRestX(1, 3)).toBeCloseTo(0, 5);
    expect(BallManager.computeRackRestX(2, 3)).toBeCloseTo(spacing, 5);
  });

  it('lays two balls half a spacing apart from center', () => {
    expect(BallManager.computeRackRestX(0, 2)).toBeCloseTo(-spacing / 2, 5);
    expect(BallManager.computeRackRestX(1, 2)).toBeCloseTo(spacing / 2, 5);
  });

  it('keeps adjacent slots exactly one spacing apart', () => {
    const a = BallManager.computeRackRestX(1, 4);
    const b = BallManager.computeRackRestX(2, 4);
    expect(b - a).toBeCloseTo(spacing, 5);
  });
});

describe('updateReturnSettle', () => {
  function makeManager() {
    const scene = new THREE.Scene();
    const manager = new BallManager(scene, {});
    const reds = [
      { id: 'red', label: 'Red', hex: 0xff2b2b, tier: 'Primary' },
      { id: 'yellow', label: 'Yellow', hex: 0xffef00, tier: 'Primary' },
      { id: 'blue', label: 'Blue', hex: 0x1548ff, tier: 'Primary' }
    ];
    reds.forEach((c, i) => manager.createReturnBall(c, i, { source: true, sourceCount: 3 }));
    return manager;
  }

  it('pulls remaining ready balls toward centered rest positions', () => {
    const manager = makeManager();
    manager.balls[1].userData.state = 'held';
    for (let i = 0; i < 200; i++) manager.updateReturnSettle(0.033);
    const ready = manager.balls.filter((b) => b.userData.state === 'ready');
    const xs = ready.map((b) => b.position.x).sort((a, b) => a - b);
    expect(xs[0]).toBeCloseTo(LAYOUT.returnOrigin.x - LAYOUT.returnSlotSpacingX / 2, 2);
    expect(xs[1]).toBeCloseTo(LAYOUT.returnOrigin.x + LAYOUT.returnSlotSpacingX / 2, 2);
    manager.dispose();
  });

  it('does not move balls that are not ready', () => {
    const manager = makeManager();
    manager.balls[0].userData.state = 'rolling';
    const before = manager.balls[0].position.clone();
    for (let i = 0; i < 50; i++) manager.updateReturnSettle(0.033);
    expect(manager.balls[0].position.equals(before)).toBe(true);
    manager.dispose();
  });
});
