import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithLanguageSwitch } from "@/test/renderWithLanguageSwitch";
import { ToastProvider } from "@/components/ui/Toast";
import { useRegulationTypes } from "@/hooks/useRegulationTypes";
import { ApiError, apiFetch } from "@/lib/apiClient";
import { getCase, getCaseCompleteness, updateCase } from "@/lib/cases/caseApi";
import { getOpenCaseVersion, listCaseVersions, startCaseVersion } from "@/lib/cases/versionApi";
import { findCaseReview } from "@/lib/reviews/reviewApi";
import { session } from "@/test/authMock";
import { makeCaseReview, makeSlot, makeVerdictView } from "@/test/reviewFixtures";
import { makeSummary } from "@/test/versionFixtures";
import type { CaseCompleteness, CaseRead } from "@/types/case";
import EditCasePage from "./page";
import { changeSplitTag } from "@/lib/cases/splitTagApi";
import { submitForReview } from "@/lib/cases/submitApi";
import { previewLegalRefs } from "@/lib/cases/legalRefPreviewApi";

const CASE_ID = "22222222-2222-2222-2222-222222222222";

const { params, push, replace } = vi.hoisted(() => ({
  params: { id: "" },
  push: vi.fn(),
  replace: vi.fn(),
}));
const confirmMock = vi.fn();

// The page reads the case id from the URL and navigates back to the suite;
// there is no Next router in tests.
vi.mock("next/navigation", () => ({
  useParams: () => params,
  useRouter: () => ({ push, replace }),
}));

// useSuiteName fetches the suite for the breadcrumb label.
vi.mock("@/lib/apiClient", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/apiClient")>();
  return { ...actual, apiFetch: vi.fn() };
});

// getCase/updateCase have their own request-level tests; here we only care
// how the page reacts to what they return.
vi.mock("@/lib/cases/caseApi", () => ({
  getCase: vi.fn(),
  getCaseCompleteness: vi.fn(),
  updateCase: vi.fn(),
}));

// Daftar jenis peraturan datang dari server; di sini hook-nya diganti supaya test tidak butuh jaringan.
vi.mock("@/hooks/useRegulationTypes", () => ({ useRegulationTypes: vi.fn() }));

// Pratinjau rujukan (SCRUM-162) punya test sendiri; di sini hanya dicek bahwa halaman memberi case id.
vi.mock("@/lib/cases/legalRefPreviewApi", () => ({ previewLegalRefs: vi.fn() }));

// Who is signed in decides whether the "Edit (buat versi baru)" button is offered.
vi.mock("@/hooks/useAuth", async () => await import("@/test/authMock"));

vi.mock("@/lib/cases/submitApi", () => ({ submitForReview: vi.fn() }));

vi.mock("@/lib/cases/versionApi", () => ({
  startCaseVersion: vi.fn(),
  listCaseVersions: vi.fn(),
  getOpenCaseVersion: vi.fn(),
}));

// The feedback section reads the review of the case; the review calls have their own tests.
vi.mock("@/lib/reviews/reviewApi", () => ({ findCaseReview: vi.fn() }));

const reviewMock = vi.mocked(findCaseReview);

// The PATCH itself is tested in splitTagApi.test.ts; here only the page's reaction matters.
vi.mock("@/lib/cases/splitTagApi", () => ({ changeSplitTag: vi.fn() }));

const changeTagMock = vi.mocked(changeSplitTag);
const getCaseMock = vi.mocked(getCase);
const startVersionMock = vi.mocked(startCaseVersion);
const listVersionsMock = vi.mocked(listCaseVersions);
const openDraftMock = vi.mocked(getOpenCaseVersion);
const updateCaseMock = vi.mocked(updateCase);
const completenessMock = vi.mocked(getCaseCompleteness);
const submitMock = vi.mocked(submitForReview);

function savedCase(overrides: Partial<CaseRead> = {}): CaseRead {
  return {
    id: CASE_ID,
    suite_id: "11111111-1111-1111-1111-111111111111",
    case_code: "ILB-PT-0142",
    identity: {
      title: "Pemberitahuan PHK",
      question: "Wajib?",
      category: null,
    },
    legal_refs: [
      {
        kind: "structured",
        free_text: null,
        display_text: "Pasal 151 UU 13/2003",
        links: [
          {
            form: "pasal",
            connector: "none",
            regulation_type: "uu",
            number: "13",
            year: 2003,
            about: null,
            pasal: "151",
            angka: null,
            ayat: null,
            huruf: null,
          },
        ],
      },
    ],
    answer_criteria: {
      must_contain: [],
      must_not_contain: [],
      expected_conclusion: null,
    },
    split_tag: "dev",
    origin: "manual",
    status: "draft",
    completeness_pct: 83,
    was_dev: false,
    version: 1,
    created_at: "2026-09-29T00:00:00Z",
    updated_at: "2026-09-29T00:00:00Z",
    ...overrides,
  };
}

function completeness(
  overrides: Partial<CaseCompleteness> = {},
): CaseCompleteness {
  return {
    is_complete: false,
    ready_for_review: false,
    pct: 83,
    missing: [
      {
        field: "answer_criteria",
        message: "Butuh minimal satu kriteria jawaban.",
      },
    ],
    legal_ref_count: 1,
    ...overrides,
  };
}

function renderPage() {
  return render(
    <ToastProvider>
      <EditCasePage />
    </ToastProvider>,
  );
}

function toast() {
  return screen.getByRole("status", { name: "Notifikasi" });
}

function save() {
  return screen.getByRole("button", { name: "Simpan draf" });
}

beforeEach(() => {
  vi.mocked(previewLegalRefs).mockReset().mockResolvedValue([]);
  params.id = CASE_ID;
  session.role = "contributor";
  startVersionMock.mockReset();
  listVersionsMock.mockReset();
  // An author on an approved case reads the history to learn who created it.
  listVersionsMock.mockResolvedValue([]);
  // Most cases have no draft open: the server answers 404 NO_OPEN_VERSION.
  openDraftMock.mockReset();
  openDraftMock.mockRejectedValue(new ApiError(404, "NO_OPEN_VERSION"));
  reviewMock.mockReset();
  reviewMock.mockResolvedValue(null);
  getCaseMock.mockReset();
  updateCaseMock.mockReset();
  completenessMock.mockReset();
  completenessMock.mockResolvedValue(completeness());
  submitMock.mockReset();
  push.mockReset();
  replace.mockReset();
  vi.mocked(apiFetch).mockResolvedValue({ name: "Suite Ketenagakerjaan" });
  vi.mocked(useRegulationTypes).mockReturnValue({
    status: "ready",
    types: [{ code: "uu", label: "Undang-undang", singkatan: "UU", is_active: true }],
    reload: vi.fn(),
  });
  confirmMock.mockReset().mockReturnValue(true);
  vi.stubGlobal("confirm", confirmMock);
});

