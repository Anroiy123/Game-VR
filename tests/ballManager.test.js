import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { LAYOUT } from '../src/constants.js';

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
  });
});
