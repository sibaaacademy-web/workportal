"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { Clock, LogOut, ShieldAlert } from "lucide-react";

const IDLE_LIMIT_MS = 15 * 60 * 1000;
const WARNING_BEFORE_MS = 60 * 1000;

export default function IdleTimeout({ onLogout }) {
  const lastActivityRef = useRef(Date.now());
  const [secondsLeft, setSecondsLeft] = useState(null);

  const resetTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    setSecondsLeft(null);
  }, []);

  useEffect(() => {
    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ];

    const handleActivity = () => {
      const elapsed = Date.now() - lastActivityRef.current;
      if (elapsed < IDLE_LIMIT_MS - WARNING_BEFORE_MS) {
        lastActivityRef.current = Date.now();
      }
    };

    events.forEach((evt) =>
      window.addEventListener(evt, handleActivity, { passive: true })
    );

    const interval = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = IDLE_LIMIT_MS - elapsed;

      if (remaining <= 0) {
        clearInterval(interval);
        onLogout();
      } else if (remaining <= WARNING_BEFORE_MS) {
        setSecondsLeft(Math.ceil(remaining / 1000));
      } else {
        setSecondsLeft(null);
      }
    }, 1000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      clearInterval(interval);
    };
  }, [onLogout]);

  if (secondsLeft === null) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-sibaa-orange/40 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-sibaa-orange/15 text-sibaa-orange flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-sibaa-slate">
              Sesi Akan Berakhir Otomatis
            </h3>
            <p className="text-xs text-slate-500">
              Tidak ada aktivitas selama hampir 15 menit.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <Clock className="w-4 h-4" />
            Logout otomatis dalam:
          </span>
          <span className="text-lg font-extrabold text-sibaa-orange tabular-nums">
            {secondsLeft} detik
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout Sekarang</span>
          </button>
          <button
            type="button"
            onClick={resetTimer}
            className="px-4 py-2.5 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold shadow-sm"
          >
            Tetap Login
          </button>
        </div>
      </div>
    </div>
  );
}
