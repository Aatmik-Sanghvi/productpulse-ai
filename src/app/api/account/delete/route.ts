import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured on this server." },
      { status: 400 }
    );
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.SUPABASE_SECRET_KEY) {
      return NextResponse.json(
        {
          error:
            "Missing server-only SUPABASE_SECRET_KEY environment variable required to delete accounts.",
        },
        { status: 500 }
      );
    }

    const admin = createAdminClient();

    // 1. Delete all ProductPulse AI projects for this user (cascades to batches, records, insights)
    const { error: projErr } = await admin
      .from("pp_projects")
      .delete()
      .eq("user_id", user.id);

    if (projErr) {
      return NextResponse.json(
        { error: projErr.message || "Failed to delete user project data." },
        { status: 500 }
      );
    }

    // 2. Delete the Supabase Auth user record
    const { error: delUserErr } = await admin.auth.admin.deleteUser(user.id);
    if (delUserErr) {
      return NextResponse.json(
        { error: delUserErr.message || "Failed to delete auth account." },
        { status: 500 }
      );
    }

    // 3. Clear session cookies
    await supabase.auth.signOut();

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to delete account.",
      },
      { status: 500 }
    );
  }
}
