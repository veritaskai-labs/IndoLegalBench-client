import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguage } from "@/i18n/languageStore";
import { getUnreadCount, listNotifications } from "@/lib/notifications/notificationApi";
import { makeNotification, makeNotificationPage } from "@/test/notificationFixtures";

import { NotificationBell } from "../notifications/NotificationBell";
import { TopBar } from "./TopBar";

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/search/GlobalSearch", () => ({ GlobalSearch: () => <span>search</span> }));
vi.mock("@/lib/notifications/notificationApi", () => ({
  getUnreadCount: vi.fn(),
  listNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

beforeEach(() => {
  setLanguage("en");
  vi.mocked(getUnreadCount).mockResolvedValue({ count: 2 });
  vi.mocked(listNotifications).mockResolvedValue(
    makeNotificationPage([makeNotification({ id: "n-1", title: "Tugas review baru", link: "/reviews/a-1" })]),
  );
});

// SCRUM-358 (PBI-26 AC2): the top bar and the notification bell follow the account language.
describe("top bar and bell in English", () => {
  it("names sign out, the brand link and the role in English", () => {
    useAuthMock.mockReturnValue({
      status: "authenticated",
      user: { id: "u-1", name: "Rina Hapsari", email: "rina@veritask.id", role: "contributor" },
    });
    render(<TopBar />);

    expect(screen.getByRole("button", { name: /Sign out/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "IndoLegalBench, to Suites and cases" })).toBeInTheDocument();
    expect(screen.getAllByText("Contributor").length).toBeGreaterThan(0);
  });

  it("names the bell, its panel and the mark all action in English and keeps the title as written", async () => {
    const user = userEvent.setup();
    render(<NotificationBell />);

    const bell = await screen.findByRole("button", { name: "Notifications, 2 unread" });
    await user.click(bell);

    const panel = screen.getByRole("dialog", { name: "Notifications" });
    expect(within(panel).getByText("Tugas review baru")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Mark all as read" })).toBeInTheDocument();
  });

  it("says in English when there are no notifications or loading failed", async () => {
    const user = userEvent.setup();
    vi.mocked(listNotifications).mockResolvedValueOnce(makeNotificationPage([]));
    const { unmount } = render(<NotificationBell />);
    await user.click(await screen.findByRole("button", { name: /^Notifications/ }));
    expect(await screen.findByText("No notifications yet")).toBeInTheDocument();
    unmount();

    vi.mocked(listNotifications).mockRejectedValueOnce(new Error("x"));
    render(<NotificationBell />);
    await user.click(await screen.findByRole("button", { name: /^Notifications/ }));
    expect(await screen.findByText("Could not load the notifications.")).toBeInTheDocument();
  });
});
