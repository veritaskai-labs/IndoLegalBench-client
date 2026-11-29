import { getLanguage } from "@/i18n/languageStore";
import { both, type Locale } from "@/lib/i18n/locale";
import type { AuditEntityType } from "@/types/audit";

const ENTITIES = both({
  case: ["Kasus", "Case"],
  case_version: ["Versi kasus", "Case version"],
  review: ["Review", "Review"],
  suite: ["Suite", "Suite"],
  ai_product: ["Produk AI", "AI product"],
  user: ["Pengguna", "User"],
  call_log: ["Log panggilan", "Call log"],
  measurement_session: ["Sesi pengukuran", "Measurement session"],
  rubric_version: ["Versi rubrik", "Rubric version"],
  judge_provider: ["Provider penilai", "Judge provider"],
  report: ["Laporan", "Report"],
});

/** Every entity type the log can name, in the order the filter lists them. */
export const ENTITY_TYPES = Object.keys(ENTITIES.id) as AuditEntityType[];

export function entityLabel(type: string, locale: Locale = getLanguage()): string {
  return Object.hasOwn(ENTITIES[locale], type) ? ENTITIES[locale][type as AuditEntityType] : type;
}