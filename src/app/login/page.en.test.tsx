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
describe("login page in English", () => {
  beforeEach(() => setLanguage("en"));

  it("writes the heading, the sign-in button and the help link in English", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByRole("heading", { level: 1, name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in with your Veritask account" })).toHaveAttribute("href", LOGIN_URL);
    expect(screen.getByRole("link", { name: "Forgot password or MFA issues" })).toBeInTheDocument();
    expect(screen.getByText(/^Access is granted through Veritask single sign-on/)).toBeInTheDocument();
  });

  it("writes the brand panel in English", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByText("A neutral benchmark for Indonesian legal AI")).toBeInTheDocument();
    expect(screen.getByText("Quality claims become numbers anyone can check.")).toBeInTheDocument();
    expect(screen.getByText(/^Cases are written by advocates, reviewed twice blind/)).toBeInTheDocument();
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