describe("EditCasePage loading", () => {
  // Positive
  it("shows a loading state while the case is being read", () => {
    getCaseMock.mockReturnValue(new Promise(() => undefined));
    renderPage();

    expect(screen.getByText("Memuat kasus…")).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Identitas" }),
    ).not.toBeInTheDocument();
  });

  it("preserves unsaved edits to an existing case when the language changes", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    renderWithLanguageSwitch(<ToastProvider><EditCasePage /></ToastProvider>);

    const title = await screen.findByLabelText("Judul");
    expect(title).toHaveValue("Pemberitahuan PHK");
    await user.type(title, " direvisi");
    await user.click(screen.getByRole("button", { name: "English" }));

    expect(screen.getByRole("button", { name: "Save draft" })).toBeVisible();
    expect(screen.getByLabelText("Title")).toHaveValue("Pemberitahuan PHK direvisi");
    expect(getCaseMock).toHaveBeenCalledTimes(1);
    expect(updateCaseMock).not.toHaveBeenCalled();
  });

  it("shows the case code, the Draft badge, and the prefilled editor once loaded", async () => {
    getCaseMock.mockResolvedValue(savedCase());
    renderPage();

    expect(
      await screen.findByRole("heading", { name: "ILB-PT-0142" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toHaveValue("Pemberitahuan PHK");
    expect(getCaseMock).toHaveBeenCalledWith(CASE_ID);
  });

  it.each([
    ["in_review", "Dalam tinjauan"],
    ["needs_revision", "Perlu revisi"],
    ["approved", "Disetujui"],
  ] as const)("labels status %s as %s", async (status, label) => {
    getCaseMock.mockResolvedValue(savedCase({ status }));
    renderPage();

    expect(await screen.findByText(label)).toBeInTheDocument();
  });

  // Negative
  it("says the case was not found on 404, without a retry button", async () => {
    getCaseMock.mockRejectedValue(
      new ApiError(404, "NOT_FOUND", "Kasus tidak ditemukan"),
    );
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Kasus tidak ditemukan.",
    );
    expect(
      screen.queryByRole("button", { name: "Coba lagi" }),
    ).not.toBeInTheDocument();
  });

  it("offers a way back to the suites list when the case is not found", async () => {
    getCaseMock.mockRejectedValue(new ApiError(404, "not_found"));
    renderPage();

    expect(
      await screen.findByRole("link", { name: "Kembali ke Suites" }),
    ).toHaveAttribute("href", "/suites");
  });

  it("offers a retry when loading fails for another reason, and loads on retry", async () => {
    const user = userEvent.setup();
    getCaseMock
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(savedCase());
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Gagal memuat kasus.",
    );
    await user.click(screen.getByRole("button", { name: "Coba lagi" }));

    expect(
      await screen.findByRole("heading", { name: "ILB-PT-0142" }),
    ).toBeInTheDocument();
    expect(getCaseMock).toHaveBeenCalledTimes(2);
  });

  // Corner
  it("decodes the case id from the URL once", async () => {
    params.id = "a%2Fb";
    getCaseMock.mockResolvedValue(savedCase());
    renderPage();

    await screen.findByRole("heading", { name: "ILB-PT-0142" });
    expect(getCaseMock).toHaveBeenCalledWith("a/b");
  });
});

describe("EditCasePage legal reference preview (SCRUM-162)", () => {
  it("previews the citations of an editable case with its case id", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase());

    // Act
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    // Assert
    await waitFor(() =>
      expect(vi.mocked(previewLegalRefs)).toHaveBeenCalledWith(
        expect.any(Array),
        CASE_ID,
        expect.any(AbortSignal),
      ),
    );
  });
});

