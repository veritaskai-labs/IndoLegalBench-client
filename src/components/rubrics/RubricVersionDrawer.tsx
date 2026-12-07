"use client";

import { useMemo } from "react";

import { Badge, Button, ErrorState, LoadingState, SideSheet } from "@/components/ui";
import { useRubricVersionDetail } from "@/hooks/useRubricVersionDetail";
import { CHROME } from "@/lib/i18n/chrome";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { type AspectView, type LevelView, toVersionDetail, type VersionDetail } from "@/lib/rubrics/rubricVersion";
import { httpRubricsGateway, type RubricsGateway } from "@/lib/rubrics/rubricsApi";

const COPY = messages(
  both({
    title: ["Detail versi rubrik", "Rubric version detail"],
    closeDetail: ["Tutup detail versi", "Close version detail"],
    loading: ["Memuat detail versi…", "Loading version detail…"],
    effective: ["Berlaku sejak", "Effective from"],
    createdBy: ["Dibuat oleh", "Created by"],
    approvedBy: ["Disetujui oleh", "Approved by"],
    approvedAt: ["Tanggal persetujuan", "Approval date"],
    aspects: ["Aspek penilaian", "Grading aspects"],
    noAspects: ["Belum ada aspek.", "No aspects yet."],
    weight: ["Bobot", "Weight"],
    levels: ["Level skor", "Score levels"],
    noLevels: ["Belum ada level.", "No levels yet."],
    prompts: ["Prompt penilai", "Judge prompts"],
    promptQuality: ["Mutu jawaban", "Answer quality"],
    promptFormat: ["Format jawaban", "Answer format"],
  }),
);

type Words = (typeof COPY)["id"];

function Section({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <section className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-accent-ink">{title}</h4>
      {children}
    </section>
  );
}

function Field({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="flex justify-between gap-3 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  );
}

function AspectList({ aspects, words }: Readonly<{ aspects: AspectView[]; words: Words }>) {
  if (aspects.length === 0) return <p className="text-sm text-muted">{words.noAspects}</p>;
  return (
    <ul aria-label={words.aspects} className="divide-y divide-line-soft rounded-control border border-line">
      {aspects.map((aspect) => (
        <li key={aspect.id} className="space-y-1 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">{aspect.name}</span>
            <span className="text-xs text-muted">
              {aspect.pathLabel} · {words.weight} {aspect.weightLabel}
            </span>
          </div>
          <p className="whitespace-pre-wrap text-sm text-ink-soft">{aspect.definition}</p>
        </li>
      ))}
    </ul>
  );
}

function LevelList({ levels, words }: Readonly<{ levels: LevelView[]; words: Words }>) {
  if (levels.length === 0) return <p className="text-sm text-muted">{words.noLevels}</p>;
  return (
    <ul aria-label={words.levels} className="divide-y divide-line-soft rounded-control border border-line">
      {levels.map((level) => (
        <li key={level.id} className="space-y-1 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">{level.heading}</span>
            <Badge tone={level.isPassing ? "green" : "gray"}>{level.passingLabel}</Badge>
          </div>
          {level.descriptors.map((item) => (
            <p key={item.aspectName} className="whitespace-pre-wrap text-sm text-ink-soft">
              {item.aspectName}: {item.text}
            </p>
          ))}
        </li>
      ))}
    </ul>
  );
}

function PromptBlock({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="space-y-1">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="whitespace-pre-wrap rounded-control border border-line bg-surface px-3 py-2 text-sm text-ink">{value}</p>
    </div>
  );
}

function VersionArticle({ detail, words }: Readonly<{ detail: VersionDetail; words: Words }>) {
  return (
    <article className="space-y-5 [overflow-wrap:anywhere]">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-semibold">{detail.title}</h3>
        <Badge tone={detail.isActive ? "green" : "gray"} dot>
          {detail.statusLabel}
        </Badge>
      </div>
      <dl className="space-y-1">
        <Field label={words.effective} value={detail.effectiveDate} />
        <Field label={words.createdBy} value={detail.createdBy} />
        <Field label={words.approvedBy} value={detail.approverName} />
        <Field label={words.approvedAt} value={detail.approvedAt} />
      </dl>
      <Section title={words.aspects}>
        <AspectList aspects={detail.aspects} words={words} />
      </Section>
      <Section title={words.levels}>
        <LevelList levels={detail.levels} words={words} />
      </Section>
      <Section title={words.prompts}>
        <PromptBlock label={words.promptQuality} value={detail.judgePrompts.quality} />
        <PromptBlock label={words.promptFormat} value={detail.judgePrompts.format} />
      </Section>
    </article>
  );
}

/**
 * Sidebar kanan dengan isi lengkap satu versi rubrik (SCRUM-389), mirip Pratinjau Kasus. Komponen ini hanya
 * menggambar: data dari useRubricVersionDetail, teks tampil dari toVersionDetail, kerangka dari SideSheet.
 */
export function RubricVersionDrawer({
  versionId,
  onClose,
  gateway = httpRubricsGateway,
}: Readonly<{ versionId: string; onClose: () => void; gateway?: RubricsGateway }>) {
  const words = useText(COPY);
  const chrome = useText(CHROME);
  const locale = useLocale();
  const state = useRubricVersionDetail(versionId, gateway);
  const detail = useMemo(() => (state.status === "ready" ? toVersionDetail(state.data, locale) : null), [state, locale]);

  const footer = (
    <Button variant="ghost" onClick={onClose}>
      {chrome.close}
    </Button>
  );

  return (
    <SideSheet title={words.title} closeLabel={words.closeDetail} onClose={onClose} footer={footer}>
      {state.status === "loading" && <LoadingState label={words.loading} />}
      {state.status === "error" && <ErrorState message={state.message} onRetry={state.reload} />}
      {detail && <VersionArticle detail={detail} words={words} />}
    </SideSheet>
  );
}
