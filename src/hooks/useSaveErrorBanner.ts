"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useCallback, useState } from "react";
import { mapSaveError, type FieldSaveError } from "@/lib/cases/saveError";

/**
 * Pembagian error simpan yang sama untuk halaman buat dan edit kasus:
 * error milik field dikembalikan ke form, sisanya menjadi banner.
 */
export function useSaveErrorBanner() {
  const locale = useLocale();
  const [failure, setFailure] = useState<{ cause: unknown } | null>(null);

  const clear = useCallback(() => setFailure(null), []);

  const handle = useCallback((error: unknown): FieldSaveError | null => {
    const mapped = mapSaveError(error, locale);
    if (mapped.kind === "field") return mapped;
    setFailure({ cause: error });
    return null;
  }, [locale]);

  return { message: failure && mapSaveError(failure.cause, locale).message, clear, handle };
}
