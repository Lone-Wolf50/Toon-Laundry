"use client";

import React, { useEffect, useState } from "react";
import { BellRing, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { playTinocleanTone, subscribeToWebPush } from "@/lib/pwa";

export function PushPermissionBanner() {
  const { currentUser, updateProfile } = useApp();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window) || !currentUser) {
      setVisible(false);
      return;
    }
    const checkVisibility = () => {
      const dismissed = sessionStorage.getItem("tc_push_banner_dismissed") === "1";
      const blocked = localStorage.getItem(`tc_push_blocked_${currentUser.id}`) === "1";
      if (!dismissed && !blocked && Notification.permission === "default") {
        setVisible(true);
      } else {
        setVisible(false);
      }
    };
    checkVisibility();

    const onInstalled = () => {
      sessionStorage.removeItem("tc_push_banner_dismissed");
      localStorage.removeItem(`tc_push_blocked_${currentUser.id}`);
      checkVisibility();
    };
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, [currentUser]);

  if (!visible || !currentUser) return null;

  const isStaffOrAdmin = currentUser.role === "admin" || currentUser.role === "staff";

  const handleAllow = async () => {
    // Unlock audio on user gesture so incoming order chimes play reliably
    playTinocleanTone(true);
    const res = await subscribeToWebPush(currentUser.id);
    if (res.ok) {
      await updateProfile({ pushNotificationsEnabled: true, soundEnabled: true });
    } else {
      await updateProfile({ soundEnabled: true });
    }
    setVisible(false);
  };

  const handleBlock = async () => {
    localStorage.setItem(`tc_push_blocked_${currentUser.id}`, "1");
    await updateProfile({ pushNotificationsEnabled: false });
    setVisible(false);
  };

  const handleDismiss = () => {
    sessionStorage.setItem("tc_push_banner_dismissed", "1");
    setVisible(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B2049]/45 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div className="card-tino w-full max-w-sm bg-white p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-tino-gradient text-white flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#0B2049]">
                {isStaffOrAdmin ? "Allow Order Notifications?" : "Allow Tinoclean Notifications?"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isStaffOrAdmin
                  ? "Get instant popups and sound alerts whenever a new laundry order comes in."
                  : "Get instant laundry updates, sound alerts, and unread badges on your app icon."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleBlock}
            className="rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 text-xs font-bold cursor-pointer"
          >
            Block
          </button>
          <button
            type="button"
            onClick={handleAllow}
            className="btn-tino-primary px-5 py-2 text-xs font-extrabold cursor-pointer"
          >
            Allow
          </button>
        </div>
      </div>
    </div>
  );
}
