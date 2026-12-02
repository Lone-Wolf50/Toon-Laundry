import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/server/supabase";

const CreateReviewSchema = z.object({
  customerId: z.string().uuid().optional(),
  orderId: z.string().uuid().optional(),
  customerName: z.string().trim().min(2).max(100),
  customerTag: z.string().trim().max(60).optional(),
  rating: z.number().int().min(1).max(5).default(5),
  comment: z.string().trim().min(3).max(500),
});

const UpdateReviewSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "published", "rejected"]),
});

function mapReview(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    customerId: r.customer_id ? String(r.customer_id) : undefined,
    orderId: r.order_id ? String(r.order_id) : undefined,
    customerName: String(r.customer_name || "Customer"),
    customerTag: r.customer_tag ? String(r.customer_tag) : undefined,
    rating: Number(r.rating ?? 5),
    comment: String(r.comment || ""),
    status: String(r.status || "pending") as "pending" | "published" | "rejected",
    createdAt: String(r.created_at || new Date().toISOString()),
    publishedAt: r.published_at ? String(r.published_at) : undefined,
  };
}

export async function GET(req: NextRequest) {
  try {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json({ ok: true, reviews: [] });
    }

    const scope = req.nextUrl.searchParams.get("scope") || "public";
    let query = admin.from("toon_reviews").select("*");
    if (scope !== "all") {
      query = query.eq("status", "published").order("published_at", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data, error } = await query;
    if (error) {
      // Gracefully return empty if migration 002 hasn't been run yet
      return NextResponse.json({ ok: true, reviews: [], warning: error.message });
    }

    return NextResponse.json({
      ok: true,
      reviews: (data || []).map((r) => mapReview(r as Record<string, unknown>)),
    });
  } catch (err) {
    console.error("[Reviews GET Error]", err);
    return NextResponse.json({ ok: true, reviews: [] });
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
    const parsed = CreateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Please enter a valid comment." },
        { status: 400 }
      );
    }

    const { data, error } = await admin
      .from("toon_reviews")
      .insert({
        customer_id: parsed.data.customerId || null,
        order_id: parsed.data.orderId || null,
        customer_name: parsed.data.customerName,
        customer_tag: parsed.data.customerTag || "Verified Customer",
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        status: "pending",
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Could not submit review." },
        { status: 400 }
      );
    }

    // Notify admin & staff of new customer feedback
    const { data: staffRows } = await admin
      .from("toon_profiles")
      .select("id")
      .in("role", ["admin", "staff"]);

    if (staffRows && staffRows.length > 0) {
      await admin.from("toon_notifications").upsert(
        staffRows.map((s) => ({
          user_id: s.id,
          order_id: parsed.data.orderId || null,
          title: "New Customer Review",
          body: `${parsed.data.customerName} left a ${parsed.data.rating}-star comment. Review & post it in Admin Reviews.`,
          event_key: `review:${data.id}`,
          is_read: false,
        })),
        { onConflict: "user_id,event_key" }
      );
    }

    return NextResponse.json({
      ok: true,
      review: mapReview(data as Record<string, unknown>),
    });
  } catch (err) {
    console.error("[Reviews POST Error]", err);
    return NextResponse.json({ ok: false, error: "Failed to submit review." }, { status: 500 });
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
    const parsed = UpdateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid review update." },
        { status: 400 }
      );
    }

    const patch: Record<string, unknown> = {
      status: parsed.data.status,
    };
    if (parsed.data.status === "published") {
      patch.published_at = new Date().toISOString();
    }

    const { data, error } = await admin
      .from("toon_reviews")
      .update(patch)
      .eq("id", parsed.data.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Could not update review." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      review: mapReview(data as Record<string, unknown>),
    });
  } catch (err) {
    console.error("[Reviews PATCH Error]", err);
    return NextResponse.json({ ok: false, error: "Failed to update review." }, { status: 500 });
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
      return NextResponse.json({ ok: false, error: "Missing review id." }, { status: 400 });
    }

    const { error } = await admin.from("toon_reviews").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Reviews DELETE Error]", err);
    return NextResponse.json({ ok: false, error: "Failed to delete review." }, { status: 500 });
  }
}
