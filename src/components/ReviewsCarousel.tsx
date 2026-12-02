"use client";

import React, { useEffect, useState } from "react";
import { Quote, Star } from "lucide-react";
import { CustomerReview } from "@/lib/types";

export function ReviewsCarousel() {
  const [reviews, setReviews] = useState<CustomerReview[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/reviews?scope=public")
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.ok && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (reviews.length === 0) return null;

  // Duplicate items so the marquee track loops seamlessly without gaps
  const baseList = reviews.length === 1 ? [reviews[0], reviews[0], reviews[0]] : reviews;
  const marqueeItems = [...baseList, ...baseList];

  return (
    <section id="reviews" className="space-y-5 overflow-hidden">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#02A1DB]">
          Customer Reviews
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2049]">
          What Our Customers Say
        </h2>
      </div>

      <div className="relative overflow-hidden py-1">
        <div
          className="animate-tino-marquee gap-4"
          style={{ animationDuration: `${Math.max(20, baseList.length * 8)}s` }}
        >
          {marqueeItems.map((rev, idx) => (
            <div
              key={`${rev.id}-${idx}`}
              className="card-tino w-[290px] sm:w-[340px] shrink-0 p-5 flex flex-col justify-between gap-4 bg-white border border-slate-200/80"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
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
                  <Quote className="w-4 h-4 text-[#02A1DB]/60" />
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="font-extrabold text-[#0B2049]">{rev.customerName}</span>
                <span className="rounded-full bg-[#F5F9FA] border border-slate-200 px-2.5 py-0.5 font-semibold text-[#264099]">
                  {rev.customerTag || "Customer"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
