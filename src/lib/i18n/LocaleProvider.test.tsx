import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { both, messages } from "./locale";
import { setLanguage } from "@/i18n/languageStore";
import { LocaleProvider, useLocale, useText } from "./LocaleProvider";

function LocaleProbe() {
  return <span>{useLocale()}</span>;
}

describe("LocaleProvider", () => {
  it("reads the active language and does not ask the server", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("no network"));
    setLanguage("en");

    render(<LocaleProbe />);

    expect(screen.getByText("en")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("uses the locale selected in the store", () => {
    setLanguage("id");
    render(<LocaleProbe />);
    expect(screen.getByText("id")).toBeInTheDocument();
  });

  it("speaks the language its provider was given", () => {
    render(
      <LocaleProvider locale="en">
        <LocaleProbe />
      </LocaleProvider>,
    );
    expect(screen.getByText("en")).toBeInTheDocument();
  });

  it("keeps a pinned language inside its own subtree", () => {
    render(
      <>
        <LocaleProvider locale="en"><LocaleProbe /></LocaleProvider>
        <LocaleProbe />
      </>,
    );
    expect(screen.getByText("en")).toBeInTheDocument();
    expect(screen.getByText("id")).toBeInTheDocument();
  });

  it("reads the catalog in the language on screen", () => {
    const copy = messages(both({
  save: ["Simpan", "Save"],
}));
    function SaveProbe() {
      return <button type="button">{useText(copy).save}</button>;
    }

    const { rerender } = render(<SaveProbe />);
    expect(screen.getByRole("button", { name: "Simpan" })).toBeInTheDocument();

    rerender(
      <LocaleProvider locale="en">
        <SaveProbe />
      </LocaleProvider>,
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });
});
