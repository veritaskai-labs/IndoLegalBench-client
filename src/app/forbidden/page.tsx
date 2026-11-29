import type { Metadata } from "next";

import { ForbiddenView } from "./ForbiddenView";

// The tab title is static: a server page cannot read the language the account chose.
export const metadata: Metadata = {
  title: "Tidak Punya Akses | IndoLegalBench",
};

export default function ForbiddenPage() {
  return <ForbiddenView />;
}
