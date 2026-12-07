import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { SecretInput } from "@/components/ui/SecretInput";
import { ToastProvider } from "@/components/ui/Toast";
import type { Me } from "@/types";
import { I18nProvider, LANGUAGE_STORAGE_KEY, useI18n } from "./I18nProvider";
import { getLanguage, setLanguage } from "./languageStore";
import { AccountLanguageSync, LanguageSaveFailureToast } from "./LanguageSync";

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

  it("restores a saved choice on another browser even when its cache is stale", async () => {
    useAuthMock.mockReturnValue({ status: "authenticated", user: USER });
    const save = vi.fn().mockResolvedValue(undefined);
    const app = (
      <I18nProvider save={save}>
        <AccountLanguageSync />
        <LanguageSwitch />
        <SecretInput label="API key" value="" onChange={vi.fn()} />
      </I18nProvider>
    );
    const first = render(app);
    await userEvent.click(screen.getByRole("button", { name: "English" }));
    expect(save).toHaveBeenCalledWith("en");
    first.unmount();

    setLanguage("en");
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "id");
    useAuthMock.mockReturnValue({ status: "authenticated", user: { ...USER, language: "en" } });
    render(app);

    expect(await screen.findByRole("button", { name: "Show api key" })).toBeInTheDocument();
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en");
    expect(save).toHaveBeenCalledTimes(1);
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
