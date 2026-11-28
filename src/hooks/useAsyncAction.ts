"use client";

import { useCallback, useRef, useState } from "react";

/**
 * Satu aksi sekali jalan yang dipicu tombol: menandai pending, menyimpan kegagalan,
 * dan menolak klik kedua selama yang pertama belum selesai. Hasilnya diserahkan ke onDone.
 * Dipakai bersama oleh aksi yang bentuknya sama, supaya tiap fitur tidak menyalin logika ini.
 */
export function useAsyncAction<T>(
  action: () => Promise<T>,
  onDone: (result: T) => void,
  // Render-time formatter. Any one-off response to a rejection belongs in onFailure.
  toMessage: (error: unknown) => string,
  onFailure?: (error: unknown) => void,
) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ cause: unknown } | null>(null);
  // Ref, bukan state: klik kedua bisa masuk sebelum render ulang menonaktifkan tombol.
  const inFlight = useRef(false);

  const run = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setFailure(null);
    let outcome: { value: T } | null = null;
    try {
      outcome = { value: await action() };
    } catch (cause) {
      setFailure({ cause });
      onFailure?.(cause);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
    // Di luar try: galat di onDone bukan kegagalan permintaan. Kalau dilaporkan sebagai gagal,
    // pengguna menekan lagi padahal hasilnya sudah terbentuk di server.
    if (outcome !== null) onDone(outcome.value);
  }, [action, onDone, onFailure]);

  return { run, pending, error: failure && toMessage(failure.cause) };
}
