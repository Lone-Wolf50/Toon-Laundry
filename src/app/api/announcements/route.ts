import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const CreateAnnouncementSchema = z.object({
  title: z.string().trim().min(2).max(120),
  message: z.string().trim().min(3).max(600),
  createdBy: z.string().uuid().optional(),
  createdByName: z.string().trim().max(100).optional(),
});

const PatchAnnouncementSchema = z.object({
  id: z.string().uuid(),
  isActive: z.boolean(),
});

function mapAnnouncement(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    title: String(r.title || ""),
    message: String(r.message || ""),
    createdBy: r.created_by ? String(r.created_by) : undefined,
    createdByName: r.created_by_name ? String(r.created_by_name) : "Tinoclean Admin",
    isActive: Boolean(r.is_active),
    createdAt: String(r.created_at || new Date().toISOString()),
  };
}

export async function GET(req: NextRequest) {
  try {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json({ ok: true, announcements: [] });
    }

    const scope = req.nextUrl.searchParams.get("scope") || "active";
    let query = admin.from("toon_announcements").select("*");
    if (scope !== "all") {
      query = query.eq("is_active", true);
    }
    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ ok: true, announcements: [], warning: error.message });
    }

    return NextResponse.json({
      ok: true,
      announcements: (data || []).map((r) => mapAnnouncement(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error("[Announcements GET Error]", err);
    return NextResponse.json({ ok: true, announcements: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { ok: false, error: "Supabase server environment is not configured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = CreateAnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Invalid announcement." },
        { status: 400 }
      );
    }

    const { data, error } = await admin
      .from("toon_announcements")
      .insert({
        title: parsed.data.title,
        message: parsed.data.message,
        created_by: parsed.data.createdBy || null,
        created_by_name: parsed.data.createdByName || "Tinoclean Admin",
        is_active: true,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Could not post announcement." },
        { status: 400 }
      );
    }

    // Also store in toon_notifications for all existing customers so it appears in their inbox
    const { data: customerRows } = await admin
      .from("toon_profiles")
      .select("id")
      .eq("role", "customer");

    if (customerRows && customerRows.length > 0) {
      await admin.from("toon_notifications").upsert(
        customerRows.map((c) => ({
          user_id: c.id,
          title: parsed.data.title,
          body: parsed.data.message,
          event_key: `announcement:${data.id}`,
          is_read: false,
        })),
        { onConflict: "user_id,event_key" }
      );
    }

    return NextResponse.json({
      ok: true,
      announcement: mapAnnouncement(data as Record<string, unknown>),
    });
  } catch (err) {
    console.error("[Announcements POST Error]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to post announcement." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { ok: false, error: "Supabase server environment is not configured." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = PatchAnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
    }

    const { data, error } = await admin
      .from("toon_announcements")
      .update({ is_active: parsed.data.isActive })
      .eq("id", parsed.data.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Could not update announcement." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      announcement: mapAnnouncement(data as Record<string, unknown>),
    });
  } catch (err) {
    console.error("[Announcements PATCH Error]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to update announcement." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { ok: false, error: "Supabase server environment is not configured." },
        { status: 503 }
      );
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ ok: false, error: "Missing announcement id." }, { status: 400 });
    }

    const { error } = await admin.from("toon_announcements").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Announcements DELETE Error]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to delete announcement." },
      { status: 500 }
    );
  }
}
