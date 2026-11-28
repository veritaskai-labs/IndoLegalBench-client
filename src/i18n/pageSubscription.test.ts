/**
 * SCRUM-356 (agreed with Adra on #142): a language switch re-renders each page instead of remounting it, so input
 * survives. That only works if every page subscribes to the language: when a page re-renders, everything inside it
 * re-renders too (formatWib, formatScore, ...) and keeps its state. This test fails when a page forgets.
 *
 * A server page cannot call hooks, so the client component it renders subscribes instead.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "..");
const PROTECTED = join(ROOT, "app", "(protected)");
const SUBSCRIBES = /\buseLanguage\(\)/;
const CLIENT = /^\s*["']use client["']/m;

const read = (path: string) => readFileSync(path, "utf8");

const pages = (readdirSync(PROTECTED, { recursive: true }) as string[])
  .filter((path) => path.replaceAll("\\", "/").endsWith("page.tsx"))
  .map((path) => join(PROTECTED, path));

/** The client component a server page renders: its "@/components/..." import. */
function renderedComponent(source: string): string | null {
  const match = /from "@\/(components\/[^"]+)"/.exec(source);
  return match ? join(ROOT, `${match[1]}.tsx`) : null;
}

describe("every protected page re-renders on a language switch", () => {
  it("finds the protected pages", () => {
    expect(pages.length).toBeGreaterThan(30);
  });

  it.each(pages.map((path) => [path.slice(PROTECTED.length + 1).replaceAll("\\", "/"), path]))(
    "%s subscribes to the language",
    (_name, path) => {
      // Arrange
      const source = read(path);
      const subscriber = CLIENT.test(source) ? path : renderedComponent(source);

      // Assert
      expect(subscriber, "a server page must render a client component that subscribes").not.toBeNull();
      expect(read(subscriber as string)).toMatch(SUBSCRIBES);
    },
  );

  // The chrome is outside the pages, so it subscribes itself.
  it.each(["components/layout/TopBar.tsx", "components/layout/Sidebar.tsx"])("%s subscribes to the language", (file) => {
    expect(read(join(ROOT, file))).toMatch(SUBSCRIBES);
  });
});
