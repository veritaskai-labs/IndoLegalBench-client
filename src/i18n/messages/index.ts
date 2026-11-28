import type { Language } from "../language";
import type { MessageVars } from "../translate";
import { en } from "./en";
import { id } from "./id";

/** Bentuk en.ts dengan setiap teks dilebarkan menjadi string, supaya bahasa lain boleh berisi teks lain. */
type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Messages = Widen<typeof en>;

/** Semua kunci daun bertitik, misalnya "time.minutesAgo". Salah ketik kunci adalah error tipe. */
type Leaves<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Leaves<T[K], `${Prefix}${K}.`>;
}[keyof T & string];
export type MessageKey = Leaves<Messages>;

export const MESSAGES: Readonly<Record<Language, Messages>> = { en, id };

export function t(_key: MessageKey, _vars?: MessageVars): string {
  return "";
}
