import * as THREE from "three";
import { GLTFLoader } from "../build/jsm/loaders/GLTFLoader.js";
import { loadingManager } from "../loading/loadingManager.js";

const MODEL_PATH = "./assets/shield/dragon_shield.glb";

export const SHIELD_HEIGHT = 0.5;

export function createShield(camera) {
  const shield = new THREE.Group();
  shield.visible = false;
  camera.add(shield);

  new GLTFLoader(loadingManager).load(
    MODEL_PATH,
    (gltf) => {
      const model = gltf.scene;

      model.traverse((object) => {
        if (!object.isMesh) return;
        object.frustumCulled = false; // preso à câmera
        const material = object.material;

        material.metalness = Math.min(material.metalness, 0.45);
        material.emissiveIntensity = 0.9;
        material.side = THREE.DoubleSide;
        if (material.map) material.map.anisotropy = 8;
        if (material.normalMap) material.normalMap.anisotropy = 8;
        material.needsUpdate = true;
      });

      // Normaliza escala e centro
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      model.scale.setScalar(SHIELD_HEIGHT / size.y);
      box.setFromObject(model);
      model.position.sub(box.getCenter(new THREE.Vector3()));

      // O jogador vê o verso do escudo (como segurar um escudo no Minecraft):
      // o pivô gira 180° em Y, mantendo o modelo centralizado na origem.
      const pivot = new THREE.Group();
      pivot.rotation.y = Math.PI;
      pivot.add(model);

      shield.add(pivot);
      shield.userData.model = model;
      shield.userData.ready = true;
    },
    undefined,
    (error) => console.error("Falha ao carregar o escudo:", error),
  );

  return shield;
}
