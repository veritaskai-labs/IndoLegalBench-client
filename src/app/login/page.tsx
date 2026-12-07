import type { Metadata } from "next";

import { LoginView } from "./LoginView";

// The tab title is static: a server page cannot read the language the account chose.
export const metadata: Metadata = {
  title: "Masuk | IndoLegalBench",
};

type LoginPageProps = {
  searchParams: Promise<{ reason?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: Readonly<LoginPageProps>) {
  const { reason } = await searchParams;
  const reasonValue = Array.isArray(reason) ? reason[0] : reason;

  return <LoginView expired={reasonValue === "expired"} />;
}
