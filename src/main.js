const theme = document.querySelector("#theme");
const root = document.documentElement;

function syncTheme() {
  const dark = root.classList.contains("dark");
  theme.setAttribute("aria-pressed", String(dark));
  theme.title = dark ? "Use light mode" : "Use dark mode";
}

theme.addEventListener("click", () => {
  const dark = root.classList.toggle("dark");
  syncTheme();
  try {
    localStorage.setItem("sid-theme", dark ? "dark" : "light");
  } catch {
    // Switching still works when storage is blocked.
  }
});

syncTheme();
theme.hidden = false;
