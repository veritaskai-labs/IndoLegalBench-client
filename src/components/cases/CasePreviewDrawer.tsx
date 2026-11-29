"use client";

import { CaseSectionList } from "@/components/cases/CaseSectionList";
import { CaseStatusBadge } from "@/components/cases/CaseStatusBadge";
import { SplitTagBadge } from "@/components/cases/SplitTagBadge";
import { Button, ErrorState, LoadingState, SideSheet } from "@/components/ui";
import { useCaseDetail } from "@/hooks/useCaseDetail";
import type { CaseDirectoryRow } from "@/lib/cases/caseDirectory";
import { CHROME } from "@/lib/i18n/chrome";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

const COPY = messages(both({
  title: ["Pratinjau kasus", "Case preview"],
  closePreview: ["Tutup pratinjau", "Close preview"],
  loading: ["Memuat pratinjau…", "Loading preview…"],
  notFound: ["Kasus tidak ditemukan.", "The case was not found."],
  failed: ["Gagal memuat pratinjau kasus.", "Could not load the case preview."],
  version: ["Versi {number}", "Version {number}"],
  untitled: ["Kasus tanpa judul", "Untitled case"],
  duplicate: ["Duplikat", "Duplicate"],
}));

const HEADER_SECTIONS = ["identity.title", "case_code", "split_tag"];

export function CasePreviewDrawer({ row, onClose, onDuplicate }: Readonly<{
  row: CaseDirectoryRow;
  onClose: () => void;
  onDuplicate?: () => void;
}>) {
  const copy = useText(COPY);
  const chrome = useText(CHROME);
  const detail = useCaseDetail(row.id);

  const footer = (
    <>
      <Button variant="ghost" onClick={onClose}>
        {chrome.close}
      </Button>
      {onDuplicate && detail.status === "ready" && <Button onClick={onDuplicate}>{copy.duplicate}</Button>}
    </>
  );

  return (
    <SideSheet title={copy.title} closeLabel={copy.closePreview} onClose={onClose} footer={footer}>
      {detail.status === "loading" && <LoadingState label={copy.loading} />}
      {detail.status === "error" && (
        <ErrorState
          message={detail.notFound ? copy.notFound : copy.failed}
          onRetry={detail.notFound || detail.hidden ? undefined : detail.reload}
        />
      )}
      {detail.status === "ready" && (
        <article className="space-y-4 [overflow-wrap:anywhere]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-ink-soft">{detail.saved.case_code}</span>
              <span className="text-xs text-ink-soft">{fill(copy.version, { number: detail.saved.version })}</span>
              <CaseStatusBadge status={detail.saved.status} />
              <SplitTagBadge tag={detail.saved.split_tag} wasDev={detail.saved.was_dev} />
            </div>
            <h3 className="text-xl font-semibold">{detail.saved.identity.title || copy.untitled}</h3>
            <p className="text-sm text-ink-soft">{row.suite_name}</p>
          </div>
          <CaseSectionList omit={HEADER_SECTIONS} sections={{
            "identity.title": detail.saved.identity.title,
            "identity.question": detail.saved.identity.question,
            category: detail.saved.identity.category,
            case_code: detail.saved.case_code,
            split_tag: detail.saved.split_tag,
            legal_refs: detail.saved.legal_refs,
            answer_criteria: detail.saved.answer_criteria,
          }} />
        </article>
      )}
    </SideSheet>
  );
}
