import { UserError } from "./types";

const dateFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" });

export const formatDate = (iso: string) => dateFmt.format(new Date(iso));

export const formatRating = (n: number) => n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function errorMessage(e: unknown): string {
  if (e instanceof UserError) return e.message;
  console.error(e);
  return "Terjadi kesalahan. Periksa koneksi lalu coba lagi.";
}

export function eventLabel(f: { event_name: string | null; event_other: string | null; event_detail: string | null }) {
  const name = f.event_name ?? f.event_other;
  if (!name) return f.event_detail;
  return f.event_detail ? `${name} · ${f.event_detail}` : name;
}
