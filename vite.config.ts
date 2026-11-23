import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // NEXT_PUBLIC_ = nama yang dibuat integrasi Supabase di Vercel (memang publik).
  // Jangan tambahkan "SUPABASE_": di situ ada service role key yang rahasia.
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
});