describe("EditCasePage breadcrumb and session", () => {
  // Perilaku lama tanpa test di staging; ditutup karena halaman ini disentuh SCRUM-162.
  it("goes back to the suites list from the breadcrumb", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    // Act
    await user.click(
      within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByRole("button", {
        name: "Suite dan kasus",
      }),
    );

    // Assert
    expect(push).toHaveBeenCalledWith("/suites");
  });

  it("goes to the case's suite from the breadcrumb", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    // Act
    await user.click(await screen.findByRole("button", { name: "Suite Ketenagakerjaan" }));

    // Assert
    expect(push).toHaveBeenCalledWith("/suites/11111111-1111-1111-1111-111111111111");
  });

  // Edge: sesi belum selesai dimuat, jadi belum ada peran untuk tombol Admin.
  it("shows the editor without the Admin tag button while the session is still loading", async () => {
    // Arrange
    session.role = null;
    getCaseMock.mockResolvedValue(savedCase());

    // Act
    renderPage();

    // Assert
    expect(await screen.findByRole("heading", { name: "ILB-PT-0142" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ubah tag" })).not.toBeInTheDocument();
  });
});

describe("EditCasePage saving", () => {
  // Positive
  it("puts the edited case, shows a toast, and refills the form from the server reply", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    updateCaseMock.mockResolvedValue(
      savedCase({
        identity: {
          title: "Judul dari server",
          question: "Wajib?",
          category: null,
        },
      }),
    );
    renderPage();
    const title = await screen.findByLabelText("Judul");

    await user.clear(title);
    await user.type(title, "Judul baru");
    await user.click(save());

    expect(updateCaseMock).toHaveBeenCalledTimes(1);
    expect(updateCaseMock.mock.calls[0]?.[0]).toBe(CASE_ID);
    expect(updateCaseMock.mock.calls[0]?.[1]).toMatchObject({
      identity: { title: "Judul baru" },
    });
    expect(toast()).toHaveTextContent("Perubahan tersimpan");
    await waitFor(() =>
      expect(screen.getByLabelText("Judul")).toHaveValue("Judul dari server"),
    );
    expect(getCaseMock).toHaveBeenCalledTimes(1);
  });

  // Unsaved changes: text in the header plus the browser prompt.
  it("warns about unsaved changes after an edit and stops warning after saving", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    updateCaseMock.mockResolvedValue(savedCase());
    renderPage();
    const title = await screen.findByLabelText("Judul");

    await user.type(title, "!");

    expect(
      screen.getByText("Ada perubahan yang belum disimpan"),
    ).toBeInTheDocument();
    const leaving = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);

    await user.click(save());

    await waitFor(() =>
      expect(
        screen.queryByText("Ada perubahan yang belum disimpan"),
      ).not.toBeInTheDocument(),
    );
    const leavingAgain = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(leavingAgain);
    expect(leavingAgain.defaultPrevented).toBe(false);
  });

  it("shows no unsaved-changes warning right after loading", async () => {
    getCaseMock.mockResolvedValue(savedCase());
    renderPage();

    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    expect(
      screen.queryByText("Ada perubahan yang belum disimpan"),
    ).not.toBeInTheDocument();
  });

  // Negative: server errors, same mapping as the new-case page.
  it("shows 409 CASE_CODE_TAKEN under ID kasus and keeps the unsaved warning", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    updateCaseMock.mockRejectedValue(
      new ApiError(
        409,
        "CASE_CODE_TAKEN",
        "Kode kasus 'X-1' sudah dipakai di suite 'test1'",
      ),
    );
    renderPage();
    const code = await screen.findByLabelText("ID kasus");

    await user.clear(code);
    await user.type(code, "X-1");
    await user.click(save());

    await waitFor(() =>
      expect(screen.getByLabelText("ID kasus")).toHaveAccessibleDescription(
        "Kode kasus 'X-1' sudah dipakai di suite 'test1'",
      ),
    );
    expect(
      screen.getByText("Ada perubahan yang belum disimpan"),
    ).toBeInTheDocument();
    expect(toast()).toBeEmptyDOMElement();
  });

  it("shows a 422 on the exact legal reference row", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    updateCaseMock.mockRejectedValue(
      new ApiError(
        422,
        "FIELD_REQUIRED",
        "Pasal wajib diisi untuk bentuk Pasal.",
        "legal_refs[0].links[0].pasal",
      ),
    );
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    await user.click(save());

    const row = screen.getByRole("group", { name: "Rujukan 1" });
    await waitFor(() =>
      expect(within(row).getByLabelText("Pasal")).toHaveAccessibleDescription(
        "Pasal wajib diisi untuk bentuk Pasal.",
      ),
    );
  });

  it("shows a banner when saving fails for a reason that is not a field", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    updateCaseMock.mockRejectedValue(new ApiError(500, "UNKNOWN_ERROR"));
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    await user.click(save());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Gagal menyimpan kasus. Coba lagi.",
    );
    expect(toast()).toBeEmptyDOMElement();
  });

  // Corner: retry after a failed save
  it("clears the banner when the next save succeeds", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    updateCaseMock
      .mockRejectedValueOnce(new ApiError(500, "UNKNOWN_ERROR"))
      .mockResolvedValueOnce(savedCase());
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    await user.click(save());
    await screen.findByRole("alert");
    await user.click(save());

    await waitFor(() =>
      expect(toast()).toHaveTextContent("Perubahan tersimpan"),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("EditCasePage completeness (SCRUM-109)", () => {
  // Positive: AC4, AC7
  it("shows the completeness the server computed for this case", async () => {
    getCaseMock.mockResolvedValue(savedCase());
    renderPage();

    const indicator = await screen.findByRole("region", {
      name: "Kelengkapan kasus",
    });
    expect(
      await within(indicator).findByText("Kelengkapan 83%"),
    ).toBeInTheDocument();
    expect(
      within(indicator).getByText("Butuh minimal satu kriteria jawaban."),
    ).toBeInTheDocument();
    expect(completenessMock).toHaveBeenCalledWith(CASE_ID);
  });

  it("asks the server again after a save, showing the loading state meanwhile", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    updateCaseMock.mockResolvedValue(savedCase());
    let finish: (value: CaseCompleteness) => void = () => undefined;
    completenessMock.mockResolvedValueOnce(completeness()).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    renderPage();
    await screen.findByText("Kelengkapan 83%");

    await user.click(save());

    expect(
      await screen.findByText("Menghitung kelengkapan…"),
    ).toBeInTheDocument();
    finish(
      completeness({
        pct: 100,
        is_complete: true,
        ready_for_review: true,
        missing: [],
      }),
    );
    expect(await screen.findByText("Siap diajukan review")).toBeInTheDocument();
    expect(completenessMock).toHaveBeenCalledTimes(2);
  });

  // Negative: the editor still works when only the indicator fails.
  it("keeps the editor usable when the completeness request fails, and retries", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    completenessMock
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(completeness());
    renderPage();

    expect(
      await screen.findByText(/Gagal memuat kelengkapan kasus/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Coba lagi" }));

    expect(await screen.findByText("Kelengkapan 83%")).toBeInTheDocument();
  });

  describe("EditCasePage navigation (SCRUM-128)", () => {
    const SUITE_PATH = "/suites/11111111-1111-1111-1111-111111111111";

    // Positive
    it("shows the breadcrumb down to the case code", async () => {
      getCaseMock.mockResolvedValue(savedCase());
      renderPage();

      const nav = await screen.findByRole("navigation", { name: "Breadcrumb" });
      expect(nav).toHaveTextContent("Suite");
      expect(nav).toHaveTextContent("ILB-PT-0142");
    });

    // Positive
    it("goes back to the suite when nothing has changed", async () => {
      const user = userEvent.setup();
      getCaseMock.mockResolvedValue(savedCase());
      renderPage();

      await user.click(
        await screen.findByRole("button", { name: "Kembali ke suite" }),
      );

      expect(push).toHaveBeenCalledWith(SUITE_PATH);
      expect(confirmMock).not.toHaveBeenCalled();
    });

    // Negative
    it("asks before leaving with unsaved changes, and stays when the author cancels", async () => {
      const user = userEvent.setup();
      confirmMock.mockReturnValue(false);
      getCaseMock.mockResolvedValue(savedCase());
      renderPage();

      await user.type(await screen.findByLabelText(/judul/i), "x");
      await user.click(
        screen.getByRole("button", { name: "Kembali ke suite" }),
      );

      expect(confirmMock).toHaveBeenCalled();
      expect(push).not.toHaveBeenCalled();
    });

    // Positive
    it("leaves when the author confirms", async () => {
      const user = userEvent.setup();
      confirmMock.mockReturnValue(true);
      getCaseMock.mockResolvedValue(savedCase());
      renderPage();

      await user.type(await screen.findByLabelText(/judul/i), "x");
      await user.click(
        screen.getByRole("button", { name: "Kembali ke suite" }),
      );

      expect(push).toHaveBeenCalledWith(SUITE_PATH);
    });
  });
});

describe("EditCasePage locked versions (SCRUM-138)", () => {
  const startButton = () =>
    screen.findByRole("button", { name: "Edit (buat versi baru)" });
  const noStartButton = () =>
    screen.queryByRole("button", { name: "Edit (buat versi baru)" });

  // Version 1 was written by the signed-in user (id u1), so the author is the creator.
  beforeEach(() => {
    listVersionsMock.mockResolvedValue([makeSummary(1), makeSummary(2)]);
  });

  // Positive: AC1 and AC6
  it("locks an approved case and offers to start a new version that will be reviewed again", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();
    const notice = await screen.findByRole("region", {
      name: "Versi terkunci",
    });

    // Assert
    expect(notice).toHaveTextContent("ditinjau ulang");
    expect(await startButton()).toBeEnabled();
    expect(screen.getByLabelText("Judul")).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: "Simpan draf" }),
    ).not.toBeInTheDocument();
  });

  it("fills the editor from the new draft, not from the approved case, and unlocks it", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    startVersionMock.mockResolvedValue(
      savedCase({
        status: "draft",
        version: 2,
        identity: {
          title: "Judul draf versi 2",
          question: "Wajib?",
          category: null,
        },
      }),
    );
    renderPage();
    await screen.findByRole("region", { name: "Versi terkunci" });

    // Act
    await user.click(await startButton());

    // Assert
    expect(startVersionMock).toHaveBeenCalledWith(CASE_ID);
    expect(await screen.findByLabelText("Judul")).toHaveValue(
      "Judul draf versi 2",
    );
    expect(screen.getByLabelText("Judul")).toBeEnabled();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(save()).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Versi terkunci" }),
    ).not.toBeInTheDocument();
    expect(toast()).toHaveTextContent("Versi baru dibuat");
    expect(getCaseMock).toHaveBeenCalledTimes(1);
  });

  // Negative: a draft can still appear after the lookup, for example when someone else starts it.
  it("keeps the case locked and shows the reason when a version is already in progress", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    startVersionMock.mockRejectedValue(
      new ApiError(409, "VERSION_IN_PROGRESS"),
    );
    renderPage();
    await screen.findByRole("region", { name: "Versi terkunci" });

    // Act
    await user.click(await startButton());

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sudah ada versi baru yang sedang dikerjakan atau ditinjau.",
    );
    expect(screen.getByLabelText("Judul")).toBeDisabled();
  });

  // Negative: the server only lets the creator or an admin fork, so another author gets no button.
  it("keeps the case locked without a start button for an author who did not create it", async () => {
    // Arrange
    listVersionsMock.mockResolvedValue([
      makeSummary(1, { author: { id: "u2", name: "Penulis lain" } }),
      makeSummary(2, { author: { id: "u1", name: "Aileen" } }),
    ]);
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();
    await screen.findByRole("region", { name: "Versi terkunci" });
    await waitFor(() => expect(listVersionsMock).toHaveBeenCalledWith(CASE_ID));

    // Assert
    expect(noStartButton()).not.toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toBeDisabled();
  });

  // Positive: an admin may fork any approved case, so no history lookup is needed.
  it("offers the start button to an admin without asking who created the case", async () => {
    // Arrange
    session.role = "admin";
    listVersionsMock.mockResolvedValue([
      makeSummary(1, { author: { id: "u2", name: "Penulis lain" } }),
    ]);
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();
    await screen.findByRole("region", { name: "Versi terkunci" });

    // Assert
    expect(await startButton()).toBeEnabled();
    expect(listVersionsMock).not.toHaveBeenCalled();
  });

  // Edge: if the creator cannot be told, the button stays hidden and the server remains the gate.
  it("keeps the button hidden for an author when the history cannot be read", async () => {
    // Arrange
    listVersionsMock.mockRejectedValue(new ApiError(500, "INTERNAL_ERROR"));
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();
    await screen.findByRole("region", { name: "Versi terkunci" });
    await waitFor(() => expect(listVersionsMock).toHaveBeenCalledWith(CASE_ID));

    // Assert
    expect(noStartButton()).not.toBeInTheDocument();
  });

  it.each(["viewer"] as const)(
    "shows the approved case without a start button to the %s",
    async (role) => {
      // Arrange
      session.role = role;
      getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

      // Act
      renderPage();
      await screen.findByRole("region", { name: "Versi terkunci" });

      // Assert
      expect(
        screen.queryByRole("button", { name: "Edit (buat versi baru)" }),
      ).not.toBeInTheDocument();
      expect(screen.getByLabelText("Judul")).toBeDisabled();
    },
  );

  // Edge: a case in review is read only too, but cannot be forked.
  it("locks a case in review without offering a new version", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "in_review" }));

    // Act
    renderPage();
    const notice = await screen.findByRole("region", {
      name: "Versi terkunci",
    });

    // Assert
    expect(notice).toHaveTextContent("sedang ditinjau");
    expect(
      screen.queryByRole("button", { name: "Edit (buat versi baru)" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toBeDisabled();
  });

  // Edge: drafts keep working exactly as before.
  it("shows neither the notice nor a lock on a draft", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "draft" }));

    // Act
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    // Assert
    expect(
      screen.queryByRole("region", { name: "Versi terkunci" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toBeEnabled();
  });
});

