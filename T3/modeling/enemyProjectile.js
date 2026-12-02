import * as THREE from "three";

export const ENEMY_PROJECTILE_TYPES = {
  beholder: {
    speed: 14,
    radius: 0.2,
    core: 0xff4a1a,
    glow: 0xff8a2a,
    stretch: 1.0,
    tail: 1.4,
  },
  ghost: {
    speed: 10,
    radius: 0.22,
    core: 0xb98cff,
    glow: 0x7a4dff,
    stretch: 1.5,
    tail: 0.9,
  },
};

const coreGeometry = new THREE.SphereGeometry(1, 16, 12);
const tailGeometry = new THREE.ConeGeometry(1, 1, 12, 1, true);
tailGeometry.rotateX(-Math.PI / 2); // ponta da cauda no -Z
tailGeometry.translate(0, 0, 0.5);

export function createEnemyProjectile(type) {
  const config = ENEMY_PROJECTILE_TYPES[type];
  const group = new THREE.Group();

  const core = new THREE.Mesh(
    coreGeometry,
    new THREE.MeshLambertMaterial({
      color: 0x000000,
      emissive: config.core,
      emissiveIntensity: 1.6,
    }),
  );
  core.scale.set(config.radius, config.radius, config.radius * config.stretch);

  const additive = (color, opacity) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

  const halo = new THREE.Mesh(coreGeometry, additive(config.glow, 0.35));
  halo.scale.set(config.radius * 1.9, config.radius * 1.9, config.radius * 1.9 * config.stretch);

  // Rastro: cone aditivo que afina para trás
  const tail = new THREE.Mesh(tailGeometry, additive(config.glow, 0.3));
  tail.scale.set(config.radius * 1.3, config.radius * 1.3, config.tail);
  tail.position.z = config.radius * config.stretch * 0.6;

  group.add(tail, halo, core);
  group.userData = { isProjectile: true, config, core, halo, tail };
  return group;
}

/** Animação leve em voo: pulso do halo e ondulação do ectoplasma. */
export function animateEnemyProjectile(group, time) {
  const { config, core, halo } = group.userData;
  const pulse = 1 + Math.sin(time * 18) * 0.12;
  halo.scale.setScalar(config.radius * 1.9 * pulse);
  halo.scale.z *= config.stretch;
  if (config === ENEMY_PROJECTILE_TYPES.ghost) {
    core.scale.x = config.radius * (1 + Math.sin(time * 14) * 0.15);
    core.scale.y = config.radius * (1 - Math.sin(time * 14) * 0.15);
  }
}
