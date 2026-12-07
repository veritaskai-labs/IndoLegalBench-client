"use client";

import Link from "next/link";

import { buttonClasses, HeroBackdrop } from "@/components/ui";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

// The product name and the course line are not translated; only the sentences are.
const COPY = messages(both({
  intro: [
    "Platform internal Veritask untuk menulis, mereview, memversikan, dan menjalankan test case hukum Indonesia terhadap beberapa produk AI sekaligus.",
    "An internal Veritask platform to write, review, version, and run Indonesian legal test cases against several AI products at once.",
  ],
  signIn: ["Masuk", "Sign in"],
  footer: ["Fakultas Ilmu Komputer, Universitas Indonesia", "Faculty of Computer Science, Universitas Indonesia"],
}));

// Landing page after the Figma frame "Beranda" (SCRUM-394, PBI-25 AC17). The button leads to the login page.
export default function Home() {
  const copy = useText(COPY);
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-hero">
      <HeroBackdrop direction="right" />
      <div className="relative flex w-full max-w-[860px] flex-1 flex-col justify-between gap-12 px-6 pt-16 pb-10 sm:px-20 sm:pt-[72px]">
        <div className="my-auto">
          <p className="text-[13px] font-semibold tracking-[0.08em] text-hero-accent">
            PROPENSI X PPL 2026 &middot; KELOMPOK 4
          </p>
          <h1 className="mt-4 font-serif text-5xl font-medium leading-[1.05] tracking-[-0.02em] text-white sm:text-7xl lg:text-[80px]">
            IndoLegalBench
          </h1>
          <p className="mt-6 max-w-[560px] text-lg leading-8 text-hero-text sm:text-xl">{copy.intro}</p>
          <Link
            href="/login"
            className={`${buttonClasses({ variant: "primary", size: "lg" })} mt-10 ring-1 ring-white/30`}
          >
            {copy.signIn}
          </Link>
        </div>
        <p className="text-sm text-hero-muted">{copy.footer}</p>
      </div>
    </main>
  );
}
