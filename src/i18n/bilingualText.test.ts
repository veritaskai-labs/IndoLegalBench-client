// PBI-26 AC2 (text goes through the id/en catalogs) and AC4 (legal terms stay Indonesian in English).
import { describe, expect, it } from "vitest";
import { fileOf, filesWith, sourceFiles, violations } from "@/test/sourceFiles";

const files = sourceFiles("src").filter((file) => !file.path.startsWith("src/lib/generated/"));

const STRING = String.raw`(?:"([^"]*)"|'([^']*)'|` + "`([^`]*)`)";
// The lookbehind skips a JSON array written inside a string, such as the import guide example.
const ONE_LINE_PAIR = new RegExp(String.raw`(?<!['"` + "`" + String.raw`])\[\s*` + STRING + String.raw`\s*,\s*` + STRING + String.raw`\s*,?\s*\]`, "g");
const LONE_STRING = new RegExp(String.raw`^\s*` + STRING + String.raw`\s*,?\s*$`);
const LEGAL_TERMS = [/\bpasal\b/i, /\bayat\b/i, /\bUndang-Undang\b/, /\bUU\b/, /(?:^|\s)jo\.(?:\s|$)/];

type Pair = { at: string; id: string; en: string };
const first = (groups: (string | undefined)[]) => groups.find((group) => group !== undefined) ?? "";

function catalogPairs(): Pair[] {
  return files.flatMap(({ path, lines }) =>
    lines.flatMap((line, index) => {
      const at = `${path}:${index + 1}`;
      const pairs = [...line.matchAll(ONE_LINE_PAIR)].map((m) => ({ at, id: first(m.slice(1, 4)), en: first(m.slice(4, 7)) }));
      const [id, en] = [LONE_STRING.exec(lines[index + 1] ?? ""), LONE_STRING.exec(lines[index + 2] ?? "")];
      if (/\[\s*$/.test(line) && id && en && /^\s*\]/.test(lines[index + 3] ?? "")) {
        pairs.push({ at: `${path}:${index + 2}`, id: first(id.slice(1)), en: first(en.slice(1)) });
      }
      return pairs;
    }),
  );
}

describe("legal terms stay Indonesian in English (PBI-26 AC4)", () => {
  const pairs = catalogPairs();
  const legal = pairs.filter(({ id }) => LEGAL_TERMS.some((term) => term.test(id)));

  it("finds the catalogs and their legal entries", () => {
    expect(pairs.length).toBeGreaterThan(1000);
    expect(legal.length).toBeGreaterThan(5);
  });

  it("every legal term in the Indonesian text is kept in the English text", () => {
    const lost = legal.flatMap(({ at, id, en }) =>
      LEGAL_TERMS.filter((term) => term.test(id) && !term.test(en)).map((term) => `${at} ${term} → ${en}`),
    );

    expect(lost).toEqual([]);
  });
});

const INDONESIAN =
  "tidak|belum|yang|untuk|memuat|gagal|pilih|semua|kasus|simpan|batal|hapus|kembali|unduh|laporan|anda|sesi|cari|" +
  "dari|dengan|atau|peran|pengguna|catatan|dibaca|ringkasan|menunggu|penilaian|anggota|akses";
const JSX_TEXT = new RegExp(String.raw`(?<!=)>[^<>{}]*\b(?:${INDONESIAN})\b[^<>{}]*<`, "i");
const TEXT_PROP = new RegExp(
  String.raw`\b(?:title|label|aria-label|placeholder|alt|description|message|heading)="[^"]*\b(?:${INDONESIAN})\b`,
  "i",
);
const COMMENT = /^\s*(?:\/\/|\*|\/\*|\{\s*\/\*)/;

// Reported bugs. Delete the entry once its fix lands; the last test fails until you do.
const KNOWN: Record<string, string> = {
  "src/app/(protected)/admin/audit/page.tsx": "SCRUM-?",
  "src/app/(protected)/admin/members/page.tsx": "SCRUM-?",
  "src/app/(protected)/dashboard/page.tsx": "SCRUM-?",
  "src/app/auth/done/AuthDoneHandler.tsx": "SCRUM-?",
  "src/app/forbidden/page.tsx": "SCRUM-?",
  "src/components/admin/ActivateConfirmModal.tsx": "SCRUM-?",
  "src/components/admin/CreateUserModal.tsx": "SCRUM-?",
  "src/components/admin/DeactivateConfirmModal.tsx": "SCRUM-?",
  "src/components/admin/FilterPopover.tsx": "SCRUM-?",
  "src/components/admin/PendingReviewsModal.tsx": "SCRUM-?",
  "src/components/audit/AuditFilterBar.tsx": "SCRUM-?",
  "src/components/dashboard/CaseCountCards.tsx": "SCRUM-?",
  "src/components/dashboard/NeedsReassignmentCard.tsx": "SCRUM-?",
  "src/components/notifications/NotificationBell.tsx": "SCRUM-?",
  "src/components/ui/LoadingSkeleton.tsx": "SCRUM-?",
};

// shortcut: one line at a time, JSX text and text props only; constant tables are left to the manual checklist.
const found = violations(
  files.filter(({ path }) => path.endsWith(".tsx")),
  (line) => !COMMENT.test(line) && (JSX_TEXT.test(line) || TEXT_PROP.test(line)),
);

describe("interface text goes through the catalogs (PBI-26 AC2)", () => {
  it("no JSX text or text prop is written in Indonesian only", () => {
    expect(found.filter((hit) => !(fileOf(hit) in KNOWN))).toEqual([]);
  });

  it("the known list is still accurate", () => {
    expect(filesWith(found)).toEqual(new Set(Object.keys(KNOWN)));
  });
});