describe("EditCasePage reopening the draft (SCRUM-138)", () => {
  const startButton = () =>
    screen.findByRole("button", { name: "Edit (buat versi baru)" });
  const noStartButton = () =>
    screen.queryByRole("button", { name: "Edit (buat versi baru)" });
  const draftOf = (title: string) =>
    savedCase({
      status: "draft",
      version: 2,
      identity: { title, question: "Wajib?", category: null },
    });

  // Version 1 was written by the signed-in user (id u1), so the author is the creator.
  beforeEach(() => {
    listVersionsMock.mockResolvedValue([makeSummary(1), makeSummary(2)]);
  });

  // Positive: the reported bug. GET returns the approved case, the draft comes from its own endpoint.
  it("opens the draft the creator already started instead of the locked approved case", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    openDraftMock.mockResolvedValue(draftOf("Judul draf versi 2"));

    // Act
    renderPage();

    // Assert: the approved text shows first, then the editor switches to the draft.
    expect(await screen.findByDisplayValue("Judul draf versi 2")).toBeEnabled();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(save()).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Versi terkunci" }),
    ).not.toBeInTheDocument();
    expect(noStartButton()).not.toBeInTheDocument();
    expect(openDraftMock).toHaveBeenCalledWith(CASE_ID);
  });

  it("opens the draft for an admin without asking who created the case", async () => {
    // Arrange
    session.role = "admin";
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    openDraftMock.mockResolvedValue(draftOf("Judul draf versi 2"));

    // Act
    renderPage();

    // Assert
    expect(await screen.findByDisplayValue("Judul draf versi 2")).toBeEnabled();
    expect(listVersionsMock).not.toHaveBeenCalled();
  });

  it("saves the reopened draft as a normal edit", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    openDraftMock.mockResolvedValue(draftOf("Judul draf versi 2"));
    updateCaseMock.mockResolvedValue(draftOf("Judul hasil sunting"));
    renderPage();
    const title = await screen.findByDisplayValue("Judul draf versi 2");

    // Act
    await user.clear(title);
    await user.type(title, "Judul hasil sunting");
    await user.click(save());

    // Assert
    await waitFor(() => expect(updateCaseMock).toHaveBeenCalledTimes(1));
    expect(updateCaseMock.mock.calls[0]?.[0]).toBe(CASE_ID);
    expect(updateCaseMock.mock.calls[0]?.[1].identity.title).toBe(
      "Judul hasil sunting",
    );
    expect(await screen.findByLabelText("Judul")).toHaveValue(
      "Judul hasil sunting",
    );
    expect(toast()).toHaveTextContent("Perubahan tersimpan");
    expect(startVersionMock).not.toHaveBeenCalled();
  });

  // Edge: no draft yet, so the approved case stays locked with the start button.
  it("keeps the approved case locked with the start button when there is no draft", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();
    await screen.findByRole("region", { name: "Versi terkunci" });

    // Assert
    expect(await startButton()).toBeEnabled();
    expect(screen.getByLabelText("Judul")).toBeDisabled();
    expect(openDraftMock).toHaveBeenCalledWith(CASE_ID);
  });

  // Edge: clicking before the lookup ends would answer 409 VERSION_IN_PROGRESS.
  it("does not offer the start button until the draft lookup has finished", async () => {
    // Arrange
    let finishLookup!: (error: unknown) => void;
    openDraftMock.mockReturnValue(
      new Promise((_, reject) => {
        finishLookup = reject;
      }),
    );
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    renderPage();
    await screen.findByRole("region", { name: "Versi terkunci" });
    await waitFor(() => expect(openDraftMock).toHaveBeenCalledWith(CASE_ID));

    // Act
    expect(noStartButton()).not.toBeInTheDocument();
    finishLookup(new ApiError(404, "NO_OPEN_VERSION"));

    // Assert
    expect(await startButton()).toBeEnabled();
  });

  // Negative: every 403 sends the user to /forbidden, so an author who is not the creator is not asked.
  it("does not ask for the draft of an author who did not create the case", async () => {
    // Arrange
    listVersionsMock.mockResolvedValue([
      makeSummary(1, { author: { id: "u2", name: "Penulis lain" } }),
    ]);
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();
    await screen.findByRole("region", { name: "Versi terkunci" });
    await waitFor(() => expect(listVersionsMock).toHaveBeenCalledWith(CASE_ID));

    // Assert
    expect(openDraftMock).not.toHaveBeenCalled();
    expect(noStartButton()).not.toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toBeDisabled();
  });

  // Edge: GET already returns the open version when nothing is approved yet.
  it("does not look for a draft on a case that is not approved", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "draft" }));

    // Act
    renderPage();
    await screen.findByLabelText("Judul");

    // Assert
    expect(openDraftMock).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Judul")).toBeEnabled();
  });

  // Negative: if the lookup fails the page must not guess, and must offer a retry.
  it("shows why the draft could not be loaded, hides the start button, and retries", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    openDraftMock.mockRejectedValueOnce(new ApiError(500, "INTERNAL_ERROR"));
    openDraftMock.mockResolvedValueOnce(draftOf("Judul draf versi 2"));
    renderPage();

    // Act
    const alert = await screen.findByRole("alert");

    // Assert
    expect(alert).toHaveTextContent("Gagal memuat draf versi baru. Coba lagi.");
    expect(noStartButton()).not.toBeInTheDocument();
    await user.click(within(alert).getByRole("button", { name: /coba lagi/i }));
    expect(await screen.findByDisplayValue("Judul draf versi 2")).toBeEnabled();
  });
});

