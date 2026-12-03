import { createBrowserClient } from "@supabase/ssr";
import { ambilKonfigurasiSupabase } from "./env";

/** Klien Supabase untuk komponen browser (Client Components). */
export function buatKlienSupabaseBrowser() {
  const { url, anonKey } = ambilKonfigurasiSupabase();
  return createBrowserClient(url, anonKey);
}
