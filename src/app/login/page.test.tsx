/**
 * Halaman masuk. PBI-1 (SCRUM-68), AC-1 dan AC-3, sub task QA (SCRUM-96).
 *
 * Ini satu-satunya pintu masuk aplikasi dan sampai sekarang belum punya
 * satu pun test, padahal dua acceptance criteria bertumpu padanya: AC-1
 * (pengguna masuk lewat SSO Veritask) dan AC-3 (sesi yang kedaluwarsa
 * membawa pengguna ke halaman ini dengan pemberitahuan).
 *
 * Yang dijaga di sini bukan tata letaknya, melainkan tiga janji yang
 * kalau patah tidak akan ketahuan sampai ada orang gagal login:
 * tujuan tombol masuk, kapan pemberitahuan sesi berakhir muncul dan
 * kapan tidak, dan bahwa halaman ini tidak pernah meminta kata sandi.
 */

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LOGIN_URL } from "@/lib/auth";
import LoginPage from "./page";

/** Server component async: panggil dulu, baru render elemen hasilnya. */
async function renderLogin(reason?: string | string[]) {
  const ui = await LoginPage({ searchParams: Promise.resolve({ reason }) });
  return render(ui);
}

const NAMA_TOMBOL_MASUK = "Masuk dengan akun Veritask";
const PESAN_KEDALUWARSA = /sesi anda telah berakhir/i;

