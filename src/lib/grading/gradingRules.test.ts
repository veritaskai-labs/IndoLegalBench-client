import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/apiClient";
import type { Role } from "@/types";
import type { SessionStatus } from "@/types/measurement";
import {
  canGrade,
  canSeeGradedSessions,
  estimateErrorMessage,
  gradeErrorMessage,
  gradedAtSortValue,
  gradingFailureMessage,
  isNotGraded,
  judgeLabel,
  reportRunHref,
  resultJudgeText,
  reportRunStatusLabel,
  rubricVersionSortValue,
  resultsErrorMessage,
  runResultsErrorMessage,
  runsErrorMessage,
  sessionsErrorMessage,
} from "./gradingRules";

/*
 * Test design for canGrade: Input Space Partitioning with Base Choice Coverage.
 * Characteristics and blocks:
 *   role     : admin* | developer_ai | viewer | contributor | null (still loading)
 *   status   : finished* | finished_with_failures | running | queued | paused | cancelled | failed
 *   archived : no* | yes
 *   graded   : no* | yes
 * (* = base choice). The base test takes every base block; each other test changes one
 * characteristic to one other block, so a failure points at that one characteristic.
 */
const BASE = {
  session: { status: "finished" as SessionStatus, archived_at: null as string | null },
  role: "admin" as Role | null,
  graded: false,
};

describe("canGrade (PBI-14 AC6, server#114 ensure_session_gradable)", () => {
  it("offers Nilai to Admin on a finished, unarchived session that has not been graded (base choice)", () => {
    expect(canGrade(BASE)).toBe(true);
  });

  // server#114 GRADABLE_SESSION_STATUSES: running, finished, finished_with_failures.
  it.each<SessionStatus>(["finished_with_failures", "running"])("offers it on a %s session too", (status) => {
    expect(canGrade({ ...BASE, session: { ...BASE.session, status } })).toBe(true);
  });

  it.each<SessionStatus>(["queued", "paused", "cancelled", "failed"])(
    "does not offer it on a %s session, which the server refuses with 409",
    (status) => {
      expect(canGrade({ ...BASE, session: { ...BASE.session, status } })).toBe(false);
    },
  );

  // Only Admin may trigger grading; the server still answers 403 to anyone else.
  it.each<Role | null>(["developer_ai", "viewer", "contributor", null])("hides it from %s", (role) => {
    expect(canGrade({ ...BASE, role })).toBe(false);
  });

  it("does not offer it on an archived session", () => {
    expect(canGrade({ ...BASE, session: { ...BASE.session, archived_at: "2026-11-07T03:00:00Z" } })).toBe(false);
  });

  // Once there is a result, grading again is "Nilai ulang dengan versi terbaru" from SCRUM-228.
  it("leaves a session that already has a result to the re-grade button", () => {
    expect(canGrade({ ...BASE, graded: true })).toBe(false);
  });
});

describe("isNotGraded", () => {
  it("recognises the 404 the server sends before the first grading", () => {
    expect(isNotGraded(new ApiError(404, "GRADING_NOT_FOUND"))).toBe(true);
  });

  // Negative: a missing session is a real error, not an empty result.
  it.each([
    ["a missing session", new ApiError(404, "MEASUREMENT_NOT_FOUND")],
    ["a refusal", new ApiError(403, "FORBIDDEN")],
    ["a network error", new TypeError("Failed to fetch")],
  ])("does not treat %s as not graded", (_name, error) => {
    expect(isNotGraded(error)).toBe(false);
  });
});

