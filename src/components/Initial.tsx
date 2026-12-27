/** A woodcut-style initial: the letter on a red block with vines cut out of it. */
export function Initial({ letter, size = 104 }: { letter: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 104 104" aria-hidden="true">
      <rect width="104" height="104" fill="var(--red-fill)" />
      <g fill="none" stroke="var(--on-red)">
        <rect x="4.5" y="4.5" width="95" height="95" strokeWidth="1.5" />
        <g strokeWidth="2" strokeLinecap="round">
          <path d="M12 92C30 88 36 72 26 62c-7-7-16 0-13 8 2 5 9 5 10 0" />
          <path d="M26 62C14 52 10 38 16 26c4-8 14-10 17-3 2 5-4 10-8 6" />
          <path d="M92 12C74 16 68 32 78 42c7 7 16 0 13-8-2-5-9-5-10 0" />
          <path d="M78 42c12 10 16 24 10 36-4 8-14 10-17 3-2-5 4-10 8-6" />
          <path d="M33 23c6-9 17-12 26-9" />
          <path d="M71 81c-6 9-17 12-26 9" />
        </g>
      </g>
      <g fill="var(--on-red)">
        <path d="M16 26c-6-1-8-6-6-11 5 1 7 6 6 11zM59 14c4-5 9-5 13-2-3 4-9 5-13 2zM88 78c6 1 8 6 6 11-5-1-7-6-6-11zM45 90c-4 5-9 5-13 2 3-4 9-5 13-2zM14 47c-5 1-7 5-5 9 4-1 6-5 5-9zM90 57c5-1 7-5 5-9-4 1-6 5-5 9z" />
        <circle cx="33" cy="80" r="2.2" />
        <circle cx="71" cy="24" r="2.2" />
        <circle cx="40" cy="12" r="1.6" />
        <circle cx="64" cy="92" r="1.6" />
      </g>
      <rect x="27" y="27" width="50" height="50" fill="var(--red-fill)" />
      <text x="52" y="72" textAnchor="middle" fontFamily="var(--serif)" fontSize="58" fill="var(--on-red)">
        {letter}
      </text>
    </svg>
  );
}
