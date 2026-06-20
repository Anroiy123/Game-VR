import * as THREE from 'three';
import { LAYOUT } from './constants.js';

const OBSTACLE_STYLES = {
  peg: {
    color: 0x29313b,
    emissive: 0x101626,
    emissiveIntensity: 0.45,
    height: 0.5,
    radialSegments: 28
  },
  bumper: {
    color: 0xff3bce,
    emissive: 0x9d075f,
    emissiveIntensity: 1.2,
    height: 0.72,
    radialSegments: 28
  },
  kicker: {
    color: 0x31d8ff,
    emissive: 0x0b5680,
    emissiveIntensity: 1.1,
    height: 0.32,
    radialSegments: 3
  }
};

export function createObstacleMesh(item) {
  const style = OBSTACLE_STYLES[item.type] ?? OBSTACLE_STYLES.peg;
  const geometry = new THREE.CylinderGeometry(
    item.radius,
    item.radius,
    style.height,
    style.radialSegments
  );
  const material = new THREE.MeshStandardMaterial({
    color: style.color,
    emissive: style.emissive,
    emissiveIntensity: style.emissiveIntensity,
    roughness: 0.4,
    metalness: 0.35
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(item.x, LAYOUT.floorY + style.height * 0.5, item.z);
  mesh.rotation.y = item.angle ?? 0;
  mesh.userData = {
    obstacleType: item.type,
    radius: item.radius,
    bounce: item.bounce
  };
  if (item.type === 'kicker') {
    mesh.userData.kick = item.kick;
    mesh.userData.angle = item.angle ?? 0;
  }

  return mesh;
}