describe("gradeErrorMessage", () => {
  it.each([
    [new ApiError(409, "SESSION_NOT_GRADABLE"), "Sesi ini belum bisa dinilai. Hanya sesi yang berjalan atau sudah selesai yang bisa dinilai."],
    [new ApiError(409, "SESSION_ARCHIVED"), "Sesi yang sudah diarsipkan tidak bisa dinilai."],
    [new ApiError(404, "MEASUREMENT_NOT_FOUND"), "Sesi tidak ditemukan. Muat ulang halaman."],
    // gradeSession is silentForbidden, so a 403 (role changed while the page was open) lands here.
    [new ApiError(403, "FORBIDDEN"), "Hanya Admin yang bisa memicu penilaian. Muat ulang halaman."],
    // Re-grading with a chosen version (AC7): the chosen version can be gone.
    [new ApiError(404, "RUBRIC_VERSION_NOT_FOUND"), "Versi rubrik yang dipilih tidak ditemukan. Muat ulang halaman."],
    // server#114 (session_grade.py) answers 409 when no rubric version is active. Retrying can't fix
    // that, so the message says what has to happen first (review on #77).
    [new ApiError(409, "RUBRIC_NOT_ACTIVE"), "Belum ada versi rubrik yang aktif. Aktifkan satu versi rubrik dulu, lalu nilai lagi."],
    [new ApiError(409, "NOT_COMPLETE"), "Semua kasus dan percobaan harus terisi sebelum sesi manual dapat dinilai."],
    // SCRUM-280: the chosen judge was turned off or is not an automatic product any more.
    [new ApiError(422, "JUDGE_NOT_ELIGIBLE"), "Penilai yang dipilih tidak aktif atau bukan produk otomatis. Pilih penilai lain."],
    [new ApiError(409, "MANUAL_SESSION_STATUS_INVALID"), "Status sesi manual tidak valid untuk dinilai."],
    [new ApiError(409, "ANSWERS_CHANGED_DURING_GRADING"), "Jawaban berubah selama proses penilaian berjalan. Muat ulang dan coba lagi."],
  ])("explains %s", (error, message) => {
    expect(gradeErrorMessage(error)).toBe(message);
  });

  it.each([
    ["an unknown code", new ApiError(500, "INTERNAL_ERROR")],
    ["a network error", new TypeError("Failed to fetch")],
    ["a non-error value", "boom"],
  ])("falls back to a retry message for %s", (_name, error) => {
    expect(gradeErrorMessage(error)).toBe("Penilaian gagal. Coba lagi.");
  });
});

describe("resultsErrorMessage (AC8)", () => {
  // server#114: the results of a running session are for Admin only.
  it("explains that only Admin sees results while the session runs", () => {
    expect(resultsErrorMessage(new ApiError(403, "FORBIDDEN"))).toBe(
      "Hasil penilaian sesi yang masih berjalan hanya dapat dilihat Admin.",
    );
  });

  it("explains a missing session", () => {
    expect(resultsErrorMessage(new ApiError(404, "MEASUREMENT_NOT_FOUND"))).toBe("Sesi tidak ditemukan. Muat ulang halaman.");
  });

  it.each([
    ["an unknown code", new ApiError(500, "INTERNAL_ERROR")],
    ["a network error", new TypeError("Failed to fetch")],
  ])("falls back to a retry message for %s", (_name, error) => {
    expect(resultsErrorMessage(error)).toBe("Gagal memuat hasil penilaian. Coba lagi.");
  });
});

describe("sessionsErrorMessage (AC8, Laporan list)", () => {
  // server#133 list_graded_sessions: Admin, Viewer and Contributor may list graded sessions.
  it("explains that only Admin, Viewer and Contributor may see the list", () => {
    expect(sessionsErrorMessage(new ApiError(403, "FORBIDDEN"))).toBe(
      "Daftar hasil penilaian hanya dapat dilihat Admin, Viewer, dan Kontributor.",
    );
  });

  it.each([
    ["an unknown code", new ApiError(500, "INTERNAL_ERROR")],
    ["a network error", new TypeError("Failed to fetch")],
  ])("falls back to a retry message for %s", (_name, error) => {
    expect(sessionsErrorMessage(error)).toBe("Gagal memuat daftar sesi yang dinilai. Coba lagi.");
  });
});

