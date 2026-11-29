import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/apiClient";
import { makeFakeGateway, makeRubricVersion } from "@/test/rubricFixtures";
import { RubricVersionDrawer } from "./RubricVersionDrawer";

const FULL = makeRubricVersion({
  id: "v-2",
  version_no: 2,
  effective_date: "2026-11-10",
  aspects: [
    { id: "a-1", name: "Ketepatan", grader_path: "llm", weight: "60.00", definition: "Jawaban sesuai hukum.", sort_order: 0 },
    { id: "a-2", name: "Format", grader_path: "deterministic", weight: "40.00", definition: "Struktur jawaban benar.", sort_order: 1 },
  ],
  levels: [
    { id: "l-5", score: 5, label: "Sempurna", is_passing: true, descriptors: [{ aspect_id: "a-1", aspect_name: "Ketepatan", descriptor: "Semua dasar hukum benar." }] },
    { id: "l-1", score: 1, label: "Kurang", is_passing: false, descriptors: [] },
  ],
  judge_prompt_quality: "Nilai mutu jawaban.",
  judge_prompt_format: "Nilai format jawaban.",
});

function renderDrawer(overrides: Parameters<typeof makeFakeGateway>[0] = {}, onClose = vi.fn()) {
  const gateway = makeFakeGateway({ getVersion: vi.fn().mockResolvedValue(FULL), ...overrides });
  render(<RubricVersionDrawer versionId="v-2" onClose={onClose} gateway={gateway} />);
  return { gateway, onClose };
}

async function ready() {
  return within(await screen.findByRole("article"));
}

describe("RubricVersionDrawer (SCRUM-389: detail of one version in a right sidebar)", () => {
  // Positive
  it("shows a loading state first and then the version that was chosen", async () => {
    // Arrange
    const { gateway } = renderDrawer();
    const loadingShown = screen.queryByText("Memuat detail versi…") !== null;

    // Act
    const article = await ready();

    // Assert
    expect(loadingShown).toBe(true);
    expect(screen.queryByText("Memuat detail versi…")).not.toBeInTheDocument();
    expect(gateway.getVersion).toHaveBeenCalledWith("v-2");
    expect(screen.getByRole("dialog", { name: "Detail versi rubrik" })).toBeInTheDocument();
    expect(article.getByRole("heading", { name: "Versi 2" })).toBeInTheDocument();
    expect(article.getByText("10 Nov 2026")).toBeInTheDocument();
    expect(article.getByText("Steven & Deanne")).toBeInTheDocument();
  });

  // Positive
  it("lists every aspect with its grader path, weight and definition", async () => {
    // Arrange
    renderDrawer();

    // Act
    const article = await ready();

    // Assert
    const aspects = within(article.getByRole("list", { name: "Aspek penilaian" })).getAllByRole("listitem");
    expect(aspects).toHaveLength(2);
    expect(aspects[0]).toHaveTextContent("Ketepatan");
    expect(aspects[0]).toHaveTextContent("Penilai LLM");
    expect(aspects[0]).toHaveTextContent("60%");
    expect(aspects[0]).toHaveTextContent("Jawaban sesuai hukum.");
    expect(aspects[1]).toHaveTextContent("Otomatis (aturan)");
  });

  // Positive
  it("lists the levels from the highest score with the pass mark and descriptors", async () => {
    // Arrange
    renderDrawer();

    // Act
    const article = await ready();

    // Assert
    const levels = within(article.getByRole("list", { name: "Level skor" })).getAllByRole("listitem");
    expect(levels[0]).toHaveTextContent("5 · Sempurna");
    expect(levels[0]).toHaveTextContent("Lulus");
    expect(levels[0]).toHaveTextContent("Ketepatan: Semua dasar hukum benar.");
    expect(levels[1]).toHaveTextContent("1 · Kurang");
    expect(levels[1]).toHaveTextContent("Tidak lulus");
  });

  // Positive: the Admin sees both judge prompts in full, as the ticket asks.
  it("shows both judge prompts in full", async () => {
    // Arrange
    renderDrawer();

    // Act
    const article = await ready();

    // Assert
    expect(article.getByText("Nilai mutu jawaban.")).toBeInTheDocument();
    expect(article.getByText("Nilai format jawaban.")).toBeInTheDocument();
  });

  // Edge: a version can have no aspects or levels yet; the sidebar says so instead of drawing empty lists.
  it("says so when the version has no aspects or levels", async () => {
    // Arrange
    renderDrawer({ getVersion: vi.fn().mockResolvedValue(makeRubricVersion({ id: "v-2", version_no: 2 })) });

    // Act
    const article = await ready();

    // Assert
    expect(article.getByText("Belum ada aspek.")).toBeInTheDocument();
    expect(article.getByText("Belum ada level.")).toBeInTheDocument();
  });

  // Negative
  it("says the version was not found on a 404", async () => {
    // Arrange
    renderDrawer({ getVersion: vi.fn().mockRejectedValue(new ApiError(404, "NOT_FOUND")) });

    // Act
    const message = await screen.findByText("Versi rubrik tidak ditemukan.");

    // Assert
    expect(message).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  // Negative + edge: a failure offers try again, and it asks the server once more.
  it("offers try again after a failure and shows the version when it works", async () => {
    // Arrange
    const user = userEvent.setup();
    const getVersion = vi.fn().mockRejectedValueOnce(new ApiError(500, "INTERNAL_ERROR")).mockResolvedValueOnce(FULL);
    renderDrawer({ getVersion });
    await screen.findByText(/Detail versi rubrik gagal dimuat/);

    // Act
    await user.click(screen.getByRole("button", { name: "Coba lagi" }));

    // Assert
    await waitFor(() => expect(screen.getByRole("heading", { name: "Versi 2" })).toBeInTheDocument());
    expect(getVersion).toHaveBeenCalledTimes(2);
  });

  // Positive
  it("closes from the header button and from the footer button", async () => {
    // Arrange
    const user = userEvent.setup();
    const { onClose } = renderDrawer();
    await ready();

    // Act
    await user.click(screen.getByRole("button", { name: "Tutup detail versi" }));
    await user.click(screen.getByRole("button", { name: "Tutup" }));

    // Assert
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
