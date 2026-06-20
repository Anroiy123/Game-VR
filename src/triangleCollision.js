import * as THREE from 'three';

function closestPointOnSegment(point, start, end) {
  const edgeX = end.x - start.x;
  const edgeZ = end.z - start.z;
  const lengthSq = edgeX * edgeX + edgeZ * edgeZ;
  const t = THREE.MathUtils.clamp(
    ((point.x - start.x) * edgeX + (point.z - start.z) * edgeZ) / lengthSq,
    0,
    1
  );

  return {
    point: new THREE.Vector3(start.x + edgeX * t, point.y, start.z + edgeZ * t),
    t,
    tangent: new THREE.Vector3(edgeX, 0, edgeZ).normalize()
  };
}

function signedArea(point, a, b) {
  return (point.x - b.x) * (a.z - b.z) - (a.x - b.x) * (point.z - b.z);
}

function isInsideTriangle(point, vertices) {
  const d1 = signedArea(point, vertices[0], vertices[1]);
  const d2 = signedArea(point, vertices[1], vertices[2]);
  const d3 = signedArea(point, vertices[2], vertices[0]);
  const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNegative && hasPositive);
}

export function getTriangleVertices(obstacle) {
  const radius = obstacle.userData.radius;
  const angle = obstacle.userData.angle ?? obstacle.rotation.y ?? 0;

  return Array.from({ length: 3 }, (_, index) => {
    const vertexAngle = angle + index * (Math.PI * 2 / 3);
    return new THREE.Vector3(
      obstacle.position.x + Math.sin(vertexAngle) * radius,
      obstacle.position.y,
      obstacle.position.z + Math.cos(vertexAngle) * radius
    );
  });
}

export function resolveTriangleCollision(ballPosition, ballRadius, obstacle) {
  const vertices = getTriangleVertices(obstacle);
  const inside = isInsideTriangle(ballPosition, vertices);
  let nearest = null;

  for (let index = 0; index < vertices.length; index += 1) {
    const candidate = closestPointOnSegment(
      ballPosition,
      vertices[index],
      vertices[(index + 1) % vertices.length]
    );
    const distanceSq = candidate.point.distanceToSquared(ballPosition);
    if (!nearest || distanceSq < nearest.distanceSq) {
      nearest = { ...candidate, distanceSq };
    }
  }

  const distance = Math.sqrt(nearest.distanceSq);
  if (!inside && distance > ballRadius) return null;

  const normal = inside
    ? nearest.point.clone().sub(ballPosition)
    : ballPosition.clone().sub(nearest.point);
  normal.y = 0;

  if (normal.lengthSq() < 0.000001) {
    normal.set(-nearest.tangent.z, 0, nearest.tangent.x);
  } else {
    normal.normalize();
  }

  return {
    normal,
    tangent: nearest.tangent,
    hitOffset: (nearest.t - 0.5) * 2,
    resolvedPosition: nearest.point.clone().addScaledVector(normal, ballRadius)
  };
}
