/** Pohon teks satu bahasa: daun berupa teks, cabang berupa kelompok. */
export type MessageTree = { readonly [key: string]: string | MessageTree };

export type MessageVars = Readonly<Record<string, string | number>>;

export function translate(_messages: MessageTree, _key: string, _vars?: MessageVars): string {
  return "";
}