describe("EditCasePage version history tab (SCRUM-138)", () => {
  const historyTab = () => screen.getByRole("tab", { name: "Riwayat versi" });

  // Positive: AC2
  it("opens the version history from the tab", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    listVersionsMock.mockResolvedValue([
      {
        version_no: 1,
        status: "approved",
        author: { id: "u1", name: "Aileen" },
        created_at: "2026-10-03T07:05:00Z",
        changed: [],
      },
    ]);
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    // Act
    await user.click(historyTab());

    // Assert
    expect(
      await screen.findByRole("row", { name: /Versi 1/ }),
    ).toBeInTheDocument();
    expect(listVersionsMock).toHaveBeenCalledWith(CASE_ID);
    expect(screen.getByRole("tab", { name: "Riwayat versi" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  // Edge: the history is only requested when somebody looks at it.
  it("does not ask for the history until the tab is opened", async () => {
    // Arrange
    session.role = "viewer";
    getCaseMock.mockResolvedValue(savedCase());

    // Act
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    // Assert
    expect(listVersionsMock).not.toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: "Editor" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  // Edge: switching tabs must not throw away what the author typed.
  it("keeps unsaved edits when the author looks at the history and comes back", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    listVersionsMock.mockResolvedValue([]);
    renderPage();
    const title = await screen.findByLabelText("Judul");
    await user.clear(title);
    await user.type(title, "Judul belum disimpan");

    // Act
    await user.click(historyTab());
    await screen.findByText("Belum ada riwayat versi");
    await user.click(screen.getByRole("tab", { name: "Editor" }));

    // Assert
    expect(screen.getByLabelText("Judul")).toHaveValue("Judul belum disimpan");
    expect(
      screen.getByText("Ada perubahan yang belum disimpan"),
    ).toBeInTheDocument();
  });

  // Negative
  it("shows the error inside the tab without breaking the editor", async () => {
    // Arrange
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase());
    listVersionsMock.mockRejectedValue(new ApiError(500, "INTERNAL_ERROR"));
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    // Act
    await user.click(historyTab());

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Gagal memuat riwayat versi.",
    );
    await user.click(screen.getByRole("tab", { name: "Editor" }));
    expect(screen.getByLabelText("Judul")).toBeEnabled();
  });

  // Edge: every role may read the history (the server allows it).
  it.each(["contributor", "admin", "viewer"] as const)(
    "lets the %s open the history",
    async (role) => {
      // Arrange
      const user = userEvent.setup();
      session.role = role;
      getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
      listVersionsMock.mockResolvedValue([]);
      renderPage();
      await screen.findByRole("heading", { name: "ILB-PT-0142" });

      // Act
      await user.click(historyTab());

      // Assert
      expect(
        await screen.findByText("Belum ada riwayat versi"),
      ).toBeInTheDocument();
    },
  );
});

describe("EditCasePage submit for review (SCRUM-148)", () => {
  const submitButton = () =>
    screen.getByRole("button", { name: "Ajukan review" });
  const noSubmitButton = () =>
    screen.queryByRole("button", { name: "Ajukan review" });

  const SUBMITTED = {
    case_id: CASE_ID,
    version: 1,
    status: "in_review" as const,
    round_no: 1,
    round_status: "awaiting_assignment",
  };

  const ready = () =>
    completeness({
      pct: 100,
      is_complete: true,
      ready_for_review: true,
      missing: [],
    });

  // Version 1 was written by the signed-in user (id u1), so the author is the creator.
  beforeEach(() => {
    listVersionsMock.mockResolvedValue([makeSummary(1)]);
    getCaseMock.mockResolvedValue(savedCase({ status: "draft" }));
    completenessMock.mockResolvedValue(ready());
    submitMock.mockResolvedValue(SUBMITTED);
  });

  // Positive: AC1
  it("submits the case for review and shows the new status", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("button", { name: "Ajukan review" });

    await user.click(submitButton());

    expect(submitMock).toHaveBeenCalledWith(CASE_ID);
    expect(await screen.findByText("Dalam tinjauan")).toBeInTheDocument();
    expect(toast()).toHaveTextContent("Kasus diajukan untuk direview");
  });

  // AC1: the button only opens once the server says the case is ready.
  it("keeps the button disabled while the case is not ready", async () => {
    completenessMock.mockResolvedValue(completeness());
    renderPage();
    
    expect(
      await screen.findByRole("button", { name: "Ajukan review" }),
    ).toHaveAttribute("aria-disabled", "true");
  });

  it("requires a saved dev/test tag before submitting a copied draft", async () => {
    const user = userEvent.setup();
    getCaseMock.mockResolvedValue(savedCase({ origin: "duplicate", split_tag: null }));
    completenessMock.mockResolvedValue(completeness({
      missing: [{ field: "split_tag", message: "Pilih tag dev atau test." }],
    }));
    renderPage();

    const submit = await screen.findByRole("button", { name: "Ajukan review" });
    expect(screen.getByText("Belum ditetapkan")).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    for (const tag of screen.getAllByRole("radio")) expect(tag).not.toBeChecked();
    expect(submit).toHaveAttribute("aria-disabled", "true");
    await user.click(submit);
    expect(submitMock).not.toHaveBeenCalled();
  });

  // Negative: the server only accepts the submission from the contributor who wrote the case,
  // so a viewer must not see an enabled button and learn that on click.
  it("does not offer the button to the viewer", async () => {
    session.role = "viewer";
    renderPage();
    await screen.findByText("Siap diajukan review");

    expect(noSubmitButton()).not.toBeInTheDocument();
  });

  // Negative: version 1 was written by somebody else.
  it("does not offer the button to an author who did not write the case", async () => {
    listVersionsMock.mockResolvedValue([
      makeSummary(1, { author: { id: "u2", name: "Penulis lain" } }),
    ]);
    renderPage();
    await waitFor(() => expect(listVersionsMock).toHaveBeenCalledWith(CASE_ID));

    expect(noSubmitButton()).not.toBeInTheDocument();
  });

  // Negative: a case already in review cannot be submitted again (409 VERSION_NOT_SUBMITTABLE).
  it("does not offer the button on a case that is already in review", async () => {
    getCaseMock.mockResolvedValue(savedCase({ status: "in_review" }));
    renderPage();
    await screen.findByText("Dalam tinjauan");

    expect(noSubmitButton()).not.toBeInTheDocument();
  });
  // Corner: kelengkapan dihitung dari data tersimpan, jadi tombol bisa aktif
  // padahal form kotor — dan pengajuan akan mengirim versi tersimpan.
  it("holds the button while the editor has unsaved changes", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("button", { name: "Ajukan review" });

    await user.type(await screen.findByLabelText("Judul"), "!");
    
    expect(submitButton()).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByText("Simpan perubahan dulu sebelum mengajukan."),
    ).toBeInTheDocument();
  });
  // AC1: setelah diajukan, kartu kelengkapan tidak lagi mengajak mengajukan.
  it("stops calling the case ready once it has been submitted", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("button", { name: "Ajukan review" });

    await user.click(submitButton());

    expect(await screen.findByText("Dalam tinjauan")).toBeInTheDocument();
    expect(screen.queryByText("Siap diajukan review")).not.toBeInTheDocument();
  });
  // Negative: kasus sudah diajukan dari tab lain. Pesan saja tidak cukup — badge
  // tetap "Draft" dan form masih bisa diedit, lalu simpan berikutnya kena VERSION_LOCKED.
  // Temuan Ka Steven: tombol di bawah formulir, di samping Simpan draf, tidak lagi di atas.
  it("puts the button in the bar next to Simpan draf, below the form", async () => {
    // Arrange / Act
    renderPage();
    await screen.findByRole("button", { name: "Ajukan review" });

    // Assert
    const bar = screen.getByRole("group", { name: "Aksi kasus" });
    expect(within(bar).getByRole("button", { name: "Simpan draf" })).toBeInTheDocument();
    expect(within(bar).getByRole("button", { name: "Ajukan review" })).toBeInTheDocument();
    const lastSection = screen.getByRole("group", { name: "Tag dev/test" });
    expect(
      lastSection.compareDocumentPosition(submitButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps the save hint inside the bar while the editor has unsaved changes", async () => {
    // Arrange
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("button", { name: "Ajukan review" });

    // Act
    await user.type(screen.getByLabelText("Judul"), " baru");

    // Assert
    const bar = screen.getByRole("group", { name: "Aksi kasus" });
    expect(within(bar).getByText("Simpan perubahan dulu sebelum mengajukan.")).toBeInTheDocument();
  });

  // Negative: nothing to save or submit on a case that is already in review
  it("shows no bar on a case that is already in review", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "in_review" }));

    // Act
    renderPage();
    await screen.findByText("Dalam tinjauan");

    // Assert
    expect(screen.queryByRole("group", { name: "Aksi kasus" })).not.toBeInTheDocument();
  });

  it("reads the case again and shows the real status after a stale submission", async () => {
    const user = userEvent.setup();
    getCaseMock
      .mockResolvedValueOnce(savedCase({ status: "draft" }))
      .mockResolvedValue(savedCase({ status: "in_review" }));
    submitMock.mockRejectedValue(new ApiError(409, "VERSION_NOT_SUBMITTABLE"));
    renderPage();
    await screen.findByRole("button", { name: "Ajukan review" });

    await user.click(submitButton());

    expect(await screen.findByText("Dalam tinjauan")).toBeInTheDocument();
    expect(getCaseMock).toHaveBeenCalledTimes(2);
  });
});

