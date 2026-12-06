"use client";

import React, { useState, useRef } from "react";
import {
  ShieldCheck,
  X,
  FolderKanban,
  CalendarClock,
  DatabaseBackup,
  Plus,
  Trash2,
  Pencil,
  Check,
  Download,
  Upload,
  CheckCircle2,
} from "lucide-react";

const COLOR_PRESETS = [
  "#73A270",
  "#FF6337",
  "#3B82F6",
  "#F59E0B",
  "#7BB092",
  "#8B5CF6",
  "#EC4899",
  "#0EA5E9",
];

export default function AdminPanelModal({
  isOpen,
  onClose,
  initialTab = "divisions",
  divisions,
  onAddDivision,
  onEditDivision,
  onDeleteDivision,
  deadlines,
  onAddDeadline,
  onDeleteDeadline,
  onExportBackup,
  onImportRestore,
  storageMode,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  // State Tambah Divisi
  const [newDivName, setNewDivName] = useState("");
  const [newDivColor, setNewDivColor] = useState(COLOR_PRESETS[5]);

  // State Edit Nama & Warna Divisi (Khusus Admin)
  const [editingDivId, setEditingDivId] = useState(null);
  const [editDivName, setEditDivName] = useState("");
  const [editDivColor, setEditDivColor] = useState("#73A270");

  // State Tambah Deadline
  const [dlTitle, setDlTitle] = useState("");
  const [dlDate, setDlDate] = useState("");
  const [dlCategory, setDlCategory] = useState(
    divisions[0]?.name || "Akademik & Kurikulum"
  );
  const [dlPriority, setDlPriority] = useState("important");
  const [dlNote, setDlNote] = useState("");

  const fileInputRef = useRef(null);

  React.useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
    if (!isOpen) {
      setEditingDivId(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handleCreateDiv = async (e) => {
    e.preventDefault();
    if (!newDivName.trim()) return;
    await onAddDivision(newDivName.trim(), newDivColor);
    setNewDivName("");
  };

  const startEditDivision = (div) => {
    setEditingDivId(div.id);
    setEditDivName(div.name);
    setEditDivColor(div.color || "#73A270");
  };

  const saveEditDivision = async (divId) => {
    if (!editDivName.trim()) return;
    await onEditDivision(divId, editDivName.trim(), editDivColor);
    setEditingDivId(null);
  };

  const handleCreateDeadline = async (e) => {
    e.preventDefault();
    if (!dlTitle.trim() || !dlDate) return;
    await onAddDeadline({
      title: dlTitle.trim(),
      dueDate: dlDate,
      category: dlCategory,
      priority: dlPriority,
      note: dlNote.trim(),
    });
    setDlTitle("");
    setDlDate("");
    setDlNote("");
  };

  const handleFileRestore = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        await onImportRestore(parsed);
      } catch {
        alert("Format file backup JSON tidak valid.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-sibaa-slate text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-400/20 text-amber-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold">
                  Panel Kontrol Admin Sibaa
                </h2>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-400 text-sibaa-slate">
                  ADMIN MODE
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Kelola & edit nama divisi, jadwal deadline, dan backup/restore database
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("divisions")}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition whitespace-nowrap ${
              activeTab === "divisions"
                ? "bg-white text-sibaa-green border-sibaa-green"
                : "text-slate-500 border-transparent hover:text-slate-700"
            }`}
          >
            <FolderKanban className="w-4 h-4" />
            <span>Kelola & Edit Divisi ({divisions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("deadlines")}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition whitespace-nowrap ${
              activeTab === "deadlines"
                ? "bg-white text-sibaa-orange border-sibaa-orange"
                : "text-slate-500 border-transparent hover:text-slate-700"
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            <span>Jadwal & Deadline ({deadlines.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("backup")}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition whitespace-nowrap ${
              activeTab === "backup"
                ? "bg-white text-sibaa-slate border-sibaa-slate"
                : "text-slate-500 border-transparent hover:text-slate-700"
            }`}
          >
            <DatabaseBackup className="w-4 h-4" />
            <span>Backup & Restore</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: MANAJEMEN & EDIT NAMA DIVISI (KHUSUS ADMIN) */}
          {activeTab === "divisions" && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateDiv}
                className="p-4 rounded-2xl bg-sibaa-bg border border-sibaa-mint/40 space-y-3"
              >
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-sibaa-greenDark">
                  Tambah Divisi / Kategori Baru
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-7">
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Divisi Penempatan Jepang / SO"
                      value={newDivName}
                      onChange={(e) => setNewDivName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    />
                  </div>
                  <div className="sm:col-span-5 flex items-center gap-1.5 flex-wrap">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewDivColor(c)}
                        className={`w-6 h-6 rounded-full transition transform ${
                          newDivColor === c
                            ? "scale-110 ring-2 ring-offset-2 ring-sibaa-slate"
                            : "opacity-75 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Divisi</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Daftar Divisi Aktif (Klik Edit untuk Mengubah Nama)
                  </span>
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {divisions.map((div) => {
                    const isEditing = editingDivId === div.id;
                    return (
                      <div
                        key={div.id}
                        className={`px-4 py-3 transition ${
                          isEditing ? "bg-sibaa-green/5" : "bg-white"
                        }`}
                      >
                        {isEditing ? (
                          <div className="space-y-3">
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                autoFocus
                                value={editDivName}
                                onChange={(e) => setEditDivName(e.target.value)}
                                className="flex-1 px-3 py-2 rounded-xl border border-sibaa-green bg-white text-sm font-semibold text-sibaa-slate focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => saveEditDivision(div.id)}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Simpan</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingDivId(null)}
                                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold"
                                >
                                  Batal
                                </button>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-semibold text-slate-500 mr-1">
                                Warna:
                              </span>
                              {COLOR_PRESETS.map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => setEditDivColor(c)}
                                  className={`w-5 h-5 rounded-full transition ${
                                    editDivColor === c
                                      ? "scale-110 ring-2 ring-offset-1 ring-sibaa-slate"
                                      : "opacity-75 hover:opacity-100"
                                  }`}
                                  style={{ backgroundColor: c }}
                                />
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0"
                                style={{ backgroundColor: div.color }}
                              />
                              <span className="text-sm font-bold text-sibaa-slate truncate">
                                {div.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditDivision(div)}
                                title="Edit Nama & Warna Divisi"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-sibaa-green hover:bg-sibaa-green/10 transition"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              {divisions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDeleteDivision(div.id, div.name)
                                  }
                                  title="Hapus Divisi"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PENGINGAT DEADLINE & JADWAL PENTING */}
          {activeTab === "deadlines" && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateDeadline}
                className="p-4 rounded-2xl bg-sibaa-orange/[0.04] border border-sibaa-orange/30 space-y-3"
              >
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-sibaa-orange">
                  Tambah Pengingat Deadline / Jadwal Penting
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Judul Agenda / Deadline *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Pendaftaran Ujian JLPT Juli"
                      value={dlTitle}
                      onChange={(e) => setDlTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-orange"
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
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-orange"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Divisi Terkait
                    </label>
                    <select
                      value={dlCategory}
                      onChange={(e) => setDlCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                    >
                      {divisions.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Prioritas
                    </label>
                    <select
                      value={dlPriority}
                      onChange={(e) => setDlPriority(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                    >
                      <option value="urgent">Urgent (Mendesak)</option>
                      <option value="important">Penting</option>
                      <option value="normal">Rutin / Terjadwal</option>
                    </select>
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    placeholder="Catatan singkat (opsional)..."
                    value={dlNote}
                    onChange={(e) => setDlNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Simpan Jadwal</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Daftar Jadwal Aktif ({deadlines.length})
                </span>
                {deadlines.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada jadwal.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {deadlines.map((dl) => (
                      <div
                        key={dl.id}
                        className="px-4 py-3 bg-white flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-sm font-bold text-sibaa-slate">
                            {dl.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            Target: {dl.dueDate} • {dl.category}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteDeadline(dl.id, dl.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: BACKUP & RESTORE DATA */}
          {activeTab === "backup" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase text-slate-500 block">
                    Status Penyimpanan Server
                  </span>
                  <span className="text-sm font-extrabold text-sibaa-slate flex items-center gap-1.5 mt-0.5">
                    <CheckCircle2 className="w-4 h-4 text-sibaa-green" />
                    {storageMode === "cloud"
                      ? "Terhubung ke Upstash Redis Cloud (Permanen)"
                      : "Penyimpanan Lokal / Sementara"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-sibaa-slate mb-1">
                      Export Backup (.JSON)
                    </h4>
                    <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                      Unduh seluruh data link dokumen, pesan tim, divisi, dan jadwal deadline ke komputer Anda sebagai cadangan aman.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh File Backup</span>
                  </button>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-sibaa-slate mb-1">
                      Restore Data (.JSON)
                    </h4>
                    <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                      Pulihkan seluruh data portal dari file backup `.json` sebelumnya dan sinkronkan langsung ke database cloud.
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileRestore}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-white text-xs font-bold transition"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Pilih File & Pulihkan</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
