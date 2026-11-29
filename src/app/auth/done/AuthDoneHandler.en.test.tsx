import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { AuthDoneHandler } from "./AuthDoneHandler";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

function mockFetchOnce(response: { ok: boolean; status?: number; body: unknown }) {
  global.fetch = vi.fn().mockResolvedValueOnce({
    ok: response.ok,
    status: response.status ?? (response.ok ? 200 : 500),
    json: async () => response.body,
  }) as unknown as typeof fetch;
}

// SCRUM-386 (PBI-26 AC2): the failed sign-in screens follow the language.
describe("sign-in result screens in English", () => {
  beforeEach(() => setLanguage("en"));

  it("says the sign-in is being processed", () => {
    // Arrange
    global.fetch = vi.fn(() => new Promise(() => undefined)) as unknown as typeof fetch;

    // Act
    render(<AuthDoneHandler />);

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Processing your sign-in...");
  });

  it.each([
    ["USER_NOT_REGISTERED", "Your account is not registered", "Contact an Admin to get registered."],
    ["USER_DEACTIVATED", "Your account has been deactivated", "Contact an Admin if you think this is a mistake."],
  ] as const)("explains %s in English", (code, title, hint) => {
    // Arrange / Act
    render(<AuthDoneHandler initialErrorCode={code} />);

    // Assert
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
    expect(screen.getByRole("alert")).toHaveTextContent(hint);
    expect(screen.getByRole("link", { name: "Back to the sign-in page" })).toHaveAttribute("href", "/login");
  });

  it("shows the generic failure with a retry button in English", async () => {
    // Arrange
    mockFetchOnce({ ok: false, status: 500, body: {} });

    // Act
    render(<AuthDoneHandler />);

    // Assert
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Could not process the sign-in"));
    expect(screen.getByText("Something went wrong while fetching your account data. Please try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the sign-in page" })).toBeInTheDocument();
  });
});
