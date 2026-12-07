import type { Metadata } from "next";
import { I18nProvider } from "@/i18n/I18nProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "IndoLegalBench",
  description: "Tolok ukur netral untuk AI hukum Indonesia.",
};

// lang starts at the AC1 default; I18nProvider updates it in the browser once the language is known (SCRUM-356).
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
