export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";
/** Used when localStorage is empty, invalid or unavailable, and on the server. */
export const DEFAULT_THEME: Theme = "dark";

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  // Also set inline so native controls match even before globals.css applies.
  root.style.colorScheme = theme;
}

/**
 * Runs in <head> before the first paint: restores the saved theme, or saves
 * the default one on the first visit. If storage is unavailable the
 * server-rendered default (`class="dark"`) stays.
 */
export const themeInitScript = `(function(){try{var k=${JSON.stringify(
  THEME_STORAGE_KEY,
)},d=${JSON.stringify(
  DEFAULT_THEME,
)},t=localStorage.getItem(k);if(t!=="light"&&t!=="dark"){t=d;localStorage.setItem(k,t)}var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.style.colorScheme=t}catch(e){}})()`;
