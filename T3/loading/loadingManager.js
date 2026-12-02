import * as THREE from "three";

/**
 * LoadingManager único do jogo. Todos os loaders (OBJ, MTL, GLTF, texturas,
 * áudio) recebem este manager; assim a barra de progresso da tela de
 * carregamento reflete os assets que de fato estão sendo baixados.
 */

const screen = document.getElementById("loading-screen");
const bar = document.getElementById("loading-bar-fill");
const percentLabel = document.getElementById("loading-percent");
const fileLabel = document.getElementById("loading-file");
const startButton = document.getElementById("start-btn");
const loader = document.getElementById("loader");

let finished = false;
let startResolve;
const startPromise = new Promise((resolve) => (startResolve = resolve));

function setProgress(loaded, total) {
  const ratio = total > 0 ? loaded / total : 0;
  const percent = Math.round(ratio * 100);
  bar.style.width = `${percent}%`;
  percentLabel.textContent = `${percent}%`;
}

function shortName(url) {
  return decodeURIComponent(url.split("/").pop().split("?")[0]);
}

function onLoadComplete() {
  // onLoad pode disparar de novo se algum asset for pedido depois (lazy)
  if (finished) return;
  finished = true;

  setProgress(1, 1);
  fileLabel.textContent = "Tudo pronto!";
  loader.style.setProperty("--speed1", "0s");
  loader.style.setProperty("--speed2", "0s");
  loader.style.setProperty("--speed3", "0s");
  startButton.disabled = false;
  startButton.textContent = "START";
}

export const loadingManager = new THREE.LoadingManager(
  onLoadComplete,
  (url, loaded, total) => {
    if (finished) return;
    setProgress(loaded, total);
    fileLabel.textContent = `Carregando ${shortName(url)}`;
  },
  (url) => {
    fileLabel.textContent = `Erro ao carregar ${shortName(url)}`;
    console.error("Falha ao carregar:", url);
  },
);

startButton.addEventListener("click", () => {
  if (startButton.disabled) return;
  screen.classList.add("fade-out");
  screen.addEventListener("transitionend", () => screen.remove(), {
    once: true,
  });
  startResolve();
});

/** Resolve quando o jogador clica em START (gesto de usuário válido). */
export function waitForStart() {
  return startPromise;
}
