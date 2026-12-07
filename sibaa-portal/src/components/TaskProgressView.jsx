"use client";

import React, { useState, useMemo } from "react";
import {
  ListTodo,
  Plus,
  Clock,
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
} from "lucide-react";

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

function getDefaultDateTimeLocal(hoursAhead = 24) {
  const dt = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
    dt.getDate()
  )}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export default function TaskProgressView({
  tasks = [],
  divisions = [],
  isAdmin,
  onAddTask,
  onUpdateTaskStatus,
  onDeleteTask,
}) {
  const [title, setTitle] = useState("");
  const [division, setDivision] = useState(
    divisions[0]?.name || "Akademik & Kurikulum"
  );
  const [status, setStatus] = useState("diserahkan");
  const [estimatedEndAt, setEstimatedEndAt] = useState(() =>
    getDefaultDateTimeLocal(24)
  );
  const [picName, setPicName] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDivision, setFilterDivision] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  const stats = useMemo(() => {
    const total = tasks.length;
    const diserahkan = tasks.filter((t) => t.status === "diserahkan").length;
    const dikerjakan = tasks.filter((t) => t.status === "dikerjakan").length;
    const selesai = tasks.filter((t) => t.status === "selesai").length;
    const alertTasks = tasks.filter(
      (t) => getTaskTimeAlert(t.estimatedEndAt, t.status).isUrgentAlert
    );
    const completionPct =
      total === 0 ? 0 : Math.round((selesai / total) * 100);
    // Weighted progress: selesai = 100%, dikerjakan = 50%, diserahkan = 15%
    const activeProgressPct =
      total === 0
        ? 0
        : Math.round(
            ((selesai * 1 + dikerjakan * 0.5 + diserahkan * 0.15) / total) * 100
          );

    return {
      total,
      diserahkan,
      dikerjakan,
      selesai,
      alertTasks,
      completionPct,
      activeProgressPct,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return [...tasks]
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
        // Selesai ditaruh di bawah
        const aDone = a.status === "selesai";
        const bDone = b.status === "selesai";
        if (aDone !== bDone) return Number(aDone) - Number(bDone);
        // Urutkan berdasarkan batas waktu terdekat
        return (
          new Date(a.estimatedEndAt || 0).getTime() -
          new Date(b.estimatedEndAt || 0).getTime()
        );
      });
  }, [tasks, filterDivision, filterStatus, searchQuery]);

  const applyPresetHours = (hours) => {
    setEstimatedEndAt(getDefaultDateTimeLocal(hours));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onAddTask({
        title: title.trim(),
        division: division || divisions[0]?.name || "Akademik & Kurikulum",
        status,
        estimatedEndAt,
        picName: picName.trim() || "Tim Sibaa",
        note: note.trim(),
      });
      setTitle("");
      setNote("");
      setStatus("diserahkan");
      setEstimatedEndAt(getDefaultDateTimeLocal(24));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner & Overall Progress Bar */}
      <div className="bg-gradient-to-r from-[#5B8758] via-sibaa-green to-sibaa-mint rounded-3xl p-6 sm:p-7 text-white shadow-md shadow-sibaa-green/15">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/20 px-3 py-1 rounded-full mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              MONITORING TUGAS & PROGRES DIVISI
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Task & Progress Pekerjaan
            </h1>
            <p className="text-xs sm:text-sm text-white/90 mt-1 leading-relaxed">
              Siapa pun dapat menambahkan tugas baru, menentukan divisi tujuan, estimasi waktu selesai, serta memperbarui status pengerjaan secara real-time.
            </p>
          </div>

          {/* Progress Percentage Box */}
          <div className="bg-white/15 backdrop-blur-xs rounded-2xl p-4 sm:p-5 border border-white/25 min-w-[260px] shrink-0">
            <div className="flex items-end justify-between gap-3 mb-2">
              <div>
                <span className="text-[11px] uppercase font-bold text-white/80 block">
                  Progres Berjalan
                </span>
                <span className="text-3xl font-extrabold">
                  {stats.activeProgressPct}%
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-semibold text-white/85 block">
                  Tuntas 100%: {stats.completionPct}%
                </span>
                <span className="text-xs font-bold text-amber-200">
                  {stats.selesai} / {stats.total} Task Selesai
                </span>
              </div>
            </div>
            <div className="w-full h-3 rounded-full bg-black/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-white transition-all duration-500"
                style={{ width: `${stats.activeProgressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Peringatan Notifikasi Mendekati / Lewat Batas Waktu */}
      {stats.alertTasks.length > 0 && (
        <div className="bg-red-50/90 border border-red-200 rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-100 text-red-600 shrink-0">
              <BellRing className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-red-800">
                Peringatan Batas Waktu: {stats.alertTasks.length} Task Mendekati atau Melewati Estimasi Selesai!
              </h3>
              <p className="text-xs text-red-700/90 mt-0.5 line-clamp-1">
                {stats.alertTasks.map((t) => t.title).join(" • ")}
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
              : `Lihat ${stats.alertTasks.length} Task Mendesak`}
          </button>
        </div>
      )}

      {/* Status Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-xs font-bold text-slate-400 block">
            Total Tugas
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
            Selesai
          </span>
          <span className="text-2xl font-extrabold text-emerald-600 mt-1 block">
            {stats.selesai}
          </span>
        </div>
      </div>

      {/* Main Grid: Form Tambah Task (Kiri) & Daftar Task (Kanan) */}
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
                  Tambah Tugas Baru
                </h2>
                <p className="text-[11px] text-slate-500">
                  Terbuka untuk seluruh staf & admin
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
                  placeholder="Contoh: Desain Banner Pendaftaran Kelas N5"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Untuk Divisi *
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
                  Nama Pengirim / PIC (Opsional)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Contoh: Isnandar / Sensei Rina"
                    value={picName}
                    onChange={(e) => setPicName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Detail / Catatan Task (Opsional)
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
                  {submitting ? "Menyimpan Task..." : "Tambahkan ke Daftar Task"}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Daftar Task & Kontrol Progres (7 kolom) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama tugas, catatan, atau PIC..."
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

            {/* Filter Status */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: `Semua (${tasks.length})` },
                { id: "diserahkan", label: `Diserahkan (${stats.diserahkan})` },
                { id: "dikerjakan", label: `Dikerjakan (${stats.dikerjakan})` },
                { id: "selesai", label: `Selesai (${stats.selesai})` },
                {
                  id: "urgent",
                  label: `Batas Waktu (${stats.alertTasks.length})`,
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

            {/* Filter Divisi */}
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

          {/* Task List */}
          {filteredTasks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
              <ListTodo className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">
                Belum ada tugas pada kategori ini
              </p>
              <p className="text-xs text-slate-400">
                Gunakan formulir di sebelah kiri untuk menambahkan tugas baru.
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
                        {/* Divisi Badge */}
                        <span
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: divColor }}
                        >
                          {task.division}
                        </span>

                        {/* Status Badge */}
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${stMeta.badgeClass}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {stMeta.label}
                        </span>

                        {/* Estimasi Waktu Alert Badge */}
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${timeAlert.badgeClass}`}
                        >
                          {timeAlert.isUrgentAlert && (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {timeAlert.label}
                        </span>
                      </div>

                      {/* Tombol Hapus KHUSUS ADMIN */}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id, task.title)}
                          title="Hapus Task (Khusus Admin)"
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

                    {/* Meta Info: PIC & Estimasi Waktu */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500 mb-3.5">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        PIC: {task.picName || "Tim Sibaa"}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <CalendarClock className="w-3.5 h-3.5 text-sibaa-orange" />
                        Target Selesai: {formatDateTimeIndo(task.estimatedEndAt)}
                      </span>
                    </div>

                    {/* Quick Status Switcher (Bisa diubah oleh semua staf & admin) */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-400">
                        Update Status:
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
                              onClick={() => onUpdateTaskStatus(task.id, opt.id)}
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
