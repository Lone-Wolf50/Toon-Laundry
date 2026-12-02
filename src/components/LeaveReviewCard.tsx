"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, MessageSquarePlus, Star } from "lucide-react";
import { useApp } from "@/context/AppContext";

export function LeaveReviewCard({
  orderId,
  defaultTag,
}: {
  orderId?: string;
  defaultTag?: string;
}) {
  const { currentUser } = useApp();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (orderId && typeof window !== "undefined") {
      if (localStorage.getItem(`tinoclean_reviewed_${orderId}`) === "1") {
        setDismissed(true);
      }
    }
  }, [orderId]);

  if (!currentUser || dismissed) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (comment.trim().length < 3) {
      setErr("Please write a short comment first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: currentUser.id,
          orderId,
          customerName: currentUser.fullName,
          customerTag:
            defaultTag ||
            (currentUser.studentStatus === "verified" ? "UPSA Student" : "Tinoclean Customer"),
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Could not submit your review.");
        return;
      }
      if (orderId && typeof window !== "undefined") {
        localStorage.setItem(`tinoclean_reviewed_${orderId}`, "1");
      }
      setSubmitted(true);
      setComment("");
      setTimeout(() => setDismissed(true), 2500);
    } catch {
      setErr("Network error while sending your review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card-tino p-5 space-y-3 no-print">
      <div className="flex items-center gap-2">
        <MessageSquarePlus className="w-5 h-5 text-[#02A1DB]" />
        <div>
          <h3 className="font-extrabold text-sm text-[#0B2049]">
            Satisfied with your laundry?
          </h3>
          <p className="text-xs text-slate-500">
            Leave a comment — great reviews get featured on our homepage!
          </p>
        </div>
      </div>

      {submitted ? (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <strong>Thank you!</strong> Your comment has been sent to the admin for review.
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-600 mr-1">Rating:</span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className="p-0.5 cursor-pointer"
              >
                <Star
                  className={`w-5 h-5 transition ${
                    star <= rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-300"
                  }`}
                />
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            placeholder="Tell us how your wash, delivery, or service went..."
            className="input-tino resize-none text-sm"
            required
          />

          {err && <p className="text-xs font-bold text-red-600">{err}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="btn-tino-primary text-xs px-4 py-2.5 w-full sm:w-auto disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      )}
    </div>
  );
}
