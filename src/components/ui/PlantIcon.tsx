/** The four growable plants, drawn for this app. */
const POT = <path d="M14 36H34L31 45H17Z" fill="#c9825a" />;

export function PlantIcon({ id, size = 34 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className="mx-auto block" aria-hidden="true" focusable="false">
      {id === "tulip" ? (
        <>
          <path d="M24 36V20" stroke="#2f8f63" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 33C16 33 13 27 13 22C20 23 24 27 24 33ZM24 33C32 33 35 27 35 22C28 23 24 27 24 33Z" fill="#4cc38a" />
          <path d="M15 6L20 11L24 4L28 11L33 6C35 17 30 22 24 22C18 22 13 17 15 6Z" fill="#ff7d8f" />
        </>
      ) : id === "apple" ? (
        <>
          <path d="M24 36V24" stroke="#8a5a3b" strokeWidth="4" strokeLinecap="round" />
          <circle cx="24" cy="15" r="12" fill="#4cc38a" />
          <circle cx="14" cy="21" r="8" fill="#4cc38a" />
          <circle cx="34" cy="21" r="8" fill="#4cc38a" />
          <circle cx="19" cy="13" r="3" fill="#e8555f" />
          <circle cx="31" cy="18" r="3" fill="#e8555f" />
          <circle cx="20" cy="24" r="3" fill="#e8555f" />
        </>
      ) : id === "saxaul" ? (
        <>
          <path d="M24 36C24 28 19 27 20 20C21 15 16 13 13 9M20 22C26 20 29 15 28 8M24 30C30 28 35 25 36 18" fill="none" stroke="#9a7650" strokeWidth="3" strokeLinecap="round" />
          <path d="M13 9L8 6M13 9L13 3M28 8L24 4M28 8L33 3M36 18L42 15M36 18L36 11" stroke="#8fae6a" strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M24 36V20" stroke="#2f8f63" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 26C15 26 10 20 10 13C19 13 24 18 24 26Z" fill="#4cc38a" />
          <path d="M24 21C32 21 38 15 38 8C29 8 24 13 24 21Z" fill="#7fd9ab" />
        </>
      )}
      {POT}
    </svg>
  );
}
