import { apiFetch } from "@/lib/apiClient";
import type { Me } from "@/types";
import type { Language } from "./language";

/**
 * PATCH /me/language (SCRUM-354, server #177). Simpan bahasa di akun supaya sama saat dibuka lagi, juga di
 * perangkat lain (PBI-26 AC7). Server menjawab profil yang sudah terbarui; nilai lain dari "en"/"id" dijawab 422.
 */
export function saveLanguage(language: Language): Promise<Me> {
  return apiFetch<Me>("/me/language", { method: "PATCH", body: JSON.stringify({ language }) });
}
