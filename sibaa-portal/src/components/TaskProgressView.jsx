"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  ListTodo,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Send,
  PlayCircle,
  Trash2,
  Sparkles,
  Filter,
  Search,
  User,
  Building2,
  CalendarClock,
  BellRing,
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  TrendingUp,
  MessageSquarePlus,
  Lock,
  ShieldCheck,
} from "lucide-react";
import {
  MONTH_SHORT_ID,
  getCurrentYearMonth,
  resolveTaskPeriodMonth,
  formatPeriodMonthLabel,
  shiftPeriodMonth,
  getTaskTimeAlert,
  computeMonthlyTaskStats,
  computeAnnualTaskStats,
} from "../utils/taskPeriod";

const STATUS_META = {
  diserahkan: {
    label: "Diserahkan",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
    dotClass: "bg-amber-500",
    icon: Send,
  },
  dikerjakan: {
    label: "Dikerjakan",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-300",
    dotClass: "bg-blue-500",
    icon: PlayCircle,
  },
  selesai: {
    label: "Selesai",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-300",
    dotClass: "bg-emerald-500",
    icon: CheckCircle2,
  },
};

function formatDateTimeIndo(isoOrLocal) {
  if (!isoOrLocal) return "-";
  const d = new Date(isoOrLocal);
  if (Number.isNaN(d.getTime())) return isoOrLocal;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getDefaultDeadlineForPeriod(periodMonth) {
  const currentYm = getCurrentYearMonth();
  const pad = (n) => String(n).padStart(2, "0");

  if (!periodMonth || periodMonth === currentYm) {
    const dt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
      dt.getDate()
    )}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  }

  return `${periodMonth}-15T17:00`;
}

