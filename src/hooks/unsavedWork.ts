export function hasUnsavedWork(): boolean {
  return false;
}

export function markUnsavedWork(): () => void {
  return () => {};
}
