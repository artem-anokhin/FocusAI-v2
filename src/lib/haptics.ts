/** Short vibration on important actions, where the device supports it. */
export function haptic(pattern: number | number[] = 12) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator && !matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate(pattern);
  } catch {
    /* not supported */
  }
}
