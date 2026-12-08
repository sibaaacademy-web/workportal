"use client";

import React from "react";
import { CalendarClock, AlertTriangle, Plus, Trash2, CheckCircle } from "lucide-react";

function getCountdownInfo(dueDateStr) {
  if (!dueDateStr) return { label: "-", badgeClass: "bg-slate-100 text-slate-600", diffDays: 999 };
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [y, m, d] = dueDateStr.split("-").map(Number);
  const due = new Date(y, (m || 1) - 1, d || 1);
  due.setHours(0, 0, 0, 0);

  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: `Terlewat ${Math.abs(diffDays)} hari`,
      badgeClass: "bg-red-100 text-red-700 border-red-200",
      diffDays,
    };
  }
  if (diffDays === 0) {
    return {
      label: "HARI INI!",
      badgeClass: "bg-sibaa-orange text-white border-sibaa-orange",
      diffDays,
    };
  }
  if (diffDays === 1) {
    return {
      label: "BESOK (H-1)",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
      diffDays,
    };
  }
  if (diffDays <= 7) {
    return {
      label: `H-${diffDays} hari`,
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      diffDays,
    };
  }
  return {
    label: `H-${diffDays} hari`,
    badgeClass: "bg-sibaa-green/10 text-sibaa-greenDark border-sibaa-green/30",
    diffDays,
  };
}

function formatIndoDate(dueDateStr) {
  if (!dueDateStr) return "";
  const [y, m, d] = dueDateStr.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function DeadlineTracker({
  deadlines = [],
  isAdmin,
  onOpenAdminDeadlines,
  onDeleteDeadline,
}) {
  const sortedDeadlines = [...deadlines].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sibaa-orange/10 text-sibaa-orange">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-sibaa-slate">
              Pengingat Deadline & Jadwal Penting
            </h2>
            <p className="text-xs text-slate-500">
              Target waktu operasional, pendaftaran batch, ujian JLPT, dan laporan Disnaker
            </p>
          </div>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdminDeadlines}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-white text-xs font-bold transition self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Jadwal</span>
          </button>
        )}
      </div>

      {sortedDeadlines.length === 0 ? (
        <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
          Belum ada pengingat deadline atau jadwal penting yang tercatat.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {sortedDeadlines.map((dl) => {
            const countdown = getCountdownInfo(dl.dueDate);
            const isUrgent = dl.priority === "urgent" || countdown.diffDays <= 2;

            return (
              <div
                key={dl.id}
                className={`p-4 rounded-xl border transition flex flex-col justify-between ${
                  isUrgent
                    ? "bg-sibaa-orange/[0.02] border-sibaa-orange/40"
                    : "bg-slate-50/70 border-slate-200/80"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${countdown.badgeClass}`}
                    >
                      {countdown.diffDays <= 2 ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <CheckCircle className="w-3 h-3" />
                      )}
                      {countdown.label}
                    </span>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onDeleteDeadline(dl.id, dl.title)}
                        title="Hapus Jadwal"
                        className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-white transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-sibaa-slate line-clamp-2 mb-1">
                    {dl.title}
                  </h3>
                  {dl.note && (
                    <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                      {dl.note}
                    </p>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-200/60 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-slate-600">
                    {formatIndoDate(dl.dueDate)}
                  </span>
                  {dl.category && (
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 font-medium truncate max-w-[130px]">
                      {dl.category}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
