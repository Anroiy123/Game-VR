import * as THREE from 'three';
import { LAYOUT } from './constants.js';

const OBSTACLE_STYLES = {
  peg: {
    color: 0x29313b,
    emissive: 0x101626,
    emissiveIntensity: 0.45,
    height: 0.5
  },
  bumper: {
    color: 0xff3bce,
    emissive: 0x9d075f,
    emissiveIntensity: 1.2,
    height: 0.72
  },
  gate: {
    color: 0x31d8ff,
    emissive: 0x0b5680,
    emissiveIntensity: 0.9,
    height: 0.58
  }
};

export function createObstacleMesh(item) {
  const style = OBSTACLE_STYLES[item.type] ?? OBSTACLE_STYLES.peg;
  const geometry = new THREE.CylinderGeometry(item.radius, item.radius, style.height, 28);
  const material = new THREE.MeshStandardMaterial({
    color: style.color,
    emissive: style.emissive,
    emissiveIntensity: style.emissiveIntensity,
    roughness: 0.4,
    metalness: 0.35
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(item.x, LAYOUT.floorY + style.height * 0.5, item.z);
  mesh.userData = {
    obstacleType: item.type,
    radius: item.radius,
    bounce: item.bounce
  };

  return mesh;
}
