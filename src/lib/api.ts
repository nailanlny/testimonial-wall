import { createDemoApi } from "./demoApi";
import { createSupabaseApi } from "./supabaseApi";
import type { Api } from "./types";

// VITE_* untuk .env lokal; NEXT_PUBLIC_* dari integrasi Supabase di Vercel.
const env = import.meta.env as Record<string, string | undefined>;
const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Preview Vercel (branch selain main) selalu memakai data demo, supaya prod tidak tersentuh saat uji tampilan.
export const api: Api = url && key && !__PREVIEW_DEMO__ ? createSupabaseApi(url, key) : createDemoApi();
