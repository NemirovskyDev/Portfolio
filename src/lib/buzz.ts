/** A short buzz on Android to confirm an action the eye may miss (iOS has no vibration API and simply ignores it). */
export function buzz(): void {
  try {
    navigator.vibrate?.(15)
  } catch {
    // some browsers throw when vibration is blocked by a permission policy; the visible message is enough
  }
}
