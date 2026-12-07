import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { LOGIN_URL } from "@/lib/auth";
import LoginPage from "./page";

async function renderLogin(reason?: string | string[]) {
  const ui = await LoginPage({ searchParams: Promise.resolve({ reason }) });
  return render(ui);
}

// SCRUM-386 (PBI-26 AC2): the sign-in page follows the language. The sign-in link keeps its target.
// SCRUM-394: the text follows the Figma frame.
describe("login page in English", () => {
  beforeEach(() => setLanguage("en"));

  it("writes the heading, the sign-in button and the help link in English", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByRole("heading", { level: 1, name: "Welcome!" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in with your Veritask account" })).toHaveAttribute("href", LOGIN_URL);
    expect(screen.getByRole("link", { name: "Forgot password or MFA issues" })).toBeInTheDocument();
    expect(screen.getByText("Access through single sign-on, with no separate password for this platform.")).toBeInTheDocument();
  });

  it("writes the link back to the landing page in English", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: "Kembali ke beranda" })).not.toBeInTheDocument();
  });

  it("writes the brand panel in English", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByText("A neutral benchmark for Indonesian legal AI")).toBeInTheDocument();
    expect(screen.getByText("Quality claims become numbers anyone can check.")).toBeInTheDocument();
    expect(screen.getByText("Faculty of Computer Science, Universitas Indonesia")).toBeInTheDocument();
  });

  it("shows the expired session notice in English only when the reason says so", async () => {
    // Arrange / Act
    const { unmount } = await renderLogin("expired");

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Your session has expired, please sign in again");
    unmount();

    await renderLogin("other");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