// A pure Viewer sees test scores only (PBI-15 AC7, AC14, PBI-17 AC1) and no case content (PBI-16 AC3), so the list of
// graded sessions is not offered to them. The API stays the real gate (AGENTS.md: hiding alone is not enough).
describe("canSeeGradedSessions (SCRUM-227 fix: hidden from a pure Viewer)", () => {
  it.each<[Role, boolean]>([
    ["admin", true],
    ["viewer", false],
    ["contributor", true],
    ["developer_ai", false],
  ])("answers %s with %s", (role, allowed) => {
    expect(canSeeGradedSessions(role)).toBe(allowed);
  });

  it("offers nothing while the role is still loading", () => {
    expect(canSeeGradedSessions(null)).toBe(false);
  });
});

describe("runsErrorMessage (GET /measurements/{id}/grading-runs, PBI-14 AC7)", () => {
  it.each([
    // The history is Admin only (server#122); a role change while the page is open lands here.
    [new ApiError(403, "FORBIDDEN"), "Riwayat penilaian hanya dapat dilihat Admin. Muat ulang halaman."],
    [new ApiError(404, "MEASUREMENT_NOT_FOUND"), "Sesi tidak ditemukan. Muat ulang halaman."],
    // SCRUM-283: opening one run that no longer belongs to this session.
    [new ApiError(404, "GRADING_RUN_NOT_FOUND"), "Hasil penilaian ini tidak ditemukan. Muat ulang halaman."],
  ])("explains %s", (error, message) => {
    expect(runsErrorMessage(error)).toBe(message);
  });

  it.each([
    ["an unknown code", new ApiError(500, "INTERNAL_ERROR")],
    ["a network error", new TypeError("Failed to fetch")],
    ["a non-error value", "boom"],
  ])("falls back to a retry message for %s", (_name, error) => {
    expect(runsErrorMessage(error)).toBe("Gagal memuat riwayat penilaian. Coba lagi.");
  });
});

describe("estimateErrorMessage (PBI-14 AC6)", () => {
  it.each([
    [new ApiError(422, "JUDGE_PRICING_MISSING"), "Harga token penilai ini belum lengkap, jadi biayanya belum bisa diperkirakan. Lengkapi harga di halaman Produk AI."],
    [new ApiError(422, "JUDGE_NOT_CONFIGURED"), "Sesi ini belum punya penilai LLM dan belum ada yang dipilih."],
    [new ApiError(404, "JUDGE_PROVIDER_NOT_FOUND"), "Produk penilai tidak ditemukan atau bukan produk AI otomatis. Muat ulang halaman."],
    // Same codes and words as the grade request, so the estimate and the grading never disagree.
    [new ApiError(422, "JUDGE_NOT_ELIGIBLE"), "Penilai yang dipilih tidak aktif atau bukan produk otomatis. Pilih penilai lain."],
    [new ApiError(404, "RUBRIC_VERSION_NOT_FOUND"), "Versi rubrik yang dipilih tidak ditemukan. Muat ulang halaman."],
    [new ApiError(409, "SESSION_ARCHIVED"), "Sesi yang sudah diarsipkan tidak bisa dinilai."],
    [new ApiError(409, "NOT_COMPLETE"), "Semua kasus dan percobaan harus terisi sebelum sesi manual dapat dinilai."],
    [new ApiError(403, "FORBIDDEN"), "Hanya Admin yang bisa memicu penilaian. Muat ulang halaman."],
  ])("explains %s", (error, message) => {
    expect(estimateErrorMessage(error)).toBe(message);
  });

  it.each([
    ["an unknown code", new ApiError(500, "INTERNAL_ERROR")],
    ["a network error", new TypeError("Failed to fetch")],
    ["a non-error value", "boom"],
  ])("falls back to a retry message for %s", (_name, error) => {
    expect(estimateErrorMessage(error)).toBe("Perkiraan biaya gagal dimuat. Coba lagi.");
  });
});

