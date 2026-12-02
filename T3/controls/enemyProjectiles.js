import * as THREE from "three";
import { getSolidBounds } from "../collisionUtils.js";
import {
  ENEMY_PROJECTILE_TYPES,
  animateEnemyProjectile,
  createEnemyProjectile,
} from "../modeling/enemyProjectile.js";
import { eyeHeight } from "./playerCollision.js";

const MAX_DISTANCE = 60;
const PLAYER_HIT_RADIUS = 0.55;
const SOLID_REFRESH_INTERVAL = 0.1;
const FORWARD = new THREE.Vector3(0, 0, -1);


export function createEnemyProjectileSystem(scene, camera, onPlayerHit) {
  const projectiles = [];
  const segment = new THREE.Line3();
  const closest = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const bodyPoint = new THREE.Vector3();
  const box = new THREE.Box3();
  const size = new THREE.Vector3();

  let solidBounds = [];
  let solidAge = Infinity;

  function spawn(type, origin, direction) {
    const mesh = createEnemyProjectile(type);
    const dir = direction.clone().normalize();
    mesh.position.copy(origin);
    mesh.quaternion.setFromUnitVectors(FORWARD, dir);
    scene.add(mesh);
    projectiles.push({
      mesh,
      direction: dir,
      speed: ENEMY_PROJECTILE_TYPES[type].speed,
      radius: ENEMY_PROJECTILE_TYPES[type].radius,
      travelled: 0,
      time: Math.random() * 10,
    });
  }

  function remove(index) {
    const [projectile] = projectiles.splice(index, 1);
    scene.remove(projectile.mesh);
  }

  function hitsPlayer(radius) {
    // Corpo do jogador: pés, tronco e cabeça
    for (const offset of [-eyeHeight + 0.4, -eyeHeight * 0.5, 0]) {
      bodyPoint.copy(camera.position);
      bodyPoint.y += offset;
      segment.closestPointToPoint(bodyPoint, true, closest);
      const reach = PLAYER_HIT_RADIUS + radius;
      if (closest.distanceToSquared(bodyPoint) <= reach * reach) return true;
    }
    return false;
  }

  function update(delta, collisionObjects) {
    if (projectiles.length === 0) return;

    // A geometria é estática (exceto portas): recalcula só de tempos em tempos
    solidAge += delta;
    if (solidAge > SOLID_REFRESH_INTERVAL) {
      solidBounds = getSolidBounds(collisionObjects);
      solidAge = 0;
    }

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const projectile = projectiles[i];
      const { mesh, direction, radius } = projectile;

      previous.copy(mesh.position);
      const step = projectile.speed * delta;
      mesh.position.addScaledVector(direction, step);
      projectile.travelled += step;
      projectile.time += delta;
      animateEnemyProjectile(mesh, projectile.time);

      segment.set(previous, mesh.position);

      if (hitsPlayer(radius)) {
        onPlayerHit();
        remove(i);
        continue;
      }

      box.setFromCenterAndSize(mesh.position, size.setScalar(radius * 1.2));
      if (
        projectile.travelled >= MAX_DISTANCE ||
        solidBounds.some((bounds) => bounds.intersectsBox(box))
      ) {
        remove(i);
      }
    }
  }

  return { spawn, update };
}
