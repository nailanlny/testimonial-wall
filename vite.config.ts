declare const process: { env: Record<string, string | undefined> };
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // NEXT_PUBLIC_ = nama yang dibuat integrasi Supabase di Vercel (memang publik).
  // Jangan tambahkan "SUPABASE_": di situ ada service role key yang rahasia.
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  // Build preview di Vercel (VERCEL_ENV=preview) atau VITE_DEMO=1 -> mode demo, tidak menyentuh Supabase prod.
  define: {
    __PREVIEW_DEMO__: JSON.stringify(process.env.VERCEL_ENV === "preview" || process.env.VITE_DEMO === "1"),
  },
});
