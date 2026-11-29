import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// SCRUM-386 (PBI-26 AC2): the screens below are fully translated. A sentence written straight into the markup,
// instead of a catalog read through useText(), shows Indonesian to an English account, and no other test
// notices until somebody opens that screen in English.
const ROOT = join(process.cwd(), "src");
const GUARDED = [
  "app/page.tsx",
  "app/login",
  "app/forbidden",
  "app/auth",
  "app/(protected)/dashboard",
  "app/(protected)/admin/members",
  "app/(protected)/admin/audit",
  "components/admin",
  "components/audit",
  "components/dashboard",
  "components/notifications",
  "components/ui",
];

// Common Indonesian words that English never uses, so one match means the line is Indonesian.
const INDONESIAN = /\b(yang|dan|untuk|anda|tidak|belum|gagal|memuat|silakan|kembali|pengguna|akun|halaman|peran|kasus|tambah|simpan|batal|coba|hubungi|aktif|dari|sampai|semua|cari|muat)\b/i;

// JSX text between tags, and the attributes a reader or a screen reader gets to see.
const JSX_TEXT = /(?<![=-])>([^<>{}=;]+?)</g;
const ATTRIBUTE = /\b(?:aria-label|title|placeholder|alt|label|description|message)="([^"]+)"/g;

function isSource(path: string): boolean {
  return /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path) && !path.includes("__");
}

function files(path: string): string[] {
  const full = join(ROOT, path);
  if (statSync(full).isFile()) return [full];
  return readdirSync(full, { recursive: true, encoding: "utf8" })
    .map((name) => join(full, name))
    .filter((name) => statSync(name).isFile() && isSource(name));
}

/** The sentences a file writes straight into its markup, with the line they start on. */
function literals(source: string): { text: string; line: number }[] {
  const found: { text: string; line: number }[] = [];
  for (const pattern of [JSX_TEXT, ATTRIBUTE]) {
    for (const match of source.matchAll(pattern)) {
      const text = match[1].replaceAll(/\s+/g, " ").trim();
      if (text.length > 0) found.push({ text, line: source.slice(0, match.index).split("\n").length });
    }
  }
  return found;
}

describe("translated screens", () => {
  it("scan the screens they claim to guard", () => {
    // Arrange / Act
    const sources = GUARDED.flatMap(files).filter(isSource);

    // Assert
    expect(sources.length).toBeGreaterThan(40);
    expect(sources.map((file) => relative(ROOT, file))).toContain(join("components", "admin", "CreateUserModal.tsx"));
  });

  it("do not write Indonesian sentences into their markup", () => {
    // Arrange
    const sources = GUARDED.flatMap(files).filter(isSource);

    // Act
    const offenders = sources.flatMap((file) =>
      literals(readFileSync(file, "utf8"))
        .filter(({ text }) => INDONESIAN.test(text))
        .map(({ text, line }) => `${relative(ROOT, file)}:${line} "${text}"`),
    );

    // Assert
    expect(offenders).toEqual([]);
  });

  it("recognises an Indonesian sentence in markup, so the check above can fail", () => {
    // Arrange
    const source = `<p title="Muat ulang data">Tidak ada catatan audit</p>`;

    // Act
    const hits = literals(source).filter(({ text }) => INDONESIAN.test(text)).map(({ text }) => text);

    // Assert
    expect(hits.sort((a, b) => a.localeCompare(b))).toEqual(["Muat ulang data", "Tidak ada catatan audit"]);
  });

  it("leaves English markup and catalog entries alone", () => {
    // Arrange
    const source = `<p title="Reload data">{copy.title}</p>\nconst COPY = both({ title: ["Beranda", "Home"] });`;

    // Act
    const hits = literals(source).filter(({ text }) => INDONESIAN.test(text));

    // Assert
    expect(hits).toEqual([]);
  });
});
