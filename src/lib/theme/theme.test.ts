import { describe, expect, it } from "vitest";
import {
  DARK_THEME_COLOR,
  LIGHT_THEME_COLOR,
  THEME_STORAGE_KEY,
  applyTheme,
  createThemeInitScript,
  getInitialTheme,
  parseTheme,
  readStoredTheme,
  type ThemeRoot,
  type ThemeStorage,
} from "./theme";

function fakeStorage(initial: Record<string, string> = {}): ThemeStorage & {
  data: Map<string, string>;
} {
  const data = new Map(Object.entries(initial));

  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function fakeRoot() {
  const classes = new Set<string>();
  const meta = {
    content: LIGHT_THEME_COLOR,
    setAttribute(name: string, value: string) {
      if (name === "content") this.content = value;
    },
  };

  const root: ThemeRoot = {
    classList: {
      add: (token) => classes.add(token),
      remove: (token) => classes.delete(token),
      toggle: (token, force) => {
        const enabled = force ?? !classes.has(token);
        if (enabled) classes.add(token);
        else classes.delete(token);
        return enabled;
      },
    },
    style: { colorScheme: "" },
    querySelector: (selector) =>
      selector.includes("theme-color") ? meta : null,
  };

  return { root, classes, meta };
}

function runInitScript(
  stored: string | null,
  options: { throwOnRead?: boolean } = {},
) {
  const { root, classes, meta } = fakeRoot();
  const storage = fakeStorage(
    stored === null ? {} : { [THEME_STORAGE_KEY]: stored },
  );

  const documentStub = {
    documentElement: root,
    querySelector: root.querySelector,
  };

  const localStorageStub = {
    getItem: (key: string) => {
      if (options.throwOnRead) throw new Error("blocked");
      return storage.getItem(key);
    },
  };

  new Function(
    "document",
    "localStorage",
    createThemeInitScript(),
  )(documentStub, localStorageStub);

  return { root, classes, meta };
}

describe("theme", () => {
  it("defaults first-time visitors to light mode", () => {
    expect(getInitialTheme(null)).toBe("light");
    expect(getInitialTheme(undefined)).toBe("light");
    expect(getInitialTheme("")).toBe("light");
    expect(readStoredTheme(null)).toBe("light");
    expect(readStoredTheme(fakeStorage())).toBe("light");
  });

  it("parses only the supported stored values", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("system")).toBeNull();
    expect(parseTheme("DARK")).toBeNull();
    expect(getInitialTheme("nonsense")).toBe("light");
    expect(readStoredTheme(fakeStorage({ [THEME_STORAGE_KEY]: "dark" }))).toBe(
      "dark",
    );
  });

  it("applies dark mode to the document root and persists it", () => {
    const { root, classes, meta } = fakeRoot();
    const storage = fakeStorage();

    applyTheme("dark", root, storage);

    expect(classes.has("dark")).toBe(true);
    expect(root.style.colorScheme).toBe("dark");
    expect(meta.content).toBe(DARK_THEME_COLOR);
    expect(storage.data.get(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("switches back to light mode and persists that choice", () => {
    const { root, classes, meta } = fakeRoot();
    const storage = fakeStorage({ [THEME_STORAGE_KEY]: "dark" });

    applyTheme("dark", root, storage);
    applyTheme("light", root, storage);

    expect(classes.has("dark")).toBe(false);
    expect(root.style.colorScheme).toBe("light");
    expect(meta.content).toBe(LIGHT_THEME_COLOR);
    expect(storage.data.get(THEME_STORAGE_KEY)).toBe("light");
  });

  it("still applies the theme when storage is unavailable or throws", () => {
    const { root, classes } = fakeRoot();
    const throwing: ThemeStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };

    expect(readStoredTheme(throwing)).toBe("light");
    expect(() => applyTheme("dark", root, throwing)).not.toThrow();
    expect(classes.has("dark")).toBe(true);
  });

  it("restores a saved dark theme in the pre-paint script", () => {
    const { classes, root, meta } = runInitScript("dark");

    expect(classes.has("dark")).toBe(true);
    expect(root.style.colorScheme).toBe("dark");
    expect(meta.content).toBe(DARK_THEME_COLOR);
  });

  it("leaves light mode untouched in the pre-paint script", () => {
    const { classes, root, meta } = runInitScript("light");

    expect(classes.has("dark")).toBe(false);
    expect(root.style.colorScheme).toBe("");
    expect(meta.content).toBe(LIGHT_THEME_COLOR);
  });

  it("never throws when storage is blocked during initialization", () => {
    const { classes } = runInitScript(null, { throwOnRead: true });

    expect(classes.has("dark")).toBe(false);
  });
});
