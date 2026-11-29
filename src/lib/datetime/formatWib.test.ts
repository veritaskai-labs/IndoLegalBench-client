import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLanguage } from "@/i18n/languageStore";
import { formatLastModified, formatRelativeTime, formatWib, formatWibClock, formatWibDate } from "./formatWib";


describe("formatWib", () => {
  // Positive: the example from SCRUM-138.
  it("shows a UTC time as WIB, 7 hours ahead", () => {
    // Arrange
    const iso = "2026-10-03T07:05:00Z";

    // Act
    const text = formatWib(iso);

    // Assert
    expect(text).toBe("03 Okt 2026, 14.05 WIB");
  });

  it("uses Indonesian month abbreviations", () => {
    // Arrange
    const iso = "2026-05-15T03:00:00Z";

    // Act
    const text = formatWib(iso);

    // Assert
    expect(text).toBe("15 Mei 2026, 10.00 WIB");
  });

  // Edge: the 7 hour shift crosses midnight, the month, and the year.
  it("moves to the next day, month and year when WIB passes midnight", () => {
    // Arrange
    const iso = "2026-12-31T20:30:00Z";

    // Act
    const text = formatWib(iso);

    // Assert
    expect(text).toBe("01 Jan 2027, 03.30 WIB");
  });

  it("pads single digit hours and minutes", () => {
    // Arrange
    const iso = "2026-02-02T18:04:00Z";

    // Act
    const text = formatWib(iso);

    // Assert
    expect(text).toBe("03 Feb 2026, 01.04 WIB");
  });

  it("reads a timestamp that already carries a +07:00 offset", () => {
    // Arrange
    const iso = "2026-10-03T14:05:00+07:00";

    // Act
    const text = formatWib(iso);

    // Assert
    expect(text).toBe("03 Okt 2026, 14.05 WIB");
  });

  // Negative
  it("returns the input unchanged when it is not a date", () => {
    // Arrange
    const iso = "bukan tanggal";

    // Act
    const text = formatWib(iso);

    // Assert
    expect(text).toBe("bukan tanggal");
  });

  it("returns an empty string unchanged", () => {
    // Arrange
    const iso = "";

    // Act
    const text = formatWib(iso);

    // Assert
    expect(text).toBe("");
  });
});

describe("formatWibClock", () => {
  // Positive: dasbor hanya butuh jamnya, tanggalnya sudah jelas dari konteks.
  it("shows only the WIB clock of a UTC time", () => {
    // Arrange
    const iso = "2026-10-03T07:05:00Z";

    // Act
    const text = formatWibClock(iso);

    // Assert
    expect(text).toBe("14.05");
  });

  // Edge: pergeseran 7 jam melewati tengah malam.
  it("reads the clock after WIB passes midnight", () => {
    // Arrange
    const iso = "2026-12-31T20:30:00Z";

    // Act
    const text = formatWibClock(iso);

    // Assert
    expect(text).toBe("03.30");
  });

  it("pads single digit hours and minutes", () => {
    // Arrange
    const iso = "2026-02-02T18:04:00Z";

    // Act
    const text = formatWibClock(iso);

    // Assert
    expect(text).toBe("01.04");
  });

  // Negative: penanda waktu yang tidak terbaca lebih baik hilang daripada tampil rusak.
  it("returns an empty string when the input is not a date", () => {
    // Arrange
    const iso = "bukan tanggal";

    // Act
    const text = formatWibClock(iso);

    // Assert
    expect(text).toBe("");
  });
});
describe("formatWibDate", () => {
  // Positive: tanggal berlaku rubrik datang dari server sebagai tanggal saja.
  it("shows a date-only value as day, month and year without a clock", () => {
    // Arrange
    const isoDate = "2026-10-27";

    // Act
    const text = formatWibDate(isoDate);

    // Assert
    expect(text).toBe("27 Okt 2026");
  });

  it("pads a single digit day", () => {
    // Arrange
    const isoDate = "2026-02-02";

    // Act
    const text = formatWibDate(isoDate);

    // Assert
    expect(text).toBe("02 Feb 2026");
  });

  // Edge: the date is the WIB date, so 20:30 UTC already belongs to the next day.
  it("reads the WIB date of a timestamp that crosses midnight", () => {
    // Arrange
    const iso = "2026-12-31T20:30:00Z";

    // Act
    const text = formatWibDate(iso);

    // Assert
    expect(text).toBe("01 Jan 2027");
  });

  // Negative: a value that is not a date is returned as it came, like formatWib.
  it("returns the input as is when it is not a date", () => {
    // Arrange
    const isoDate = "bukan tanggal";

    // Act
    const text = formatWibDate(isoDate);

    // Assert
    expect(text).toBe("bukan tanggal");
  });
});

