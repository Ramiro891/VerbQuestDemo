// Shared by every game's requestAnimationFrame loop. If the tab is backgrounded, throttled,
// or the device stalls for a moment, the gap between two rAF callbacks can balloon to seconds.
// Without a cap, that gap gets multiplied by speed on the next tick and the moving element
// (falling answer, approaching gate, etc.) instantly jumps to the end instead of animating
// smoothly — clamping the delta makes a resumed loop just continue at a normal pace.
const MAX_DELTA_SEC = 0.1

export function getDeltaSeconds(ts: number, lastTsRef: { current: number | null }): number {
  if (lastTsRef.current === null) {
    lastTsRef.current = ts
    return 0
  }
  const raw = (ts - lastTsRef.current) / 1000
  lastTsRef.current = ts
  return Math.min(raw, MAX_DELTA_SEC)
}

// Writes a time-bar's width directly to the DOM via ref instead of through React state.
// These bars update on every animation frame (~60Hz); routing that through setState forces
// a full component re-render every frame, and a CSS `transition` on the same property fights
// the already-smooth JS-driven value — both produce visible stutter. A direct style write
// sidesteps both: no re-render, no competing animation system.
export function applyTimeBarStyle(fillEl: HTMLElement | null, trackEl: HTMLElement | null, percent: number) {
  if (fillEl) fillEl.style.width = `${percent}%`
  if (trackEl) trackEl.classList.toggle("low", percent < 25)
}
