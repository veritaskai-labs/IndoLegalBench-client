import type { Me } from "@/types";
import type { Language } from "./language";

export function saveLanguage(_language: Language): Promise<Me> {
  return Promise.reject(new Error("not implemented"));
}
