/**
 * Run non-essential page enhancements (scroll reveals, the section rail, surface probes) once the
 * browser is idle, so they don't add to the main-thread work of the first load (B3).
 * Returns a cancel function for effect cleanup.
 */
export function whenIdle(run: () => void, timeout = 1500): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 200);
  return () => window.clearTimeout(id);
}
