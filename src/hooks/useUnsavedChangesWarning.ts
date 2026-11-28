"use client";

import { useEffect } from "react";
import { markUnsavedWork } from "./unsavedWork";

/**
 * Minta browser mengonfirmasi sebelum reload, tutup tab, atau pindah situs
 * selama ada perubahan yang belum disimpan. Navigasi lewat <Link> di dalam
 * aplikasi tidak tertangkap; App Router tidak menyediakan cara resmi untuk itu.
 *
 * Juga mencatat perubahan itu untuk tombol bahasa (SCRUM-356): pergantian bahasa memasang ulang halaman,
 * jadi tombol bahasa bertanya dulu selama masih ada perubahan yang belum disimpan.
 */
export function useUnsavedChangesWarning(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", warn);
    const release = markUnsavedWork();
    return () => {
      window.removeEventListener("beforeunload", warn);
      release();
    };
  }, [dirty]);
}
