"use client";

import { useText } from "@/lib/i18n/LocaleProvider";
import { both, messages } from "@/lib/i18n/locale";

const COPY = messages(both({
  table: ["Memuat data tabel…", "Loading table data…"],
  cards: ["Memuat kartu…", "Loading cards…"],
  lines: ["Memuat konten…", "Loading content…"],
}));

const LEADING_COLUMN_WIDTHS = ["40%", "75%"];

function skeletonKeys(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => `${prefix}-${i}`);
}

export interface LoadingSkeletonProps {
  variant?: "table" | "cards" | "lines";
  cardType?: "case" | "metric" | "provider" | "generic";
  rows?: number;
  columns?: number;
  className?: string;
}

export function LoadingSkeleton({
  variant = "lines",
  cardType = "case",
  rows = 3,
  columns = 5,
  className = "",
}: Readonly<LoadingSkeletonProps>) {
  const copy = useText(COPY);

  // Table Skeleton
  if (variant === "table") {
    return (
      <>
        {skeletonKeys("row", rows).map((rowKey) => (
          <tr
            key={rowKey}
            aria-busy="true"
            className={`animate-pulse ${className}`}
          >
            {skeletonKeys("col", columns).map((colKey, colIndex) => (
              <td key={colKey} className="py-4 px-6">
                <div
                  className="h-3.5 bg-slate-200 rounded"
                  style={{ width: LEADING_COLUMN_WIDTHS[colIndex] ?? "60%" }}
                />
                {colIndex === 0 && (
                  <span role="status" className="sr-only">
                    {copy.table}
                  </span>
                )}
              </td>
            ))}
          </tr>
        ))}
      </>
    );
  }

  // Card Skeleton
  if (variant === "cards") {
    return (
      <div
        role="status"
        aria-busy="true"
        className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}
      >
        <span className="sr-only">{copy.cards}</span>
        {skeletonKeys("card", rows).map((cardKey) => (
          <div
            key={cardKey}
            data-testid="card-skeleton"
            className="animate-pulse bg-white border border-slate-200 rounded p-4 flex flex-col justify-between min-h-[148px]"
          >
            {cardType === "case" && (
              <>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="h-3.5 w-24 bg-slate-200 rounded font-mono" />
                  <div className="h-4 w-16 bg-slate-200 rounded-full" />
                </div>
                <div className="space-y-1.5 mb-4">
                  <div className="h-3.5 w-11/12 bg-slate-200 rounded" />
                  <div className="h-3.5 w-3/4 bg-slate-200 rounded" />
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="h-4 w-16 bg-slate-200 rounded" />
                    <div className="h-4 w-10 bg-slate-200 rounded" />
                  </div>
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                </div>
              </>
            )}

            {cardType === "metric" && (
              <>
                <div className="flex items-center justify-between mb-2">
                  <div className="h-3.5 w-32 bg-slate-200 rounded" />
                  <div className="h-3.5 w-10 bg-slate-200 rounded" />
                </div>
                <div className="h-8 w-28 bg-slate-200 rounded my-2" />
                <div className="h-3 w-40 bg-slate-200 rounded mt-auto" />
              </>
            )}

            {cardType === "provider" && (
              <>
                <div className="flex items-start gap-2.5 mb-3">
                  <div className="w-9 h-9 bg-slate-200 rounded shrink-0" />
                  <div className="space-y-1.5 w-full">
                    <div className="h-4 w-32 bg-slate-200 rounded" />
                    <div className="h-3 w-20 bg-slate-200 rounded font-mono" />
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-auto pt-2 border-t border-slate-100">
                  <div className="h-4 w-20 bg-slate-200 rounded" />
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                </div>
              </>
            )}

            {cardType === "generic" && (
              <div className="space-y-3">
                <div className="h-4 w-1/3 bg-slate-200 rounded" />
                <div className="h-3.5 w-full bg-slate-200 rounded" />
                <div className="h-3.5 w-2/3 bg-slate-200 rounded" />
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  // Text Skeleton
  return (
    <div
      role="status"
      aria-busy="true"
      className={`space-y-3 ${className}`}
    >
      <span className="sr-only">{copy.lines}</span>
      {skeletonKeys("line", rows).map((lineKey) => (
        <div key={lineKey} className="animate-pulse flex items-center gap-4">
          <div className="h-4 bg-slate-200 rounded w-full" />
        </div>
      ))}
    </div>
  );
}
