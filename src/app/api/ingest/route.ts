import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Server-side route that forwards uploaded CSV/Excel files to the n8n Webhook
 * (`N8N_INGEST_WEBHOOK_URL`) without exposing the webhook URL to the browser.
 */
export async function POST(request: Request) {
  const webhookUrl = process.env.N8N_INGEST_WEBHOOK_URL;
  if (!webhookUrl) {
    return NextResponse.json({
      forwarded: false,
      reason: "N8N_INGEST_WEBHOOK_URL is not configured.",
    });
  }

  try {
    let userId = "anonymous";
    if (isSupabaseConfigured()) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json(
          { forwarded: false, error: "Unauthorized" },
          { status: 401 }
        );
      }
      userId = user.id;
    }

    const incoming = await request.formData();
    const file = incoming.get("file");
    const projectId = String(incoming.get("project_id") ?? "");
    const fileName = String(incoming.get("file_name") ?? "");
    const sourceType = String(incoming.get("source_type") ?? "csv");

    if (!(file instanceof File) || !projectId) {
      return NextResponse.json(
        { forwarded: false, error: "Missing file or project_id." },
        { status: 400 }
      );
    }

    const outgoing = new FormData();
    outgoing.append("file", file, fileName || file.name);
    outgoing.append("project_id", projectId);
    outgoing.append("user_id", userId);
    outgoing.append("file_name", fileName || file.name);
    outgoing.append("source_type", sourceType);

    const res = await fetch(webhookUrl, {
      method: "POST",
      body: outgoing,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return NextResponse.json(
        {
          forwarded: false,
          error: `n8n webhook returned ${res.status}: ${text || res.statusText}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      forwarded: true,
      status: res.status,
    });
  } catch (err) {
    return NextResponse.json(
      {
        forwarded: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to forward file to n8n.",
      },
      { status: 500 }
    );
  }
}
