import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { ambilKonfigurasiSupabase } from "./env";

/** Klien Supabase untuk Server Components, Server Actions, dan Route Handlers. */
export async function buatKlienSupabaseServer() {
  const { url, anonKey } = ambilKonfigurasiSupabase();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Aman diabaikan saat dipanggil dari Server Component yang tidak bisa menulis cookie.
        }
      },
    },
  });
}
