import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/apiClient";
import { httpGradingGateway } from "@/lib/grading/gradingApi";
import { gradedAttempt, gradedCase, gradingResponse } from "@/test/gradingFixtures";
import type { Role } from "@/types";
import { resultMeta } from "@/test/resultMeta";
import SessionResultsReportPage from "./page";

// The page reads the id from the URL; useParams hands it over still encoded.
const params = vi.hoisted(() => ({ id: "s-1" }));
const { replace, useAuthMock } = vi.hoisted(() => ({ replace: vi.fn(), useAuthMock: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => params, useRouter: () => ({ replace }) }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));

function signedInAs(role: Role) {
  useAuthMock.mockReturnValue({
    status: "authenticated",
    user: { id: "u-1", name: "Uji", email: "u@veritask.test", role },
  });
}

// gradingApi has its own request tests (stubbed fetch); here only the page's reaction matters.
vi.mock("@/lib/grading/gradingApi", () => ({ httpGradingGateway: { results: vi.fn() } }));

const resultsRead = vi.mocked(httpGradingGateway.results);

beforeEach(() => {
  replace.mockReset();
  signedInAs("admin");
  params.id = "s-1";
  resultsRead.mockReset();
});

// PO decision: Viewer reads results under Laporan; Eksekusi stays Admin and Developer AI only.
describe("SessionResultsReportPage (PBI-14 AC8, Viewer under Laporan)", () => {
  it("sits under Laporan with its own heading", async () => {
    resultsRead.mockResolvedValue(gradingResponse());

    render(<SessionResultsReportPage />);

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "Laporan" })).toHaveAttribute("href", "/reports");
    expect(screen.getByRole("heading", { level: 1, name: "Hasil penilaian sesi" })).toBeInTheDocument();
  });

  // server#114 bff8755 sends the session label and product, so Viewer knows which session this is.
  it("names the session and its product once the result has loaded", async () => {
    resultsRead.mockResolvedValue(gradingResponse({ session_label: "Uji Coba Produk A", product_name: "Produk Uji A" }));

    render(<SessionResultsReportPage />);

    expect(await screen.findByRole("heading", { level: 1, name: "Uji Coba Produk A" })).toBeInTheDocument();
    expect(screen.getByText("Produk: Produk Uji A")).toBeInTheDocument();
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByText("Uji Coba Produk A")).toHaveAttribute("aria-current", "page");
  });

  // While loading, the breadcrumb shows a placeholder instead of a label it does not know yet.
  it("keeps the general heading while the result loads", () => {
    resultsRead.mockReturnValue(new Promise(() => {}));

    render(<SessionResultsReportPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Hasil penilaian sesi" })).toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByText("…")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  // Edge: both fields are nullable in the contract; the page falls back to its general heading.
  it("falls back to the general heading when the server sends no label or product", async () => {
    resultsRead.mockResolvedValue(gradingResponse({ session_label: null, product_name: null }));

    render(<SessionResultsReportPage />);

    await screen.findByRole("table", { name: "Skor sesi" });
    expect(screen.getByRole("heading", { level: 1, name: "Hasil penilaian sesi" })).toBeInTheDocument();
    expect(screen.queryByText(/^Produk:/)).not.toBeInTheDocument();
  });

  // Edge: a label of only spaces names nothing, so it is treated like a missing one.
  it("falls back to the general heading for a blank label", async () => {
    resultsRead.mockResolvedValue(gradingResponse({ session_label: "   ", product_name: "  " }));

    render(<SessionResultsReportPage />);

    await screen.findByRole("table", { name: "Skor sesi" });
    expect(screen.getByRole("heading", { level: 1, name: "Hasil penilaian sesi" })).toBeInTheDocument();
    expect(screen.queryByText(/^Produk:/)).not.toBeInTheDocument();
  });

  it("asks for the session id from the URL, decoded once", async () => {
    params.id = "a%2Fb";
    resultsRead.mockResolvedValue(gradingResponse());

    render(<SessionResultsReportPage />);

    await screen.findByRole("table", { name: "Skor sesi" });
    expect(resultsRead).toHaveBeenCalledWith("a/b");
  });

  // Same tables as the session detail page, since both use the SCRUM-227 components.
  it("shows the rubric version, the three scores and the case table", async () => {
    resultsRead.mockResolvedValue(gradingResponse({ cases: [gradedCase({ case_code: "KC-001" })] }));

    render(<SessionResultsReportPage />);

    expect(await screen.findByRole("table", { name: "Skor sesi" })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Skor per kasus" })).toHaveTextContent("KC-001");
    expect(resultMeta("Rubrik")).toBe("Versi 1");
  });

  // Positif (K-11, SCRUM-291, TC_87): Viewer di Laporan melihat LLM judge yang menilai sesi ini.
  it("names the LLM judge product and model in the summary", async () => {
    // Arrange
    resultsRead.mockResolvedValue(
      gradingResponse({ judge: { judge_provider_id: "j-1", name: "Judge Alfa", model_version: "alfa-2", cost_idr: null } }),
    );

    // Act
    render(<SessionResultsReportPage />);

    // Assert
    await screen.findByRole("table", { name: "Skor sesi" });
    expect(resultMeta("Penilai LLM")).toBe("Judge Alfa · alfa-2");
    // Laporan is also for roles that cannot open /admin/rubrics, so the version is not a link there.
    expect(screen.queryByRole("link", { name: "Versi 1" })).not.toBeInTheDocument();
  });

  // PO: Viewer sees scores and, on a row, the grading detail and rubric version. The question and the
  // AI's answer are out of scope (raw answers come with PBI-16 AC2), even though /results still carries them.
  it("never shows the question or the AI's answer, even with a case opened", async () => {
    const user = userEvent.setup();
    resultsRead.mockResolvedValue(
      gradingResponse({
        cases: [
          gradedCase({
            case_code: "KC-001",
            question: "Pertanyaan asli kasus",
            attempts: [gradedAttempt({ answer_text: "Jawaban AI asli" })],
          }),
        ],
      }),
    );

    render(<SessionResultsReportPage />);
    await user.click(await screen.findByRole("button", { name: /KC-001/ }));

    expect(screen.getByRole("region", { name: "Rincian KC-001" })).toHaveTextContent("Versi rubrik: v1");
    expect(document.body).not.toHaveTextContent("Pertanyaan asli kasus");
    expect(document.body).not.toHaveTextContent("Jawaban AI asli");
  });

  // PO: on a row, Viewer reads the judge's explanation and the reasons behind the score.
  it("shows Viewer the judge's explanation and the reasons when a case is opened", async () => {
    const user = userEvent.setup();
    resultsRead.mockResolvedValue(
      gradingResponse({
        cases: [
          gradedCase({
            case_code: "KC-001",
            attempts: [gradedAttempt({ explanation: "Pasal 5 tidak disebut.", reasons: ["article_not_cited"] })],
          }),
        ],
      }),
    );

    render(<SessionResultsReportPage />);
    await user.click(await screen.findByRole("button", { name: /KC-001/ }));

    const detail = screen.getByRole("region", { name: "Rincian KC-001" });
    expect(detail).toHaveTextContent("Penjelasan penilai: Pasal 5 tidak disebut.");
    expect(detail).toHaveTextContent("Alasan: Pasal tidak disebut");
  });

  // Reading only: grading stays on the session detail page for Admin.
  it("offers no Nilai on a session that has not been graded", async () => {
    resultsRead.mockRejectedValue(new ApiError(404, "GRADING_NOT_FOUND"));

    render(<SessionResultsReportPage />);

    expect(await screen.findByText("Sesi ini belum dinilai.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nilai" })).not.toBeInTheDocument();
  });

  // server#114: the results of a session that has not ended are for Admin only.
  it("explains a refusal for a session that is still running", async () => {
    resultsRead.mockRejectedValue(new ApiError(403, "FORBIDDEN"));

    render(<SessionResultsReportPage />);

    expect(await screen.findByText("Hasil penilaian sesi yang masih berjalan hanya dapat dilihat Admin.")).toBeInTheDocument();
  });

  it("says when the session does not exist", async () => {
    resultsRead.mockRejectedValue(new ApiError(404, "MEASUREMENT_NOT_FOUND"));

    render(<SessionResultsReportPage />);

    expect(await screen.findByText("Sesi tidak ditemukan. Muat ulang halaman.")).toBeInTheDocument();
  });
});

// PBI-15 AC7, AC14, PBI-17 AC1, PBI-16 AC3: a pure Viewer must not read a session's results, even by typing the URL.
describe("SessionResultsReportPage (SCRUM-227 fix: closed to a pure Viewer)", () => {
  it("sends a viewer to Laporan and renders and requests nothing", () => {
    signedInAs("viewer");
    resultsRead.mockResolvedValue(gradingResponse());

    render(<SessionResultsReportPage />);

    expect(replace).toHaveBeenCalledWith("/reports");
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    expect(resultsRead).not.toHaveBeenCalled();
  });

  it.each<Role>(["admin", "contributor", "developer_ai"])("does not redirect %s", (role) => {
    signedInAs(role);
    resultsRead.mockResolvedValue(gradingResponse());

    render(<SessionResultsReportPage />);

    expect(replace).not.toHaveBeenCalled();
    expect(resultsRead).toHaveBeenCalled();
  });

  it("waits while the role is still loading, without redirecting or requesting", () => {
    useAuthMock.mockReturnValue({ status: "loading" });
    resultsRead.mockResolvedValue(gradingResponse());

    render(<SessionResultsReportPage />);

    expect(replace).not.toHaveBeenCalled();
    expect(resultsRead).not.toHaveBeenCalled();
  });
});