describe("formatRelativeTime", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats minutes, hours, days, and falls back to WIB date after 7 days", () => {
    vi.useFakeTimers();
    const now = new Date("2026-11-28T12:00:00Z");
    vi.setSystemTime(now);

    expect(formatRelativeTime("2026-11-28T11:59:40Z")).toBe("Baru saja");
    expect(formatRelativeTime("2026-11-28T11:45:00Z")).toBe("15 menit yang lalu");
    expect(formatRelativeTime("2026-11-28T09:00:00Z")).toBe("3 jam yang lalu");
    expect(formatRelativeTime("2026-11-27T12:00:00Z")).toBe("Kemarin");
    expect(formatRelativeTime("2026-11-25T12:00:00Z")).toBe("3 hari yang lalu");
    expect(formatRelativeTime("2026-11-20T00:00:00Z")).toBe("20 Nov 2026");
  });

  it("returns non-date strings unchanged", () => {
    expect(formatRelativeTime("bukan tanggal")).toBe("bukan tanggal");
  });
});

describe("WIB formats in English (PBI-26 AC5)", () => {
  beforeEach(() => setLanguage("en"));

  // Positive: same moment as the SCRUM-138 example, English month first and a colon in the clock,
  // matching the server's English dates ("November 5, 2026") and the browser's en-US style.
  it("shows date and clock the English way", () => {
    // Act / Assert
    expect(formatWib("2026-10-03T07:05:00Z")).toBe("Oct 3, 2026, 14:05 WIB");
  });

  // Edge: the months whose English short name differs from Indonesian (Mei, Agu, Okt, Des).
  it.each([
    ["2026-05-15T03:00:00Z", "May 15, 2026"],
    ["2026-08-15T03:00:00Z", "Aug 15, 2026"],
    ["2026-10-15T03:00:00Z", "Oct 15, 2026"],
    ["2026-12-15T03:00:00Z", "Dec 15, 2026"],
  ])("names the month of %s in English", (iso, expected) => {
    // Act / Assert
    expect(formatWibDate(iso)).toBe(expected);
  });

  // Edge: WIB still decides the day. 20:30 UTC on 31 Dec is already 1 Jan in Jakarta, in either language.
  it("still shifts to WIB across midnight and the year", () => {
    // Act / Assert
    expect(formatWib("2026-12-31T20:30:00Z")).toBe("Jan 1, 2027, 03:30 WIB");
  });

  it("shows only the clock with a colon", () => {
    // Act / Assert
    expect(formatWibClock("2026-02-02T18:04:00Z")).toBe("01:04");
  });

  // Negative: text that is not a date stays as it is in English too.
  it("returns text that is not a date unchanged", () => {
    // Act / Assert
    expect(formatWib("not a date")).toBe("not a date");
    expect(formatWibDate("not a date")).toBe("not a date");
    expect(formatWibClock("not a date")).toBe("");
  });
});

describe("WIB formats follow a switch", () => {
  // Edge: the language is read at call time, not when the module loads, so a switch shows at the next render.
  it("changes output when the language changes between calls", () => {
    // Arrange
    const iso = "2026-10-03T07:05:00Z";
    setLanguage("en");
    const english = formatWibDate(iso);

    // Act
    setLanguage("id");
    const indonesian = formatWibDate(iso);

    // Assert
    expect([english, indonesian]).toEqual(["Oct 3, 2026", "03 Okt 2026"]);
  });
});

