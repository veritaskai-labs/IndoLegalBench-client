import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotificationBell } from "@/components/notifications/NotificationBell";
import { setLanguage } from "@/i18n/languageStore";
import { getUnreadCount, listNotifications } from "@/lib/notifications/notificationApi";
import { makeNotification, makeNotificationPage } from "@/test/notificationFixtures";

import { LoadingSkeleton } from "./LoadingSkeleton";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/notifications/notificationApi", () => ({
  getUnreadCount: vi.fn(),
  listNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(getUnreadCount).mockResolvedValue({ count: 1 });
  vi.mocked(listNotifications).mockResolvedValue(
    makeNotificationPage([makeNotification({ id: "n-1", title: "Tugas review baru", read_at: null })]),
  );
});

// SCRUM-386 (PBI-26 AC2): the two screen reader texts that SCRUM-358 left behind.
describe("screen reader texts follow the language", () => {
  it.each([
    ["en", "Unread"],
    ["id", "Belum dibaca"],
  ] as const)("says an unread notification is %s -> %s", async (language, expected) => {
    // Arrange
    setLanguage(language);
    const user = userEvent.setup();
    render(<NotificationBell />);

    // Act
    await user.click(await screen.findByRole("button", { name: /^(Notifications|Notifikasi)/ }));

    // Assert
    expect(await screen.findByText(expected)).toHaveClass("sr-only");
  });

  it.each([
    ["en", "cards", "Loading cards…"],
    ["id", "cards", "Memuat kartu…"],
    ["en", "lines", "Loading content…"],
    ["id", "lines", "Memuat konten…"],
  ] as const)("announces the %s %s skeleton as %s", (language, variant, expected) => {
    // Arrange
    setLanguage(language);

    // Act
    render(<LoadingSkeleton variant={variant} />);

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent(expected);
  });

  it("does not announce a read notification as unread", async () => {
    // Arrange
    setLanguage("en");
    vi.mocked(listNotifications).mockResolvedValue(
      makeNotificationPage([makeNotification({ id: "n-2", title: "Sudah dibaca", read_at: "2026-11-01T00:00:00Z" })]),
    );
    const user = userEvent.setup();
    render(<NotificationBell />);

    // Act
    await user.click(await screen.findByRole("button", { name: /^Notifications/ }));
    await screen.findByText("Sudah dibaca");

    // Assert
    expect(screen.queryByText("Unread")).not.toBeInTheDocument();
  });
});
