// "Tahu thriftbynda dari mana?" - pilihan + ikon. Nilai disimpan di kolom feedback.source.
// Kalau menambah pilihan, tambahkan juga ke check constraint di supabase/schema.sql.
import type { ReactNode } from "react";

export const SOURCES = ["x", "instagram", "threads", "tiktok", "facebook", "whatsapp", "teman", "lainnya"] as const;
export type Source = (typeof SOURCES)[number];

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const SOURCE_INFO: Record<Source, { label: string; color: string; icon: ReactNode }> = {
  instagram: {
    label: "Instagram",
    color: "bg-pink-50 text-pink-700",
    icon: (
      <g {...stroke}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
      </g>
    ),
  },
  x: {
    label: "X (Twitter)",
    color: "bg-stone-100 text-stone-800",
    icon: <path fill="currentColor" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78zm-1.08 16.17h1.7L7.4 4.74H5.57z" />,
  },
  threads: {
    label: "Threads",
    color: "bg-stone-100 text-stone-800",
    icon: (
      <g {...stroke}>
        <path d="M16.5 11.2c-.4-2.6-2-3.9-4.4-3.9-2.7 0-4.3 1.8-4.3 4.7s1.7 4.9 4.6 4.9c2.3 0 3.9-1.3 3.9-3.2 0-2-1.7-2.9-4-2.9-1.6 0-2.7.8-2.7 2 0 1.1.9 1.8 2.2 1.8 2.3 0 3.4-1.7 3.4-5" />
        <path d="M19.5 7.5C18.2 4.6 15.6 3 12.1 3 6.9 3 4 6.6 4 12s2.9 9 8.1 9c4.5 0 7.6-2.5 7.6-6" />
      </g>
    ),
  },
  tiktok: {
    label: "TikTok",
    color: "bg-cyan-50 text-cyan-800",
    icon: <path {...stroke} d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.3 2.6 2 4.4 5 4.6" />,
  },
  facebook: {
    label: "Facebook",
    color: "bg-blue-50 text-blue-700",
    icon: <path {...stroke} d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z" />,
  },
  whatsapp: {
    label: "WhatsApp",
    color: "bg-green-50 text-green-700",
    icon: (
      <g {...stroke}>
        <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z" />
        <path d="M9 9.2c.2 2.7 3 5.6 5.8 5.8l1-1.3-1.8-1-1 .7c-.9-.4-1.8-1.3-2.2-2.2l.7-1-1-1.8z" />
      </g>
    ),
  },
  teman: {
    label: "Teman / keluarga",
    color: "bg-amber-50 text-amber-800",
    icon: (
      <g {...stroke}>
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3 20c.5-3.4 3-5.5 6-5.5s5.5 2.1 6 5.5" />
        <path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.8c1.7.7 2.8 2.4 3 5.2" />
      </g>
    ),
  },
  lainnya: {
    label: "Lainnya",
    color: "bg-stone-100 text-stone-700",
    icon: (
      <g {...stroke}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.5 3.7 5.5 3.7 9s-1.2 6.5-3.7 9c-2.5-2.5-3.7-5.5-3.7-9S9.5 5.5 12 3" />
      </g>
    ),
  },
};

/** Platform untuk username opsional di testimoni. */
export const HANDLE_PLATFORMS = ["x", "instagram", "threads", "tiktok"] as const;
export type HandlePlatform = (typeof HANDLE_PLATFORMS)[number];
export const HANDLE_RE = /^[A-Za-z0-9._]{1,30}$/;

export function profileUrl(platform: string, handle: string): string | null {
  const h = encodeURIComponent(handle);
  switch (platform) {
    case "x": return `https://x.com/${h}`;
    case "instagram": return `https://www.instagram.com/${h}`;
    case "threads": return `https://www.threads.com/@${h}`;
    case "tiktok": return `https://www.tiktok.com/@${h}`;
    default: return null;
  }
}

export function isSource(v: unknown): v is Source {
  return typeof v === "string" && (SOURCES as readonly string[]).includes(v);
}

export function SourceIcon({ source, className = "h-4 w-4" }: { source: Source; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {SOURCE_INFO[source].icon}
    </svg>
  );
}

export function SourceBadge({ source }: { source: string | null }) {
  if (!isSource(source)) return null;
  const s = SOURCE_INFO[source];
  return (
    <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.color}`} title={`Tahu dari ${s.label}`}>
      <SourceIcon source={source} className="h-3.5 w-3.5" />
      {s.label}
    </span>
  );
}