describe("EditCasePage dev/test tag (PBI-9, SCRUM-165)", () => {
  const changeButton = () => screen.queryByRole("button", { name: "Ubah tag" });

  beforeEach(() => {
    changeTagMock.mockReset();
  });

  // Positive
  it("shows the tag next to the status", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ split_tag: "test", was_dev: true, status: "approved" }));

    // Act
    renderPage();

    // Assert
    const header = await screen.findByRole("banner");
    expect(within(header).getByText("Test set")).toBeInTheDocument();
    expect(within(header).getByText("pernah dev set")).toBeInTheDocument();
  });

  it("lets an admin change the tag of an approved case and shows the new tag", async () => {
    // Arrange
    session.role = "admin";
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    changeTagMock.mockResolvedValue(savedCase({ status: "approved", split_tag: "test", was_dev: true }));
    const user = userEvent.setup();
    renderPage();

    // Act
    await user.click(await screen.findByRole("button", { name: "Ubah tag" }));
    await user.click(screen.getByRole("radio", { name: "Test set" }));
    await user.click(screen.getByRole("checkbox", { name: /Saya paham/ }));
    await user.click(screen.getByRole("button", { name: "Simpan tag" }));

    // Assert
    expect(changeTagMock).toHaveBeenCalledWith(CASE_ID, "test", true);
    const header = screen.getByRole("banner");
    expect(await within(header).findByText("pernah dev set")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(toast()).toHaveTextContent("Tag kasus diubah");
  });

  it("keeps the open draft on screen after an admin changes the tag", async () => {
    // Arrange: the server answers with the approved version, the page shows draft v2
    session.role = "admin";
    listVersionsMock.mockResolvedValue([makeSummary(1), makeSummary(2)]);
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    openDraftMock.mockResolvedValue(savedCase({ status: "draft", version: 2 }));
    changeTagMock.mockResolvedValue(savedCase({ status: "approved", split_tag: "test", was_dev: true }));
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("button", { name: "Simpan draf" });

    // Act
    await user.click(screen.getByRole("button", { name: "Ubah tag" }));
    await user.click(screen.getByRole("radio", { name: "Test set" }));
    await user.click(screen.getByRole("checkbox", { name: /Saya paham/ }));
    await user.click(screen.getByRole("button", { name: "Simpan tag" }));

    // Assert
    const header = screen.getByRole("banner");
    expect(await within(header).findByText("Test set")).toBeInTheDocument();
    expect(within(header).getByText("Draft")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan draf" })).toBeInTheDocument();
  });

  it("locks the tag in the editor of a later draft", async () => {
    // Arrange
    listVersionsMock.mockResolvedValue([makeSummary(1), makeSummary(2)]);
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    openDraftMock.mockResolvedValue(savedCase({ status: "draft", version: 2 }));

    // Act
    renderPage();

    // Assert
    expect(await screen.findByText(/Tag dikunci setelah kasus disetujui/)).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  // Negative
  it("does not offer the change to an author", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();

    // Assert
    await screen.findByRole("banner");
    expect(changeButton()).not.toBeInTheDocument();
  });

  it("does not offer the change before approval, when the author picks the tag in the form", async () => {
    // Arrange
    session.role = "admin";
    getCaseMock.mockResolvedValue(savedCase({ status: "draft", version: 1 }));

    // Act
    renderPage();

    // Assert
    await screen.findByRole("button", { name: "Simpan draf" });
    expect(changeButton()).not.toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
  });
});

describe("EditCasePage change tag button (UAT feedback)", () => {
  // Edge: the form reloads after a tag change, so unsaved edits would be lost.
  it("disables the change and says why while there are unsaved edits", async () => {
    // Arrange
    session.role = "admin";
    listVersionsMock.mockResolvedValue([makeSummary(1), makeSummary(2)]);
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    openDraftMock.mockResolvedValue(savedCase({ status: "draft", version: 2 }));
    const user = userEvent.setup();
    renderPage();
    // Wait for the draft: typing into the approved form first would be discarded when it loads.
    await screen.findByRole("button", { name: "Simpan draf" });

    // Act
    await user.type(screen.getByLabelText("Judul"), " baru");

    // Assert
    expect(screen.getByRole("button", { name: "Ubah tag" })).toBeDisabled();
    expect(screen.getByText("Simpan perubahan dulu untuk mengubah tag")).toBeInTheDocument();
  });
});

describe("EditCasePage tag changed by an Admin meanwhile (review of #30)", () => {
  it("keeps the author on the page with their edits and asks for a reload", async () => {
    // Arrange: the author's form still has the old tag, the server answers 409
    listVersionsMock.mockResolvedValue([makeSummary(1), makeSummary(2)]);
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    openDraftMock.mockResolvedValue(savedCase({ status: "draft", version: 2 }));
    updateCaseMock.mockRejectedValue(new ApiError(409, "SPLIT_TAG_LOCKED", "server text"));
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("button", { name: "Simpan draf" });
    await user.type(screen.getByLabelText("Judul"), " baru");

    // Act
    await user.click(save());

    // Assert
    expect(await screen.findByText(/baru saja diubah Admin/)).toBeInTheDocument();
    expect(screen.getByLabelText("Judul")).toHaveValue("Pemberitahuan PHK baru");
    expect(push).not.toHaveBeenCalled();
  });

  it("closes the change tag dialog on cancel without saving", async () => {
    // Arrange
    session.role = "admin";
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Ubah tag" }));

    // Act
    await user.click(screen.getByRole("button", { name: "Batal" }));

    // Assert
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(changeTagMock).not.toHaveBeenCalled();
  });
});

describe("EditCasePage dev/test tag QA (SCRUM-166)", () => {
  const header = () => screen.getByRole("banner");

  async function changeTo(user: ReturnType<typeof userEvent.setup>, label: string, confirm: boolean) {
    await user.click(screen.getByRole("button", { name: "Ubah tag" }));
    await user.click(screen.getByRole("radio", { name: label }));
    if (confirm) await user.click(screen.getByRole("checkbox", { name: /Saya paham/ }));
    await user.click(screen.getByRole("button", { name: "Simpan tag" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  }

  beforeEach(() => {
    session.role = "admin";
    changeTagMock.mockReset();
  });

  // Edge: ticket scenario "Admin membatalkan dialog peringatan -> tag tidak berubah"
  it("keeps the tag when the admin cancels after reading the warning", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "approved", split_tag: "dev" }));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole("button", { name: "Ubah tag" }));
    await user.click(screen.getByRole("radio", { name: "Test set" }));
    expect(screen.getByRole("alert")).toHaveTextContent("sudah pernah dipakai sebagai dev set");
    await user.click(screen.getByRole("checkbox", { name: /Saya paham/ }));

    // Act
    await user.click(screen.getByRole("button", { name: "Batal" }));

    // Assert
    expect(within(header()).getByText("Dev set")).toBeInTheDocument();
    expect(within(header()).queryByText("pernah dev set")).not.toBeInTheDocument();
    expect(changeTagMock).not.toHaveBeenCalled();
  });

  // Edge: ticket scenario dev -> test -> dev (-> test), the marker never disappears on the server
  it("shows the dev set marker again after the tag goes dev, test, dev, test", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "approved", split_tag: "dev" }));
    changeTagMock
      .mockResolvedValueOnce(savedCase({ status: "approved", split_tag: "test", was_dev: true }))
      .mockResolvedValueOnce(savedCase({ status: "approved", split_tag: "dev", was_dev: true }))
      .mockResolvedValueOnce(savedCase({ status: "approved", split_tag: "test", was_dev: true }));
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole("button", { name: "Ubah tag" });

    // Act + Assert, one step at a time
    await changeTo(user, "Test set", true);
    expect(within(header()).getByText("pernah dev set")).toBeInTheDocument();

    await changeTo(user, "Dev set", false);
    expect(within(header()).getByText("Dev set")).toBeInTheDocument();
    expect(within(header()).queryByText("pernah dev set")).not.toBeInTheDocument();

    await changeTo(user, "Test set", true);
    expect(within(header()).getByText("pernah dev set")).toBeInTheDocument();
    expect(changeTagMock.mock.calls.map(([, tag, confirm]) => [tag, confirm])).toEqual([
      ["test", true],
      ["dev", false],
      ["test", true],
    ]);
  });
});

