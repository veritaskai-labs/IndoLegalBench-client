import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import type { Me } from "@/types";
import { I18nProvider, useI18n } from "./I18nProvider";
import { getLanguage, setLanguage } from "./languageStore";
import { AccountLanguageSync, LanguageBoundary, LanguageSaveFailureToast } from "./LanguageSync";

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));

const USER: Me = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Rina Hapsari",
  email: "rina@veritask.id",
  role: "contributor",
  language: "id",
};

beforeEach(() => {
  setLanguage("en");
  localStorage.clear();
  useAuthMock.mockReset();
});

describe("AccountLanguageSync (PBI-26 AC7)", () => {
  // Positive: once /me answers, the account's language is shown, without saving it back.
  it("shows the account language once the user is known", async () => {
    // Arrange
    useAuthMock.mockReturnValue({ status: "authenticated", user: USER });
    const save = vi.fn().mockResolvedValue(undefined);

    // Act
    render(
      <I18nProvider save={save}>
        <AccountLanguageSync />
      </I18nProvider>,
    );

    // Assert
    await waitFor(() => expect(getLanguage()).toBe("id"));
    expect(save).not.toHaveBeenCalled();
  });

  // Negative: while /me is loading or without a session there is no account language to apply.
  it.each([{ status: "loading" }, { status: "unauthenticated", reason: "no_session" }])(
    "leaves the language alone when auth is $status",
    async (state) => {
      // Arrange
      useAuthMock.mockReturnValue(state);

      // Act
      render(
        <I18nProvider save={vi.fn()}>
          <AccountLanguageSync />
        </I18nProvider>,
      );
      await act(async () => {});

      // Assert
      expect(getLanguage()).toBe("en");
    },
  );
});

/** A failing save and a button that switches, with the toast watcher next to it. */
function FailingSwitch() {
  const { changeLanguage } = useI18n();
  return <button onClick={() => changeLanguage("id")}>to id</button>;
}

describe("LanguageSaveFailureToast", () => {
  // Negative: the account did not take the choice, so the user is told (the screen already went back).
  it("shows a message when a choice could not be saved", async () => {
    // Arrange
    render(
      <I18nProvider save={vi.fn().mockRejectedValue(new Error("offline"))}>
        <ToastProvider>
          <LanguageSaveFailureToast />
          <FailingSwitch />
        </ToastProvider>
      </I18nProvider>,
    );

    // Act
    await userEvent.click(screen.getByRole("button", { name: "to id" }));

    // Assert: the message is in English, the language the screen went back to.
    expect(await screen.findByText("Your language choice could not be saved. Please try again.")).toBeInTheDocument();
  });

  // Edge: nothing failed yet, so mounting (or remounting after a switch) shows no message.
  it("shows nothing on mount", async () => {
    // Act
    render(
      <I18nProvider save={vi.fn()}>
        <ToastProvider>
          <LanguageSaveFailureToast />
        </ToastProvider>
      </I18nProvider>,
    );
    await act(async () => {});

    // Assert
    // The live region is always there (so screen readers hear new messages); it must stay empty.
    expect(screen.getByRole("status", { name: "Notifikasi" })).toBeEmptyDOMElement();
  });
});

/** Local state that a remount throws away, to see whether the boundary remounted. */
function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount((n) => n + 1)}>{`count ${count}`}</button>;
}

describe("LanguageBoundary", () => {
  // Positive: AC5 without touching 45 call sites. A switch remounts the pages, so every plain formatter call
  // renders again in the new language.
  it("remounts its children when the language changes", async () => {
    // Arrange
    render(
      <LanguageBoundary>
        <Counter />
      </LanguageBoundary>,
    );
    await userEvent.click(screen.getByRole("button", { name: "count 0" }));

    // Act
    act(() => setLanguage("id"));

    // Assert
    expect(screen.getByRole("button", { name: "count 0" })).toBeInTheDocument();
  });

  // Edge: anything else that re-renders the boundary keeps the pages (and unsaved form input).
  it("keeps its children while the language stays", async () => {
    // Arrange
    const { rerender } = render(
      <LanguageBoundary>
        <Counter />
      </LanguageBoundary>,
    );
    await userEvent.click(screen.getByRole("button", { name: "count 0" }));

    // Act
    rerender(
      <LanguageBoundary>
        <Counter />
      </LanguageBoundary>,
    );

    // Assert
    expect(screen.getByRole("button", { name: "count 1" })).toBeInTheDocument();
  });
});
