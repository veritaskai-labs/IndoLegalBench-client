"use client";

import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

/**
 * Menyalin contoh isi sel satu kolom apa adanya, supaya bisa ditempel ke Google Sheets (SCRUM-380).
 * Bila clipboard ditolak atau tidak ada, pengguna diminta menyalin manual; contohnya tetap tampil di halaman.
 */
const COPY = messages(
  both({
    label: ["Salin contoh {name}", "Copy the example of {name}"],
    copy: ["Salin", "Copy"],
    copied: ["Tersalin", "Copied"],
    failed: ["Gagal menyalin. Pilih contoh lalu salin manual.", "Copying failed. Select the example and copy it by hand."],
  }),
);

export function CopyExampleButton({ fieldName, text }: Readonly<{ fieldName: string; text: string }>) {
  const { status, copy } = useCopyToClipboard();
  const words = useText(COPY);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-label={fill(words.label, { name: fieldName })}
        onClick={() => void copy(text)}
        className="rounded-md border border-line bg-paper px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface"
      >
        {status === "copied" ? words.copied : words.copy}
      </button>
      <output className="text-xs text-red-700">
        {status === "failed" ? words.failed : ""}
      </output>
    </div>
  );
}