describe("formatRelativeTime in English (PBI-26 AC5)", () => {
  beforeEach(() => {
    setLanguage("en");
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-28T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  // Positive: every step of the ladder in English.
  it.each([
    ["2026-11-28T11:59:40Z", "Just now"],
    ["2026-11-28T11:45:00Z", "15 minutes ago"],
    ["2026-11-28T09:00:00Z", "3 hours ago"],
    ["2026-11-27T12:00:00Z", "Yesterday"],
    ["2026-11-25T12:00:00Z", "3 days ago"],
    ["2026-11-20T00:00:00Z", "Nov 20, 2026"],
  ])("shows %s as %j", (iso, expected) => {
    // Act / Assert
    expect(formatRelativeTime(iso)).toBe(expected);
  });

  // Edge: English needs the singular at exactly 1 ("1 minutes ago" reads as a bug); Indonesian has no plural,
  // so only English shows the difference.
  it.each([
    ["2026-11-28T11:59:00Z", "1 minute ago"],
    ["2026-11-28T11:00:00Z", "1 hour ago"],
    ["2026-11-28T11:58:59Z", "1 minute ago"],
  ])("uses the singular for %s", (iso, expected) => {
    // Act / Assert
    expect(formatRelativeTime(iso)).toBe(expected);
  });

  // Edge: a time in the future (clock skew between browser and server) shows the date, never "-3 minutes ago".
  it("shows the WIB date for a time in the future", () => {
    // Act / Assert
    expect(formatRelativeTime("2026-11-28T12:05:00Z")).toBe("Nov 28, 2026");
  });
});

describe("formatLastModified (SCRUM-381, kolom Terakhir Kali Diubah)", () => {
  // Fixed clock: 28 Nov 2026 12:00 UTC is 19.00 WIB.
  const NOW = "2026-11-28T12:00:00Z";

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Positive: the ticket's own examples and the boundaries between each band.
  it.each([
    ["2026-11-28T11:59:40Z", "Baru saja"],
    ["2026-11-28T11:20:00Z", "40 menit lalu"],
    ["2026-11-28T11:01:00Z", "59 menit lalu"],
    ["2026-11-28T11:00:00Z", "1 jam lalu"],
    ["2026-11-28T07:00:00Z", "5 jam lalu"],
    ["2026-11-27T17:00:00Z", "19 jam lalu"],
    ["2026-11-27T16:59:00Z", "Kemarin"],
    ["2026-11-27T12:01:00Z", "Kemarin"],
    ["2026-11-26T12:01:00Z", "2 hari lalu"],
    ["2026-11-25T12:00:00Z", "3 hari lalu"],
    ["2026-11-22T12:00:00Z", "6 hari lalu"],
  ])("shows %s as %s", (iso, expected) => {
    // Arrange / Act
    const text = formatLastModified(iso);

    // Assert
    expect(text).toBe(expected);
  });

  it.each([
    ["2026-11-28T11:59:40Z", "Just now"],
    ["2026-11-28T11:59:00Z", "1 minute ago"],
    ["2026-11-28T11:20:00Z", "40 minutes ago"],
    ["2026-11-28T11:00:00Z", "1 hour ago"],
    ["2026-11-28T07:00:00Z", "5 hours ago"],
    ["2026-11-27T16:59:00Z", "Yesterday"],
    ["2026-11-26T12:01:00Z", "2 days ago"],
      ["2026-11-20T04:00:00Z", "Nov 20, 2026, 11:00 WIB"],
  ])("shows the English last-modified label for %s", (iso, expected) => {
    expect(formatLastModified(iso, "en")).toBe(expected);
  });

  // Positive: from one week on, the date and the WIB time, so a reader can tell two edits on the same day apart.
  it.each([
    ["2026-11-21T12:00:00Z", "21 Nov 2026, 19.00 WIB"],
    ["2026-11-21T16:59:00Z", "21 Nov 2026, 23.59 WIB"],
    ["2026-10-03T07:05:00Z", "03 Okt 2026, 14.05 WIB"],
  ])("shows %s as the WIB date and time after a week", (iso, expected) => {
    // Arrange / Act
    const text = formatLastModified(iso);

    // Assert
    expect(text).toBe(expected);
  });

  // Edge (review of PR 140): "Kemarin" is yesterday's calendar date in WIB, not 24 to 47 hours ago.
  // Clock: Wednesday 25 Nov 2026 08:00 WIB (01:00 UTC).
  it.each([
    ["2026-11-25T00:30:00Z", "30 menit lalu"],
    ["2026-11-24T23:30:00Z", "1 jam lalu"],
    ["2026-11-24T16:59:00Z", "Kemarin"],
    ["2026-11-24T16:00:00Z", "Kemarin"],
    ["2026-11-24T00:30:00Z", "Kemarin"],
    ["2026-11-23T02:00:00Z", "2 hari lalu"],
    ["2026-11-23T16:59:00Z", "2 hari lalu"],
  ])("with the clock on Wednesday 08.00 WIB, shows %s as %s", (iso, expected) => {
    // Arrange
    vi.setSystemTime(new Date("2026-11-25T01:00:00Z"));

    // Act
    const text = formatLastModified(iso);

    // Assert
    expect(text).toBe(expected);
  });

  // Edge: less than an hour ago but across midnight WIB is still counted in minutes, not as "Kemarin".
  it("counts minutes across midnight WIB when the edit is under an hour old", () => {
    // Arrange: 00.20 WIB on 28 Nov
    vi.setSystemTime(new Date("2026-11-27T17:20:00Z"));

    // Act
    const text = formatLastModified("2026-11-27T16:50:00Z");

    // Assert
    expect(text).toBe("30 menit lalu");
  });

  // Edge: a timestamp slightly ahead of this browser's clock must not read as "dalam X menit" or crash.
  it("shows a time in the future as the WIB date and time", () => {
    // Arrange / Act
    const text = formatLastModified("2026-11-28T12:05:00Z");

    // Assert
    expect(text).toBe("28 Nov 2026, 19.05 WIB");
  });

  // Negative: text that is not a date is shown as it came.
  it("returns non-date strings unchanged", () => {
    // Arrange / Act
    const text = formatLastModified("bukan tanggal");

    // Assert
    expect(text).toBe("bukan tanggal");
  });

  // Edge: the existing formatRelativeTime (SuiteList, suite page) keeps its own wording.
  it("leaves formatRelativeTime unchanged", () => {
    // Arrange / Act
    const text = formatRelativeTime("2026-11-28T11:20:00Z");

    // Assert
    expect(text).toBe("40 menit yang lalu");
  });
});
