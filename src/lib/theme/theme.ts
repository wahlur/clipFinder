export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "clipfinder-theme";
export const LIGHT_THEME_COLOR = "#f4f4f5";
export const DARK_THEME_COLOR = "#0a0a0b";

export function parseTheme(value: string | null | undefined): Theme | null {
  return value === "light" || value === "dark" ? value : null;
}

/**
 * First-time visitors (and invalid stored values) always start in light mode.
 * The site does not follow the operating system preference.
 */
export function getInitialTheme(stored: string | null | undefined): Theme {
  return parseTheme(stored) ?? "light";
}

export interface ThemeRoot {
  classList: {
    add(token: string): void;
    remove(token: string): void;
    toggle(token: string, force?: boolean): boolean;
  };
  style: { colorScheme: string };
  querySelector(selector: string): {
    setAttribute(name: string, value: string): void;
  } | null;
}

export interface ThemeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function readStoredTheme(storage: ThemeStorage | null): Theme {
  if (!storage) return "light";

  try {
    return getInitialTheme(storage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "light";
  }
}

export function applyTheme(
  theme: Theme,
  root: ThemeRoot,
  storage: ThemeStorage | null,
): void {
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  const meta = root.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      theme === "dark" ? DARK_THEME_COLOR : LIGHT_THEME_COLOR,
    );
  }

  if (storage) {
    try {
      storage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Storage can be unavailable (private mode, quota). The theme still applies.
    }
  }
}

/**
 * Runs synchronously before the page paints so a saved dark theme never
 * flashes light. Kept dependency-free and defensive because it executes
 * outside React.
 */
export function createThemeInitScript(): string {
  return `(function(){try{var t=localStorage.getItem(${JSON.stringify(
    THEME_STORAGE_KEY,
  )});if(t==="dark"){var r=document.documentElement;r.classList.add("dark");r.style.colorScheme="dark";var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute("content",${JSON.stringify(
    DARK_THEME_COLOR,
  )});}}}catch(e){}})();`;
}
