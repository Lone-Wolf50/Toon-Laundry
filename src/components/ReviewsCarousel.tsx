"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { CustomerReview } from "@/lib/types";

export function ReviewsCarousel() {
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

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

  useEffect(() => {
    if (paused || reviews.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % reviews.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, reviews.length]);

  if (reviews.length === 0) return null;

  const prev = () => setActiveIndex((i) => (i - 1 + reviews.length) % reviews.length);
  const next = () => setActiveIndex((i) => (i + 1) % reviews.length);

  // Show up to 3 cards on desktop starting at activeIndex
  const visibleCount = Math.min(3, reviews.length);
  const visibleReviews = Array.from({ length: visibleCount }, (_, offset) => {
    return reviews[(activeIndex + offset) % reviews.length];
  });

  return (
    <section
      id="reviews"
      className="space-y-5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#02A1DB]">
            Customer Reviews
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2049]">
            What Our Customers Say
          </h2>
        </div>

        {reviews.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous review"
              className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0B2049] hover:bg-slate-50 shadow-xs cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next review"
              className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0B2049] hover:bg-slate-50 shadow-xs cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div
        className={`grid gap-4 ${
          visibleCount === 1
            ? "grid-cols-1 max-w-xl mx-auto"
            : visibleCount === 2
            ? "grid-cols-1 md:grid-cols-2"
            : "grid-cols-1 md:grid-cols-3"
        }`}
      >
        {visibleReviews.map((rev, idx) => (
          <div
            key={`${rev.id}-${idx}`}
            className="card-tino p-5 flex flex-col justify-between gap-4 bg-white border border-slate-200/80"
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

      {reviews.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {reviews.map((r, i) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setActiveIndex(i)}
              aria-label={`Show review ${i + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                i === activeIndex ? "w-6 bg-[#02A1DB]" : "w-2 bg-slate-300 hover:bg-slate-400"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