export default function TaskProgressView({
  tasks = [],
  divisions = [],
  currentUser,
  isAdmin,
  canDeleteTask,
  selectedPeriodMonth,
  onChangePeriodMonth,
  onAddTask,
  onUpdateTaskStatus,
  onRespondTask,
  onDeleteTask,
}) {
  const currentYm = getCurrentYearMonth();
  const activePeriod = selectedPeriodMonth || currentYm;
  const activeYear = activePeriod.slice(0, 4);

  const [title, setTitle] = useState("");
  const [formPeriodMonth, setFormPeriodMonth] = useState(activePeriod);
  const [division, setDivision] = useState(
    divisions[0]?.name || "Akademik & Kurikulum"
  );
  const [status, setStatus] = useState("diserahkan");
  const [estimatedEndAt, setEstimatedEndAt] = useState(() =>
    getDefaultDeadlineForPeriod(activePeriod)
  );
  const [picName, setPicName] = useState(currentUser?.name || "");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [responseDrafts, setResponseDrafts] = useState({});
  const [respondingId, setRespondingId] = useState(null);

  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDivision, setFilterDivision] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setFormPeriodMonth(activePeriod);
    setEstimatedEndAt(getDefaultDeadlineForPeriod(activePeriod));
  }, [activePeriod]);

  useEffect(() => {
    if (currentUser?.name && !picName) {
      setPicName(currentUser.name);
    }
  }, [currentUser]);

  const availableYears = useMemo(() => {
    const set = new Set(["2025", "2026", "2027", "2028", currentYm.slice(0, 4)]);
    tasks.forEach((t) => {
      const ym = resolveTaskPeriodMonth(t);
      if (ym) set.add(ym.slice(0, 4));
    });
    return Array.from(set).sort();
  }, [tasks, currentYm]);

  const stats = useMemo(
    () => computeMonthlyTaskStats(tasks, activePeriod),
    [tasks, activePeriod]
  );

  const annualStats = useMemo(
    () => computeAnnualTaskStats(tasks, activeYear),
    [tasks, activeYear]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return [...stats.monthTasks]
      .filter((t) => {
        if (filterDivision !== "Semua" && t.division !== filterDivision) {
          return false;
        }
        if (filterStatus === "urgent") {
          return getTaskTimeAlert(t.estimatedEndAt, t.status).isUrgentAlert;
        }
        if (filterStatus !== "all" && t.status !== filterStatus) {
          return false;
        }
        if (
          q &&
          !t.title.toLowerCase().includes(q) &&
          !(t.note || "").toLowerCase().includes(q) &&
          !(t.picName || "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aDone = a.status === "selesai";
        const bDone = b.status === "selesai";
        if (aDone !== bDone) return Number(aDone) - Number(bDone);
        return (
          new Date(a.estimatedEndAt || 0).getTime() -
          new Date(b.estimatedEndAt || 0).getTime()
        );
      });
  }, [stats.monthTasks, filterDivision, filterStatus, searchQuery]);

  const applyPresetHours = (hours) => {
    const dt = new Date(Date.now() + hours * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    setEstimatedEndAt(
      `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
        dt.getDate()
      )}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
    );
  };

  const handleFormPeriodChange = (newYm) => {
    setFormPeriodMonth(newYm);
    if (newYm && /^\d{4}-\d{2}$/.test(newYm)) {
      setEstimatedEndAt(getDefaultDeadlineForPeriod(newYm));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const targetPeriod =
      formPeriodMonth && /^\d{4}-\d{2}$/.test(formPeriodMonth)
        ? formPeriodMonth
        : activePeriod;

    setSubmitting(true);
    try {
      await onAddTask({
        periodMonth: targetPeriod,
        title: title.trim(),
        division: division || divisions[0]?.name || "Akademik & Kurikulum",
        status,
        estimatedEndAt,
        picName: picName.trim() || currentUser?.name || "Tim Sibaa",
        assignedBy: currentUser?.name || "Tim Sibaa",
        note: note.trim(),
        responses: [],
      });
      setTitle("");
      setNote("");
      setStatus("diserahkan");
      setEstimatedEndAt(getDefaultDeadlineForPeriod(targetPeriod));
      if (targetPeriod !== activePeriod && onChangePeriodMonth) {
        onChangePeriodMonth(targetPeriod);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectYear = (newYear) => {
    const mPart = activePeriod.slice(5, 7) || "01";
    onChangePeriodMonth?.(`${newYear}-${mPart}`);
  };

  const canDivisionRespond = (taskDivision) => {
    if (!currentUser) return false;
    if (isAdmin) return true;
    return (
      (currentUser.division || "").trim().toLowerCase() ===
      (taskDivision || "").trim().toLowerCase()
    );
  };

  const handleSendTaskResponse = async (taskId) => {
    const draft = (responseDrafts[taskId] || "").trim();
    if (!draft || !onRespondTask) return;
    setRespondingId(taskId);
    try {
      await onRespondTask(taskId, draft);
      setResponseDrafts((prev) => ({ ...prev, [taskId]: "" }));
    } finally {
      setRespondingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* =================================================================
          MONTHLY & YEARLY PERIOD NAVIGATOR BAR
      ================================================================= */}
      <div className="bg-white rounded-3xl border border-sibaa-mint/45 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-sibaa-green/10 text-sibaa-green">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                Periode Kelompok Tugas
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-sibaa-slate">
                {formatPeriodMonthLabel(activePeriod)}
                {activePeriod === currentYm && (
                  <span className="ml-2 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-sibaa-orange/15 text-sibaa-orange align-middle">
                    Bulan Berjalan
                  </span>
                )}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() =>
                  onChangePeriodMonth?.(shiftPeriodMonth(activePeriod, -1))
                }
                title="Bulan Sebelumnya"
                className="p-2 rounded-lg hover:bg-white text-slate-600 hover:text-sibaa-green transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs sm:text-sm font-extrabold text-sibaa-slate min-w-[130px] text-center">
                {formatPeriodMonthLabel(activePeriod)}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangePeriodMonth?.(shiftPeriodMonth(activePeriod, 1))
                }
                title="Bulan Berikutnya"
                className="p-2 rounded-lg hover:bg-white text-slate-600 hover:text-sibaa-green transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <select
              value={activeYear}
              onChange={(e) => handleSelectYear(e.target.value)}
              aria-label="Pilih Tahun"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-extrabold text-sibaa-slate focus:outline-none focus:ring-2 focus:ring-sibaa-green"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>

            {activePeriod !== currentYm && (
              <button
                type="button"
                onClick={() => onChangePeriodMonth?.(currentYm)}
                className="px-3 py-2 rounded-xl bg-sibaa-green/10 hover:bg-sibaa-green/20 text-sibaa-greenDark text-xs font-extrabold transition"
              >
                Bulan Ini
              </button>
            )}
          </div>
        </div>

        {/* 12-Month Quick Strip */}
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 pt-2 border-t border-slate-100">
          {annualStats.monthlyBreakdown.map((m) => {
            const isSelected = m.periodMonth === activePeriod;
            const isFull100 = m.hasTasks && m.completionPct === 100;

            return (
              <button
                key={m.periodMonth}
                type="button"
                onClick={() => onChangePeriodMonth?.(m.periodMonth)}
                className={`p-2 rounded-xl border text-center transition-all ${
                  isSelected
                    ? "bg-sibaa-green text-white border-sibaa-green shadow-sm"
                    : m.hasTasks
                    ? "bg-sibaa-bg/70 hover:bg-sibaa-green/10 text-sibaa-slate border-sibaa-mint/50"
                    : "bg-slate-50/70 hover:bg-slate-100 text-slate-400 border-slate-200/60"
                }`}
              >
                <span className="text-xs font-extrabold block">
                  {m.shortLabel}
                </span>
                <span
                  className={`text-[10px] font-bold block mt-0.5 ${
                    isSelected
                      ? "text-white/90"
                      : isFull100
                      ? "text-emerald-600"
                      : m.hasTasks
                      ? "text-sibaa-orange"
                      : "text-slate-400"
                  }`}
                >
                  {m.hasTasks ? `${m.completionPct}%` : "0 task"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================
          HEADER BANNER & MONTHLY COMPLETION PERCENTAGE
      ================================================================= */}
      <div className="bg-gradient-to-r from-[#5B8758] via-sibaa-green to-sibaa-mint rounded-3xl p-6 sm:p-7 text-white shadow-md shadow-sibaa-green/15">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/20 px-3 py-1 rounded-full mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              KELOMPOK TUGAS BULANAN — {formatPeriodMonthLabel(activePeriod).toUpperCase()}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Task & Progress ({formatPeriodMonthLabel(activePeriod)})
            </h1>
            <p className="text-xs sm:text-sm text-white/90 mt-1 leading-relaxed">
              Setiap penugasan ditujukan ke <strong>1 divisi tujuan</strong>. Hanya anggota divisi tujuan (atau Manajer Admin) yang dapat merespons progres dan mengubah status task.
            </p>
          </div>

          <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-4 sm:p-5 border border-white/25 min-w-[280px] shrink-0">
            <div className="flex items-end justify-between gap-3 mb-2">
              <div>
                <span className="text-[11px] uppercase font-bold text-white/80 block">
                  Terpenuhi ({formatPeriodMonthLabel(activePeriod)})
                </span>
                <span className="text-3xl sm:text-4xl font-extrabold">
                  {stats.completionPct}%
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-semibold text-white/85 block">
                  Progres Berjalan: {stats.activeProgressPct}%
                </span>
                <span className="text-xs font-bold text-amber-200">
                  {stats.selesai} / {stats.total} Task Selesai
                </span>
              </div>
            </div>
            <div className="w-full h-3 rounded-full bg-black/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-white transition-all duration-500"
                style={{ width: `${stats.completionPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/85 mt-2 pt-2 border-t border-white/15">
              <span className="inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Rata-rata Tahun {activeYear}:
              </span>
              <span className="font-extrabold">
                {annualStats.averageMonthlyCompletionPct}% ({annualStats.totalCompletedYear}/{annualStats.totalTasksYear} task)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Peringatan Batas Waktu */}
      {stats.urgentAlerts.length > 0 && (
        <div className="bg-red-50/90 border border-red-200 rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-100 text-red-600 shrink-0">
              <BellRing className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-red-800">
                Peringatan Batas Waktu ({formatPeriodMonthLabel(activePeriod)}):{" "}
                {stats.urgentAlerts.length} Task Mendekati atau Melewati Estimasi Selesai!
              </h3>
              <p className="text-xs text-red-700/90 mt-0.5 line-clamp-1">
                {stats.urgentAlerts.map((item) => item.task.title).join(" • ")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setFilterStatus(filterStatus === "urgent" ? "all" : "urgent")
            }
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shrink-0 self-start sm:self-auto"
          >
            {filterStatus === "urgent"
              ? "Tampilkan Semua Task"
              : `Lihat ${stats.urgentAlerts.length} Task Mendesak`}
          </button>
        </div>
      )}

      {/* Status Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-xs font-bold text-slate-400 block">
            Total Tugas ({MONTH_SHORT_ID[Number(activePeriod.slice(5, 7)) - 1]})
          </span>
          <span className="text-2xl font-extrabold text-sibaa-slate mt-1 block">
            {stats.total}
          </span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-amber-200/80 shadow-2xs">
          <span className="text-xs font-bold text-amber-700 block">
            Diserahkan
          </span>
          <span className="text-2xl font-extrabold text-amber-600 mt-1 block">
            {stats.diserahkan}
          </span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-blue-200/80 shadow-2xs">
          <span className="text-xs font-bold text-blue-700 block">
            Dikerjakan
          </span>
          <span className="text-2xl font-extrabold text-blue-600 mt-1 block">
            {stats.dikerjakan}
          </span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-emerald-200/80 shadow-2xs">
          <span className="text-xs font-bold text-emerald-700 block">
            Selesai ({stats.completionPct}%)
          </span>
          <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">
            {stats.selesai}
          </span>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Tambah Tugas Baru (5 kolom) */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="p-2 rounded-xl bg-sibaa-orange/10 text-sibaa-orange">
                <Plus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-sibaa-slate">
                  Serahkan Tugas Baru
                </h2>
                <p className="text-[11px] text-slate-500">
                  Dari <strong className="text-sibaa-slate">{currentUser?.name}</strong> • Periode{" "}
                  <strong className="text-sibaa-greenDark">
                    {formatPeriodMonthLabel(formPeriodMonth)}
                  </strong>
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Periode Bulan Tugas *
                </label>
                <input
                  type="month"
                  required
                  value={formPeriodMonth}
                  onChange={(e) => handleFormPeriodChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-sibaa-slate focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Task / Pekerjaan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Rekap Pendaftaran Kelas N5 Batch Baru"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ditujukan ke (1 Divisi) *
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <select
                      value={division}
                      onChange={(e) => setDivision(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    >
                      {divisions.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Awal *
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  >
                    <option value="diserahkan">Diserahkan</option>
                    <option value="dikerjakan">Dikerjakan</option>
                    <option value="selesai">Selesai</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Estimasi Batas Waktu Selesai *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={estimatedEndAt}
                  onChange={(e) => setEstimatedEndAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[
                    { label: "+3 Jam", hours: 3 },
                    { label: "+1 Hari", hours: 24 },
                    { label: "+3 Hari", hours: 72 },
                    { label: "+1 Minggu", hours: 168 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyPresetHours(preset.hours)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sibaa-green/15 text-[11px] font-bold text-slate-600 hover:text-sibaa-greenDark transition"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama PIC / Pemberi Tugas
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Contoh: Isnandar / Advisor"
                    value={picName}
                    onChange={(e) => setPicName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Detail / Instruksi Task (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Rincian output atau tautan referensi pekerjaan..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !title.trim()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark disabled:bg-slate-300 text-white text-sm font-bold shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {submitting
                    ? "Menyimpan Task..."
                    : `Kirim Task ke ${division}`}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Daftar Task Bulanan & Kontrol Progres (7 kolom) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Cari tugas di bulan ${formatPeriodMonthLabel(activePeriod)}...`}
                className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-green"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: `Semua (${stats.total})` },
                { id: "diserahkan", label: `Diserahkan (${stats.diserahkan})` },
                { id: "dikerjakan", label: `Dikerjakan (${stats.dikerjakan})` },
                { id: "selesai", label: `Selesai (${stats.selesai})` },
                {
                  id: "urgent",
                  label: `Batas Waktu (${stats.urgentAlerts.length})`,
                },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setFilterStatus(st.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    filterStatus === st.id
                      ? st.id === "urgent"
                        ? "bg-red-600 text-white"
                        : "bg-sibaa-green text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-1" />
              <button
                type="button"
                onClick={() => setFilterDivision("Semua")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                  filterDivision === "Semua"
                    ? "bg-sibaa-slate text-white"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                Semua Divisi
              </button>
              {divisions.map((div) => (
                <button
                  key={div.id}
                  type="button"
                  onClick={() => setFilterDivision(div.name)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                    filterDivision === div.name
                      ? "bg-sibaa-slate text-white"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {div.name}
                </button>
              ))}
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
              <ListTodo className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">
                Belum ada tugas untuk periode {formatPeriodMonthLabel(activePeriod)}
              </p>
              <p className="text-xs text-slate-400">
                Tambahkan tugas untuk bulan ini melalui formulir di samping kiri, atau pilih bulan lain di bagian atas.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredTasks.map((task) => {
                const stMeta =
                  STATUS_META[task.status] || STATUS_META.diserahkan;
                const StatusIcon = stMeta.icon;
                const timeAlert = getTaskTimeAlert(
                  task.estimatedEndAt,
                  task.status
                );
                const divObj = divisions.find((d) => d.name === task.division);
                const divColor = divObj?.color || "#73A270";
                const allowedToRespond = canDivisionRespond(task.division);
                const responses = Array.isArray(task.responses)
                  ? task.responses
                  : [];

                return (
                  <div
                    key={task.id}
                    className={`bg-white rounded-2xl border p-5 transition-all ${
                      task.status === "selesai"
                        ? "border-slate-200/70 bg-slate-50/40"
                        : timeAlert.state === "overdue"
                        ? "border-red-300 ring-1 ring-red-200 shadow-xs"
                        : timeAlert.state === "approaching"
                        ? "border-sibaa-orange/60 ring-1 ring-sibaa-orange/20 shadow-xs"
                        : "border-slate-200/90 hover:border-sibaa-green/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: divColor }}
                        >
                          Tujuan: {task.division}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${stMeta.badgeClass}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {stMeta.label}
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${timeAlert.badgeClass}`}
                        >
                          {timeAlert.isUrgentAlert && (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {timeAlert.label}
                        </span>
                      </div>

                      {canDeleteTask && (
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id, task.title)}
                          title="Hapus Task (Admin / Advisor)"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <h3
                      className={`text-base font-extrabold mb-1 ${
                        task.status === "selesai"
                          ? "line-through text-slate-400"
                          : "text-sibaa-slate"
                      }`}
                    >
                      {task.title}
                    </h3>

                    {task.note && (
                      <p className="text-xs text-slate-600 leading-relaxed mb-3">
                        {task.note}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500 mb-3.5">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        Pemberi/PIC: {task.assignedBy || task.picName || "Tim Sibaa"}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <CalendarClock className="w-3.5 h-3.5 text-sibaa-orange" />
                        Target Selesai: {formatDateTimeIndo(task.estimatedEndAt)}
                      </span>
                    </div>

                    {/* Log Respon Divisi Tujuan */}
                    {responses.length > 0 && (
                      <div className="mb-3.5 p-3 rounded-xl bg-sibaa-bg/80 border border-sibaa-mint/40 space-y-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-sibaa-greenDark block">
                          Respon Progres ({responses.length})
                        </span>
                        {responses.map((resp) => (
                          <div
                            key={resp.id}
                            className="bg-white rounded-lg p-2.5 border border-slate-200/70 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <span className="font-extrabold text-sibaa-slate">
                                {resp.responderName}{" "}
                                <span className="font-semibold text-sibaa-greenDark">
                                  ({resp.responderDivision})
                                </span>
                              </span>
                              <span className="text-[10px] text-slate-400">
                                {formatDateTimeIndo(resp.createdAt)}
                              </span>
                            </div>
                            <p className="text-slate-600 leading-relaxed">
                              {resp.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Kontrol Eksklusif Divisi Tujuan (atau Admin) */}
                    {allowedToRespond ? (
                      <div className="pt-3 border-t border-slate-100 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sibaa-greenDark">
                            <ShieldCheck className="w-3.5 h-3.5 text-sibaa-green" />
                            Update Status ({task.division}):
                          </span>
                          <div className="flex items-center gap-1.5">
                            {[
                              { id: "diserahkan", label: "Diserahkan" },
                              { id: "dikerjakan", label: "Dikerjakan" },
                              { id: "selesai", label: "Selesai" },
                            ].map((opt) => {
                              const isCurrent = task.status === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    onUpdateTaskStatus(task.id, opt.id)
                                  }
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                                    isCurrent
                                      ? opt.id === "selesai"
                                        ? "bg-emerald-600 text-white shadow-2xs"
                                        : opt.id === "dikerjakan"
                                        ? "bg-blue-600 text-white shadow-2xs"
                                        : "bg-amber-500 text-white shadow-2xs"
                                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Form Balas / Laporan Progres Divisi */}
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder={`Tulis laporan / respon dari ${currentUser?.name} (${currentUser?.division})...`}
                            value={responseDrafts[task.id] || ""}
                            onChange={(e) =>
                              setResponseDrafts((prev) => ({
                                ...prev,
                                [task.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleSendTaskResponse(task.id);
                              }
                            }}
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                          />
                          <button
                            type="button"
                            disabled={
                              respondingId === task.id ||
                              !(responseDrafts[task.id] || "").trim()
                            }
                            onClick={() => handleSendTaskResponse(task.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition shrink-0"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" />
                            <span>Respon</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Hanya divisi <strong className="text-slate-600">{task.division}</strong> yang dapat merespons & mengubah status task ini.
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
