import * as THREE from "three";
import { createShield } from "../modeling/shield.js";

// Pose do escudo no referencial da câmera (olhando para -Z)
const RAISED = {
  position: new THREE.Vector3(-0.2, -0.15, -0.55),
  rotation: new THREE.Euler(-0.1, -0.35, -0.12),
};
const LOWERED = {
  position: new THREE.Vector3(-0.3, -0.8, -0.45),
  rotation: new THREE.Euler(0.9, -0.5, -0.25),
};

// Quanto leva (s) para completar a troca besta e escudo
const TRANSITION_TIME = 0.28;

const easeInOut = (t) => t * t * (3 - 2 * t);

/**
 * Controla o escudo: enquanto o botão direito estiver pressionado ele sobe
 * ocupando parte da altura da tela e a besta desce; ao soltar, o inverso.
 * `progress` vai de 0 (só a besta) a 1 (só o escudo) e alimenta ambas as poses.
 */
export function setupShieldSystem(camera) {
  const shield = createShield(camera);

  let wantsShield = false;
  let enabled = true; // falso na câmera orbital
  let progress = 0;

  const rotationA = new THREE.Quaternion();
  const rotationB = new THREE.Quaternion();

  function setHeld(held) {
    wantsShield = held;
  }

  function setEnabled(value) {
    enabled = value;
    if (!enabled) {
      wantsShield = false;
      progress = 0;
      shield.visible = false;
    }
  }

  function update(delta) {
    const target = enabled && wantsShield ? 1 : 0;
    const step = delta / TRANSITION_TIME;
    progress = THREE.MathUtils.clamp(
      progress + Math.sign(target - progress) * step,
      0,
      1,
    );
    if (Math.abs(target - progress) < step) progress = target;

    const t = easeInOut(progress);
    shield.visible = enabled && shield.userData.ready && progress > 0;
    if (!shield.visible) return;

    shield.position.lerpVectors(LOWERED.position, RAISED.position, t);
    rotationA.setFromEuler(LOWERED.rotation);
    rotationB.setFromEuler(RAISED.rotation);
    shield.quaternion.slerpQuaternions(rotationA, rotationB, t);
  }

  return {
    setHeld,
    setEnabled,
    update,
    // Escudo "ativo" para efeito de dano: só quando praticamente levantado
    isActive: () => enabled && progress > 0.6,
    // 0 = besta em mãos, 1 = besta totalmente abaixada
    getProgress: () => easeInOut(progress),
  };
}
