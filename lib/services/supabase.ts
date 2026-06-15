import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser Supabase client. The app runs fully without these env vars (guest
// mode + local storage); when set, auth + cloud profiles + realtime lobbies
// switch on automatically.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return !!(url && anon);
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(url!, anon!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
}
