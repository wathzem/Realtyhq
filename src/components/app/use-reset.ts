"use client";

import { useEffect, useRef } from "react";

/** Returns a form ref that clears the form each time an action reports success. */
export function useResetOnSuccess(state: { ok?: string } | undefined) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return ref;
}
