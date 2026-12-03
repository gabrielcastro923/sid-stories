import "@fontsource/outfit/latin-500.css";
import "@fontsource/outfit/latin-600.css";
import "@fontsource/outfit/latin-700.css";
import "./style.css";

const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const tiles = [...document.querySelectorAll(".tile")];
let usingKeyboard = false;

const buttonOf = (tile) => tile.querySelector(".cover");

function closeTile(tile) {
  tile.classList.remove("is-open", "is-key");
  buttonOf(tile).setAttribute("aria-expanded", "false");
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Tab") usingKeyboard = true;
});

for (const tile of tiles) {
  const button = buttonOf(tile);

  button.addEventListener("focus", () => {
    if (usingKeyboard) tile.classList.add("is-key");
    if (usingKeyboard || finePointer.matches || tile.classList.contains("is-open")) {
      button.setAttribute("aria-expanded", "true");
    }
  });

  button.addEventListener("blur", () => {
    tile.classList.remove("is-key");
    if (!tile.classList.contains("is-open")) {
      button.setAttribute("aria-expanded", "false");
    }
  });

  tile.addEventListener("mouseenter", () => {
    if (finePointer.matches) button.setAttribute("aria-expanded", "true");
  });

  tile.addEventListener("mouseleave", () => {
    if (finePointer.matches && document.activeElement !== button) {
      button.setAttribute("aria-expanded", "false");
    }
  });
}

document.addEventListener("pointerdown", (event) => {
  usingKeyboard = false;
  if (finePointer.matches) return;
  for (const tile of tiles) {
    if (!tile.contains(event.target)) closeTile(tile);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  for (const tile of tiles) {
    closeTile(tile);
    if (document.activeElement === buttonOf(tile)) buttonOf(tile).blur();
  }
});

