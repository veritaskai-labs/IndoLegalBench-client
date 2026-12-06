// Scans by hand instead of a regex: Sonar flags the unanchored number pattern as a ReDoS hotspot (S5852).

const isDigit = (ch: string | undefined) => ch !== undefined && ch >= "0" && ch <= "9";
const isSeparator = (ch: string | undefined) => ch === "." || ch === ",";
const isSpace = (ch: string | undefined) => ch !== undefined && ch.trim() === "";

function numberEndingAt(text: string, end: number): string | null {
  let start = end;
  while (isDigit(text[start - 1])) start--;
  if (start === end) return null;
  if (isSeparator(text[start - 1]) && isDigit(text[start - 2])) {
    start--;
    while (isDigit(text[start - 1])) start--;
  }
  return text.slice(start, end);
}

function numberStartingAt(text: string, start: number): string | null {
  let end = start;
  while (isDigit(text[end])) end++;
  if (end === start) return null;
  if (isSeparator(text[end]) && isDigit(text[end + 1])) {
    end++;
    while (isDigit(text[end])) end++;
  }
  return text.slice(start, end);
}

const toNumber = (token: string) => Number.parseFloat(token.replace(",", "."));

/** The first "a/b" or "a / b" in a text, with "." or "," as the decimal mark ("1/4 kasus" → [1, 4]). */
export function parseFraction(text: string): [number, number] | null {
  for (let slash = text.indexOf("/"); slash !== -1; slash = text.indexOf("/", slash + 1)) {
    let left = slash;
    while (isSpace(text[left - 1])) left--;
    let right = slash + 1;
    while (isSpace(text[right])) right++;

    const numerator = numberEndingAt(text, left);
    const denominator = numberStartingAt(text, right);
    if (numerator && denominator) return [toNumber(numerator), toNumber(denominator)];
  }
  return null;
}
