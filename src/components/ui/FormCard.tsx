import type { ReactNode } from "react";

/**
 * Satu bagian form (SCRUM-375 B, ukuran Figma SCRUM-401): judul serif di pita abu-abu, isi di bawahnya. id dipakai
 * navigasi bagian (tautan #id), scroll-mt menjaga judulnya tidak tertutup header yang menempel. Tanpa overflow-hidden
 * supaya dropdown di dalam kartu tidak terpotong; pita atasnya membulat sendiri, sudut kartu dikurangi 1px garis tepi.
 */
export function FormCard({
  id,
  title,
  action,
  className = "",
  children,
}: Readonly<{ id: string; title: string; action?: ReactNode; className?: string; children: ReactNode }>) {
  const headingId = `${id}-judul`;
  return (
    <section id={id} aria-labelledby={headingId} className={`scroll-mt-28 rounded-control border border-line bg-paper ${className}`.trim()}>
      <div className="flex items-center justify-between gap-3 rounded-t-[calc(var(--radius-control)_-_1px)] border-b border-line-soft bg-surface px-4 py-3 sm:px-6 sm:py-4">
        <h2 id={headingId} className="font-serif text-lg leading-6 font-medium text-ink sm:text-xl sm:leading-7">
          {title}
        </h2>
        {action}
      </div>
      <div className="space-y-4 p-4 sm:p-6">{children}</div>
    </section>
  );
}
