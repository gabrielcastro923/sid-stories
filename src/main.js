import "@fontsource/fredoka/latin-700.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import "./style.css";

const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const tiles = [...document.querySelectorAll(".tile")];
let usingKeyboard = false;

const buttonOf = (tile) => tile.querySelector(".cover");

function closeTile(tile) {
  tile.classList.remove("is-open", "is-key");
  buttonOf(tile).setAttribute("aria-expanded", "false");
}

function openTile(tile) {
  tile.classList.add("is-open");
  buttonOf(tile).setAttribute("aria-expanded", "true");
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Tab") usingKeyboard = true;
});

for (const tile of tiles) {
  const button = buttonOf(tile);

  button.addEventListener("click", () => {
    if (finePointer.matches) return;
    const willOpen = !tile.classList.contains("is-open");
    for (const other of tiles) closeTile(other);
    if (willOpen) openTile(tile);
  });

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

const hint = document.querySelector("#hint");
if (hint && !finePointer.matches) {
  hint.textContent =
    "Two short games. Tap a tile to see what you do, and what you learn.";
}
