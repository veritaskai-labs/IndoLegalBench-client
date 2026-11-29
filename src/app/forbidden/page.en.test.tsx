import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import ForbiddenPage from "./page";

// SCRUM-386 (PBI-26 AC2): the 403 page follows the language, and its way back does not change.
describe("forbidden page in English", () => {
  beforeEach(() => setLanguage("en"));

  it("announces the refusal, the reason and the way back in English", () => {
    // Arrange / Act
    render(<ForbiddenPage />);

    // Assert
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("You do not have access");
    expect(alert).toHaveTextContent("Contact an Admin if you think this is a mistake.");
    expect(screen.getByRole("link", { name: "Back to the work page" })).toHaveAttribute("href", "/auth/done");
  });

  it("does not leave Indonesian text on the page", () => {
    // Arrange / Act
    render(<ForbiddenPage />);

    // Assert
    expect(screen.queryByText(/Anda tidak punya akses/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Kembali ke halaman kerja" })).not.toBeInTheDocument();
  });
});
