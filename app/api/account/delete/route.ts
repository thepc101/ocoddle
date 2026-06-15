import { NextResponse } from "next/server";
import { getSupabaseAdmin, isAdminConfigured } from "@/lib/services/supabase-admin";

export const runtime = "nodejs";

// Permanently delete the authenticated user's account + profile row.
// The caller proves identity with their Supabase access token (Bearer); we
// verify it server-side with the service-role client, then delete only that user.
export async function POST(req: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Account deletion isn't configured (missing SUPABASE_SERVICE_ROLE_KEY)." },
      { status: 501 },
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return NextResponse.json({ error: "Missing auth token" }, { status: 401 });

  const admin = getSupabaseAdmin()!;

  // Verify the token → resolve the requesting user. A bad/expired token fails here.
  const { data: userData, error: userErr } = await admin.auth.getUser(token);
  const userId = userData?.user?.id;
  if (userErr || !userId) {
    return NextResponse.json({ error: "Invalid or expired session" }, { status: 401 });
  }

  // Delete the profile row first (FK is ON DELETE CASCADE, but be explicit).
  await admin.from("profiles").delete().eq("id", userId);

  const { error: delErr } = await admin.auth.admin.deleteUser(userId);
  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
