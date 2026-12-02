"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase-browser";

interface Announcement {
  id: string;
  title: string;
  message: string;
  createdAt: string;
}

const STORAGE_KEY = "tinoclean_dismissed_announcements";

export function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const fetchAnnouncements = useCallback(async () => {
    try {
      const res = await fetch("/api/announcements?scope=active");
      const data = await res.json();
      if (data?.ok && Array.isArray(data.announcements)) {
        setAnnouncements(data.announcements);
      }
    } catch {
      // Ignore network errors
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setDismissedIds(parsed);
        }
      } catch {
        // Ignore storage errors
      }
    }

    fetchAnnouncements();

    const supabase = getBrowserSupabase();
    if (!supabase) return;
    const ch = supabase
      .channel("tinoclean-announcements-live")
      .on("broadcast", { event: "announcement_posted" }, () => {
        fetchAnnouncements();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [fetchAnnouncements]);

  const handleDismiss = (id: string) => {
    const next = [...dismissedIds, id];
    setDismissedIds(next);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    }
  };

  const visible = announcements.filter((a) => !dismissedIds.includes(a.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-2.5 mb-4 no-print">
      {visible.map((item) => (
        <div
          key={item.id}
          className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-[#0B2049]">
                {item.title}
              </div>
              <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">{item.message}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleDismiss(item.id)}
            aria-label="Dismiss announcement"
            className="text-slate-400 hover:text-slate-600 p-1 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
