"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ApiError, apiFetch } from "@/lib/apiClient";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";
import {
  ROLE_HOME_PATH,
  isSessionExpiredCode,
  parseRole,
  type AuthErrorCode,
} from "@/lib/auth";

// The three screens this page can show.
type ViewState =
  | { status: "loading" }
  | { status: "auth-error"; code: AuthErrorCode }
  | { status: "failed" };

type AuthDoneHandlerProps = {
  initialErrorCode?: AuthErrorCode;
};

const PAGE_CLASS =
  "flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950";

const CARD_CLASS =
  "w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

const TITLE_CLASS =
  "text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50";

const MESSAGE_CLASS = "mt-3 text-sm text-zinc-600 dark:text-zinc-400";

const PRIMARY_BUTTON_CLASS =
  "inline-flex w-full items-center justify-center rounded-lg bg-indigo-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-900 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:outline-indigo-400";

const COPY = messages(both({
  processing: ["Memproses login Anda...", "Processing your sign-in..."],
  backToLogin: ["Kembali ke halaman masuk", "Back to the sign-in page"],
  notRegisteredTitle: ["Akun Anda belum terdaftar", "Your account is not registered"],
  notRegisteredMessage: [
    "Akun Veritask Anda belum terdaftar di IndoLegalBench. Hubungi Admin untuk didaftarkan.",
    "Your Veritask account is not registered in IndoLegalBench. Contact an Admin to get registered.",
  ],
  deactivatedTitle: ["Akun Anda telah dinonaktifkan", "Your account has been deactivated"],
  deactivatedMessage: [
    "Akun ini tidak dapat digunakan untuk masuk. Hubungi Admin jika Anda merasa ini keliru.",
    "This account cannot be used to sign in. Contact an Admin if you think this is a mistake.",
  ],
  failedTitle: ["Gagal memproses login", "Could not process the sign-in"],
  failedMessage: [
    "Terjadi kendala saat mengambil data akun Anda. Silakan coba lagi.",
    "Something went wrong while fetching your account data. Please try again.",
  ],
  retry: ["Coba lagi", "Try again"],
}));

const AUTH_ERROR_KEYS: Record<AuthErrorCode, { title: "notRegisteredTitle" | "deactivatedTitle"; message: "notRegisteredMessage" | "deactivatedMessage" }> = {
  USER_NOT_REGISTERED: { title: "notRegisteredTitle", message: "notRegisteredMessage" },
  USER_DEACTIVATED: { title: "deactivatedTitle", message: "deactivatedMessage" },
};

// Safely read a field from an unknown JSON body.
function readField(body: unknown, key: string): unknown {
  if (typeof body === "object" && body !== null && key in body) {
    return (body as Record<string, unknown>)[key];
  }
  return undefined;
}

export function AuthDoneHandler({ initialErrorCode }: Readonly<AuthDoneHandlerProps>) {
  const copy = useText(COPY);
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ViewState>(
    initialErrorCode
      ? { status: "auth-error", code: initialErrorCode }
      : { status: "loading" },
  );

  // 1. Fetch the profile once on mount (and again on every retry).
  useEffect(() => {
    // The error is already known from the URL, so there is no profile to fetch.
    if (initialErrorCode) return;

    const controller = new AbortController();

    async function resolveProfile() {
      try {
        const body: unknown = await apiFetch("/me", {
          signal: controller.signal,
        });

        // 2. Success: redirect to the home page of the user's role.
        const role = parseRole(readField(body, "role"));
        if (role) {
          router.replace(ROLE_HOME_PATH[role]);
        } else {
          setState({ status: "failed" });
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        // Account errors (USER_NOT_REGISTERED, USER_DEACTIVATED) arrive via
        // the /auth/done?error=<CODE> query param from the callback redirect,
        // not from a /me failure — see AuthDonePage. Confirmed with Rafa,
        // server #7.
        if (err instanceof ApiError && err.status === 401) {
          router.replace(
            isSessionExpiredCode(err.code) ? "/login?reason=expired" : "/login",
          );
          return;
        }

        // Anything else: generic failure with a retry button.
        setState({ status: "failed" });
      }
    }

    void resolveProfile();

    return () => controller.abort();
  }, [initialErrorCode, attempt, router]);

  function handleRetry() {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }

  if (state.status === "loading") {
    return (
      <main className={PAGE_CLASS}>
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-4"
        >
          <div
            aria-hidden="true"
            className="size-8 animate-spin rounded-full border-4 border-zinc-300 border-t-indigo-900 dark:border-zinc-700 dark:border-t-indigo-400"
          />
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {copy.processing}
          </p>
        </div>
      </main>
    );
  }

  if (state.status === "auth-error") {
    const keys = AUTH_ERROR_KEYS[state.code];
    return (
      <main className={PAGE_CLASS}>
        <div role="alert" className={CARD_CLASS}>
          <h1 className={TITLE_CLASS}>{copy[keys.title]}</h1>
          <p className={MESSAGE_CLASS}>{copy[keys.message]}</p>
          <Link href="/login" className={`mt-8 ${PRIMARY_BUTTON_CLASS}`}>
            {copy.backToLogin}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={PAGE_CLASS}>
      <div role="alert" className={CARD_CLASS}>
        <h1 className={TITLE_CLASS}>{copy.failedTitle}</h1>
        <p className={MESSAGE_CLASS}>
          {copy.failedMessage}
        </p>
        <button
          type="button"
          onClick={handleRetry}
          className={`mt-8 ${PRIMARY_BUTTON_CLASS}`}
        >
          {copy.retry}
        </button>
        <Link
          href="/login"
          className="mt-4 block text-sm text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          {copy.backToLogin}
        </Link>
      </div>
    </main>
  );
}