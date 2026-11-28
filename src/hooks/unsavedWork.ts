/*
 * Which mounted pages hold unsaved work (SCRUM-356). useUnsavedChangesWarning registers here while its page is
 * dirty, so the language switch can ask before it remounts the pages and throws the work away. One token per
 * page, so several dirty forms each keep the record until they are clean.
 */
const holders = new Set<symbol>();

export function hasUnsavedWork(): boolean {
  return holders.size > 0;
}

/** Record unsaved work; call the returned function when it is saved or the page closes. */
export function markUnsavedWork(): () => void {
  const token = Symbol("unsaved-work");
  holders.add(token);
  return () => {
    holders.delete(token);
  };
}
