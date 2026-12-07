import { Badge } from "@/components/ui";
import { both, messages } from "@/lib/i18n/locale";
import { useText } from "@/lib/i18n/LocaleProvider";

const COPY = messages(both({ label: ["Format JSON", "JSON format"] }));

/** Penanda kolom CSV yang harus ditulis sebagai list JSON (SCRUM-380). Teks, bukan hanya warna. */
export function JsonFormatBadge() {
  return <Badge tone="amber">{useText(COPY).label}</Badge>;
}
