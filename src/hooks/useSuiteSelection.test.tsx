import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSuites } from "@/hooks/useSuites";
import { useSuiteSelection } from "@/hooks/useSuiteSelection";
import type { Suite } from "@/types/suite";

vi.mock("@/hooks/useSuites", () => ({ useSuites: vi.fn() }));

const suites = [{ id: "s1", name: "Suite 1" }, { id: "s2", name: "Suite 2" }] as Suite[];

describe("useSuiteSelection", () => {
  beforeEach(() => {
    vi.mocked(useSuites).mockReturnValue({ status: "ready", suites, reload: vi.fn() });
  });

  it("toggles, selects all and clears, telling the form each time", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useSuiteSelection(onChange));

    act(() => result.current.toggle("s2"));
    expect(result.current.selectedSuiteIds).toEqual(["s2"]);
    act(() => result.current.toggle("s2"));
    expect(result.current.selectedSuiteIds).toEqual([]);
    act(() => result.current.selectAll());
    expect(result.current.selectedSuiteIds).toEqual(["s1", "s2"]);
    act(() => result.current.clear());
    expect(result.current.selectedSuiteIds).toEqual([]);
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it("ignores select all while the suites are still loading", () => {
    vi.mocked(useSuites).mockReturnValue({ status: "loading", suites: [], reload: vi.fn() });
    const onChange = vi.fn();
    const { result } = renderHook(() => useSuiteSelection(onChange));

    act(() => result.current.selectAll());

    expect(result.current.selectedSuiteIds).toEqual([]);
    expect(onChange).not.toHaveBeenCalled();
  });
});
