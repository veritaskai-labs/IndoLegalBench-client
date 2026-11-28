import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Language } from "./language";
import { getLanguage, setLanguage } from "./languageStore";
import { I18nProvider, LANGUAGE_STORAGE_KEY, useI18n, type SaveLanguage } from "./I18nProvider";

/** Shows what useI18n gives, and buttons to drive it. */
function Probe() {
  const { language, t, changeLanguage, applyAccountLanguage, saveFailures } = useI18n();
  return (
    <div>
      <p data-testid="language">{language}</p>
      <p data-testid="text">{t("time.minutesAgo", { n: 5 })}</p>
      <p data-testid="failures">{saveFailures}</p>
      <button onClick={() => changeLanguage("id")}>to id</button>
      <button onClick={() => changeLanguage("en")}>to en</button>
      <button onClick={() => applyAccountLanguage("id")}>account id</button>
    </div>
  );
}

function renderProvider(save: SaveLanguage = vi.fn().mockResolvedValue(undefined)) {
  render(
    <I18nProvider save={save}>
      <Probe />
    </I18nProvider>,
  );
  return save;
}

const shown = () => screen.getByTestId("language").textContent;

beforeEach(() => {
  // A fresh visitor: English (AC1), nothing remembered.
  setLanguage("en");
  localStorage.clear();
  document.documentElement.lang = "en";
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("useI18n without a provider", () => {
  // Edge: SCRUM-357 adds t() to components whose tests render them alone. Without a provider useI18n still
  // speaks the current language, so those tests do not all need a wrapper.
  it("speaks the store's language and follows a change", () => {
    // Arrange
    render(<Probe />);
    expect(screen.getByTestId("text")).toHaveTextContent("5 minutes ago");

    // Act
    act(() => setLanguage("id"));

    // Assert
    expect(screen.getByTestId("text")).toHaveTextContent("5 menit yang lalu");
  });
});

describe("I18nProvider", () => {
  // Positive: AC1 default, no remembered choice.
  it("starts in English", () => {
    // Act
    renderProvider();

    // Assert
    expect(shown()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
  });

  // Positive: before /me answers (and on the login page) the last choice on this browser is used.
  it("starts in the language remembered on this browser", async () => {
    // Arrange
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "id");

    // Act
    renderProvider();

    // Assert
    await waitFor(() => expect(shown()).toBe("id"));
    expect(document.documentElement.lang).toBe("id");
  });

  // Negative: an older build or a person may have left junk in localStorage. The server would answer 422
  // for it, so it is ignored, not shown.
  it.each(["fr", "", "EN", "null"])("ignores a remembered %j", async (stored) => {
    // Arrange
    localStorage.setItem(LANGUAGE_STORAGE_KEY, stored);

    // Act
    renderProvider();

    // Assert
    await act(async () => {});
    expect(shown()).toBe("en");
  });

  // Edge: Safari private mode and blocked storage throw on access. The page must still render.
  it("still works when localStorage throws", async () => {
    // Arrange
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const save = renderProvider();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "to id" }));

    // Assert
    expect(shown()).toBe("id");
    expect(save).toHaveBeenCalledWith("id");
  });

  // Positive: AC7, a switch shows at once, is remembered, and is stored on the account.
  it("switches, remembers and saves the choice", async () => {
    // Arrange
    const save = renderProvider();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "to id" }));

    // Assert
    expect(shown()).toBe("id");
    expect(screen.getByTestId("text")).toHaveTextContent("5 menit yang lalu");
    expect(getLanguage()).toBe("id");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("id");
    expect(document.documentElement.lang).toBe("id");
    expect(save).toHaveBeenCalledWith("id");
  });

  // Negative: the account did not take the choice. The screen goes back, and the failure is counted so the
  // switch can show a message.
  it("goes back and counts a failure when the save fails", async () => {
    // Arrange
    renderProvider(vi.fn().mockRejectedValue(new Error("offline")));

    // Act
    await userEvent.click(screen.getByRole("button", { name: "to id" }));

    // Assert
    await waitFor(() => expect(screen.getByTestId("failures")).toHaveTextContent("1"));
    expect(shown()).toBe("en");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en");
  });

  // Positive: AC7 across devices. The account language from /me wins over what this browser remembered,
  // and is not sent back to the server.
  it("takes the account language from /me without saving it again", async () => {
    // Arrange
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");
    const save = renderProvider();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "account id" }));

    // Assert
    expect(shown()).toBe("id");
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("id");
    expect(save).not.toHaveBeenCalled();
  });

  // Edge: clicking the language already shown sends nothing.
  it("sends nothing for the language already shown", async () => {
    // Arrange
    const save = renderProvider();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "to en" }));

    // Assert
    expect(save).not.toHaveBeenCalled();
  });
});

describe("I18nProvider default save", () => {
  // Positive: without a save given, the real PATCH /me/language is used.
  it("uses saveLanguage when no save is given", async () => {
    // Arrange
    const api = await import("./languageApi");
    const saveLanguage = vi.spyOn(api, "saveLanguage").mockResolvedValue({} as never);
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );

    // Act
    await userEvent.click(screen.getByRole("button", { name: "to id" }));

    // Assert
    expect(saveLanguage).toHaveBeenCalledWith("id" satisfies Language);
  });
});

describe("I18nProvider edges outside the browser flow", () => {
  // Edge: a switch rendered outside the provider (a test, a page left out of the layout) must not crash and
  // must not change anything, because nothing would save it.
  it("ignores actions when there is no provider", async () => {
    // Arrange
    render(<Probe />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "to id" }));
    await userEvent.click(screen.getByRole("button", { name: "account id" }));

    // Assert
    expect(shown()).toBe("en");
    expect(screen.getByTestId("failures")).toHaveTextContent("0");
  });

  // Edge: the server has no localStorage and no /me, so it must render the AC1 default whatever the store holds.
  // Rendering anything else makes the first browser paint differ from the server HTML (hydration error).
  it("renders English on the server whatever the store holds", async () => {
    // Arrange
    const { renderToString } = await import("react-dom/server");
    setLanguage("id");

    // Act
    const html = renderToString(
      <I18nProvider save={vi.fn()}>
        <Probe />
      </I18nProvider>,
    );

    // Assert
    expect(html).toContain("5 minutes ago");
  });

  // Edge: mock login (NEXT_PUBLIC_MOCK_AUTH) has no server. A switch still works on screen and sends no request.
  it("sends no request in mock login mode", async () => {
    // Arrange
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_AUTH", "true");
    vi.resetModules();
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);
    const fresh = await import("./I18nProvider");
    const store = await import("./languageStore");
    function MockProbe() {
      const { language, changeLanguage } = fresh.useI18n();
      return <button onClick={() => changeLanguage("id")}>{language}</button>;
    }
    render(
      <fresh.I18nProvider>
        <MockProbe />
      </fresh.I18nProvider>,
    );

    // Act
    await userEvent.click(screen.getByRole("button", { name: "en" }));
    await act(async () => {});

    // Assert
    expect(screen.getByRole("button")).toHaveTextContent("id");
    expect(store.getLanguage()).toBe("id");
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
});
