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
  X,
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
  canManageTimeline,
  currentUser,
  onAddDeadline,
  onToggleDeadlineDone,
  onDeleteDeadline,
}) {
  const [selectedDivision, setSelectedDivision] = useState("Semua");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showAddForm, setShowAddForm] = useState(false);

  const [dlTitle, setDlTitle] = useState("");
  const [dlDate, setDlDate] = useState("");
  const [dlCategory, setDlCategory] = useState(
    divisions[0]?.name || "Akademik & Kurikulum"
  );
  const [dlPriority, setDlPriority] = useState("important");
  const [dlNote, setDlNote] = useState("");
  const [saving, setSaving] = useState(false);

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

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!dlTitle.trim() || !dlDate || !onAddDeadline) return;
    setSaving(true);
    try {
      await onAddDeadline({
        title: dlTitle.trim(),
        dueDate: dlDate,
        category: dlCategory || divisions[0]?.name || "Program & Operasional",
        priority: dlPriority,
        note: dlNote.trim(),
        createdBy: currentUser?.name || "Advisor / Admin",
      });
      setDlTitle("");
      setDlDate("");
      setDlNote("");
      setShowAddForm(false);
    } finally {
      setSaving(false);
    }
  };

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
              Pantau target waktu pendaftaran batch kelas, ujian JLPT, pelaporan Disnaker, dan agenda strategis tiap divisi (dikelola oleh Advisor & Admin).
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
            {canManageTimeline && (
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs sm:text-sm font-bold shadow-md transition"
              >
                {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{showAddForm ? "Tutup Form" : "Tambah Jadwal"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Form Tambah Jadwal (Advisor & Admin) */}
      {canManageTimeline && showAddForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-sibaa-orange/40 p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-sibaa-slate">
                Buat Jadwal / Deadline Baru
              </h2>
              <p className="text-xs text-slate-500">
                Dibuat oleh <strong className="text-sibaa-slate">{currentUser?.name}</strong> ({currentUser?.title})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Judul Agenda / Target *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Finalisasi Video N4 & Review Kurikulum"
                value={dlTitle}
                onChange={(e) => setDlTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tanggal Target *
              </label>
              <input
                type="date"
                required
                value={dlDate}
                onChange={(e) => setDlDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-orange"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Divisi Terkait *
              </label>
              <select
                value={dlCategory}
                onChange={(e) => setDlCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-orange"
              >
                {divisions.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Prioritas
              </label>
              <select
                value={dlPriority}
                onChange={(e) => setDlPriority(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="urgent">Urgent (Mendesak)</option>
                <option value="important">Penting</option>
                <option value="normal">Rutin / Terjadwal</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catatan / Arahan (Opsional)
              </label>
              <input
                type="text"
                placeholder="Catatan singkat target..."
                value={dlNote}
                onChange={(e) => setDlNote(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-sm font-bold shadow-xs transition"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? "Menyimpan..." : "Simpan Jadwal"}</span>
            </button>
          </div>
        </form>
      )}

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
            Pilih filter lain atau tambahkan jadwal deadline baru.
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-4 before:content-[''] before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
          {filteredDeadlines.map((dl) => {
            const countdown = getCountdownInfo(dl.dueDate);
            const divObj = divisions.find((d) => d.name === dl.category);
            const dotColor = dl.completed ? "#10B981" : divObj?.color || "#FF6337";

            return (
              <div key={dl.id} className="relative">
                <span
                  className="absolute -left-6 sm:-left-8 top-5 w-5 h-5 rounded-full border-4 border-sibaa-bg shadow-xs"
                  style={{ backgroundColor: dotColor }}
                />

                <div
                  className={`p-5 rounded-2xl border transition-all ${
                    dl.completed
                      ? "bg-slate-50/80 border-slate-200/70 opacity-80"
                      : "bg-white border-slate-200/90 hover:border-sibaa-green/50 shadow-2xs"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleDeadlineDone(dl.id)}
                        title={
                          dl.completed
                            ? "Tandai Belum Selesai"
                            : "Tandai Selesai"
                        }
                        className="mt-0.5 text-slate-400 hover:text-sibaa-green transition shrink-0"
                      >
                        {dl.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                              dl.completed
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : countdown.badgeClass
                            }`}
                          >
                            {dl.completed ? "SELESAI" : countdown.label}
                          </span>
                          <span
                            className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
                            style={{
                              backgroundColor: divObj?.color || "#73A270",
                            }}
                          >
                            {dl.category}
                          </span>
                          {dl.priority === "urgent" && !dl.completed && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                              <AlertTriangle className="w-3 h-3" />
                              URGENT
                            </span>
                          )}
                        </div>

                        <h3
                          className={`text-base font-extrabold ${
                            dl.completed
                              ? "line-through text-slate-400"
                              : "text-sibaa-slate"
                          }`}
                        >
                          {dl.title}
                        </h3>

                        <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mt-1">
                          <Clock className="w-3.5 h-3.5 text-sibaa-orange" />
                          <span>Target: {formatIndoDate(dl.dueDate)}</span>
                          {dl.createdBy && (
                            <span className="text-slate-400">
                              • Oleh {dl.createdBy}
                            </span>
                          )}
                        </p>

                        {dl.note && (
                          <p className="text-xs text-slate-600 mt-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                            {dl.note}
                          </p>
                        )}
                      </div>
                    </div>

                    {canManageTimeline && (
                      <button
                        type="button"
                        onClick={() => onDeleteDeadline(dl.id, dl.title)}
                        title="Hapus Jadwal (Admin / Advisor)"
                        className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition self-end sm:self-start shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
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
