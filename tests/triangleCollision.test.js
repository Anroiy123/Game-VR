import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { getTriangleVertices, resolveTriangleCollision } from '../src/triangleCollision.js';

function makeKicker(angle = 0) {
  const obstacle = new THREE.Object3D();
  obstacle.position.set(0, 0.16, 0);
  obstacle.userData = { radius: 1, angle, obstacleType: 'kicker' };
  return obstacle;
}

describe('triangle collision', () => {
  it('creates three vertices at the configured radius', () => {
    const vertices = getTriangleVertices(makeKicker(Math.PI / 6));
    expect(vertices).toHaveLength(3);
    vertices.forEach((vertex) => {
      expect(Math.hypot(vertex.x, vertex.z)).toBeCloseTo(1, 5);
    });
  });

  it('returns no collision outside the triangle and ball radius', () => {
    const hit = resolveTriangleCollision(new THREE.Vector3(3, 0.16, 0), 0.16, makeKicker());
    expect(hit).toBeNull();
  });

  it('resolves an outside edge overlap away from the triangle', () => {
    const obstacle = makeKicker();
    const ball = new THREE.Vector3(0, 0.16, 1.08);
    const hit = resolveTriangleCollision(ball, 0.16, obstacle);

    expect(hit).not.toBeNull();
    expect(hit.normal.z).toBeGreaterThan(0);
    expect(hit.resolvedPosition.z).toBeGreaterThan(ball.z);
    expect(hit.hitOffset).toBeGreaterThanOrEqual(-1);
    expect(hit.hitOffset).toBeLessThanOrEqual(1);
  });

  it('pushes a ball inside the triangle beyond the nearest edge', () => {
    const obstacle = makeKicker();
    const hit = resolveTriangleCollision(new THREE.Vector3(0, 0.16, 0), 0.16, obstacle);

    expect(hit).not.toBeNull();
    expect(Math.hypot(hit.resolvedPosition.x, hit.resolvedPosition.z)).toBeGreaterThan(0.5);
  });

  it('produces different normals on different triangle edges', () => {
    const obstacle = makeKicker();
    const top = resolveTriangleCollision(new THREE.Vector3(0, 0.16, 1.08), 0.16, obstacle);
    const left = resolveTriangleCollision(new THREE.Vector3(-0.95, 0.16, -0.55), 0.16, obstacle);

    expect(top).not.toBeNull();
    expect(left).not.toBeNull();
    expect(top.normal.distanceTo(left.normal)).toBeGreaterThan(0.5);
  });
});
