// Adds the DOM matchers (toBeInTheDocument, toHaveTextContent, ...) to expect.
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";
import { setLanguage } from "@/i18n/languageStore";

// Testing Library only auto-cleans when Vitest globals are on. We keep globals
// off and import explicitly, so unmount between tests has to be wired by hand.
afterEach(cleanup);

// The app defaults to English (PBI-26 AC1), but the tests written before SCRUM-356 describe the Indonesian
// interface ("03 Okt 2026", "Rp 1.500.000"). Pin Indonesian before every test so those keep their meaning;
// tests for English set it themselves. Before each test, not once, so a test that switches cannot leak.
beforeEach(() => setLanguage("id"));
