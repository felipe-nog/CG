import * as THREE from "three";
import { loadingManager } from "../loading/loadingManager.js";

const SOUND_PATH = "./assets/sounds/";

const SOUNDS = {
  music: { file: "main_music.mp3", volume: 0.35 },
  crossbowShoot: { file: "crossbow_shoot.ogg", volume: 0.7 },
  playerHit: { file: "player_taking_damage.ogg", volume: 0.9 },
  shieldBlock: { file: "block_damage.ogg", volume: 0.9 },
  playerDeath: { file: "death_player.ogg", volume: 1 },
  collectKey: { file: "collect_key.ogg", volume: 0.8 },
  placeKey: { file: "placing_key_on_padestal.ogg", volume: 0.9 },
  door: {
    file: "door_opening.mp3",
    volume: 0.6,
  },
  beholderShoot: { file: "beholder_shoot.ogg", volume: 0.8 },
  beholderHit: { file: "beholder_taking_damage.ogg", volume: 0.8 },
  beholderDeath: { file: "beholder_death.ogg", volume: 0.9 },
  ghostShoot: { file: "ghost_shoot.ogg", volume: 0.9 },
  ghostHit: { file: "ghost_taking_damage.ogg", volume: 0.9 },
  ghostDeath: { file: "ghost_death.ogg", volume: 0.9 },
};

const HEARING_RANGE = 80; // sons posicionais somem além desta distância

const context = THREE.AudioContext.getContext();
const masterGain = context.createGain();
masterGain.connect(context.destination);

const musicGain = context.createGain();
musicGain.gain.value = SOUNDS.music.volume;
musicGain.connect(masterGain);

const buffers = {};
const loader = new THREE.AudioLoader(loadingManager);
Object.entries(SOUNDS).forEach(([name, { file }]) => {
  loader.load(SOUND_PATH + encodeURI(file), (buffer) => (buffers[name] = buffer));
});

let listener = null; // câmera, para atenuar sons por distância
const listenerPosition = new THREE.Vector3();

let musicSource = null;
let musicOn = true;
let musicStarted = false;

export function setAudioListener(camera) {
  listener = camera;
}

/**
 * Toca um efeito. Com `position` (THREE.Vector3) o volume cai com a distância
 */
export function playSound(name, position) {
  const buffer = buffers[name];
  if (!buffer) return;
  if (context.state === "suspended") context.resume();

  let volume = SOUNDS[name].volume;
  if (position && listener) {
    listener.getWorldPosition(listenerPosition);
    const falloff = 1 - listenerPosition.distanceTo(position) / HEARING_RANGE;
    if (falloff <= 0) return;
    volume *= falloff * falloff;
  }

  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain).connect(masterGain);
  source.start();
}

function startMusic() {
  if (musicSource || !buffers.music) return;
  musicSource = context.createBufferSource();
  musicSource.buffer = buffers.music;
  musicSource.loop = true;
  musicSource.connect(musicGain);
  musicSource.start();
}

/** Chamado após o clique em START (liberação de áudio pelo navegador). */
export function startAudio() {
  if (context.state === "suspended") context.resume();
  musicStarted = true;
  startMusic();
}

window.addEventListener("keydown", (event) => {
  if (event.code !== "KeyQ" || event.repeat || !musicStarted) return;
  musicOn = !musicOn;
  musicGain.gain.value = musicOn ? SOUNDS.music.volume : 0;
});
