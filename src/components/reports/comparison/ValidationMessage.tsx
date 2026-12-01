import type { ReactNode } from "react";

import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

export type MessageLevel = "error" | "warning";

const LEVEL_LABEL = messages(both({ error: ["Error", "Error"], warning: ["Peringatan", "Warning"] }));

// The glyph comes from CSS content, so it never ends up in the text a screen reader or a test reads.
const LEVEL: Readonly<Record<MessageLevel, { tone: string; glyph: string }>> = {
  error: { tone: "text-danger-strong", glyph: "before:content-['✕']" },
  warning: { tone: "text-warning-ink", glyph: "before:content-['!']" },
};

/**
 * Satu baris hasil pemeriksaan di panel Pemeriksaan (Figma SCRUM-401): ✕ merah untuk error yang menahan tombol Buat
 * laporan, ! kuning untuk peringatan yang tidak. Tingkatnya terbaca dari tanda dan label untuk pembaca layar, tidak
 * dari warna saja. Baris baru muncul pelan sekali saat pertama tampil.
 */
export function ValidationMessage({ level, children }: Readonly<{ level: MessageLevel; children: ReactNode }>) {
  const { tone, glyph } = LEVEL[level];
  const label = useText(LEVEL_LABEL)[level];
  return (
    <p
      data-level={level}
      className={`flex animate-fade-up items-start gap-2 text-[13px] leading-[19px] motion-reduce:animate-none ${tone}`}
    >
      <span className="sr-only">{label}: </span>
      <span aria-hidden="true" className={`w-3 shrink-0 text-center ${glyph}`} />
      <span>{children}</span>
    </p>
  );
}
