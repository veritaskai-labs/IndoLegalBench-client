"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Settled<T> = { key: string; state: { status: "ready"; data: T } | { status: "error"; error: unknown } };

export type AsyncResource<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

/**
 * Memuat satu data saat tampil, dengan loading, error, dan muat ulang. Data diidentifikasi oleh
 * requestKey (misalnya id dan halaman). Status loading diturunkan dari kunci itu: selama hasil
 * yang tersimpan bukan milik kunci saat ini, tampilan menunggu, jadi berpindah kunci atau memuat
 * ulang tidak menampilkan data milik kunci lain, dan balasan yang terlambat dibuang.
 * load dan toMessage dibaca lewat ref, jadi pemanggil tidak perlu membungkusnya dengan useCallback.
 * Kalimat error dihitung saat digambar, dari error yang tersimpan, supaya ganti bahasa
 * mengganti kalimat yang sudah tampil tanpa meminta data lagi.
 */
export function useAsyncResource<T>(
  requestKey: string,
  load: () => Promise<T>,
  toMessage: (error: unknown) => string,
): AsyncResource<T> & { reload: () => void } {
  const [nonce, setNonce] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const latest = useRef({ load, toMessage });
  const key = `${requestKey}|${nonce}`;

  useEffect(() => {
    latest.current = { load, toMessage };
  });

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;

    latest.current
      .load()
      .then((data) => {
        if (!cancelled) setSettled({ key, state: { status: "ready", data } });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSettled({ key, state: { status: "error", error } });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [key]);

  const state = visibleState(settled, key, toMessage);
  return { ...state, reload };
}

function visibleState<T>(
  settled: Settled<T> | null,
  key: string,
  toMessage: (error: unknown) => string,
): AsyncResource<T> {
  if (settled?.key !== key) return { status: "loading" };
  if (settled.state.status === "ready") return settled.state;
  return { status: "error", message: toMessage(settled.state.error) };
}
