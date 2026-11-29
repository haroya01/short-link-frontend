"use client";

import { useEffect, useState } from "react";

const QUERY = "(max-width: 639px)";

function query(): MediaQueryList | null {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(QUERY) : null;
}

// Reads the viewport on first render, so only mount it on the client (after hydration).
export function useNarrowViewport(): boolean {
  const [narrow, setNarrow] = useState(() => query()?.matches ?? false);
  useEffect(() => {
    const mq = query();
    if (!mq) return;
    setNarrow(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setNarrow(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return narrow;
}
