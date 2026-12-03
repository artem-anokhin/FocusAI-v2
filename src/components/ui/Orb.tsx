/** Placeholder for the character. Replace in one place. */
export function Orb({ size = 34, className = "" }: { size?: number; className?: string }) {
  return <span className={`orb ${className}`} style={{ width: size, height: size }} aria-hidden="true" />;
}
