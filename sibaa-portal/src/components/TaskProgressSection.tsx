"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Trash2,
  Calendar,
  Filter,
  TrendingUp,
  Lock,
  MessageCircleReply,
  Send,
  ShieldAlert,
} from "lucide-react";
import { MONTH_NAMES } from "@/lib/defaultData";
import { PortalUser, TaskItem, TaskPriority, TaskStatus } from "@/types/portal";

interface TaskProgressSectionProps {
  tasks: TaskItem[];
  divisions: string[];
  currentUser: PortalUser;
  onAddTask: (task: Omit<TaskItem, "id" | "updatedAt" | "responses">) => void;
  onUpdateTask: (task: TaskItem, logText?: string) => void;
  onDeleteTask: (id: string) => void;
}

export function TaskProgressSection({
  tasks,
  divisions,
  currentUser,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
}: TaskProgressSectionProps) {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number | "ALL">(currentMonth);
  const [selectedDivision, setSelectedDivision] = useState<string>("ALL");
  const [showModal, setShowModal] = useState(false);

  // Input respon per task id
  const [responseDrafts, setResponseDrafts] = useState<Record<string, string>>({});

  // Hanya Manajer (Admin) dan Advisor yang bisa memberikan tugas ke divisi
  const canAssignTasks = currentUser.role === "Admin" || currentUser.role === "Advisor";

  // Form state tambah tugas
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDivision, setTargetDivision] = useState(
    divisions.find((d) => d !== "Advisor & Direksi") || divisions[0] || "Program & Operasional"
  );
  const [month, setMonth] = useState<number>(currentMonth);
  const [year, setYear] = useState<number>(currentYear);
  const [dueDate, setDueDate] = useState(`${currentYear}-12-30`);
  const [priority, setPriority] = useState<TaskPriority>("Sedang");

  const availableYears = useMemo(() => {
    const yrs = new Set<number>([2026, 2027, currentYear]);
    tasks.forEach((t) => yrs.add(t.year));
    return Array.from(yrs).sort((a, b) => a - b);
  }, [tasks, currentYear]);

  // Statistik Tahunan
  const yearlyStats = useMemo(() => {
    const yearTasks = tasks.filter(
      (t) => t.year === selectedYear && (selectedDivision === "ALL" || t.division === selectedDivision)
    );
    const total = yearTasks.length;
    const completed = yearTasks.filter((t) => t.status === "Selesai").length;
    const avgProgress =
      total > 0 ? Math.round(yearTasks.reduce((acc, t) => acc + t.progress, 0) / total) : 0;

    const monthlyBreakdown = MONTH_NAMES.map((name, idx) => {
      const mNum = idx + 1;
      const mTasks = yearTasks.filter((t) => t.month === mNum);
      const mAvg =
        mTasks.length > 0
          ? Math.round(mTasks.reduce((acc, t) => acc + t.progress, 0) / mTasks.length)
          : 0;
      return {
        month: mNum,
        shortName: name.slice(0, 3),
        fullName: name,
        count: mTasks.length,
        avgProgress: mAvg,
      };
    });

    return { total, completed, avgProgress, monthlyBreakdown };
  }, [tasks, selectedYear, selectedDivision]);

  // Daftar tugas terfilter
  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => t.year === selectedYear)
      .filter((t) => (selectedMonth === "ALL" ? true : t.month === selectedMonth))
      .filter((t) => (selectedDivision === "ALL" ? true : t.division === selectedDivision))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [tasks, selectedYear, selectedMonth, selectedDivision]);

  const periodStats = useMemo(() => {
    const total = filteredTasks.length;
    const done = filteredTasks.filter((t) => t.status === "Selesai").length;
    const inProgress = filteredTasks.filter((t) => t.status === "Sedang Berjalan").length;
    const delayed = filteredTasks.filter((t) => t.status === "Tertunda").length;
    const avg =
      total > 0 ? Math.round(filteredTasks.reduce((s, t) => s + t.progress, 0) / total) : 0;
    return { total, done, inProgress, delayed, avg };
  }, [filteredTasks]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !canAssignTasks) return;
    onAddTask({
      title: title.trim(),
      description: description.trim(),
      division: targetDivision,
      month,
      year,
      dueDate,
      status: "Belum Mulai",
      priority,
      progress: 0,
      createdBy: currentUser.name,
      createdByRole: currentUser.role,
    });
    setTitle("");
    setDescription("");
    setShowModal(false);
  };

  // Cek apakah user saat ini berhak merespon tugas (HANYA divisi yang ditugaskan!)
  const canRespondToTask = (task: TaskItem) => {
    return currentUser.division === task.division;
  };

  const handleStatusChange = (task: TaskItem, newStatus: TaskStatus) => {
    if (!canRespondToTask(task)) return;
    const newProgress =
      newStatus === "Selesai"
        ? 100
        : newStatus === "Belum Mulai"
        ? 0
        : task.progress === 100 || task.progress === 0
        ? 50
        : task.progress;
    onUpdateTask(
      {
        ...task,
        status: newStatus,
        progress: newProgress,
        updatedAt: new Date().toISOString(),
      },
      `mengubah status tugas "${task.title}" menjadi ${newStatus} (${newProgress}%)`
    );
  };

  const handleProgressSlider = (task: TaskItem, val: number) => {
    if (!canRespondToTask(task)) return;
    const status: TaskStatus =
      val === 100 ? "Selesai" : val === 0 ? "Belum Mulai" : "Sedang Berjalan";
    onUpdateTask({
      ...task,
      progress: val,
      status,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSendDivisionResponse = (task: TaskItem) => {
    if (!canRespondToTask(task)) return;
    const msg = (responseDrafts[task.id] || "").trim();
    if (!msg) return;

    const newResponse = {
      id: `resp-${Date.now()}`,
      responderId: currentUser.id,
      responderName: currentUser.name,
      responderDivision: currentUser.division,
      message: msg,
      progressSnapshot: task.progress,
      createdAt: new Date().toISOString(),
    };

    onUpdateTask(
      {
        ...task,
        responses: [...(task.responses || []), newResponse],
        updatedAt: new Date().toISOString(),
      },
      `mengirim respon divisi (${task.division}) pada tugas "${task.title}"`
    );

    setResponseDrafts((prev) => ({ ...prev, [task.id]: "" }));
  };

  const getDeadlineBadge = (dueDateStr: string, status: TaskStatus) => {
    if (status === "Selesai") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" /> Tuntas
        </span>
      );
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dueDateStr);
    const diffDays = Math.ceil((target.getTime() - today.getTime()) / 86400000);

    if (diffDays < 0) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 border border-red-200">
          <AlertTriangle className="h-3.5 w-3.5" /> Terlambat {Math.abs(diffDays)} hari
        </span>
      );
    }
    if (diffDays <= 5) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
          <Clock className="h-3.5 w-3.5" /> H-{diffDays} ({dueDateStr})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        <Calendar className="h-3.5 w-3.5" /> {dueDateStr}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter */}
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm border border-slate-200 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#0F2942] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#C81E1E]" />
            Penugasan Divisi & Progres (Bulanan / Tahunan)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manajer (Admin) & Advisor memberikan tugas ke satu divisi; <strong>hanya anggota divisi tersebut</strong> yang dapat merespon dan memperbarui progres.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="bg-transparent text-sm font-semibold text-slate-700 focus:outline-none"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Tahun {y}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedMonth}
            onChange={(e) =>
              setSelectedMonth(e.target.value === "ALL" ? "ALL" : Number(e.target.value))
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 focus:outline-none"
          >
            <option value="ALL">Semua Bulan (Tahunan)</option>
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i + 1}>
                Bulan {m}
              </option>
            ))}
          </select>

          <select
            value={selectedDivision}
            onChange={(e) => setSelectedDivision(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:outline-none"
          >
            <option value="ALL">Semua Divisi</option>
            {divisions.map((div) => (
              <option key={div} value={div}>
                {div}
              </option>
            ))}
          </select>

          {canAssignTasks && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1B3B5A] transition"
            >
              <Plus className="h-4 w-4" /> Beri Tugas ke Divisi
            </button>
          )}
        </div>
      </div>

      {/* Statistik & Grafik 12 Bulan */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
            <span className="text-xs font-medium text-slate-500">
              Progres {selectedMonth === "ALL" ? `Tahun ${selectedYear}` : MONTH_NAMES[selectedMonth - 1]}
            </span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-[#0F2942]">{periodStats.avg}%</span>
              <span className="text-xs font-semibold text-emerald-600">
                {periodStats.done}/{periodStats.total} Selesai
              </span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0F2942] to-[#C81E1E] transition-all"
                style={{ width: `${periodStats.avg}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
            <span className="text-xs font-medium text-slate-500">Akumulasi Tahun {selectedYear}</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-[#C81E1E]">{yearlyStats.avgProgress}%</span>
              <span className="text-xs text-slate-500">{yearlyStats.total} Total Tugas</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C81E1E] transition-all"
                style={{ width: `${yearlyStats.avgProgress}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
            <span className="text-xs font-medium text-slate-500">Sedang Berjalan</span>
            <p className="mt-1 text-2xl font-bold text-blue-600">{periodStats.inProgress}</p>
            <span className="text-[11px] text-slate-400">Tugas aktif divisi</span>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
            <span className="text-xs font-medium text-slate-500">Tertunda</span>
            <p className="mt-1 text-2xl font-bold text-amber-600">{periodStats.delayed}</p>
            <span className="text-[11px] text-slate-400">Perlu tindak lanjut</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#0F2942]">
                Grafik Progres Bulanan ({selectedYear})
              </h3>
              <p className="text-xs text-slate-400">Klik batang bulan untuk melihat tugas bulan tersebut</p>
            </div>
            {selectedMonth !== "ALL" && (
              <button
                onClick={() => setSelectedMonth("ALL")}
                className="text-xs font-semibold text-[#C81E1E] hover:underline"
              >
                Semua Bulan
              </button>
            )}
          </div>
          <div className="grid grid-cols-12 gap-1.5 items-end h-32 pt-4">
            {yearlyStats.monthlyBreakdown.map((item) => {
              const isSelected = selectedMonth === item.month;
              return (
                <button
                  key={item.month}
                  onClick={() => setSelectedMonth(item.month)}
                  className="group flex flex-col items-center h-full justify-end focus:outline-none"
                  title={`${item.fullName}: ${item.avgProgress}% (${item.count} tugas)`}
                >
                  <span className="text-[10px] font-semibold text-slate-500 mb-1">
                    {item.count > 0 ? `${item.avgProgress}%` : "-"}
                  </span>
                  <div className="w-full max-w-[26px] h-20 bg-slate-100 rounded-t-md flex items-end overflow-hidden p-0.5">
                    <div
                      className={`w-full rounded-t transition-all ${
                        isSelected
                          ? "bg-[#C81E1E]"
                          : item.avgProgress === 100
                          ? "bg-emerald-500"
                          : "bg-[#0F2942] group-hover:bg-blue-600"
                      }`}
                      style={{ height: `${Math.max(item.avgProgress, item.count > 0 ? 12 : 0)}%` }}
                    />
                  </div>
                  <span
                    className={`mt-1.5 text-[11px] font-semibold ${
                      isSelected ? "text-[#C81E1E]" : "text-slate-600"
                    }`}
                  >
                    {item.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Daftar Tugas & Panel Respon Eksklusif Divisi */}
      <div className="space-y-4">
        {filteredTasks.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-500 border border-slate-200">
            Belum ada tugas pada periode dan filter divisi ini.
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isAllowedToRespond = canRespondToTask(task);
            return (
              <div
                key={task.id}
                className={`rounded-2xl bg-white p-5 shadow-sm border transition ${
                  isAllowedToRespond
                    ? "border-[#0F2942]/30 ring-1 ring-[#0F2942]/10"
                    : "border-slate-200"
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#0F2942] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Divisi Tujuan: {task.division}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {MONTH_NAMES[task.month - 1]} {task.year}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          task.priority === "Mendesak"
                            ? "bg-red-100 text-red-700"
                            : task.priority === "Tinggi"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {task.priority}
                      </span>
                      {getDeadlineBadge(task.dueDate, task.status)}
                    </div>

                    <h4 className="text-base font-bold text-slate-900 pt-0.5">{task.title}</h4>
                    {task.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">{task.description}</p>
                    )}
                    <p className="text-[11px] text-slate-400">
                      Ditugaskan oleh <strong className="text-slate-600">{task.createdBy}</strong> (
                      {task.createdByRole})
                    </p>
                  </div>

                  {/* Kontrol Progres & Status (Aktif HANYA untuk divisi target) */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-end">
                    <div className="w-full sm:w-44">
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-500">Progres Divisi</span>
                        <span className="text-[#0F2942]">{task.progress}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        disabled={!isAllowedToRespond}
                        value={task.progress}
                        onChange={(e) => handleProgressSlider(task, Number(e.target.value))}
                        className={`w-full accent-[#0F2942] ${
                          isAllowedToRespond ? "cursor-pointer" : "opacity-50 cursor-not-allowed"
                        }`}
                      />
                    </div>

                    <select
                      disabled={!isAllowedToRespond}
                      value={task.status}
                      onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
                        !isAllowedToRespond
                          ? "border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed"
                          : task.status === "Selesai"
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : task.status === "Sedang Berjalan"
                          ? "border-blue-300 bg-blue-50 text-blue-800"
                          : task.status === "Tertunda"
                          ? "border-amber-300 bg-amber-50 text-amber-800"
                          : "border-slate-300 bg-white text-slate-700"
                      }`}
                    >
                      <option value="Belum Mulai">Belum Mulai</option>
                      <option value="Sedang Berjalan">Sedang Berjalan</option>
                      <option value="Selesai">Selesai</option>
                      <option value="Tertunda">Tertunda</option>
                    </select>

                    {canAssignTasks && (
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                        title="Hapus Penugasan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Bagian Respon Divisi */}
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <MessageCircleReply className="h-3.5 w-3.5 text-[#C81E1E]" />
                      Respon & Laporan Divisi ({task.responses?.length || 0})
                    </span>
                    {!isAllowedToRespond && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                        <Lock className="h-3 w-3" /> Terkunci — Khusus Divisi {task.division}
                      </span>
                    )}
                  </div>

                  {task.responses && task.responses.length > 0 && (
                    <div className="space-y-2 pl-3 border-l-2 border-slate-200">
                      {task.responses.map((r) => (
                        <div key={r.id} className="rounded-xl bg-slate-50 px-3 py-2 text-xs">
                          <div className="flex items-center justify-between mb-0.5">
                            <span className="font-bold text-[#0F2942]">
                              {r.responderName}{" "}
                              <span className="font-normal text-slate-500">
                                ({r.responderDivision})
                              </span>
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Progres {r.progressSnapshot}% •{" "}
                              {new Date(r.createdAt).toLocaleString("id-ID")}
                            </span>
                          </div>
                          <p className="text-slate-700">{r.message}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {isAllowedToRespond ? (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={responseDrafts[task.id] || ""}
                        onChange={(e) =>
                          setResponseDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSendDivisionResponse(task);
                          }
                        }}
                        placeholder={`Tulis respon / update progres sebagai ${currentUser.name} (${currentUser.division})...`}
                        className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs focus:border-[#0F2942] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSendDivisionResponse(task)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0F2942] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5A]"
                      >
                        <Send className="h-3.5 w-3.5" /> Respon
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <ShieldAlert className="h-3.5 w-3.5 text-slate-400" />
                      Divisi Anda ({currentUser.division}) hanya memiliki akses lihat pada tugas milik divisi {task.division}.
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Beri Tugas ke Satu Divisi (Admin / Advisor) */}
      {showModal && canAssignTasks && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-[#0F2942] mb-1">
              Berikan Tugas Baru ke Divisi
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Tugas akan diarahkan ke satu divisi dan hanya divisi tersebut yang dapat merespon.
            </p>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Divisi Tujuan Penugasan
                </label>
                <select
                  value={targetDivision}
                  onChange={(e) => setTargetDivision(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-[#0F2942]"
                >
                  {divisions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Tugas</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Pembuatan Video Promosi Batch Januari"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Instruksi / Detail Tugas
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Rincian target kerja untuk divisi tersebut..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bulan</label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
                  >
                    {MONTH_NAMES.map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tahun</label>
                  <input
                    type="number"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Prioritas</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm"
                  >
                    <option value="Rendah">Rendah</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Tinggi">Tinggi</option>
                    <option value="Mendesak">Mendesak</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tenggat Waktu (Deadline)
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B3B5A]"
                >
                  Kirim Tugas ke Divisi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
