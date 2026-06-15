import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only Supabase admin client (service-role key). Used for privileged
// operations the anon client can't do — e.g. deleting a user. NEVER import this
// into client code; the service-role key must never reach the browser.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function isAdminConfigured(): boolean {
  return !!(url && serviceKey);
}

let admin: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isAdminConfigured()) return null;
  if (!admin) {
    admin = createClient(url!, serviceKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}
