"use client";

import Link from "next/link";

import { buttonClasses, HeroBackdrop, Icon } from "@/components/ui";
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
  faculty: ["Fakultas Ilmu Komputer, Universitas Indonesia", "Faculty of Computer Science, Universitas Indonesia"],
  back: ["Kembali ke beranda", "Back to home"],
  title: ["Selamat datang!", "Welcome!"],
  expired: ["Sesi Anda telah berakhir, silakan masuk kembali", "Your session has expired, please sign in again"],
  signIn: ["Masuk dengan akun Veritask", "Sign in with your Veritask account"],
  ssoNote: [
    "Akses melalui single sign-on, tanpa kata sandi terpisah untuk platform ini.",
    "Access through single sign-on, with no separate password for this platform.",
  ],
  help: ["Lupa kata sandi atau masalah MFA", "Forgot password or MFA issues"],
  course: ["Propensi x PPL 2026 · Kelompok 4", "Propensi x PPL 2026 · Kelompok 4"],
}));

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

/**
 * The sign-in screen after the Figma frame "Masuk" (SCRUM-394, PBI-25 AC17). What it does is unchanged: the button
 * leaves the app for the OIDC flow, and `expired` comes from the page, which reads the ?reason= query on the server.
 */
export function LoginView({ expired }: Readonly<{ expired: boolean }>) {
  const copy = useText(COPY);
  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      {/* Photo panel. Open item (SCRUM-94): the old mockup's stats footer stays out until a real data source for it is confirmed. */}
      <div className="relative hidden flex-col justify-end overflow-hidden bg-hero p-16 text-white lg:flex lg:flex-[760]">
        <HeroBackdrop direction="bottom" />
        <div className="relative max-w-[632px]">
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-hero-accent">{copy.eyebrow}</p>
          {/* Decorative marketing copy from the Figma frame, not the page's primary heading (see <h1> below). */}
          <p className="mt-4 font-serif text-[46px] font-medium leading-[54px] tracking-[-0.01em]">{copy.headline}</p>
          <p className="mt-8 text-[13px] text-hero-muted">{copy.faculty}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center bg-paper px-6 py-10 sm:px-16 lg:flex-[552]">
        <div className="w-full">
          <Link href="/" className={`inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink ${FOCUS}`}>
            <Icon name="kembali" />
            {copy.back}
          </Link>
        </div>

        <div className="flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-accent-hover">IndoLegalBench</p>
          <h1 className="mt-3 font-serif text-[44px] font-medium leading-[50px] tracking-[-0.01em] text-ink">{copy.title}</h1>

          {expired && (
            <output aria-live="polite" className="mt-6 block rounded-lg border border-warning-ink/30 bg-warning-wash px-4 py-3 text-sm text-warning-ink">
              {copy.expired}
            </output>
          )}

          {/* Plain <a>: full-page navigation into the OIDC flow, not client-side routing */}
          <a href={LOGIN_URL} className={`${buttonClasses({ variant: "primary", size: "lg", multiline: true })} mt-9 w-full gap-2.5 ${FOCUS}`}>
            <Icon name="kunci" size={18} />
            {copy.signIn}
          </a>

          <p className="mt-5 border-t border-line-soft pt-5 text-[13px] leading-5 text-muted">{copy.ssoNote}</p>

          <a href={ZITADEL_SELF_SERVICE_URL} className={`mt-4 text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline ${FOCUS}`}>
            {copy.help}
          </a>
        </div>

        <p className="w-full text-xs text-muted">{copy.course}</p>
      </div>
    </main>
  );
}
