"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Megaphone, Send, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/context/AppContext";
import { getBrowserSupabase } from "@/lib/supabase-browser";

interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  createdByName?: string;
  isActive: boolean;
  createdAt: string;
}

export default function AdminAnnouncementsPage() {
  const { currentUser } = useApp();
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadAnnouncements = useCallback(async () => {
    try {
      const res = await fetch("/api/announcements?scope=all");
      const data = await res.json();
      if (data.ok && Array.isArray(data.announcements)) {
        setAnnouncements(data.announcements);
      }
      if (data.warning) {
        setErr(
          `Database notice: ${data.warning}. Run supabase/migrations/003_announcements.sql in Supabase SQL Editor.`
        );
      }
    } catch {
      setErr("Could not load announcements.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const broadcastRefresh = async () => {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    const ch = supabase.channel("tinoclean-announcements-live");
    await ch.send({ type: "broadcast", event: "announcement_posted", payload: {} });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          createdBy: currentUser?.id,
          createdByName: currentUser?.fullName || "Tinoclean Admin",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Failed to send announcement.");
        return;
      }
      setAnnouncements((prev) => [data.announcement, ...prev]);
      setTitle("");
      setMessage("");
      setMsg("Announcement sent! Every user (including future logins) will see it.");
      broadcastRefresh().catch(() => {});
    } catch {
      setErr("Network error while sending announcement.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (item: AnnouncementItem) => {
    setErr("");
    setMsg("");
    try {
      const res = await fetch("/api/announcements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Could not update announcement.");
        return;
      }
      setAnnouncements((prev) => prev.map((a) => (a.id === item.id ? data.announcement : a)));
      broadcastRefresh().catch(() => {});
    } catch {
      setErr("Network error updating announcement.");
    }
  };

  const handleDelete = async (id: string) => {
    setErr("");
    setMsg("");
    try {
      const res = await fetch(`/api/announcements?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErr(data.error || "Could not delete announcement.");
        return;
      }
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      broadcastRefresh().catch(() => {});
    } catch {
      setErr("Network error deleting announcement.");
    }
  };

  return (
    <AppShell mode="admin">
      <div className="max-w-4xl space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#02A1DB]">
            Broadcast &amp; Notices
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2049]">Announcements</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Send a site-wide announcement that every customer sees — even if they log in later.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card-tino p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 font-extrabold text-[#0B2049]">
            <Megaphone className="w-5 h-5 text-[#02A1DB]" />
            New Announcement
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Title</label>
            <input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekend Promo or Holiday Operating Hours"
              className="input-tino"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Message</label>
            <textarea
              rows={3}
              required
              maxLength={600}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the announcement message every customer should see..."
              className="input-tino resize-none"
            />
          </div>

          {msg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {msg}
            </div>
          )}
          {err && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700">
              {err}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-tino-primary text-xs px-5 py-2.5 disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {submitting ? "Sending..." : "Send Announcement to All Users"}
          </button>
        </form>

        <div className="space-y-3">
          <h2 className="font-extrabold text-sm text-[#0B2049]">
            Posted Announcements ({announcements.length})
          </h2>

          {loading ? (
            <div className="card-tino p-6 text-center text-xs text-slate-500">
              Loading announcements...
            </div>
          ) : announcements.length === 0 ? (
            <div className="card-tino p-8 text-center text-xs text-slate-500">
              No announcements posted yet.
            </div>
          ) : (
            announcements.map((item) => (
              <div
                key={item.id}
                className="card-tino p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-sm text-[#0B2049]">{item.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        item.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                  <div className="text-[11px] text-slate-400">
                    Posted{" "}
                    {new Date(item.createdAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    {item.isActive ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        Show
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
