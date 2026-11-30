import { render, screen } from "@testing-library/react";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import userEvent from "@testing-library/user-event";
import { setLanguage } from "@/i18n/languageStore";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/apiClient";
import { saveBlob } from "@/lib/browserDownload";
import { SCORE_DOWNLOAD_REASON, type ScoreDownloadSession, type ScoreGrading } from "@/lib/runs/scoreDownload";
import type { ScoreFile } from "@/lib/runs/scoreDownloadApi";
import { ScoreDownloadButton } from "./ScoreDownloadButton";

vi.mock("@/lib/browserDownload", () => ({ saveBlob: vi.fn() }));

const save = vi.mocked(saveBlob);

function session(overrides: Partial<ScoreDownloadSession & { id: string }> = {}) {
  return {
    id: "s-1",
    status: "finished" as const,
    session_type: "automatic" as const,
    accepted_as_is_at: null,
    accepted_as_is_reason: null,
    ...overrides,
  };
}

function file(): ScoreFile {
  return { blob: new Blob(["kasus\n"], { type: "text/csv;charset=utf-8" }), fileName: "skor-s-1.csv" };
}

beforeEach(() => {
  save.mockReset();
});

describe("ScoreDownloadButton (SCRUM-329)", () => {
  it("offers Unduh skor for a finalized graded session", () => {
    render(
      <ScoreDownloadButton
        session={session({ status: "finalized", session_type: "manual" })}
        grading="graded"
        download={() => Promise.resolve(file())}
      />,
    );

    expect(screen.getByRole("button", { name: "Unduh skor" })).toBeEnabled();
    expect(screen.queryByText(SCORE_DOWNLOAD_REASON.notGraded)).not.toBeInTheDocument();
  });

  it("offers Unduh skor with no explanation when the session can be downloaded", () => {
    render(<ScoreDownloadButton session={session()} grading="graded" download={() => Promise.resolve(file())} />);

    expect(screen.getByRole("button", { name: "Unduh skor" })).toBeEnabled();
    expect(screen.queryByText(/berkas skornya/)).not.toBeInTheDocument();
  });

  it.each<[ScoreDownloadSession["status"], ScoreGrading, string]>([
    ["running", "graded", "Sesi ini belum selesai, jadi berkas skornya belum bisa diunduh. Tunggu sampai sesi selesai."],
    ["cancelled", "graded", "Sesi ini dibatalkan, jadi berkas skornya belum bisa diunduh. Lanjutkan sesi sampai selesai dulu."],
    ["failed", "graded", "Proses run sesi ini gagal, jadi tidak ada skor yang bisa diunduh. Buat sesi baru."],
    ["complete", "graded", "Sesi ini belum selesai, jadi berkas skornya belum bisa diunduh. Tunggu sampai sesi selesai."],
    ["graded", "graded", "Sesi ini belum selesai, jadi berkas skornya belum bisa diunduh. Tunggu sampai sesi selesai."],
    ["finished_with_failures", "graded", "Sesi ini selesai dengan kegagalan dan belum diterima apa adanya oleh Admin, jadi berkas skornya belum bisa diunduh."],
    ["finished", "ungraded", "Sesi ini belum dinilai, jadi berkas skornya belum bisa diunduh."],
  ])("disables the button and explains a %s session", (status, grading, reason) => {
    render(
      <ScoreDownloadButton
        session={session({ status })}
        grading={grading}
        download={() => Promise.resolve(file())}
      />,
    );

    const button = screen.getByRole("button", { name: "Unduh skor" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-describedby");
    expect(screen.getByText(reason)).toBeInTheDocument();
  });

  it("shows no reason while a finished session's grading result is still loading", () => {
    render(<ScoreDownloadButton session={session()} grading="unknown" download={() => Promise.resolve(file())} />);

    expect(screen.getByRole("button", { name: "Unduh skor" })).toBeDisabled();
    expect(screen.queryByText(SCORE_DOWNLOAD_REASON.notGraded)).not.toBeInTheDocument();
  });

  it("saves the file returned for that session id", async () => {
    const user = userEvent.setup();
    const download = vi.fn().mockResolvedValue(file());
    render(<ScoreDownloadButton session={session()} grading="graded" download={download} />);

    await user.click(screen.getByRole("button", { name: "Unduh skor" }));

    expect(download).toHaveBeenCalledTimes(1);
    expect(download).toHaveBeenCalledWith("s-1", "id");
    expect(save).toHaveBeenCalledWith(expect.any(Blob), "skor-s-1.csv");
  });

  it("asks for the English file while the interface is English", async () => {
    setLanguage("en");
    const user = userEvent.setup();
    const download = vi.fn().mockResolvedValue(file());
    render(<ScoreDownloadButton session={session()} grading="graded" download={download} />);

    await user.click(screen.getByRole("button", { name: "Download score" }));

    expect(download).toHaveBeenCalledWith("s-1", "en");
  });

  it("does not ask for a file when the session is not eligible", async () => {
    const user = userEvent.setup();
    const download = vi.fn().mockResolvedValue(file());
    render(<ScoreDownloadButton session={session({ status: "running" })} grading="graded" download={download} />);

    await user.click(screen.getByRole("button", { name: "Unduh skor" }));

    expect(download).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it("says the request failed and does not save a file when the download rejects", async () => {
    const user = userEvent.setup();
    const download = vi.fn().mockRejectedValue(new Error("Jawaban mentah bocor"));
    render(<ScoreDownloadButton session={session()} grading="graded" download={download} />);

    await user.click(screen.getByRole("button", { name: "Unduh skor" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Permintaan gagal. Coba lagi.");
    expect(screen.queryByText("Jawaban mentah bocor")).not.toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
  });

  it("shows the server refusal when the download is rejected for a known reason", async () => {
    const user = userEvent.setup();
    const message = "Sesi ini tidak berisi kasus yang boleh Anda lihat, jadi tidak ada berkas skor yang bisa diunduh.";
    const download = vi.fn().mockRejectedValue(new ApiError(409, "SCORE_FILE_NO_VISIBLE_CASES", message));
    render(<ScoreDownloadButton session={session()} grading="graded" download={download} />);

    await user.click(screen.getByRole("button", { name: "Unduh skor" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(save).not.toHaveBeenCalled();
  });

  it("does not show an unexpected server message", async () => {
    const user = userEvent.setup();
    const download = vi.fn().mockRejectedValue(new ApiError(500, "INTERNAL", "Jawaban mentah bocor"));
    render(<ScoreDownloadButton session={session()} grading="graded" download={download} />);

    await user.click(screen.getByRole("button", { name: "Unduh skor" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Permintaan gagal. Coba lagi.");
    expect(screen.queryByText("Jawaban mentah bocor")).not.toBeInTheDocument();
  });
});

describe("ScoreDownloadButton English", () => {
  it("names the button in English", () => {
    render(
      <LocaleProvider locale="en">
        <ScoreDownloadButton session={session({ status: "finalized", session_type: "manual" })} grading="graded" download={() => Promise.resolve(file())} />
      </LocaleProvider>,
    );
    expect(screen.getByRole("button", { name: "Download score" })).toBeEnabled();
  });
});
