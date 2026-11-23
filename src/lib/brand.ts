// Identitas usaha: ubah teks/link di sini, dipakai di halaman publik & admin.
import type { Source } from "./sources";

export const BRAND = "thriftbynda";
export const TAGLINE = "Jasa ticketing konser & event, amanah sampai tiket di tangan.";
/** Chip info di header. Yang diawali "#" ditampilkan menonjol. */
export const INFO = ["#testithriftbynda", "since 2023", "Rek BCA a/n A****** A***"];
export const SOCIALS: { source: Source; label: string; handle: string; href: string }[] = [
  { source: "x", label: "X", handle: "@thriftbynda", href: "https://x.com/thriftbynda" },
  { source: "instagram", label: "Instagram", handle: "@thriftbynda", href: "https://www.instagram.com/thriftbynda" },
  { source: "threads", label: "Threads", handle: "@thriftbynda", href: "https://www.threads.com/@thriftbynda" },
];
