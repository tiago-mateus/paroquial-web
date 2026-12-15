// Lucide does not include folded hands at this version. Match its 24 px outline grid.
export function PrayingHandsIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4.5a1.5 1.5 0 0 0-2.9-.5L6 12.5l-.4 3.2L2.5 19l3.5 3 3.8-3.8A7.5 7.5 0 0 0 12 13V4.5Z" />
      <path d="M12 4.5a1.5 1.5 0 0 1 2.9-.5l3.1 8.5.4 3.2 3.1 3.3-3.5 3-3.8-3.8A7.5 7.5 0 0 1 12 13M9.2 10.5l-.8 3m6.4-3 .8 3" />
    </svg>
  );
}
