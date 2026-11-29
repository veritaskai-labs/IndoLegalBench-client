import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { searchAll } from "@/lib/search/searchApi";
import type { SearchResponse } from "@/lib/search/searchApi";
import { toGroups } from "@/lib/search/searchResults";

import { GlobalSearch } from "./GlobalSearch";
import { SearchResults } from "./SearchResults";

vi.mock("@/lib/search/searchApi", () => ({ searchAll: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));

const RESPONSE: SearchResponse = {
  suites: [{ id: "s-1", label: "Suite Pidana Dasar", archived: true }],
  cases: [{ id: "c-1", label: "Pencurian ringan", archived: false, case_code: "PID-001" }],
  sessions: [],
};

beforeEach(() => {
  setLanguage("en");
  vi.useFakeTimers();
  vi.mocked(searchAll).mockResolvedValue(RESPONSE);
});
afterEach(() => vi.useRealTimers());

function results(state: Parameters<typeof SearchResults>[0]["state"]) {
  return render(<SearchResults state={state} onRetry={vi.fn()} onChoose={vi.fn()} />);
}

// SCRUM-358 (PBI-26 AC2): the global search follows the account language; hit labels stay as written.
describe("global search in English", () => {
  it("names the search box and its phone button in English", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<GlobalSearch role="admin" />);

    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByLabelText("Search suites, cases, and sessions")).toHaveAttribute(
      "placeholder",
      "Search suites, cases, sessions…",
    );
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("explains each state of the panel in English", () => {
    const states = [
      [{ status: "tooShort" }, "Type at least 2 characters."],
      [{ status: "tooLong" }, "The search term can be at most 200 characters."],
      [{ status: "loading" }, "Searching…"],
      [{ status: "invalid" }, "The search term is not valid. Use letters or numbers."],
    ] as const;
    for (const [state, sentence] of states) {
      const { unmount } = results(state as never);
      expect(screen.getByText(sentence)).toBeInTheDocument();
      unmount();
    }
  });

  it("offers Try again when the search failed, and says nothing was found", () => {
    const { unmount } = results({ status: "failed" } as never);
    expect(screen.getByRole("alert")).toHaveTextContent("The search failed.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    unmount();

    results({ status: "done", q: "pidana", groups: [] });
    expect(screen.getByText("No results for “pidana”.")).toBeInTheDocument();
  });

  it("shows the groups, the archive badge and the result count in English", async () => {
    await act(async () => {});
    results({ status: "done", q: "pidana", groups: toGroups(RESPONSE, "admin") });

    expect(screen.getByRole("heading", { name: "Suites (1)" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cases (1)" })).toBeInTheDocument();
    expect(screen.getByText("Archived")).toBeInTheDocument();
    expect(screen.getByText("2 results")).toBeInTheDocument();
    expect(screen.getByText("Suite Pidana Dasar")).toBeInTheDocument();
  });
});