describe("LoginPage, AC-1 jalan masuk lewat SSO", () => {
  it("sends the sign-in button to the backend OIDC entry point", async () => {
    await renderLogin();

    const tombol = screen.getByRole("link", { name: NAMA_TOMBOL_MASUK });
    expect(tombol).toHaveAttribute("href", LOGIN_URL);
  });

  it("leaves the app entirely instead of routing on the client", async () => {
    await renderLogin();

    // Alur OIDC harus berupa navigasi satu halaman penuh ke backend.
    // Kalau suatu saat ini diganti rute internal, login berhenti bekerja
    // dan gejalanya sulit dilacak.
    const href = screen
      .getByRole("link", { name: NAMA_TOMBOL_MASUK })
      .getAttribute("href");
    expect(href).toMatch(/^https?:\/\//);
    expect(href).toMatch(/\/auth\/login$/);
  });

  it("keeps the self-service link as a placeholder until the Zitadel URL is decided", async () => {
    // Dipindahkan dari PR #13 (SCRUM-94). Begitu URL self-service Zitadel diputuskan,
    // test ini harus ikut diubah supaya link-nya tidak lupa diisi.
    await renderLogin();

    expect(screen.getByRole("link", { name: "Lupa kata sandi atau masalah MFA" })).toHaveAttribute(
      "href",
      "#",
    );
  });

  it("never asks for a password, the platform does not hold one", async () => {
    // Cerminan test backend test_ac6_tidak_ada_kolom_kata_sandi_di_database.
    // Identitas sepenuhnya milik Zitadel, jadi tidak boleh ada satu pun
    // kolom isian di halaman ini.
    const { container } = await renderLogin();

    expect(container.querySelector("input")).toBeNull();
    expect(container.querySelector("form")).toBeNull();
    expect(screen.queryByLabelText(/kata sandi|password/i)).not.toBeInTheDocument();
  });
});

describe("LoginPage, AC-3 pemberitahuan sesi berakhir", () => {
  it("tells the user why they are back here when the session expired", async () => {
    await renderLogin("expired");

    const pemberitahuan = screen.getByRole("status");
    expect(pemberitahuan).toHaveTextContent(PESAN_KEDALUWARSA);
    expect(pemberitahuan).toHaveAttribute("aria-live", "polite");
  });

  it("stays quiet on a normal visit", async () => {
    await renderLogin();

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("stays quiet for a reason it does not recognise", async () => {
    // Nilai query bisa datang dari mana saja. Hanya "expired" yang boleh
    // memunculkan pemberitahuan; selain itu halaman tampil seperti biasa.
    await renderLogin("sesi-habis");

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("reads the first value when the query parameter arrives twice", async () => {
    // ?reason=expired&reason=lain membuat Next mengirim array.
    await renderLogin(["expired", "lain"]);

    expect(screen.getByRole("status")).toHaveTextContent(PESAN_KEDALUWARSA);
  });
});

describe("LoginPage, SCRUM-253 AC3 no loop and one notice", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Edge: /login is where every 401 sends the user. If this page ever asked the API anything
  // (for example "who am I?"), an expired cookie would answer 401 here too, and the 401 handler
  // would send the user to /login again: a redirect loop. The page must render without a request.
  it("renders the expired notice without calling the API, so a 401 cannot bounce back here", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await renderLogin("expired");

    expect(screen.getByRole("status")).toHaveTextContent(PESAN_KEDALUWARSA);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Edge: two polls can expire in the same moment and a stale link can carry the reason twice
  // (?reason=expired&reason=expired). If the notice were drawn once per value, the user would
  // see the same warning stacked twice.
  it("shows the expired notice once when the reason arrives twice", async () => {
    await renderLogin(["expired", "expired"]);

    expect(screen.getAllByRole("status")).toHaveLength(1);
  });
});

// SCRUM-394 (PBI-25 AC17): the login page follows the approved Figma frame. What the page does stays the same.
describe("LoginPage, SCRUM-394 desain Figma", () => {
  it("greets the user with the page heading", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByRole("heading", { level: 1, name: "Selamat datang!" })).toBeInTheDocument();
  });

  it("has a link back to the landing page", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByRole("link", { name: "Kembali ke beranda" })).toHaveAttribute("href", "/");
  });

  it("draws the sign-in button black, with a lock icon, as the primary action", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    const tombol = screen.getByRole("link", { name: NAMA_TOMBOL_MASUK });
    expect(tombol.className).toContain("bg-ink");
    expect(tombol.className).not.toMatch(/bg-(accent|indigo|violet|purple)/);
    expect(tombol.querySelector("svg")).not.toBeNull();
  });

  // SCRUM-394 review (AC5): the English label is too long for one line on a 320 px phone, so it must be allowed to wrap.
  it("lets the sign-in label wrap on narrow phones instead of overflowing the button", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    const tombol = screen.getByRole("link", { name: NAMA_TOMBOL_MASUK });
    const classes = tombol.className.split(" ");
    expect(classes).toEqual(expect.arrayContaining(["flex-wrap", "min-h-[54px]"]));
    expect(classes).not.toContain("whitespace-nowrap");
    expect(classes).not.toContain("h-[54px]");
    expect(classes.filter((name) => name.startsWith("gap-"))).toEqual(["gap-2.5"]);
  });

  it("explains that sign-in goes through single sign-on without a separate password", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(
      screen.getByText("Akses melalui single sign-on, tanpa kata sandi terpisah untuk platform ini."),
    ).toBeInTheDocument();
  });

  it("shows the benchmark line and headline on the photo panel", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByText("Tolok ukur netral untuk AI hukum Indonesia")).toBeInTheDocument();
    expect(screen.getByText("Klaim kualitas menjadi angka yang bisa diperiksa siapa pun.")).toBeInTheDocument();
    expect(screen.getByText("Fakultas Ilmu Komputer, Universitas Indonesia")).toBeInTheDocument();
  });

  it("puts the photo backdrop on the panel and hides it from screen readers", async () => {
    // Arrange / Act
    const { container } = await renderLogin();

    // Assert
    const foto = container.querySelector('img[src="/landing/hero.jpg"]');
    expect(foto).not.toBeNull();
    expect(foto?.closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("names the course and group in the page footer", async () => {
    // Arrange / Act
    await renderLogin();

    // Assert
    expect(screen.getByText("Propensi x PPL 2026 · Kelompok 4")).toBeInTheDocument();
  });

  // Edge: the redesign must not take the notice away. The Figma frame has no spot for it, so it is easy to lose.
  it("keeps the expired session notice and the help link on the redesigned page", async () => {
    // Arrange / Act
    await renderLogin("expired");

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent(PESAN_KEDALUWARSA);
    expect(screen.getByRole("link", { name: "Lupa kata sandi atau masalah MFA" })).toBeInTheDocument();
  });
});
