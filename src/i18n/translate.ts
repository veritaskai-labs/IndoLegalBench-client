/** Pohon teks satu bahasa: daun berupa teks, cabang berupa kelompok. */
export type MessageTree = { readonly [key: string]: string | MessageTree };

export type MessageVars = Readonly<Record<string, string | number>>;

const PLACEHOLDER = /\{(\w+)\}/g;

function lookup(messages: MessageTree, key: string): string | undefined {
  let node: string | MessageTree | undefined = messages;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || !Object.hasOwn(node, part)) return undefined;
    node = node[part];
  }
  return typeof node === "string" ? node : undefined;
}

/**
 * Teks untuk `key` ("nav.cases") dengan `{nama}` diisi dari `vars`.
 *
 * Nilai disisipkan sebagai teks biasa dalam satu kali lewat (fungsi pengganti, bukan string pengganti), jadi
 * "$&" atau "{lain}" di dalam nilai tidak ditafsirkan lagi, dan React tetap meng-escape hasilnya (OWASP A03).
 * Kunci yang tidak dikenal mengembalikan kuncinya sendiri: halaman tetap jalan dan celahnya terlihat.
 */
export function translate(messages: MessageTree, key: string, vars?: MessageVars): string {
  const text = lookup(messages, key);
  if (text === undefined) return key;
  if (vars === undefined) return text;
  return text.replace(PLACEHOLDER, (placeholder, name: string) =>
    Object.hasOwn(vars, name) ? String(vars[name]) : placeholder,
  );
}
