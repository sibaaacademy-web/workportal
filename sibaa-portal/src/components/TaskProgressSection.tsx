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
  Users,
} from "lucide-react";
import { MONTH_NAMES } from "@/lib/defaultData";
import { PortalUser, TaskItem, TaskPriority, TaskStatus } from "@/types/portal";

interface TaskProgressSectionProps {
  tasks: TaskItem[];
  users: PortalUser[];
  divisions: string[];
  currentUser: PortalUser;
  onAddTask: (task: Omit<TaskItem, "id" | "updatedAt">) => void;
  onUpdateTask: (task: TaskItem) => void;
  onDeleteTask: (id: string) => void;
}

export function TaskProgressSection({
  tasks,
  users,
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

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [division, setDivision] = useState(divisions[0] || "Manajemen & Operasional");
  const [assigneeId, setAssigneeId] = useState(users[0]?.id || "");
  const [month, setMonth] = useState<number>(currentMonth);
  const [year, setYear] = useState<number>(currentYear);
  const [dueDate, setDueDate] = useState(`${currentYear}-12-30`);
  const [priority, setPriority] = useState<TaskPriority>("Sedang");

  const availableYears = useMemo(() => {
    const yrs = new Set<number>([2026, 2027, currentYear]);
    tasks.forEach((t) => yrs.add(t.year));
    return Array.from(yrs).sort((a, b) => a - b);
  }, [tasks, currentYear]);

  // Statistik Tahunan (untuk tahun terpilih)
  const yearlyStats = useMemo(() => {
    const yearTasks = tasks.filter(
      (t) => t.year === selectedYear && (selectedDivision === "ALL" || t.division === selectedDivision)
    );
    const total = yearTasks.length;
    const completed = yearTasks.filter((t) => t.status === "Selesai").length;
    const avgProgress =
      total > 0 ? Math.round(yearTasks.reduce((acc, t) => acc + t.progress, 0) / total) : 0;

    // Breakdown per bulan (1..12)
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

  // Filter tugas sesuai pilihan Tahun + Bulan + Divisi
  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => t.year === selectedYear)
      .filter((t) => (selectedMonth === "ALL" ? true : t.month === selectedMonth))
      .filter((t) => (selectedDivision === "ALL" ? true : t.division === selectedDivision))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [tasks, selectedYear, selectedMonth, selectedDivision]);

  // Statistik periode terpilih (Bulanan atau Tahunan)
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
    if (!title.trim()) return;
    const assignee = users.find((u) => u.id === assigneeId) || users[0];
    onAddTask({
      title: title.trim(),
      description: description.trim(),
      division,
      assigneeId: assignee.id,
      assigneeName: assignee.name,
      month,
      year,
      dueDate,
      status: "Belum Mulai",
      priority,
      progress: 0,
      createdBy: currentUser.name,
    });
    setTitle("");
    setDescription("");
    setShowModal(false);
  };

  const handleStatusChange = (task: TaskItem, newStatus: TaskStatus) => {
    const newProgress =
      newStatus === "Selesai"
        ? 100
        : newStatus === "Belum Mulai"
        ? 0
        : task.progress === 100 || task.progress === 0
        ? 50
        : task.progress;
    onUpdateTask({
      ...task,
      status: newStatus,
      progress: newProgress,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleProgressSlider = (task: TaskItem, val: number) => {
    const status: TaskStatus =
      val === 100 ? "Selesai" : val === 0 ? "Belum Mulai" : "Sedang Berjalan";
    onUpdateTask({
      ...task,
      progress: val,
      status,
      updatedAt: new Date().toISOString(),
    });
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
      {/* Header & Filter Periode */}
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm border border-slate-200 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#0F2942] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#C81E1E]" />
            Task & Progress Bulanan / Tahunan
          </h2>
          <p className="text-sm text-slate-500">
            Pantau capaian kerja lintas divisi per bulan maupun akumulasi tahunan.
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
            <option value="ALL">Semua Bulan (Rekap Tahunan)</option>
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

          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1B3B5A] transition"
          >
            <Plus className="h-4 w-4" /> Tambah Tugas
          </button>
        </div>
      </div>

      {/* Ringkasan Statistik Periode & Grafik Tahunan */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 4 Kartu Metrik */}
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
            <span className="text-[11px] text-slate-400">Tugas aktif dikerjakan</span>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
            <span className="text-xs font-medium text-slate-500">Tertunda / Perlu Atensi</span>
            <p className="mt-1 text-2xl font-bold text-amber-600">{periodStats.delayed}</p>
            <span className="text-[11px] text-slate-400">Butuh tindak lanjut</span>
          </div>
        </div>

        {/* Grafik Batang Progres 12 Bulan */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#0F2942]">
                Grafik Progres Bulanan ({selectedYear})
              </h3>
              <p className="text-xs text-slate-400">Klik batang bulan untuk memfilter daftar tugas</p>
            </div>
            {selectedMonth !== "ALL" && (
              <button
                onClick={() => setSelectedMonth("ALL")}
                className="text-xs font-semibold text-[#C81E1E] hover:underline"
              >
                Tampilkan Semua Bulan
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
                  <span className="text-[10px] font-semibold text-slate-500 mb-1 opacity-80 group-hover:opacity-100">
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

      {/* Daftar Tugas */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5 flex items-center justify-between bg-slate-50/70">
          <span className="text-sm font-bold text-[#0F2942]">
            Daftar Tugas ({filteredTasks.length})
          </span>
          <span className="text-xs text-slate-500">
            Periode:{" "}
            {selectedMonth === "ALL"
              ? `Tahun ${selectedYear}`
              : `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`}
          </span>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada tugas pada periode dan filter ini. Klik <strong>Tambah Tugas</strong> untuk membuat agenda baru.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="p-4 sm:p-5 hover:bg-slate-50/80 transition flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#0F2942]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0F2942]">
                      {task.division}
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
                      Prioritas: {task.priority}
                    </span>
                    {getDeadlineBadge(task.dueDate, task.status)}
                  </div>

                  <h4 className="text-base font-bold text-slate-900">{task.title}</h4>
                  {task.description && (
                    <p className="text-xs text-slate-600 leading-relaxed">{task.description}</p>
                  )}

                  <div className="flex items-center gap-3 pt-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Users className="h-3.5 w-3.5 text-[#0F2942]" /> PIC: {task.assigneeName}
                    </span>
                    <span>•</span>
                    <span>Dibuat oleh {task.createdBy}</span>
                  </div>
                </div>

                {/* Kontrol Progres & Status */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 lg:min-w-[330px] justify-end">
                  <div className="w-full sm:w-40">
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-500">Progres</span>
                      <span className="text-[#0F2942]">{task.progress}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={task.progress}
                      onChange={(e) => handleProgressSlider(task, Number(e.target.value))}
                      className="w-full accent-[#0F2942] cursor-pointer"
                    />
                  </div>

                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(task, e.target.value as TaskStatus)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
                      task.status === "Selesai"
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

                  {(currentUser.role === "Admin" ||
                    currentUser.role === "Advisor" ||
                    task.assigneeId === currentUser.id) && (
                    <button
                      onClick={() => onDeleteTask(task.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                      title="Hapus Tugas"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Tambah Tugas */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-[#0F2942] mb-4">Tambah Task / Target Kerja Baru</h3>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Tugas</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Penyusunan Modul Kaiwa N4"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi / Catatan</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detail output yang diharapkan..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0F2942] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Divisi</label>
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {divisions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Penanggung Jawab (PIC)</label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Periode Bulan</label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tenggat Waktu (Deadline)</label>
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
                  Simpan Tugas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