describe("EditCasePage reviewer feedback (SCRUM-149)", () => {
  const feedback = () => screen.findByRole("region", { name: "Catatan peninjau" });
  const noFeedback = () => screen.queryByRole("region", { name: "Catatan peninjau" });
  const decidedRevision = () =>
    makeCaseReview({
      status: "decided",
      decision: "revise",
      reviewers: [
        makeSlot({
          reviewer: { id: "r1", name: "Anisa P." },
          verdict: makeVerdictView({ decision: "revise", comment: "Pasal 151 salah" }),
        }),
      ],
    });

  // Version 1 was written by the signed-in user (id u1), so the author is the creator.
  beforeEach(() => {
    listVersionsMock.mockResolvedValue([makeSummary(1)]);
    reviewMock.mockResolvedValue(decidedRevision());
  });

  // Positive: AC5, the author sees what the reviewers asked for.
  it("shows the reviewers' comments on a case that needs revision to the author who created it", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "needs_revision" }));

    // Act
    renderPage();
    const section = await feedback();

    // Assert
    expect(within(section).getByText("Anisa P.")).toBeInTheDocument();
    expect(within(section).getByText("Pasal 151 salah")).toBeInTheDocument();
    expect(reviewMock).toHaveBeenCalledWith(CASE_ID);
  });

  // Positive: an admin reads any review, creator or not.
  it("shows the comments to an admin", async () => {
    // Arrange
    session.role = "admin";
    getCaseMock.mockResolvedValue(savedCase({ status: "needs_revision" }));

    // Act
    renderPage();
    const section = await feedback();

    // Assert
    expect(within(section).getByText("Pasal 151 salah")).toBeInTheDocument();
  });

  // Positive: the case still needs revision, so the editor stays open next to the comments.
  it("keeps the editor open next to the comments", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "needs_revision" }));

    // Act
    renderPage();
    await feedback();

    // Assert
    expect(screen.getByLabelText("Judul")).toBeEnabled();
    expect(save()).toBeEnabled();
  });

  // Edge: a Contributor who is neither the author nor assigned. The server has no review for them.
  it("shows nothing for a Contributor the server has no review for", async () => {
    // Arrange
    reviewMock.mockResolvedValue(null);
    getCaseMock.mockResolvedValue(savedCase({ status: "needs_revision" }));

    // Act
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });
    await waitFor(() => expect(reviewMock).toHaveBeenCalledWith(CASE_ID));

    // Assert
    expect(noFeedback()).not.toBeInTheDocument();
  });

  // Positive: AC3, the comments stay readable on every status, for example after approval.
  it.each(["draft", "in_review"] as const)("shows the comments on a %s case too", async (status) => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status }));

    // Act
    renderPage();

    // Assert
    expect(await feedback()).toHaveTextContent("Pasal 151 salah");
  });

  // Positive: after approval the comment is a button that opens the read-only drawer.
  it("turns the comment into a button on an approved case", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();
    const section = await feedback();

    // Assert
    expect(section).not.toHaveTextContent("Pasal 151 salah");
    expect(within(section).getByRole("button", { name: "Lihat komentar" })).toBeInTheDocument();
  });

  // Negative
  it.each(["viewer"] as const)("shows nothing and asks for nothing to the %s role", async (role) => {
    // Arrange
    session.role = role;
    getCaseMock.mockResolvedValue(savedCase({ status: "needs_revision" }));

    // Act
    renderPage();
    await screen.findByRole("heading", { name: "ILB-PT-0142" });

    // Assert
    expect(noFeedback()).not.toBeInTheDocument();
    expect(reviewMock).not.toHaveBeenCalled();
  });

  // Edge: the comments are help, the author can still work on the case without them.
  it("keeps the editor usable when the comments cannot be loaded, and retries", async () => {
    // Arrange
    reviewMock.mockRejectedValueOnce(new ApiError(500, "INTERNAL"));
    reviewMock.mockResolvedValueOnce(decidedRevision());
    getCaseMock.mockResolvedValue(savedCase({ status: "needs_revision" }));
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Gagal memuat penilaian kasus. Coba lagi.");

    // Act
    expect(screen.getByLabelText("Judul")).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Coba lagi" }));

    // Assert
    expect(await feedback()).toHaveTextContent("Pasal 151 salah");
    expect(reviewMock).toHaveBeenCalledTimes(2);
  });
});

