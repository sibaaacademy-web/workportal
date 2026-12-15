"use client";

import React, { useState, useMemo } from "react";
import {
  CalendarClock,
  AlertTriangle,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Filter,
  Sparkles,
  Clock,
} from "lucide-react";

function getCountdownInfo(dueDateStr) {
  if (!dueDateStr)
    return {
      label: "-",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
      diffDays: 999,
    };
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [y, m, d] = dueDateStr.split("-").map(Number);
  const due = new Date(y, (m || 1) - 1, d || 1);
  due.setHours(0, 0, 0, 0);

  const diffDays = Math.round(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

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
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function TimelineView({
  deadlines = [],
  divisions = [],
  isAdmin,
  canAddDeadlines,
  onOpenAdminDeadlines,
  onToggleDeadlineDone,
  onDeleteDeadline,
}) {
  const [selectedDivision, setSelectedDivision] = useState("Semua");
  const [statusFilter, setStatusFilter] = useState("all"); // all | active | completed

  const filteredDeadlines = useMemo(() => {
    return [...deadlines]
      .filter((dl) => {
        if (selectedDivision !== "Semua" && dl.category !== selectedDivision) {
          return false;
        }
        if (statusFilter === "active" && dl.completed) return false;
        if (statusFilter === "completed" && !dl.completed) return false;
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.completed) !== Boolean(b.completed)) {
          return Number(a.completed) - Number(b.completed);
        }
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
  }, [deadlines, selectedDivision, statusFilter]);

  const activeCount = deadlines.filter((d) => !d.completed).length;
  const completedCount = deadlines.filter((d) => d.completed).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-sibaa-slate via-[#24344D] to-[#314768] rounded-3xl p-6 sm:p-7 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/15 px-3 py-1 rounded-full mb-2.5 text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              ROADMAP & DEADLINE OPERASIONAL
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Timeline Deadline Pekerjaan
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Pantau target waktu pendaftaran batch kelas, ujian JLPT, pelaporan Disnaker, dan agenda strategis tiap divisi.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/10 rounded-2xl px-4 py-3 border border-white/15 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">
                Aktif
              </span>
              <span className="text-xl font-extrabold text-amber-300">
                {activeCount}
              </span>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3 border border-white/15 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-300 block">
                Selesai
              </span>
              <span className="text-xl font-extrabold text-emerald-300">
                {completedCount}
              </span>
            </div>
            {(isAdmin || canAddDeadlines) && (
              <button
                type="button"
                onClick={onOpenAdminDeadlines}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs sm:text-sm font-bold shadow-md transition"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Jadwal</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <button
            type="button"
            onClick={() => setSelectedDivision("Semua")}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
              selectedDivision === "Semua"
                ? "bg-sibaa-green text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Semua Divisi
          </button>
          {divisions.map((div) => (
            <button
              key={div.id}
              type="button"
              onClick={() => setSelectedDivision(div.name)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                selectedDivision === div.name
                  ? "bg-sibaa-green text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {div.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
          {[
            { id: "all", label: "Semua" },
            { id: "active", label: "Berjalan" },
            { id: "completed", label: "Selesai" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                statusFilter === tab.id
                  ? "bg-white text-sibaa-slate shadow-2xs"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Vertical Timeline List */}
      {filteredDeadlines.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
          <CalendarClock className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-600">
            Tidak ada agenda deadline pada filter ini
          </p>
          <p className="text-xs text-slate-400">
            Pilih filter lain atau tambahkan jadwal deadline baru melalui panel Admin.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-4 before:content-[''] before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
          {filteredDeadlines.map((dl) => {
            const countdown = getCountdownInfo(dl.dueDate);
            const divObj = divisions.find((d) => d.name === dl.category);
            const dotColor = dl.completed
              ? "#10B981"
              : divObj?.color || "#FF6337";

            return (
              <div key={dl.id} className="relative">
                {/* Timeline Dot */}
                <span
                  className="absolute -left-6 sm:-left-8 top-5 w-5 h-5 rounded-full border-4 border-sibaa-bg shadow-xs"
                  style={{ backgroundColor: dotColor }}
                />

                <div
                  className={`bg-white rounded-2xl border p-5 transition-all ${
                    dl.completed
                      ? "border-slate-200/70 opacity-70"
                      : countdown.diffDays <= 2
                      ? "border-sibaa-orange/50 shadow-sm"
                      : "border-slate-200/90 hover:border-sibaa-green/50 shadow-2xs"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleDeadlineDone(dl.id)}
                        title={
                          dl.completed
                            ? "Tandai belum selesai"
                            : "Tandai selesai"
                        }
                        className="mt-0.5 text-slate-400 hover:text-sibaa-green transition shrink-0"
                      >
                        {dl.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          {dl.completed ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              SELESAI
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${countdown.badgeClass}`}
                            >
                              {countdown.diffDays <= 2 && (
                                <AlertTriangle className="w-3 h-3" />
                              )}
                              {countdown.label}
                            </span>
                          )}

                          {dl.category && (
                            <span
                              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
                              style={{
                                backgroundColor: divObj?.color || "#73A270",
                              }}
                            >
                              {dl.category}
                            </span>
                          )}

                          {dl.priority === "urgent" && !dl.completed && (
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-red-50 text-red-600 border border-red-200">
                              Urgent
                            </span>
                          )}
                        </div>

                        <h3
                          className={`text-base font-bold ${
                            dl.completed
                              ? "line-through text-slate-400"
                              : "text-sibaa-slate"
                          }`}
                        >
                          {dl.title}
                        </h3>

                        {dl.note && (
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            {dl.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pl-8 sm:pl-0 shrink-0">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/70">
                        <Clock className="w-3.5 h-3.5 text-sibaa-orange" />
                        <span>{formatIndoDate(dl.dueDate)}</span>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDeleteDeadline(dl.id, dl.title)}
                          title="Hapus Jadwal (Admin)"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
