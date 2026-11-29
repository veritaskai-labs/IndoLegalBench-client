"use client";

import { LOGIN_URL } from "@/lib/auth";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

// Open item (SCRUM-94): The Zitadel self-service URL (forgot password / MFA issues)
// has not been decided by SA/BE yet. Fill it in once it is final, and do not
// add a new env var for it.
const ZITADEL_SELF_SERVICE_URL = "#";

const COPY = messages(both({
  eyebrow: ["Tolok ukur netral untuk AI hukum Indonesia", "A neutral benchmark for Indonesian legal AI"],
  headline: ["Klaim kualitas menjadi angka yang bisa diperiksa siapa pun.", "Quality claims become numbers anyone can check."],
  pitch: [
    "Kasus ditulis oleh advokat, ditinjau dua kali secara buta, dan dijalankan tiga kali per penyedia. Setiap angka bisa dilacak ke versi kasus dan respons mentahnya.",
    "Cases are written by advocates, reviewed twice blind, and run three times per provider. Every number traces back to the case version and its raw response.",
  ],
  title: ["Masuk", "Sign in"],
  intro: [
    "Akses diberikan melalui single sign-on Veritask. Peran Anda menentukan apa yang bisa Anda lakukan di setiap layar.",
    "Access is granted through Veritask single sign-on. Your role decides what you can do on each screen.",
  ],
  expired: ["Sesi Anda telah berakhir, silakan masuk kembali", "Your session has expired, please sign in again"],
  signIn: ["Masuk dengan akun Veritask", "Sign in with your Veritask account"],
  help: ["Lupa kata sandi atau masalah MFA", "Forgot password or MFA issues"],
}));

/** The sign-in screen. `expired` comes from the page, which reads the ?reason= query on the server. */
export function LoginView({ expired }: Readonly<{ expired: boolean }>) {
  const copy = useText(COPY);
  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      {/* Brand panel. Design ref: RevisiDesign-Group-4.pdf, Gambar 5.1 Login Page. */}
      {/* Open item (SCRUM-94): the mockup's stats footer (kasus disetujui / penyedia diukur / repetisi) is skipped until a real data source for it is confirmed. */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center bg-zinc-950 px-16 py-16 text-white">
        <div className="flex items-center gap-2">
          <span className="size-6 rounded bg-indigo-500" aria-hidden="true" />
          <span className="text-sm font-semibold">IndoLegalBench</span>
        </div>
        <p className="mt-12 text-xs font-medium uppercase tracking-widest text-zinc-400">
          {copy.eyebrow}
        </p>
        {/* Decorative marketing copy from the mockup, not the page's primary heading (see <h1> below). */}
        <p className="mt-4 max-w-lg text-3xl font-semibold leading-tight">
          {copy.headline}
        </p>
        <p className="mt-4 max-w-md text-sm text-zinc-400">
          {copy.pitch}
        </p>
      </div>

      {/* Login form */}
      <div className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <header>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {copy.title}
            </h1>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              {copy.intro}
            </p>
          </header>

          {expired && (
            <output aria-live="polite" className="mt-6 block rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
              {copy.expired}
            </output>
          )}

          <div className="mt-8 flex flex-col gap-4">
            {/* Plain <a>: full-page navigation into the OIDC flow, not client-side routing */}
            <a href={LOGIN_URL} className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-900 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:outline-indigo-400">
              {copy.signIn}
            </a>

            <a href={ZITADEL_SELF_SERVICE_URL} className="text-center text-sm text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-900 dark:text-zinc-400 dark:hover:text-zinc-100 dark:focus-visible:outline-indigo-400">
              {copy.help}
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
