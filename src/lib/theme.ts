export type ThemeName = "sage-green" | "warm-sand" | "lavender" | "warm-beige" | "light-blue";
export type ThemeMode = "light" | "dark";

const THEME_KEY = "orbit-theme";
const MODE_KEY = "orbit-mode";

export function setTheme(themeName: ThemeName): void {
  document.documentElement.setAttribute("data-theme", themeName);
  localStorage.setItem(THEME_KEY, themeName);
}

export function setMode(mode: ThemeMode): void {
  if (mode === "dark") {
    document.documentElement.setAttribute("data-mode", "dark");
  } else {
    document.documentElement.removeAttribute("data-mode");
  }
  localStorage.setItem(MODE_KEY, mode);
}

export function loadTheme(): ThemeName {
  const saved = localStorage.getItem(THEME_KEY);
  if (
    saved === "sage-green" ||
    saved === "warm-sand" ||
    saved === "lavender" ||
    saved === "warm-beige" ||
    saved === "light-blue"
  ) {
    return saved;
  }
  return "sage-green";
}

export function loadMode(): ThemeMode {
  const saved = localStorage.getItem(MODE_KEY);
  if (saved === "dark" || saved === "light") {
    return saved;
  }
  return "light";
}

export function initTheme(): { theme: ThemeName; mode: ThemeMode } {
  const theme = loadTheme();
  const mode = loadMode();
  setTheme(theme);
  setMode(mode);
  return { theme, mode };
}
