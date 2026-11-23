import type { ReactNode } from "react";
import { api } from "../lib/api";

/** Pita kuning di atas halaman saat aplikasi berjalan dengan data demo (lokal / preview). */
export function DemoBanner({ children }: { children: ReactNode }) {
  if (api.mode !== "demo") return null;
  return <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">{children}</div>;
}