describe("judgeLabel (Laporan, LLM judge column)", () => {
  it("names the judge product and the model it reported", () => {
    expect(judgeLabel({ judge_provider_id: "j-1", name: "Judge Alfa", model_version: "alfa-2" })).toBe("Judge Alfa · alfa-2");
  });

  // Edge: the judge gave no answer, so no model was reported.
  it("shows the product name alone when no model was reported", () => {
    expect(judgeLabel({ judge_provider_id: "j-1", name: "Judge Alfa", model_version: null })).toBe("Judge Alfa");
  });

  it("shows the model alone when the product name is missing", () => {
    expect(judgeLabel({ judge_provider_id: "j-1", name: null, model_version: "alfa-2" })).toBe("alfa-2");
  });

  it("says the judge is unknown when the product has neither a name nor a model", () => {
    expect(judgeLabel({ judge_provider_id: "j-1", name: null, model_version: null })).toBe("Judge tidak diketahui");
  });

  // Edge: runs graded before the judge was recorded have no judge at all.
  it.each([null, undefined])("returns null for a run without a judge (%s)", (judge) => {
    expect(judgeLabel(judge)).toBeNull();
  });
});

describe("resultJudgeText (K-11, SCRUM-291: LLM judge di ringkasan hasil penilaian)", () => {
  // Positif: klien melihat nama produk dan model yang menilai, sesuai permintaan K-11.
  it("names the judge product and the model", () => {
    // Arrange
    const judge = { judge_provider_id: "j-1", name: "Judge Alfa", model_version: "alfa-2" };

    // Act
    const text = resultJudgeText(judge);

    // Assert
    expect(text).toBe("Judge Alfa · alfa-2");
  });

  // Edge: judge gagal menjawab sehingga model tidak dilaporkan; nama produknya tetap tampil.
  it("shows the product name alone when no model was reported", () => {
    // Arrange
    const judge = { judge_provider_id: "j-1", name: "Judge Alfa", model_version: null };

    // Act
    const text = resultJudgeText(judge);

    // Assert
    expect(text).toBe("Judge Alfa");
  });

  // Edge: produk judge sudah dihapus dan modelnya tidak tercatat, tetapi run-nya memang punya judge.
  it("says the judge is unknown when it has neither a name nor a model", () => {
    // Arrange
    const judge = { judge_provider_id: "j-1", name: null, model_version: null };

    // Act
    const text = resultJudgeText(judge);

    // Assert
    expect(text).toBe("Judge tidak diketahui");
  });

  // Negatif: run lama dinilai sebelum judge dicatat; ringkasan menyebutnya, bukan menampilkan kosong.
  it.each([null, undefined])("says the judge was not recorded for a run without a judge (%s)", (judge) => {
    // Act
    const text = resultJudgeText(judge);

    // Assert
    expect(text).toBe("tidak tercatat");
  });
});

describe("reportRunHref (Laporan, open the clicked run)", () => {
  it("points at the run under its session", () => {
    expect(reportRunHref({ session_id: "s-1", grading_run_id: "run-9" })).toBe("/reports/sessions/s-1/runs/run-9");
  });

  // Security: both ids come from the server, so neither may change the path.
  it("encodes both ids", () => {
    expect(reportRunHref({ session_id: "a/b?c", grading_run_id: "x#y" })).toBe("/reports/sessions/a%2Fb%3Fc/runs/x%23y");
  });
});

describe("reportRunStatusLabel", () => {
  it.each([
    ["completed", true, "Terbaru"],
    ["completed", false, "Sebelumnya"],
    ["failed", true, "Gagal dinilai"],
    ["failed", false, "Gagal dinilai"],
  ])("labels a %s run (latest: %s) as %s", (status, isLatest, expected) => {
    expect(reportRunStatusLabel({ status, is_latest: isLatest })).toBe(expected);
  });
});

describe("runResultsErrorMessage (open one run under Laporan)", () => {
  it.each([
    ["FORBIDDEN", "Hasil penilaian sesi yang masih berjalan hanya dapat dilihat Admin."],
    ["MEASUREMENT_NOT_FOUND", "Sesi tidak ditemukan. Muat ulang halaman."],
    ["GRADING_RUN_NOT_FOUND", "Hasil penilaian ini tidak ditemukan. Muat ulang halaman."],
  ])("explains %s", (code, message) => {
    expect(runResultsErrorMessage(new ApiError(404, code))).toBe(message);
  });

  it("falls back to a general message for an unknown error", () => {
    expect(runResultsErrorMessage(new TypeError("Failed to fetch"))).toBe("Gagal memuat hasil penilaian. Coba lagi.");
  });
});

