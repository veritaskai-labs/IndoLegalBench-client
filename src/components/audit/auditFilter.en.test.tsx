import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import type { AuditActor } from "@/lib/audit/auditApi";
import { actorOptionLabel } from "@/lib/audit/actorLabel";
import { entityLabel } from "@/lib/audit/entityLabels";
import type { AuditFilter } from "@/types/audit";
import { AuditFilterBar } from "./AuditFilterBar";

const FILTER: AuditFilter = { from: "2026-07-09", to: "2026-10-07", page: 1 };
const ACTORS: AuditActor[] = [
  { id: "u1", name: "Herdayani", email: "h@veritask.test", role: "contributor", is_active: true },
  { id: "u2", name: "Roben", email: "r@veritask.test", role: "contributor", is_active: false },
];

function setup() {
  render(<AuditFilterBar value={FILTER} actors={ACTORS} minDate="2026-07-09" maxDate="2026-10-07" onChange={vi.fn()} />);
}

beforeEach(() => setLanguage("en"));

// SCRUM-386 (PBI-26 AC2): the audit log filter follows the language. Names and emails stay as written.
describe("audit filter in English", () => {
  it("labels every field in English", () => {
    // Arrange / Act
    setup();

    // Assert
    expect(screen.getByLabelText("From date")).toBeInTheDocument();
    expect(screen.getByLabelText("To date")).toBeInTheDocument();
    expect(screen.getByLabelText("Data type")).toBeInTheDocument();
    expect(screen.getByLabelText("Actor")).toBeInTheDocument();
    expect(screen.getByLabelText("Case code")).toHaveAttribute("placeholder", "e.g. UAT-PHK-001");
  });

  it("lists the data types in English, not the Indonesian names", () => {
    // Arrange / Act
    setup();

    // Assert
    const options = within(screen.getByLabelText("Data type")).getAllByRole("option").map((option) => option.textContent);
    expect(options[0]).toBe("All types");
    expect(options).toContain("Case version");
    expect(options).toContain("Call log");
    expect(options).toContain("Judge provider");
    expect(options).not.toContain("Versi kasus");
  });

  it("lists the actors with an English inactive marker and leaves names and emails as written", () => {
    // Arrange / Act
    setup();

    // Assert
    const options = within(screen.getByLabelText("Actor")).getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(["All users", "Herdayani (h@veritask.test)", "Roben (r@veritask.test) (inactive)"]);
  });
});

describe("audit labels in English", () => {
  it("names the inactive actor option in each language", () => {
    // Arrange
    const inactive = { name: "Roben", email: "r@veritask.test", is_active: false };

    // Act / Assert
    expect(actorOptionLabel(inactive, "en")).toBe("Roben (r@veritask.test) (inactive)");
    expect(actorOptionLabel(inactive, "id")).toBe("Roben (r@veritask.test) (nonaktif)");
    expect(actorOptionLabel({ ...inactive, is_active: true }, "en")).toBe("Roben (r@veritask.test)");
  });

  it("names the entity types in English and keeps an unknown type as it came", () => {
    // Arrange / Act / Assert
    expect(entityLabel("ai_product")).toBe("AI product");
    expect(entityLabel("grading_run")).toBe("grading_run");
  });
});
