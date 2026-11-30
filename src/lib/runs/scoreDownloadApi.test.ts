import { afterEach, describe, expect, it, vi } from "vitest";

import { apiFetchBlob } from "@/lib/apiClient";
import { httpScoreDownload, scoreFileName } from "./scoreDownloadApi";

vi.mock("@/lib/apiClient", () => ({ apiFetchBlob: vi.fn() }));

const fetchBlob = vi.mocked(apiFetchBlob);
const SESSION_ID = "11111111-1111-1111-1111-111111111111";

afterEach(() => {
  fetchBlob.mockReset();
});

describe("httpScoreDownload (GET /reports/sessions/{id}/csv)", () => {
  it("returns the server file for this session and does not build one locally", async () => {
    const blob = new Blob(["dari-server"], { type: "text/csv;charset=utf-8" });
    fetchBlob.mockResolvedValue(blob);

    const file = await httpScoreDownload.download(SESSION_ID, "id");

    expect(fetchBlob).toHaveBeenCalledTimes(1);
    expect(fetchBlob).toHaveBeenCalledWith(`/reports/sessions/${SESSION_ID}/csv?language=id`, {
      silentForbidden: true,
    });
    expect(file.blob).toBe(blob);
    expect(file.fileName).toBe(`skor-${SESSION_ID}-id.csv`);
    expect(await file.blob.text()).toBe("dari-server");
  });

  // Without the parameter the server writes the file in English whatever language the page shows.
  it.each(["en", "id"] as const)("asks the server for the %s language and names the file after it", async (language) => {
    fetchBlob.mockResolvedValue(new Blob(["ok"]));

    const file = await httpScoreDownload.download(SESSION_ID, language);

    expect(fetchBlob).toHaveBeenCalledWith(`/reports/sessions/${SESSION_ID}/csv?language=${language}`, {
      silentForbidden: true,
    });
    expect(file.fileName).toBe(`skor-${SESSION_ID}-${language}.csv`);
  });

  // The id is a path segment. A crafted id must not change which route is called.
  it("encodes the session id in the path", async () => {
    fetchBlob.mockResolvedValue(new Blob(["ok"]));

    const file = await httpScoreDownload.download("id/../secret", "en");

    expect(fetchBlob).toHaveBeenCalledWith("/reports/sessions/id%2F..%2Fsecret/csv?language=en", {
      silentForbidden: true,
    });
    expect(file.fileName).toBe("skor-en.csv");
  });
});

describe("scoreFileName", () => {
  it("keeps a uuid", () => {
    expect(scoreFileName(SESSION_ID, "en")).toBe(`skor-${SESSION_ID}-en.csv`);
  });

  // Negative: the id is only a label. Quotes, paths, and header breaks must not reach the download name.
  it.each([
    ["empty", ""],
    ["path", "../skor.csv"],
    ["quote and newline", 'skor"\r\n.csv'],
    ["spaces", "sesi november"],
    ["too long", "a".repeat(65)],
  ])("falls back to skor-<language>.csv for a %s id", (_name, sessionId) => {
    expect(scoreFileName(sessionId, "id")).toBe("skor-id.csv");
  });
});
