// Ikon garis kecil yang dipakai berulang. Semua mengikuti warna teks (currentColor).
type P = { className?: string };
const line = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const SearchIcon = ({ className = "h-4 w-4" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...line} aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" /></svg>
);

export const CloseIcon = ({ className = "h-4 w-4" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...line} aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
);

export const ArrowRightIcon = ({ className = "h-4 w-4" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...line} aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export const ExternalIcon = ({ className = "h-3.5 w-3.5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...line} aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
);

export const ChevronIcon = ({ dir, className = "h-4 w-4" }: P & { dir: "left" | "right" | "down" }) => (
  <svg viewBox="0 0 24 24" className={className} {...line} aria-hidden="true">
    <path d={dir === "left" ? "M15 6l-6 6 6 6" : dir === "right" ? "M9 6l6 6-6 6" : "M6 9l6 6 6-6"} />
  </svg>
);

export const ChatStarIcon = ({ className = "h-9 w-9" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...line} strokeWidth={1.8} aria-hidden="true">
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z" />
    <path d="M12 8.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="currentColor" stroke="none" />
  </svg>
);
