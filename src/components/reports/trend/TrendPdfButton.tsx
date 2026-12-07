"use client";

import { Button } from "@/components/ui/Button";
import { useAsyncAction } from "@/hooks/useAsyncAction";
import { saveBlob } from "@/lib/browserDownload";
import { both, messages } from "@/lib/i18n/locale";
import { useLocale, useText } from "@/lib/i18n/LocaleProvider";
import { httpTrendGateway, type TrendGateway, type TrendQuery } from "@/lib/reports/trend/trendApi";
import { trendPdfErrorMessage, trendPdfFileName } from "@/lib/reports/trend/trendRules";

/**
 * Unduh PDF dari tren yang sedang tampil (PBI-17 AC8). PDF dibuat server dari pilihan yang sama dengan grafik,
 * jadi angkanya tidak bisa berbeda. useAsyncAction menolak klik kedua selama yang pertama belum selesai.
 */
const COPY = messages(
  both({
    preparing: ["Menyiapkan PDF…", "Preparing the PDF…"],
    download: ["Unduh PDF", "Download PDF"],
  }),
);

export function TrendPdfButton({
  query,
  gateway = httpTrendGateway,
}: Readonly<{ query: TrendQuery; gateway?: TrendGateway }>) {
  const copy = useText(COPY);
  const language = useLocale();
  // Bahasa dibawa bersama berkasnya, jadi nama berkas sesuai bahasa yang diminta walau bahasa layar berganti.
  const { run, pending, error } = useAsyncAction(
    async () => ({ file: await gateway.pdf(query, language), language }),
    ({ file, language: asked }) => saveBlob(file, trendPdfFileName(query, asked)),
    trendPdfErrorMessage,
  );

  return (
    <div className="flex flex-col items-start gap-1">
      <Button onClick={run} disabled={pending}>
        {pending ? copy.preparing : copy.download}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
