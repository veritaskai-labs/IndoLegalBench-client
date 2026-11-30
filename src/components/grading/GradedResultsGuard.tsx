"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/hooks/useAuth";

/**
 * Pagar route hasil penilaian sesi di Laporan. Viewer murni hanya boleh melihat skor test (PBI-15 AC7, AC14,
 * PBI-17 AC1) dan tidak boleh melihat isi kasus (PBI-16 AC3), jadi bila URL-nya dibuka langsung ia diarahkan ke
 * /reports. Anak baru dipasang setelah peran diketahui dan bukan Viewer, sehingga hook fetch di dalamnya tidak
 * berjalan untuk Viewer: tidak ada data yang dirender dan tidak ada request yang terkirim. Peran lain tidak berubah.
 * Ini hanya menyembunyikan di client; server belum menolak Viewer.
 */
export function GradedResultsGuard({ children }: Readonly<{ children: ReactNode }>) {
  const auth = useAuth();
  const router = useRouter();
  const isViewer = auth.status === "authenticated" && auth.user.role === "viewer";

  useEffect(() => {
    if (isViewer) router.replace("/reports");
  }, [isViewer, router]);

  if (auth.status !== "authenticated" || isViewer) return <LoadingState />;
  return <>{children}</>;
}
