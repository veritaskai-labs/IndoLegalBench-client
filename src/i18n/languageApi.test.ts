import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, BASE_URL } from "@/lib/apiClient";
import { saveLanguage } from "./languageApi";

const ME = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Rina Hapsari",
  email: "rina@veritask.id",
  role: "contributor",
  language: "id",
};

// fetch is the only way out of this module, so stubbing it checks the exact request without a server.
const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveLanguage (PATCH /me/language, server #177)", () => {
  // Positive: AC7, the choice is stored on the account, and the answer is the updated profile.
  it("patches the current user's language and returns the profile", async () => {
    // Arrange
    fetchMock.mockResolvedValue(jsonResponse(200, ME));

    // Act
    const saved = await saveLanguage("id");

    // Assert
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE_URL}/me/language`);
    expect(init?.method).toBe("PATCH");
    expect(JSON.parse(String(init?.body))).toEqual({ language: "id" });
    expect(saved).toEqual(ME);
  });

  // Negative: a 422 (the server rejects the value) reaches the caller as an ApiError, so the provider can
  // undo the switch instead of showing a language the account does not have.
  it("rejects with ApiError when the server refuses the value", async () => {
    // Arrange
    fetchMock.mockResolvedValue(jsonResponse(422, { code: "VALIDATION_ERROR", message: "Invalid language" }));

    // Act
    const saving = saveLanguage("en");

    // Assert
    await expect(saving).rejects.toBeInstanceOf(ApiError);
    await expect(saving).rejects.toMatchObject({ status: 422 });
  });

  // Negative: a dead network is not an ApiError but must still reject, never resolve with nothing.
  it("rejects when the network fails", async () => {
    // Arrange
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    // Act / Assert
    await expect(saveLanguage("en")).rejects.toThrow();
  });
});
