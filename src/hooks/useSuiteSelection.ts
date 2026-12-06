"use client";

import { useState } from "react";
import { useSuites } from "@/hooks/useSuites";

export function useSuiteSelection(onChange: () => void = () => {}) {
  const activeSuites = useSuites("active");
  const [selectedSuiteIds, setSelectedSuiteIds] = useState<string[]>([]);

  function toggle(suiteId: string) {
    onChange();
    setSelectedSuiteIds((prev) => (prev.includes(suiteId) ? prev.filter((id) => id !== suiteId) : [...prev, suiteId]));
  }

  function selectAll() {
    if (activeSuites.status !== "ready") return;
    onChange();
    setSelectedSuiteIds(activeSuites.suites.map((suite) => suite.id));
  }

  function clear() {
    onChange();
    setSelectedSuiteIds([]);
  }

  return { activeSuites, selectedSuiteIds, toggle, selectAll, clear };
}

export type SuiteSelection = ReturnType<typeof useSuiteSelection>;
