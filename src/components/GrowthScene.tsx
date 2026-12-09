/** The picked growth background, drawn as a landscape along the bottom of the growth card. */
const SCENES: Record<string, { sky: string; art: React.ReactNode }> = {
  sky: {
    sky: "#9dbdf5",
    art: (
      <>
        <ellipse cx="70" cy="22" rx="34" ry="9" fill="#fff" opacity=".55" />
        <ellipse cx="96" cy="16" rx="24" ry="8" fill="#fff" opacity=".55" />
        <ellipse cx="300" cy="34" rx="40" ry="10" fill="#fff" opacity=".45" />
        <path d="M0 74C70 58 140 68 210 74S330 62 390 70V90H0Z" fill="#4cc38a" opacity=".3" />
      </>
    ),
  },
  steppe: {
    sky: "#f2d08a",
    art: (
      <>
        <circle cx="318" cy="26" r="15" fill="#fff4cf" opacity=".9" />
        <path d="M0 60C80 50 160 62 240 56S350 52 390 58V90H0Z" fill="#c9b36a" opacity=".55" />
        <path d="M0 74C90 64 170 76 260 70S350 68 390 72V90H0Z" fill="#a8b568" opacity=".7" />
        <path d="M40 90V78M46 90V74M52 90V80M300 90V80M306 90V75M312 90V81" stroke="#7d8a42" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  mountains: {
    sky: "#a9c6e8",
    art: (
      <>
        <path d="M0 90L60 38L100 66L160 24L230 78L290 40L390 88V90Z" fill="#8aa3c4" opacity=".7" />
        <path d="M160 24L174 38L164 36L158 44L150 36Z M60 38L70 48L62 46L54 50Z M290 40L302 52L292 50L284 55Z" fill="#fff" opacity=".85" />
        <path d="M0 90L40 66L90 84L150 62L220 88H0Z" fill="#6e8f6f" opacity=".75" />
      </>
    ),
  },
  city: {
    sky: "#c3b5ea",
    art: (
      <>
        <circle cx="60" cy="24" r="12" fill="#fff" opacity=".7" />
        <g fill="#6b6aa3" opacity=".6">
          <rect x="10" y="52" width="30" height="38" />
          <rect x="46" y="38" width="26" height="52" />
          <rect x="80" y="58" width="34" height="32" />
          <rect x="124" y="30" width="28" height="60" />
          <rect x="160" y="50" width="36" height="40" />
          <rect x="206" y="42" width="26" height="48" />
          <rect x="242" y="60" width="34" height="30" />
          <rect x="286" y="34" width="30" height="56" />
          <rect x="326" y="54" width="40" height="36" />
        </g>
        <g fill="#ffe9a8" opacity=".85">
          <rect x="54" y="48" width="4" height="5" />
          <rect x="132" y="42" width="4" height="5" />
          <rect x="132" y="56" width="4" height="5" />
          <rect x="294" y="46" width="4" height="5" />
          <rect x="212" y="54" width="4" height="5" />
          <rect x="170" y="62" width="4" height="5" />
        </g>
      </>
    ),
  },
};

export const sceneSky = (id: string) => (SCENES[id] ?? SCENES.sky!).sky;

export function GrowthScene({ id }: { id: string }) {
  return (
    <svg className="pointer-events-none absolute inset-x-0 bottom-0 w-full" height="62" viewBox="0 0 390 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {(SCENES[id] ?? SCENES.sky!).art}
    </svg>
  );
}