describe("EditCasePage for Developer AI (SCRUM-184)", () => {
  // Negative: the editor reads completeness, versions and drafts, which are 403 for this role.
  it("sends developer AI to the read page without calling the editor routes", () => {
    // Arrange
    session.role = "developer_ai";
    getCaseMock.mockResolvedValue(savedCase({ status: "approved" }));

    // Act
    renderPage();

    // Assert
    expect(replace).toHaveBeenCalledWith(`/cases/${CASE_ID}`);
    expect(getCaseMock).not.toHaveBeenCalled();
    expect(completenessMock).not.toHaveBeenCalled();
    expect(openDraftMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Simpan draf" })).not.toBeInTheDocument();
  });

  // Positive
  it("keeps the author in the editor", async () => {
    // Arrange
    getCaseMock.mockResolvedValue(savedCase());

    // Act
    renderPage();

    // Assert
    expect(await screen.findByRole("button", { name: "Simpan draf" })).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  // Edge: the role is not known yet, so nobody is sent away.
  it("does not redirect while the session is still loading", async () => {
    // Arrange
    session.role = null;
    getCaseMock.mockResolvedValue(savedCase());

    // Act
    renderPage();

    // Assert
    expect(await screen.findByRole("heading", { name: "ILB-PT-0142" })).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });
});
