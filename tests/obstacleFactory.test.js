import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { LAYOUT } from '../src/constants.js';
import { createObstacleMesh } from '../src/ObstacleFactory.js';

describe('createObstacleMesh', () => {
  it('creates a peg mesh with matching placement and metadata', () => {
    const item = { type: 'peg', x: -0.4, z: -2.2, radius: 0.12, bounce: 0.75 };

    const mesh = createObstacleMesh(item);

    expect(mesh).toBeInstanceOf(THREE.Mesh);
    expect(mesh.position.x).toBeCloseTo(item.x, 5);
    expect(mesh.position.z).toBeCloseTo(item.z, 5);
    expect(mesh.position.y).toBeCloseTo(LAYOUT.floorY + 0.25, 5);
    expect(mesh.userData).toEqual({
      obstacleType: 'peg',
      radius: 0.12,
      bounce: 0.75
    });
    expect(mesh.geometry).toBeInstanceOf(THREE.CylinderGeometry);
    expect(mesh.geometry.parameters.radiusTop).toBeCloseTo(0.12, 5);
  });

  it('makes bumpers taller and more emissive than pegs', () => {
    const peg = createObstacleMesh({ type: 'peg', x: 0, z: 0, radius: 0.12, bounce: 0.75 });
    const bumper = createObstacleMesh({ type: 'bumper', x: 0, z: 0, radius: 0.12, bounce: 0.75 });

    expect(bumper.geometry.parameters.height).toBeGreaterThan(peg.geometry.parameters.height);
    expect(bumper.material.emissiveIntensity).toBeGreaterThan(peg.material.emissiveIntensity);
    expect(bumper.userData.obstacleType).toBe('bumper');
  });

  it('gives gates a distinct material color from pegs', () => {
    const peg = createObstacleMesh({ type: 'peg', x: 0, z: 0, radius: 0.12, bounce: 0.75 });
    const gate = createObstacleMesh({ type: 'gate', x: 0, z: 0, radius: 0.12, bounce: 0.75 });

    expect(gate.material.color.getHex()).not.toBe(peg.material.color.getHex());
    expect(gate.userData.obstacleType).toBe('gate');
  });
});
