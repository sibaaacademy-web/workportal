"use client";

import React, { useState, useMemo } from "react";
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
  Lock,
  Calendar,
  TrendingUp,
  ArrowUpDown,
  Pencil,
  Check,
} from "lucide-react";

export const ITEMS_PER_PAGE = 15;

export const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function getCurrentMonthKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getTaskPeriodMonth(task) {
  if (task.periodMonth && /^\d{4}-\d{2}$/.test(task.periodMonth)) {
    return task.periodMonth;
  }
  if (task.estimatedEndAt && task.estimatedEndAt.length >= 7) {
    return task.estimatedEndAt.slice(0, 7);
  }
  if (task.createdAt && task.createdAt.length >= 7) {
    return task.createdAt.slice(0, 7);
  }
  return getCurrentMonthKey();
}

export function formatMonthKeyIndo(monthKey) {
  if (!monthKey || !monthKey.includes("-")) return monthKey || "-";
  const [yStr, mStr] = monthKey.split("-");
  const mIdx = Number(mStr) - 1;
  return `${MONTH_NAMES_ID[mIdx] || mStr} ${yStr}`;
}

export function shiftMonthKey(monthKey, delta) {
  const [yStr, mStr] = monthKey.split("-");
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function computeMonthlyAndAnnualStats(tasks = [], selectedMonthKey) {
  const targetMonth = selectedMonthKey || getCurrentMonthKey();
  const targetYear = targetMonth.slice(0, 4);

  const monthTasks = tasks.filter((t) => getTaskPeriodMonth(t) === targetMonth);
  const total = monthTasks.length;
  const diserahkan = monthTasks.filter((t) => t.status === "diserahkan").length;
  const dikerjakan = monthTasks.filter((t) => t.status === "dikerjakan").length;
  const selesai = monthTasks.filter((t) => t.status === "selesai").length;

  const completionPct = total === 0 ? 0 : Math.round((selesai / total) * 100);
  const runningPct =
    total === 0
      ? 0
      : Math.round(
          ((selesai * 1 + dikerjakan * 0.5 + diserahkan * 0.1) / total) * 100
        );

  const monthlyBreakdown = Array.from({ length: 12 }, (_, idx) => {
    const mKey = `${targetYear}-${String(idx + 1).padStart(2, "0")}`;
    const mList = tasks.filter((t) => getTaskPeriodMonth(t) === mKey);
    const mDone = mList.filter((t) => t.status === "selesai").length;
    const mPct = mList.length === 0 ? null : Math.round((mDone / mList.length) * 100);
    return {
      monthKey: mKey,
      shortName: MONTH_NAMES_ID[idx].slice(0, 3),
      fullName: MONTH_NAMES_ID[idx],
      total: mList.length,
      done: mDone,
      completionPct: mPct,
    };
  });

  const activeMonthsInYear = monthlyBreakdown.filter((m) => m.total > 0);
  const annualAverageCompletionPct =
    activeMonthsInYear.length === 0
      ? 0
      : Math.round(
          activeMonthsInYear.reduce((acc, m) => acc + (m.completionPct || 0), 0) /
            activeMonthsInYear.length
        );

  const yearTasks = tasks.filter((t) =>
    getTaskPeriodMonth(t).startsWith(`${targetYear}-`)
  );
  const yearDoneTotal = yearTasks.filter((t) => t.status === "selesai").length;

  return {
    targetMonth,
    targetYear,
    monthTasks,
    total,
    diserahkan,
    dikerjakan,
    selesai,
    completionPct,
    runningPct,
    monthlyBreakdown,
    activeMonthsCount: activeMonthsInYear.length,
    annualAverageCompletionPct,
    yearTasksTotal: yearTasks.length,
    yearDoneTotal,
  };
}

const STATUS_META = {
  diserahkan: {
    label: "Diserahkan",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-300",
    icon: Send,
  },
  dikerjakan: {
    label: "Dikerjakan",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-300",
    icon: PlayCircle,
  },
  selesai: {
    label: "Selesai",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-300",
    icon: CheckCircle2,
  },
};

export function getTaskTimeAlert(estimatedEndAt, status) {
  if (status === "selesai") {
    return {
      state: "done",
      label: "Selesai Tepat Waktu",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      isUrgentAlert: false,
    };
  }
  if (!estimatedEndAt) {
    return {
      state: "none",
      label: "Tanpa batas waktu",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
      isUrgentAlert: false,
    };
  }

  const targetMs = new Date(estimatedEndAt).getTime();
  if (Number.isNaN(targetMs)) {
    return {
      state: "none",
      label: estimatedEndAt,
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
      isUrgentAlert: false,
    };
  }

  const diffMs = targetMs - Date.now();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    const overdueHours = Math.abs(diffHours);
    const overdueLabel =
      overdueHours < 24
        ? `Lewat ${Math.max(1, overdueHours)} jam`
        : `Lewat ${Math.abs(diffDays)} hari`;
    return {
      state: "overdue",
      label: `TERLEWAT (${overdueLabel})`,
      badgeClass: "bg-red-100 text-red-700 border-red-300",
      isUrgentAlert: true,
    };
  }

  if (diffHours <= 24) {
    const remLabel =
      diffHours <= 1 ? "Kurang dari 1 jam lagi!" : `Sisa ${diffHours} jam lagi`;
    return {
      state: "approaching",
      label: `MENDEKATI BATAS (${remLabel})`,
      badgeClass: "bg-sibaa-orange text-white border-sibaa-orange",
      isUrgentAlert: true,
    };
  }

  if (diffDays <= 2) {
    return {
      state: "soon",
      label: `Sisa ${diffDays} hari`,
      badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
      isUrgentAlert: false,
    };
  }

  return {
    state: "safe",
    label: `Sisa ${diffDays} hari`,
    badgeClass: "bg-sibaa-green/10 text-sibaa-greenDark border-sibaa-green/30",
    isUrgentAlert: false,
  };
}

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

