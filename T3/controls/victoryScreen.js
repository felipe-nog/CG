function el(tag, css, parent) {
  const node = document.createElement(tag);
  node.style.cssText = css;
  parent?.appendChild(node);
  return node;
}

export function setupVictoryScreen({ onRestart } = {}) {
  const root = el(
    "div",
    `position: fixed; inset: 0; z-index: 20; display: none; flex-direction: column;
     align-items: center; justify-content: center; gap: 14px;
     background: radial-gradient(ellipse at center, rgba(60, 45, 5, 0.82), rgba(0, 0, 0, 0.95));
     color: #ffe9b0; font-family: Georgia, "Times New Roman", serif; opacity: 0;
     transition: opacity 1.2s ease-in;`,
    document.body,
  );
  const title = el(
    "h1",
    `margin: 0; font-size: 64px; letter-spacing: 8px; color: #ffd24a;
     text-shadow: 0 0 22px rgba(255, 200, 60, 0.8), 0 3px 6px #000;`,
    root,
  );
  title.textContent = "VITÓRIA!";
  const subtitle = el("p", "margin: 0 0 14px; font-size: 18px; font-style: italic;", root);
  subtitle.textContent = "Você atravessou o portal e escapou do castelo.";
  const button = el(
    "button",
    `width: 260px; height: 48px; border: 2px solid #ffb347; border-radius: 8px;
     background: rgba(60, 25, 5, 0.85); color: #ffe9b0; cursor: pointer;
     font: 700 20px Georgia, serif; letter-spacing: 3px;`,
    root,
  );
  button.textContent = "JOGAR NOVAMENTE";
  button.addEventListener("mouseenter", () => (button.style.background = "#b8400f"));
  button.addEventListener("mouseleave", () => (button.style.background = "rgba(60, 25, 5, 0.85)"));
  button.addEventListener("click", () => {
    if (onRestart) onRestart();
    else window.location.reload();
  });

  let won = false;
  return {
    show() {
      if (won) return;
      won = true;
      root.style.display = "flex";
      requestAnimationFrame(() => (root.style.opacity = "1"));
    },
    hasWon: () => won,
  };
}
