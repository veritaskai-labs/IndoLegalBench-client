"use client";

import { getLanguage } from "@/i18n/languageStore";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ApiError } from "@/lib/apiClient";
import { duplicateCase } from "@/lib/cases/caseApi";
import type { CaseDirectoryRow } from "@/lib/cases/caseDirectory";
import { both, messages, text, type Locale } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";

const COPY = messages(both({
  title: ["Duplikat kasus", "Duplicate case"],
  confirm: ["Duplikat", "Duplicate"],
  busy: ["Menduplikasi…", "Duplicating…"],
  beforeCode: ["Versi yang berlaku dari ", "The current version of "],
  between: [" akan disalin ke suite ", " will be copied into suite "],
  after: [". Salinan mendapat ID baru dan berstatus draft. Pilih tag dev/test sebelum mengajukan tinjauan.", ". The copy gets a new ID and stays a draft. Choose a dev/test tag before submitting it for review."],
  archived: ["Suite kasus ini diarsipkan. Aktifkan suite untuk menduplikasi kasus.", "This case's suite is archived. Activate the suite to duplicate the case."],
  notFound: ["Kasus asal tidak ditemukan.", "The source case was not found."],
  forbidden: ["Anda tidak memiliki izin untuk menduplikasi kasus ini.", "You do not have permission to duplicate this case."],
  taken: ["Kode salinan baru saja digunakan. Coba lagi.", "The copy's code was just taken. Try again."],
  fallback: ["Gagal mengonfirmasi salinan. Periksa daftar kasus sebelum mencoba lagi.", "Could not confirm the copy. Check the case list before trying again."],
}));

export function duplicateErrorMessage(error: unknown, locale: Locale = getLanguage()): string {
  const copy = text(COPY, locale);
  if (error instanceof ApiError) {
    if (error.code === "SUITE_NOT_ACTIVE") return copy.archived;
    if (error.status === 404) return copy.notFound;
    if (error.status === 403) return copy.forbidden;
    if (error.code === "CASE_CODE_TAKEN") return copy.taken;
  }
  return copy.fallback;
}

export function DuplicateCaseDialog({ row, onClose, onDone }: Readonly<{
  row: CaseDirectoryRow;
  onClose: (afterError: boolean) => void;
  onDone: (id: string) => void;
}>) {
  const copy = useText(COPY);
  const locale = useLocale();
  return (
    <ConfirmDialog
      title={copy.title}
      confirmLabel={copy.confirm}
      busyLabel={copy.busy}
      onConfirm={() => duplicateCase(row.id)}
      errorMessage={(error) => duplicateErrorMessage(error, locale)}
      onDone={(created) => onDone(created.id)}
      onClose={onClose}
    >
      <p className="mt-2 text-sm text-slate-600">
        {copy.beforeCode}
        <strong>{row.case_code}</strong>
        {copy.between}
        <strong>{row.suite_name}</strong>
        {copy.after}
      </p>
    </ConfirmDialog>
  );
}
