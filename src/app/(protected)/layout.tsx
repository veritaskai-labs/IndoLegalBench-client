import { AuthProvider } from "@/hooks/useAuth";
import { AuthGuard } from "@/components/layout/AuthGuard";
import { MobileNavProvider } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { ToastProvider } from "@/components/ui/Toast";
import { AccountLanguageSync, LanguageBoundary, LanguageSaveFailureToast } from "@/i18n/LanguageSync";

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // SCRUM-356: the account language is applied once /me answers. The failure message sits above the boundary,
  // because a roll back remounts everything inside it.
  return (
    <AuthProvider>
      <AccountLanguageSync />
      <AuthGuard>
        <ToastProvider>
          <LanguageSaveFailureToast />
          <LanguageBoundary>
            <MobileNavProvider>
              <div className="flex min-h-screen flex-col">
                <TopBar />
                <div className="flex flex-1">
                  <Sidebar />
                  <main className="min-w-0 flex-1 bg-paper px-4 pt-6 pb-12 sm:px-10 sm:pt-8 sm:pb-16">{children}</main>
                </div>
              </div>
            </MobileNavProvider>
          </LanguageBoundary>
        </ToastProvider>
      </AuthGuard>
    </AuthProvider>
  );
}
