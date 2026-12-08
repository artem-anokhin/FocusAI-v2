/** «Фоку», the app's own character: a little sprout with a face. Drawn here, themed by the CSS colours. */
export function Foku({ size = 120, tea = false, className = "" }: { size?: number; tea?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="60" cy="110" rx="30" ry="5" fill="#0b1a33" opacity="0.12" />
      <path d="M60 36C58 26 60 20 64 15" fill="none" stroke="#2f8f63" strokeWidth="4" strokeLinecap="round" />
      <path d="M63 18C70 6 84 4 94 9C90 22 76 27 63 18Z" fill="#4cc38a" />
      <path d="M61 24C52 14 40 14 31 20C36 31 50 34 61 24Z" fill="#7fd9ab" />
      <path d="M60 34C84 34 98 56 98 76C98 98 82 108 60 108C38 108 22 98 22 76C22 56 36 34 60 34Z" fill="#a8ecc8" />
      <path d="M36 62C40 50 48 43 57 42" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      <circle cx="46" cy="72" r="5" fill="#163a2a" />
      <circle cx="74" cy="72" r="5" fill="#163a2a" />
      <circle cx="47.8" cy="70.2" r="1.7" fill="#fff" />
      <circle cx="75.8" cy="70.2" r="1.7" fill="#fff" />
      <ellipse cx="37" cy="83" rx="6" ry="3.6" fill="#ff9db0" opacity="0.75" />
      <ellipse cx="83" cy="83" rx="6" ry="3.6" fill="#ff9db0" opacity="0.75" />
      <path d="M52 82Q60 89 68 82" fill="none" stroke="#163a2a" strokeWidth="3.4" strokeLinecap="round" />
      {tea && (
        <g>
          <path d="M80 90H102V99C102 106 97 109 91 109C85 109 80 106 80 99Z" fill="#fff" />
          <path d="M102 93C110 92 110 103 101 102" fill="none" stroke="#fff" strokeWidth="3" />
          <path d="M87 86C84 82 90 80 87 76M95 86C92 82 98 80 95 76" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}
