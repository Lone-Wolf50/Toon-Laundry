"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, EyeOff, MessageSquareQuote, Star, Trash2, XCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CustomerReview, ReviewStatus } from "@/lib/types";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | ReviewStatus>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadReviews = useCallback(async () => {
    try {
      const res = await fetch("/api/reviews?scope=all");
      const data = await res.json();
      if (data.ok && Array.isArray(data.reviews)) {
        setReviews(data.reviews);
      }
      if (data.warning) {
        setErr(
          `Database notice: ${data.warning}. Run supabase/migrations/002_tag_reuse_and_reviews.sql in Supabase SQL Editor.`
        );
      }
    } catch {
      setErr("Could not load customer reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleStatusChange = async (id: string, status: ReviewStatus) => {
    setBusyId(id);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Could not update review.");
        return;
      }
      setReviews((prev) => prev.map((r) => (r.id === id ? data.review : r)));
      setMsg(
        status === "published"
          ? "Review posted! It is now live in the homepage carousel."
          : status === "rejected"
          ? "Review hidden from the homepage."
          : "Review moved back to pending."
      );
    } catch {
      setErr("Network error updating review.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setMsg("");
    setErr("");
    try {
      const res = await fetch(`/api/reviews?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Could not delete review.");
        return;
      }
      setReviews((prev) => prev.filter((r) => r.id !== id));
      setMsg("Review deleted.");
    } catch {
      setErr("Network error deleting review.");
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = reviews.filter((r) => r.status === "pending").length;
  const publishedCount = reviews.filter((r) => r.status === "published").length;
  const filtered = filter === "all" ? reviews : reviews.filter((r) => r.status === filter);

  return (
    <AppShell mode="admin">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#02A1DB]">
            Customer Feedback
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2049]">
            Customer Reviews &amp; Carousel
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Approve and post good customer comments to display them in the carousel at the bottom of
            the homepage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "pending", label: `Pending (${pendingCount})` },
              { key: "published", label: `Posted / Live (${publishedCount})` },
              { key: "rejected", label: "Hidden" },
              { key: "all", label: `All (${reviews.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                filter === tab.key
                  ? "bg-[#264099] text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {msg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-800">
            {msg}
          </div>
        )}
        {err && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-bold text-red-700">
            {err}
          </div>
        )}

        {loading ? (
          <div className="card-tino p-8 text-center text-xs text-slate-500">
            Loading customer comments...
          </div>
        ) : filtered.length === 0 ? (
          <div className="card-tino p-8 text-center space-y-2">
            <MessageSquareQuote className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="font-bold text-sm text-[#0B2049]">No reviews in this tab</div>
            <p className="text-xs text-slate-500">
              When satisfied customers submit comments on their orders, they will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((rev) => (
              <div key={rev.id} className="card-tino p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-[#0B2049]">{rev.customerName}</div>
                      <div className="text-xs text-slate-500">
                        {rev.customerTag || "Customer"} •{" "}
                        {new Date(rev.createdAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        rev.status === "published"
                          ? "bg-emerald-100 text-emerald-800"
                          : rev.status === "rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {rev.status === "published" ? "Posted" : rev.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed bg-[#F5F9FA] rounded-xl p-3 border border-slate-100">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                  {rev.status !== "published" ? (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => handleStatusChange(rev.id, "published")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Post to Carousel
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => handleStatusChange(rev.id, "pending")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      Unpost
                    </button>
                  )}

                  {rev.status !== "rejected" && (
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => handleStatusChange(rev.id, "rejected")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Hide
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === rev.id}
                    onClick={() => handleDelete(rev.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 px-3 py-1.5 text-xs font-bold ml-auto cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
