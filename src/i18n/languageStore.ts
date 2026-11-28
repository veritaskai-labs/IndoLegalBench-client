import type { Language } from "./language";

export function getLanguage(): Language {
  return "en";
}

export function setLanguage(_next: Language): void {}

export function subscribeLanguage(_listener: () => void): () => void {
  return () => {};
}
