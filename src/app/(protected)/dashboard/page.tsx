"use client";

import { CaseCountCards } from "@/components/dashboard/CaseCountCards";
import { NeedsReassignmentCard } from "@/components/dashboard/NeedsReassignmentCard";
import { ReviewQueue } from "@/components/dashboard/ReviewQueue";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { useDashboard } from "@/hooks/useDashboard";
import { canViewDashboard } from "@/lib/auth";
import { formatWibClock } from "@/lib/datetime/formatWib";
import { PageTitle } from "@/components/ui/PageTitle";
import { both, fill, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

const COPY = messages(both({
  title: ["Beranda", "Home"],
  greeting: ["Selamat pagi.", "Good morning."],
  greetingNamed: ["Selamat pagi, {name}.", "Good morning, {name}."],
  intro: ["Ringkasan status pengukuran dan hal yang perlu ditindaklanjuti.", "Summary of the measurement status and what needs follow-up."],
  reload: ["Muat ulang", "Reload"],
  reloadTitle: ["Muat ulang data", "Reload data"],
  reloadHidden: ["Muat ulang data. ", "Reload data. "],
  updated: ["Diperbarui {time}", "Updated {time}"],
  unavailableTitle: ["Beranda belum tersedia untuk peran Anda", "Home is not available for your role"],
  unavailableBody: ["Akun Anda hanya membaca kasus, jadi belum ada ringkasan kerja yang bisa ditampilkan.", "Your account only reads cases, so there is no work summary to show yet."],
  loading: ["Memuat ringkasan…", "Loading the summary…"],
  loadFailed: ["Gagal memuat dasbor.", "Could not load the dashboard."],
  ownTitle: ["Kasus Anda", "Your cases"],
  ownEmpty: ["Anda belum menulis kasus.", "You have not written any cases yet."],
}));

/**
 * Beranda sesuai peran (PBI-19 AC1, AC2, AC6), dengan tampilan dari desain SCRUM-347.
 * Peran selain Kontributor dan Admin dijawab 403 oleh server, jadi dasbornya tidak dipanggil sama sekali.
 */
export default function DashboardPage() {
  const copy = useText(COPY);
  const auth = useAuth();
  const user = auth.status === "authenticated" ? auth.user : null;
  const firstName = user === null ? "" : user.name.split(" ")[0];

  const allowed = canViewDashboard(user === null ? null : user.role);
  const dashboard = useDashboard(allowed);

  const refreshedAt =
    dashboard.status === "ready"
      ? formatWibClock(dashboard.summary.generated_at)
      : "";

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageTitle>{copy.title}</PageTitle>
          <p className="mt-2 text-muted">
            {firstName === "" ? copy.greeting : fill(copy.greetingNamed, { name: firstName })} {copy.intro}
          </p>
        </div>
        {allowed && (
          <button
            type="button"
            onClick={dashboard.reload}
            title={copy.reloadTitle}
            className="inline-flex items-center gap-1.5 rounded-control pb-1.5 text-muted transition-colors hover:text-ink"
          >
            <Icon name="muatUlang" size={14} />
            <span className="sr-only">{copy.reloadHidden}</span>
            <span>{refreshedAt === "" ? copy.reload : fill(copy.updated, { time: refreshedAt })}</span>
          </button>
        )}
      </header>

      {user !== null && !allowed && (
        <EmptyState
          title={copy.unavailableTitle}
          description={copy.unavailableBody}
        />
      )}

      {allowed && dashboard.status === "loading" && (
        <LoadingState label={copy.loading} />
      )}

      {dashboard.status === "error" && (
        <ErrorState
          variant="card"
          message={copy.loadFailed}
          onRetry={dashboard.reload}
        />
      )}

      {dashboard.status === "ready" && (
        <>
          {dashboard.summary.own_cases && (
            <CaseCountCards
              title={copy.ownTitle}
              counts={dashboard.summary.own_cases.case_counts}
              total={dashboard.summary.own_cases.total_cases}
              emptyNote={copy.ownEmpty}
            />
          )}
          <CaseCountCards
            counts={dashboard.summary.case_counts}
            total={dashboard.summary.total_cases}
            waiting={dashboard.summary.waiting_for_review}
          >
            {dashboard.summary.needs_reassignment !== null && (
              <NeedsReassignmentCard count={dashboard.summary.needs_reassignment} />
            )}
          </CaseCountCards>
          {dashboard.summary.review_queue !== null && (
            <ReviewQueue reviews={dashboard.summary.review_queue} />
          )}
        </>
      )}
    </div>
  );
}