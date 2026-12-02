const MAX_HP = 100;
const DAMAGE_HIT = 10; // projétil sem escudo: 10% da HP
const DAMAGE_SHIELDED = 1; // projétil com escudo erguido: 1%
const GHOST_DELAY = 0.5; // s até a barra "fantasma" de dano começar a descer
const GHOST_SPEED = 30; // % por segundo

function el(tag, css, parent) {
  const node = document.createElement(tag);
  node.style.cssText = css;
  parent?.appendChild(node);
  return node;
}

function createHud() {
  const root = el(
    "div",
    `position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%);
     z-index: 10; width: min(420px, 60vw); pointer-events: none; user-select: none;
     font: 700 13px Georgia, serif; letter-spacing: 3px; color: #ffe9b0;`,
    document.body,
  );
  const label = el(
    "div",
    `display: flex; justify-content: space-between; margin-bottom: 4px;
     text-shadow: 0 2px 4px #000;`,
    root,
  );
  const title = el("span", "", label);
  title.textContent = "VIDA";
  const status = el("span", "", label);

  const frame = el(
    "div",
    `position: relative; height: 22px; border-radius: 6px; overflow: hidden;
     background: rgba(10, 6, 6, 0.75); border: 2px solid rgba(255, 200, 80, 0.6);
     box-shadow: 0 0 12px rgba(0, 0, 0, 0.7);`,
    root,
  );
  const ghost = el(
    "div",
    `position: absolute; inset: 0 auto 0 0; width: 100%; background: #f2e2b0;`,
    frame,
  );
  const fill = el(
    "div",
    `position: absolute; inset: 0 auto 0 0; width: 100%;
     box-shadow: inset 0 6px 8px rgba(255,255,255,0.25), inset 0 -6px 8px rgba(0,0,0,0.3);`,
    frame,
  );
  return { root, frame, ghost, fill, status };
}

function createOverlays() {
  const flash = el(
    "div",
    `position: fixed; inset: 0; z-index: 9; pointer-events: none; opacity: 0;
     background: radial-gradient(ellipse at center, transparent 45%, rgba(190, 10, 10, 0.75) 100%);
     transition: opacity 0.45s ease-out;`,
    document.body,
  );

  const death = el(
    "div",
    `position: fixed; inset: 0; z-index: 20; display: none; flex-direction: column;
     align-items: center; justify-content: center; gap: 14px;
     background: radial-gradient(ellipse at center, rgba(70, 0, 0, 0.82), rgba(0, 0, 0, 0.95));
     color: #ffe9b0; font-family: Georgia, "Times New Roman", serif; opacity: 0;
     transition: opacity 1.2s ease-in;`,
    document.body,
  );
  const title = el(
    "h1",
    `margin: 0; font-size: 64px; letter-spacing: 8px; color: #c8201a;
     text-shadow: 0 0 22px rgba(220, 30, 20, 0.8), 0 3px 6px #000;`,
    death,
  );
  title.textContent = "VOCÊ MORREU";
  const subtitle = el("p", "margin: 0 0 14px; font-size: 18px; font-style: italic;", death);
  subtitle.textContent = "O castelo reivindicou mais uma alma...";
  const button = el(
    "button",
    `width: 240px; height: 48px; border: 2px solid #ffb347; border-radius: 8px;
     background: rgba(60, 25, 5, 0.85); color: #ffe9b0; cursor: pointer;
     font: 700 20px Georgia, serif; letter-spacing: 3px;`,
    death,
  );
  button.textContent = "REINICIAR";
  button.addEventListener("mouseenter", () => (button.style.background = "#b8400f"));
  button.addEventListener("mouseleave", () => (button.style.background = "rgba(60, 25, 5, 0.85)"));

  return { flash, death, restartButton: button };
}

/**
 * HP do jogador: barra na parte inferior da tela, flash vermelho ao ser
 * atingido, modo de invencibilidade (tecla G) e tela de morte com reinício.
 * `onDeath` é chamado uma vez quando a HP chega a zero.
 */
export function setupPlayerHealth({ onDeath = () => {}, onRestart } = {}) {
  const hud = createHud();
  const overlays = createOverlays();

  let hp = MAX_HP;
  let ghostHp = MAX_HP;
  let ghostTimer = 0;
  let invincible = false;
  let dead = false;
  let flashTimeout = 0;

  function render() {
    const ratio = hp / MAX_HP;
    hud.fill.style.width = `${ratio * 100}%`;
    hud.ghost.style.width = `${(ghostHp / MAX_HP) * 100}%`;
    if (invincible) {
      // Invencível: a barra fica dourada; o valor real de HP é preservado
      hud.fill.style.background = "linear-gradient(90deg, #d9a21b, #fff0a0)";
      hud.frame.style.borderColor = "#fff0a0";
      hud.status.textContent = "INVENCÍVEL";
    } else {
      hud.fill.style.background = `hsl(${Math.round(120 * ratio)}, 75%, 42%)`;
      hud.frame.style.borderColor = "rgba(255, 200, 80, 0.6)";
      hud.status.textContent = `${Math.ceil(hp)}%`;
    }
  }

  function showFlash(shielded) {
    overlays.flash.style.transition = "none";
    overlays.flash.style.opacity = shielded ? "0.25" : "1";
    overlays.flash.style.background = shielded
      ? "radial-gradient(ellipse at center, transparent 55%, rgba(80, 150, 255, 0.6) 100%)"
      : "radial-gradient(ellipse at center, transparent 45%, rgba(190, 10, 10, 0.75) 100%)";
    clearTimeout(flashTimeout);
    flashTimeout = setTimeout(() => {
      overlays.flash.style.transition = "opacity 0.45s ease-out";
      overlays.flash.style.opacity = "0";
    }, 30);
  }

  function die() {
    dead = true;
    overlays.death.style.display = "flex";
    requestAnimationFrame(() => (overlays.death.style.opacity = "1"));
    onDeath();
  }

  /** Aplica um projétil inimigo; `shielded` indica o escudo erguido. */
  function hit(shielded) {
    if (dead || invincible) return;
    hp = Math.max(0, hp - (shielded ? DAMAGE_SHIELDED : DAMAGE_HIT));
    ghostTimer = GHOST_DELAY;
    showFlash(shielded);
    render();
    if (hp <= 0) die();
  }

  function toggleInvincible() {
    if (dead) return;
    invincible = !invincible;
    render();
  }

  // Barra "fantasma": mostra o dano recente e desce depois de um instante
  function update(delta) {
    if (ghostHp > hp) {
      ghostTimer -= delta;
      if (ghostTimer <= 0) {
        ghostHp = Math.max(hp, ghostHp - GHOST_SPEED * delta);
        render();
      }
    } else if (ghostHp < hp) {
      ghostHp = hp;
    }
  }

  window.addEventListener("keydown", (event) => {
    if (event.code === "KeyG" && !event.repeat) toggleInvincible();
  });

  overlays.restartButton.addEventListener("click", () => {
    if (onRestart) onRestart();
    else window.location.reload();
  });

  render();
  return {
    hit,
    update,
    toggleInvincible,
    isDead: () => dead,
    isInvincible: () => invincible,
    getHp: () => hp,
  };
}