function getDefaultDateTimeForMonth(monthKey, hoursAhead = 24) {
  const currentKey = getCurrentMonthKey();
  if (monthKey === currentKey) {
    const dt = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
      dt.getDate()
    )}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  }
  return `${monthKey}-15T17:00`;
}

export default function TaskProgressView({
  currentUser,
  tasks = [],
  divisions = [],
  selectedMonth,
  onChangeMonth,
  onAddTask,
  onUpdateTaskStatus,
  onEditTaskTitle,
  onDeleteTask,
}) {
  const isAdmin = currentUser?.role === "admin";
  const isAdvisor = currentUser?.role === "advisor";
  const canAssignAnyDivision = isAdmin || isAdvisor;

  const activeMonth = selectedMonth || getCurrentMonthKey();
  const [selectedYearStr, selectedMonthNumStr] = activeMonth.split("-");

  const [title, setTitle] = useState("");
  const [division, setDivision] = useState(
    canAssignAnyDivision
      ? divisions[0]?.name || "Operasional"
      : currentUser?.division || divisions[0]?.name || "Operasional"
  );
  const [taskPeriodMonth, setTaskPeriodMonth] = useState(activeMonth);
  const [status, setStatus] = useState("diserahkan");
  const [estimatedEndAt, setEstimatedEndAt] = useState(() =>
    getDefaultDateTimeForMonth(activeMonth, 24)
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDivision, setFilterDivision] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  // Sort options: "deadline_asc" (batas waktu terdekat-terjauh), "az" (A-Z), "za" (Z-A)
  const [sortBy, setSortBy] = useState("deadline_asc");
  const [currentPage, setCurrentPage] = useState(1);

  // Admin inline edit title for submitted tasks ("diserahkan")
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTitleValue, setEditingTitleValue] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);

  React.useEffect(() => {
    setTaskPeriodMonth(activeMonth);
    setEstimatedEndAt(getDefaultDateTimeForMonth(activeMonth, 24));
    setCurrentPage(1);
  }, [activeMonth]);

  React.useEffect(() => {
    if (!canAssignAnyDivision && currentUser?.division) {
      setDivision(currentUser.division);
    }
  }, [canAssignAnyDivision, currentUser]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterDivision, searchQuery, sortBy]);

  const stats = useMemo(
    () => computeMonthlyAndAnnualStats(tasks, activeMonth),
    [tasks, activeMonth]
  );

  const urgentAlertsInMonth = useMemo(() => {
    return stats.monthTasks.filter(
      (t) => getTaskTimeAlert(t.estimatedEndAt, t.status).isUrgentAlert
    );
  }, [stats.monthTasks]);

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
          !(t.assignedBy || "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "az") {
          return (a.title || "").localeCompare(b.title || "", "id", {
            sensitivity: "base",
          });
        }
        if (sortBy === "za") {
          return (b.title || "").localeCompare(a.title || "", "id", {
            sensitivity: "base",
          });
        }
        // Default: "deadline_asc" — batas waktu terdekat ke terjauh (tugas selesai di bawah)
        const aDone = a.status === "selesai";
        const bDone = b.status === "selesai";
        if (aDone !== bDone) return Number(aDone) - Number(bDone);

        const aTime = a.estimatedEndAt
          ? new Date(a.estimatedEndAt).getTime()
          : Number.MAX_SAFE_INTEGER;
        const bTime = b.estimatedEndAt
          ? new Date(b.estimatedEndAt).getTime()
          : Number.MAX_SAFE_INTEGER;
        if (aTime !== bTime) return aTime - bTime;
        return (a.title || "").localeCompare(b.title || "", "id", {
          sensitivity: "base",
        });
      });
  }, [stats.monthTasks, filterDivision, filterStatus, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTasks = useMemo(() => {
    const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredTasks.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredTasks, safePage]);

  const canRespondToTask = (task) => {
    if (isAdmin || isAdvisor) return true;
    return currentUser?.division === task.division;
  };

  const handleStartEditSubmittedTitle = (task) => {
    if (!isAdmin || task.status !== "diserahkan") return;
    setEditingTaskId(task.id);
    setEditingTitleValue(task.title);
  };

  const handleSaveSubmittedTitle = async (taskId) => {
    if (!isAdmin || !editingTitleValue.trim() || !onEditTaskTitle) return;
    setSavingTitle(true);
    try {
      await onEditTaskTitle(taskId, editingTitleValue.trim());
      setEditingTaskId(null);
      setEditingTitleValue("");
    } finally {
      setSavingTitle(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const targetDiv = canAssignAnyDivision
      ? division
      : currentUser?.division || division;

    setSubmitting(true);
    try {
      await onAddTask({
        title: title.trim(),
        division: targetDiv,
        periodMonth: taskPeriodMonth || activeMonth,
        status,
        estimatedEndAt,
        note: note.trim(),
      });
      setTitle("");
      setNote("");
      setStatus("diserahkan");
      if (taskPeriodMonth !== activeMonth) {
        onChangeMonth(taskPeriodMonth);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const yearOptions = ["2025", "2026", "2027", "2028"];
  const startItemNum =
    filteredTasks.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endItemNum = Math.min(safePage * ITEMS_PER_PAGE, filteredTasks.length);

  return (
    <div className="space-y-6">
      {/* Header Banner + Monthly & Annual Progress Cards */}
      <div className="bg-gradient-to-r from-[#5B8758] via-sibaa-green to-sibaa-mint rounded-3xl p-6 sm:p-7 text-white shadow-md shadow-sibaa-green/15">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/20 px-3 py-1 rounded-full mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              MANAJEMEN TUGAS BULANAN & TAHUNAN (MAKS. 15 / HALAMAN)
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Task & Progress — {formatMonthKeyIndo(activeMonth)}
            </h1>
            <p className="text-xs sm:text-sm text-white/90 mt-1.5 leading-relaxed">
              Setiap halaman menampilkan maksimal 15 tugas. Admin dapat mengedit judul tugas berstatus Diserahkan serta mengurutkan daftar berdasarkan A–Z atau batas waktu terdekat–terjauh.
            </p>
          </div>

          {/* Dual Progress Metrics: Bulanan vs Rata-rata Tahunan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-4 border border-white/25 min-w-[215px]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] uppercase font-extrabold text-white/85">
                  Progres {formatMonthKeyIndo(activeMonth)}
                </span>
                <Calendar className="w-4 h-4 text-amber-200" />
              </div>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-3xl font-extrabold">
                  {stats.completionPct}%
                </span>
                <span className="text-xs font-semibold text-white/85">
                  ({stats.selesai}/{stats.total} Selesai)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-500"
                  style={{ width: `${stats.completionPct}%` }}
                />
              </div>
              <span className="text-[10px] text-white/80 mt-1.5 block">
                Aktivitas berjalan: {stats.runningPct}%
              </span>
            </div>

            <div className="bg-sibaa-slate/45 backdrop-blur-xs rounded-2xl p-4 border border-white/20 min-w-[215px]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] uppercase font-extrabold text-amber-200">
                  Rata-rata Tahun {stats.targetYear}
                </span>
                <TrendingUp className="w-4 h-4 text-emerald-300" />
              </div>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-3xl font-extrabold text-white">
                  {stats.annualAverageCompletionPct}%
                </span>
                <span className="text-xs font-semibold text-white/80">
                  ({stats.activeMonthsCount} bln aktif)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/25 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-300 transition-all duration-500"
                  style={{ width: `${stats.annualAverageCompletionPct}%` }}
                />
              </div>
              <span className="text-[10px] text-white/80 mt-1.5 block">
                Total tahun {stats.targetYear}: {stats.yearDoneTotal}/{stats.yearTasksTotal} tugas
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Period Navigator Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(activeMonth, -1))}
            title="Bulan Sebelumnya"
            className="p-2 rounded-xl border border-slate-200 hover:border-sibaa-green text-slate-600 hover:text-sibaa-green transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2">
            <select
              value={selectedMonthNumStr}
              onChange={(e) =>
                onChangeMonth(`${selectedYearStr}-${e.target.value}`)
              }
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-sibaa-bg text-xs sm:text-sm font-extrabold text-sibaa-slate focus:outline-none focus:ring-2 focus:ring-sibaa-green"
            >
              {MONTH_NAMES_ID.map((mName, idx) => {
                const mVal = String(idx + 1).padStart(2, "0");
                return (
                  <option key={mVal} value={mVal}>
                    {mName}
                  </option>
                );
              })}
            </select>

            <select
              value={selectedYearStr}
              onChange={(e) =>
                onChangeMonth(`${e.target.value}-${selectedMonthNumStr}`)
              }
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-sibaa-bg text-xs sm:text-sm font-extrabold text-sibaa-slate focus:outline-none focus:ring-2 focus:ring-sibaa-green"
            >
              {yearOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(activeMonth, 1))}
            title="Bulan Berikutnya"
            className="p-2 rounded-xl border border-slate-200 hover:border-sibaa-green text-slate-600 hover:text-sibaa-green transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {activeMonth !== getCurrentMonthKey() && (
            <button
              type="button"
              onClick={() => onChangeMonth(getCurrentMonthKey())}
              className="px-3 py-2 rounded-xl bg-sibaa-green/10 text-sibaa-greenDark text-xs font-bold hover:bg-sibaa-green/20 transition"
            >
              Bulan Ini
            </button>
          )}
        </div>

        {/* Mini Pill Bulan dalam Tahun Ini */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {stats.monthlyBreakdown.map((m) => {
            const isSel = m.monthKey === activeMonth;
            return (
              <button
                key={m.monthKey}
                type="button"
                onClick={() => onChangeMonth(m.monthKey)}
                title={`${m.fullName} ${stats.targetYear}: ${
                  m.total === 0 ? "Belum ada task" : `${m.completionPct}% selesai (${m.done}/${m.total})`
                }`}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition shrink-0 ${
                  isSel
                    ? "bg-sibaa-slate text-white shadow-2xs"
                    : m.total > 0
                    ? m.completionPct === 100
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                    : "bg-slate-50 text-slate-400 hover:bg-slate-100"
                }`}
              >
                {m.shortName}
                {m.total > 0 ? ` ${m.completionPct}%` : ""}
              </button>
            );
          })}
        </div>
      </div>

      {/* Peringatan Batas Waktu pada Bulan Aktif */}
      {urgentAlertsInMonth.length > 0 && (
        <div className="bg-red-50/90 border border-red-200 rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-100 text-red-600 shrink-0">
              <BellRing className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-red-800">
                Perhatian ({formatMonthKeyIndo(activeMonth)}): {urgentAlertsInMonth.length} Task Mendekati atau Melewati Batas Waktu!
              </h3>
              <p className="text-xs text-red-700/90 mt-0.5 line-clamp-1">
                {urgentAlertsInMonth.map((t) => t.title).join(" • ")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setFilterStatus(filterStatus === "urgent" ? "all" : "urgent")
            }
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shrink-0"
          >
            {filterStatus === "urgent"
              ? "Tampilkan Semua"
              : `Filter ${urgentAlertsInMonth.length} Mendesak`}
          </button>
        </div>
      )}

      {/* Main Grid: Form Penugasan / Task (Kiri) & Daftar Task Bulan Ini (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Tambah / Tugaskan Task (5 kolom) */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="p-2 rounded-xl bg-sibaa-orange/10 text-sibaa-orange">
                <Plus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-sibaa-slate">
                  {canAssignAnyDivision
                    ? "Tugaskan Task ke Divisi"
                    : `Tambah Task Divisi ${currentUser?.division}`}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Pemberi tugas:{" "}
                  <strong className="text-slate-700">
                    {currentUser?.name}
                  </strong>{" "}
                  ({currentUser?.title})
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Task / Pekerjaan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Update Modul Choukai N5 & Latihan Soal"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Divisi Tujuan *
                  </label>
                  {canAssignAnyDivision ? (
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
                  ) : (
                    <div className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-sibaa-slate flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{currentUser?.division}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kelompok Bulan Task *
                  </label>
                  <input
                    type="month"
                    required
                    value={taskPeriodMonth}
                    onChange={(e) => setTaskPeriodMonth(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Estimasi Batas Waktu *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={estimatedEndAt}
                    onChange={(e) => setEstimatedEndAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  />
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
                  Instruksi / Catatan Tugas (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Detail pekerjaan yang diharapkan..."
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
                    ? "Menyimpan..."
                    : `Simpan Task (${formatMonthKeyIndo(taskPeriodMonth)})`}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Daftar Task pada Bulan Terpilih (7 kolom) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search, Sort & Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 left-3.5 top-1/2 -translate-y-1/2 absolute" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Cari tugas di bulan ${formatMonthKeyIndo(activeMonth)}...`}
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

              {/* Pengurutan Tugas: Batas Waktu Terdekat-Terjauh atau A-Z */}
              <div className="relative shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-sibaa-green left-3 top-1/2 -translate-y-1/2 absolute pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Urutkan tugas"
                  className="w-full sm:w-auto pl-8 pr-4 py-2 rounded-xl bg-sibaa-bg border border-sibaa-mint/50 text-xs font-extrabold text-sibaa-slate focus:outline-none focus:ring-2 focus:ring-sibaa-green cursor-pointer"
                >
                  <option value="deadline_asc">
                    Urut: Batas Waktu Terdekat – Terjauh
                  </option>
                  <option value="az">Urut: Judul A – Z</option>
                  <option value="za">Urut: Judul Z – A</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: `Semua (${stats.total})` },
                  { id: "diserahkan", label: `Diserahkan (${stats.diserahkan})` },
                  { id: "dikerjakan", label: `Dikerjakan (${stats.dikerjakan})` },
                  { id: "selesai", label: `Selesai (${stats.selesai})` },
                  {
                    id: "urgent",
                    label: `Batas Waktu (${urgentAlertsInMonth.length})`,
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

              {filteredTasks.length > 0 && (
                <span className="text-[11px] font-bold text-slate-500">
                  Menampilkan {startItemNum}–{endItemNum} dari {filteredTasks.length} tugas (Hal. {safePage}/{totalPages})
                </span>
              )}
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

          {/* Task List (Maksimal 15 per halaman) */}
          {paginatedTasks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
              <ListTodo className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">
                Belum ada tugas untuk bulan {formatMonthKeyIndo(activeMonth)}
              </p>
              <p className="text-xs text-slate-400">
                Tambahkan tugas baru untuk bulan ini melalui formulir di sebelah kiri.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {paginatedTasks.map((task) => {
                const stMeta =
                  STATUS_META[task.status] || STATUS_META.diserahkan;
                const StatusIcon = stMeta.icon;
                const timeAlert = getTaskTimeAlert(
                  task.estimatedEndAt,
                  task.status
                );
                const divObj = divisions.find((d) => d.name === task.division);
                const divColor = divObj?.color || "#73A270";
                const allowedToRespond = canRespondToTask(task);
                const canAdminEditSubmittedTitle =
                  isAdmin && task.status === "diserahkan";
                const isEditingThisTitle = editingTaskId === task.id;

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
                          {task.division}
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

                      <div className="flex items-center gap-1 shrink-0">
                        {canAdminEditSubmittedTitle && !isEditingThisTitle && (
                          <button
                            type="button"
                            onClick={() => handleStartEditSubmittedTitle(task)}
                            title="Edit Judul Tugas Diserahkan (Khusus Admin)"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-sibaa-greenDark bg-sibaa-green/10 hover:bg-sibaa-green/20 transition"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit Judul</span>
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task.id, task.title)}
                            title="Hapus Task (Khusus Admin)"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditingThisTitle ? (
                      <div className="mb-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-sibaa-bg p-2.5 rounded-xl border border-sibaa-green/40">
                        <input
                          type="text"
                          value={editingTitleValue}
                          onChange={(e) => setEditingTitleValue(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-lg border border-sibaa-green bg-white text-sm font-bold text-sibaa-slate focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                          autoFocus
                        />
                        <div className="flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            disabled={savingTitle || !editingTitleValue.trim()}
                            onClick={() => handleSaveSubmittedTitle(task.id)}
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-sibaa-green hover:bg-sibaa-greenDark disabled:bg-slate-300 text-white text-xs font-bold transition"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{savingTitle ? "Menyimpan..." : "Simpan"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTaskId(null);
                              setEditingTitleValue("");
                            }}
                            className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <h3
                        className={`text-base font-extrabold mb-1 ${
                          task.status === "selesai"
                            ? "line-through text-slate-400"
                            : "text-sibaa-slate"
                        }`}
                      >
                        {task.title}
                      </h3>
                    )}

                    {task.note && (
                      <p className="text-xs text-slate-600 leading-relaxed mb-3">
                        {task.note}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500 mb-3.5">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        Ditugaskan oleh:{" "}
                        <strong className="text-slate-700">
                          {task.assignedBy || task.picName || "Manajer"}
                        </strong>
                      </span>
                      {task.respondedBy && (
                        <span className="inline-flex items-center gap-1 font-semibold text-sibaa-greenDark">
                          • Direspon: {task.respondedBy}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <CalendarClock className="w-3.5 h-3.5 text-sibaa-orange" />
                        Batas: {formatDateTimeIndo(task.estimatedEndAt)}
                      </span>
                    </div>

                    {/* Division-Exclusive Response Control */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      {allowedToRespond ? (
                        <>
                          <span className="text-[11px] font-bold text-slate-500">
                            Respon Divisi ({task.division}):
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
                        </>
                      ) : (
                        <div className="w-full flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 bg-slate-50 px-3 py-2 rounded-xl">
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Hanya divisi <strong>{task.division}</strong> yang dapat merespon dan mengubah status tugas ini.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls for Task & Progress (15 per halaman) */}
          {totalPages > 1 && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">
                Halaman <strong>{safePage}</strong> dari <strong>{totalPages}</strong> • {filteredTasks.length} tugas (maks. {ITEMS_PER_PAGE}/halaman)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 disabled:opacity-40 hover:border-sibaa-green text-xs font-bold text-slate-700 transition"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Sebelumnya</span>
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => {
                        setCurrentPage(pageNum);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`w-8 h-8 rounded-xl text-xs font-extrabold transition ${
                        safePage === pageNum
                          ? "bg-sibaa-green text-white shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 disabled:opacity-40 hover:border-sibaa-green text-xs font-bold text-slate-700 transition"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
