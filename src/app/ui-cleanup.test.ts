import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function readSource(relativePath: string): string {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

const headerSource = () => readSource("../components/layout/Header.tsx");
const footerSource = () => readSource("../components/layout/Footer.tsx");
const explorerSource = () => readSource("../components/ClipExplorer.tsx");

describe("UI cleanup", () => {
  it("removes the Search, Results, and Roadmap navigation links", () => {
    const header = headerSource();

    expect(header).not.toMatch(/label:\s*"Search"/);
    expect(header).not.toMatch(/label:\s*"Results"/);
    expect(header).not.toMatch(/label:\s*"Roadmap"/);
    expect(header).not.toMatch(/href="#roadmap"/);
  });

  it("keeps the header branding, search shortcut, and theme toggle", () => {
    const header = headerSource();

    expect(header).toMatch(/ClipFinder/);
    expect(header).toMatch(/href="#search"/);
    expect(header).toMatch(/<ThemeToggle \/>/);
  });

  it("removes every Phase 4 badge and label", () => {
    expect(headerSource()).not.toMatch(/phase\s*4/i);
    expect(footerSource()).not.toMatch(/phase\s*4/i);
  });

  it("removes the 04 Clipboard export informational section", () => {
    const explorer = explorerSource();

    expect(explorer).not.toMatch(/04\s*\/\s*Clipboard export/i);
    expect(explorer).not.toMatch(/id="roadmap"/);
    expect(explorer).not.toMatch(/Search anonymously\. Copy clean URLs\./);
    expect(explorer).not.toMatch(/Start a search/);
  });

  it("keeps clipboard export functionality wired to the selection bar", () => {
    const explorer = explorerSource();

    expect(explorer).toMatch(/copyClipUrls/);
    expect(explorer).toMatch(/handleCopySelected/);
    expect(explorer).toMatch(/handleCopyLoaded/);
    expect(explorer).toMatch(/<SelectionBar/);
  });
});
