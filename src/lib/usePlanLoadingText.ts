"use client";

import { useEffect, useState } from "react";

const PLAN_PROGRESS_MESSAGES = [
  "Checking live air data...",
  "Building your plan...",
  "Personalizing recommendations...",
];

/**
 * Cycles friendly progress labels while plan generation is active.
 */
export function usePlanLoadingText(isLoading: boolean, idleLabel: string): string {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      return;
    }

    const t1 = setTimeout(() => setStepIndex(1), 2200);
    const t2 = setTimeout(() => setStepIndex(2), 5500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      setStepIndex(0);
    };
  }, [isLoading]);

  return isLoading ? PLAN_PROGRESS_MESSAGES[stepIndex] : idleLabel;
}