describe("gradingFailureMessage (K-19, SCRUM-290: alasan run gagal dari error_code)", () => {
  const NOTHING_SAVED = "Tidak ada hasil yang tersimpan.";

  // Positive: every code the server stores in grading_run_progress.error_code has its own sentence.
  it.each([
    ["judge_not_configured", "Penilai LLM belum dipilih untuk penilaian ini. Pilih penilai LLM lalu coba lagi."],
    ["judge_unavailable", "Penilai LLM tidak dapat dihubungi. Periksa produknya di halaman Produk AI lalu coba lagi."],
    ["judge_pricing_missing", "Harga token produk penilai LLM belum lengkap. Lengkapi harga masuk dan keluar di halaman Produk AI."],
    ["judge_budget_exhausted", "Anggaran bulanan produk penilai LLM habis. Tambah anggarannya di halaman Produk AI atau pilih penilai lain."],
    ["judge_incomplete", "Penilai LLM tidak memberi penilaian yang lengkap. Coba nilai ulang."],
    ["NO_SCORE", "Tidak ada jawaban yang dapat diberi skor, misalnya karena semua jawaban kosong atau ditolak."],
    ["GRADING_INTERRUPTED", "Penilaian terhenti di tengah jalan karena layanan penilai berhenti."],
    ["SESSION_ARCHIVED", "Sesi diarsipkan saat penilaian berjalan."],
    ["ANSWERS_CHANGED_DURING_GRADING", "Jawaban berubah saat penilaian berjalan."],
    ["GRADING_ERROR", "Terjadi kesalahan saat menilai."],
  ])("explains %s and says nothing was saved", (code, reason) => {
    expect(gradingFailureMessage(code)).toBe(`${reason} ${NOTHING_SAVED}`);
  });

  // Negative and edge: a code this client does not know yet must not hide the failure or leak the raw code.
  it.each([["SOMETHING_NEW"], [""], [null], [undefined]])("falls back to a general sentence for %j", (code) => {
    expect(gradingFailureMessage(code)).toBe(NOTHING_SAVED);
  });
});

describe("rubricVersionSortValue (SCRUM-392, sort Versi rubrik di Laporan)", () => {
  it("turns v2 and v10 into numbers so v2 sorts before v10", () => {
    // Arrange
    const versions = ["v10", "v2", "v1"];

    // Act
    const sorted = [...versions].sort((a, b) => Number(rubricVersionSortValue(a)) - Number(rubricVersionSortValue(b)));

    // Assert
    expect(sorted).toEqual(["v1", "v2", "v10"]);
  });

  it("reads the version number case-insensitively", () => {
    expect(rubricVersionSortValue("V8")).toBe(8);
  });

  // Edge: a label that is not vN keeps its text, so it still sorts instead of becoming NaN.
  it("keeps a label that is not vN as it is", () => {
    expect(rubricVersionSortValue("draft")).toBe("draft");
  });

  it("keeps an empty label as it is", () => {
    expect(rubricVersionSortValue("")).toBe("");
  });
});

describe("gradedAtSortValue (SCRUM-392, sort Dinilai di Laporan)", () => {
  it("returns the time in milliseconds so the order follows the clock", () => {
    expect(gradedAtSortValue("2026-11-07T03:00:00Z")).toBe(Date.parse("2026-11-07T03:00:00Z"));
  });

  // The same instant written with another offset is the same value, which text order would get wrong.
  it("gives the same value for one instant written with different offsets", () => {
    expect(gradedAtSortValue("2026-11-07T10:00:00+07:00")).toBe(gradedAtSortValue("2026-11-07T03:00:00Z"));
  });

  it("returns null for a time that cannot be read, so the row goes last", () => {
    expect(gradedAtSortValue("bukan tanggal")).toBeNull();
  });
});
