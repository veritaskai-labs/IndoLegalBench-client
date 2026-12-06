"use client";

import { useEffect, useState } from "react";

/** Gives focus back to the element that opened a dialog once the dialog unmounts. */
export function useReturnFocus() {
  // Read during render: openAsModal moves focus into the dialog before any effect runs.
  const [trigger] = useState(() => (typeof document === "undefined" ? null : document.activeElement));

  useEffect(
    () => () => {
      if (trigger instanceof HTMLElement) trigger.focus();
    },
    [trigger],
  );
}
