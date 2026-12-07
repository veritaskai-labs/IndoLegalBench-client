import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/apiClient";
import { makeFakeGateway, makeRubricVersion } from "@/test/rubricFixtures";
import { useRubricVersionDetail } from "./useRubricVersionDetail";

describe("useRubricVersionDetail (GET /admin/rubrics/{id})", () => {
  // Positive
  it("starts loading and then exposes the full version", async () => {
    // Arrange
    const version = makeRubricVersion({ id: "v-2", version_no: 2 });
    const gateway = makeFakeGateway({ getVersion: vi.fn().mockResolvedValue(version) });

    // Act
    const { result } = renderHook(() => useRubricVersionDetail("v-2", gateway));
    const initial = result.current.status;
    await waitFor(() => expect(result.current.status).toBe("ready"));

    // Assert
    expect(initial).toBe("loading");
    expect(result.current).toMatchObject({ status: "ready", data: version });
    expect(gateway.getVersion).toHaveBeenCalledWith("v-2");
  });

  // Negative
  it("says the version was not found on a 404", async () => {
    // Arrange
    const gateway = makeFakeGateway({ getVersion: vi.fn().mockRejectedValue(new ApiError(404, "NOT_FOUND")) });

    // Act
    const { result } = renderHook(() => useRubricVersionDetail("gone", gateway));
    await waitFor(() => expect(result.current.status).toBe("error"));

    // Assert
    expect(result.current).toMatchObject({ status: "error", message: "Versi rubrik tidak ditemukan." });
  });

  // Edge: the Admin clicks another version before the first one answered. The late answer must not show.
  it("drops a late answer of the version that was chosen before", async () => {
    // Arrange
    let answerFirst: (value: ReturnType<typeof makeRubricVersion>) => void = () => undefined;
    const first = new Promise<ReturnType<typeof makeRubricVersion>>((resolve) => {
      answerFirst = resolve;
    });
    const second = makeRubricVersion({ id: "v-2", version_no: 2 });
    const gateway = makeFakeGateway({
      getVersion: vi.fn((id: string) => (id === "v-1" ? first : Promise.resolve(second))),
    });
    const { result, rerender } = renderHook(({ id }) => useRubricVersionDetail(id, gateway), { initialProps: { id: "v-1" } });

    // Act
    rerender({ id: "v-2" });
    await waitFor(() => expect(result.current).toMatchObject({ status: "ready", data: second }));
    await act(async () => answerFirst(makeRubricVersion({ id: "v-1", version_no: 1 })));

    // Assert
    expect(result.current).toMatchObject({ status: "ready", data: second });
  });

  // Edge: try again after a failure asks the server once more and shows the new answer.
  it("loads again on reload after a failure", async () => {
    // Arrange
    const version = makeRubricVersion();
    const gateway = makeFakeGateway({
      getVersion: vi.fn().mockRejectedValueOnce(new ApiError(500, "INTERNAL_ERROR")).mockResolvedValueOnce(version),
    });
    const { result } = renderHook(() => useRubricVersionDetail("v-1", gateway));
    await waitFor(() => expect(result.current.status).toBe("error"));

    // Act
    act(() => result.current.reload());
    await waitFor(() => expect(result.current).toMatchObject({ status: "ready", data: version }));

    // Assert
    expect(gateway.getVersion).toHaveBeenCalledTimes(2);
  });
});
