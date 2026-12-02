import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/server/supabase";

export async function GET() {
  try {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return NextResponse.json(
        { ok: false, error: "Supabase server environment is not configured." },
        { status: 503 }
      );
    }

    const { data, error } = await admin
      .from("toon_orders")
      .select("tag_seq")
      .order("tag_seq", { ascending: true });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }

    // Find the lowest unused positive integer so deleted tag numbers (e.g. TAG #0020) are reused
    let nextSeq = 1;
    for (const row of data || []) {
      const seq = Number(row.tag_seq);
      if (seq === nextSeq) {
        nextSeq++;
      } else if (seq > nextSeq) {
        break;
      }
    }

    return NextResponse.json({ ok: true, nextTagSeq: nextSeq });
  } catch (err) {
    console.error("[Next Tag Error]", err);
    return NextResponse.json(
      { ok: false, error: "Failed to determine next tag number." },
      { status: 500 }
    );
  }
}
