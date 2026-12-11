"use client";

import React, { useEffect, useState } from "react";
import { formatLastActive } from "../lib/formatters";

export function usePresenceHeartbeat(currentUserId) {
  useEffect(() => {
    if (!currentUserId) return;

    const ping = () => {
      fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUserId }),
      }).catch(() => {});
    };

    ping();
    const interval = setInterval(ping, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") ping();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [currentUserId]);
}

export function LastActivePanel() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPresence = async () => {
    try {
      const res = await fetch("/api/presence", { cache: "no-store" });
      const data = await res.json();
      if (data.users) setUsers(data.users);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPresence();
    const timer = setInterval(loadPresence, 60_000);
    return () => clearInterval(timer);
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#7BB092]/30 bg-white p-4 shadow-sm">
        <p className="text-xs text-slate-400">Memuat status aktivitas tim...</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#7BB092]/30 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#1E293B]">Status & Terakhir Aktif Tim</h3>
        <span className="rounded-full bg-[#73A270]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#73A270]">
          {users.length} Anggota
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {users.map((user) => {
          const status = formatLastActive(user.lastActiveAt);
          return (
            <div
              key={user.id}
              className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-2.5">
                <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#73A270]/15 text-xs font-bold text-[#73A270]">
                  {String(user.name || "U").charAt(0).toUpperCase()}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                      status.isOnline ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#1E293B]">{user.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {user.jabatan || user.division}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  status.isOnline
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {status.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
