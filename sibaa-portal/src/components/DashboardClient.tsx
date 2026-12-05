"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Search,
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  LogOut,
  FolderKanban,
  Bell,
  CalendarClock,
  Download,
  Upload,
  Sparkles,
  Shield,
  UserCheck,
  CheckCircle2,
  Circle,
  X,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Folder,
  Link2,
} from "lucide-react";
import {
  Division,
  PortalData,
  PortalLink,
  UserRole,
} from "@/types/portal";
import LoginGate from "./LoginGate";
import CategoryPieChart from "./CategoryPieChart";

const DIVISION_COLORS = [
  "#1D4ED8",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#EF4444",
  "#0F2647",
];

export default function DashboardClient() {
  const [authChecked, setAuthChecked] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [portalData, setPortalData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivision, setSelectedDivision] = useState<string>("all");
  const [onlyNewFiles, setOnlyNewFiles] = useState(false);

  // Modal Link (Tambah / Edit)
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<PortalLink | null>(null);
  const [linkForm, setLinkForm] = useState({
    title: "",
    url: "",
    divisionId: "",
    category: "Spreadsheet" as PortalLink["category"],
    description: "",
    senderName: "",
    note: "",
  });

  // Modal Manajemen Divisi (KHUSUS ADMIN)
  const [divisionModalOpen, setDivisionModalOpen] = useState(false);
  const [editingDivision, setEditingDivision] = useState<Division | null>(null);
  const [divForm, setDivForm] = useState({
    name: "",
    color: "#1D4ED8",
    description: "",
    senderName: "Admin",
    note: "",
  });

  // Modal Reminder
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [reminderForm, setReminderForm] = useState({
    title: "",
    dueDate: "",
    divisionId: "",
    priority: "Sedang" as "Tinggi" | "Sedang" | "Rendah",
    senderName: "",
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchPortalData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/portal", { cache: "no-store" });
      if (res.status === 401) {
        setRole(null);
        setPortalData(null);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        showToast("error", json.error || "Gagal memuat data portal.");
      } else {
        setPortalData(json.data);
        setRole(json.role);
      }
    } catch {
      showToast("error", "Koneksi ke server terputus.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch("/api/auth", { cache: "no-store" });
        const json = await res.json();
        if (json.authenticated && json.role) {
          setRole(json.role);
          await fetchPortalData();
        }
      } finally {
        setAuthChecked(true);
      }
    };
    checkSession();
  }, [fetchPortalData]);

  const sendPortalAction = async (
    action: string,
    payload: unknown,
    senderName?: string,
    note?: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload, senderName, note }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast("error", json.error || "Gagal menyimpan perubahan.");
        return false;
      }
      setPortalData(json.data);
      return true;
    } catch {
      showToast("error", "Gagal menghubungi server.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    setRole(null);
    setPortalData(null);
  };

  // === HANDLER LINK ===
  const openAddLinkModal = () => {
    setEditingLink(null);
    setLinkForm({
      title: "",
      url: "",
      divisionId: portalData?.divisions[0]?.id || "",
      category: "Spreadsheet",
      description: "",
      senderName: "",
      note: "",
    });
    setLinkModalOpen(true);
  };

  const openEditLinkModal = (link: PortalLink) => {
    setEditingLink(link);
    setLinkForm({
      title: link.title,
      url: link.url,
      divisionId: link.divisionId,
      category: link.category,
      description: link.description || "",
      senderName: "",
      note: "",
    });
    setLinkModalOpen(true);
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const action = editingLink ? "EDIT_LINK" : "ADD_LINK";
    const payload = editingLink
      ? { id: editingLink.id, ...linkForm }
      : { ...linkForm };

    const ok = await sendPortalAction(
      action,
      payload,
      linkForm.senderName,
      linkForm.note
    );
    if (ok) {
      setLinkModalOpen(false);
      showToast(
        "success",
        editingLink
          ? "Tautan berhasil diperbarui & tersimpan di Redis."
          : "Tautan baru berhasil ditambahkan ke database."
      );
    }
  };

  const handleDeleteLink = async (link: PortalLink) => {
    if (!confirm(`Hapus tautan "${link.title}"?`)) return;
    const ok = await sendPortalAction(
      "DELETE_LINK",
      { id: link.id },
      role === "admin" ? "Admin" : "Staf"
    );
    if (ok) showToast("success", "Tautan berhasil dihapus.");
  };

  // === HANDLER DIVISI (KHUSUS ADMIN) ===
  const openDivisionManager = (divToEdit?: Division) => {
    if (role !== "admin") return;
    if (divToEdit) {
      setEditingDivision(divToEdit);
      setDivForm({
        name: divToEdit.name,
        color: divToEdit.color,
        description: divToEdit.description || "",
        senderName: "Admin",
        note: "",
      });
    } else {
      setEditingDivision(null);
      setDivForm({
        name: "",
        color: "#1D4ED8",
        description: "",
        senderName: "Admin",
        note: "",
      });
    }
    setDivisionModalOpen(true);
  };

  const handleSaveDivision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "admin") return;

    const action = editingDivision ? "EDIT_DIVISION" : "ADD_DIVISION";
    const payload = editingDivision
      ? {
          id: editingDivision.id,
          name: divForm.name,
          color: divForm.color,
          description: divForm.description,
        }
      : {
          name: divForm.name,
          color: divForm.color,
          description: divForm.description,
        };

    const ok = await sendPortalAction(
      action,
      payload,
      divForm.senderName || "Admin",
      divForm.note
    );
    if (ok) {
      showToast(
        "success",
        editingDivision
          ? `Nama divisi berhasil diperbarui menjadi "${divForm.name}".`
          : `Divisi baru "${divForm.name}" berhasil ditambahkan.`
      );
      setEditingDivision(null);
      setDivForm({
        name: "",
        color: "#1D4ED8",
        description: "",
        senderName: "Admin",
        note: "",
      });
    }
  };

  const handleDeleteDivision = async (div: Division) => {
    if (role !== "admin") return;
    if (
      !confirm(
        `Hapus divisi "${div.name}"? Semua tautan di divisi ini akan dipindahkan otomatis ke divisi lain.`
      )
    )
      return;
    const ok = await sendPortalAction(
      "DELETE_DIVISION",
      { id: div.id },
      "Admin"
    );
    if (ok) {
      if (selectedDivision === div.id) setSelectedDivision("all");
      showToast("success", `Divisi "${div.name}" dihapus.`);
    }
  };

  // === HANDLER REMINDER ===
  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await sendPortalAction(
      "ADD_REMINDER",
      reminderForm,
      reminderForm.senderName
    );
    if (ok) {
      setReminderModalOpen(false);
      setReminderForm({
        title: "",
        dueDate: "",
        divisionId: portalData?.divisions[0]?.id || "",
        priority: "Sedang",
        senderName: "",
      });
      showToast("success", "Pengingat jadwal berhasil disimpan.");
    }
  };

  // === HANDLER BACKUP & RESTORE ===
  const handleDownloadBackup = () => {
    if (!portalData) return;
    const blob = new Blob([JSON.stringify(portalData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sibaa-portal-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || role !== "admin") return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const ok = await sendPortalAction("RESTORE_BACKUP", parsed, "Admin");
      if (ok) {
        showToast("success", "Data portal berhasil dipulihkan dari backup!");
      }
    } catch {
      showToast("error", "File JSON backup rusak atau tidak valid.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-semibold text-slate-500 animate-pulse">
          Memeriksa sesi Sibaa Portal...
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <LoginGate
        onSuccess={(loggedRole) => {
          setRole(loggedRole);
          fetchPortalData();
        }}
      />
    );
  }

  const divisions = portalData?.divisions || [];
  const links = portalData?.links || [];
  const logs = portalData?.logs || [];
  const reminders = portalData?.reminders || [];

  // Cek apakah file ditambahkan dalam 3 hari terakhir
  const isRecentlyAdded = (isoDate: string) => {
    const diff = Date.now() - new Date(isoDate).getTime();
    return diff <= 3 * 24 * 60 * 60 * 1000;
  };

  const filteredLinks = links.filter((link) => {
    const matchesDivision =
      selectedDivision === "all" || link.divisionId === selectedDivision;
    const matchesNew = !onlyNewFiles || isRecentlyAdded(link.createdAt);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      link.title.toLowerCase().includes(q) ||
      (link.description || "").toLowerCase().includes(q) ||
      link.category.toLowerCase().includes(q);
    return matchesDivision && matchesNew && matchesSearch;
  });

  const getCategoryIcon = (category: PortalLink["category"]) => {
    switch (category) {
      case "Spreadsheet":
        return <FileSpreadsheet className="w-4 h-4 text-emerald-600" />;
      case "Dokumen":
        return <FileText className="w-4 h-4 text-blue-600" />;
      case "Folder Drive":
        return <Folder className="w-4 h-4 text-amber-500" />;
      default:
        return <Link2 className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-bold text-white transition-all ${
            toast.type === "success" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Top Navbar */}
      <header className="bg-sibaa-navy text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sibaa-blue to-sibaa-sky flex items-center justify-center font-black text-sm shadow">
              SA
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-sm sm:text-base tracking-tight">
                  SIBAA WORKPORTAL
                </h1>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    role === "admin"
                      ? "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                      : "bg-sky-400/20 text-sky-200 border border-sky-400/30"
                  }`}
                >
                  {role === "admin" ? (
                    <>
                      <Shield className="w-3 h-3" /> Mode Admin
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3 h-3" /> Mode Staf
                    </>
                  )}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 hidden sm:block">
                Direktori Drive, Divisi & Jadwal Internal Sibaa Academy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchPortalData}
              title="Sinkronkan ulang dari Redis"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>

            {role === "admin" && (
              <button
                onClick={() => openDivisionManager()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-sibaa-navy font-bold text-xs transition shadow-sm"
              >
                <FolderKanban className="w-4 h-4" />
                <span className="hidden md:inline">Kelola & Edit Divisi</span>
              </button>
            )}

            <button
              onClick={openAddLinkModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sibaa-blue hover:bg-blue-600 text-white font-bold text-xs transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Link</span>
            </button>

            <button
              onClick={handleLogout}
              title="Keluar"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 font-semibold text-xs transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri (8 kolom): Filter, Divisi & Daftar Link */}
        <div className="lg:col-span-8 space-y-5">
          {/* Search & Quick Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari spreadsheet, modul, dokumen divisi..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-blue"
                />
              </div>

              <button
                onClick={() => setOnlyNewFiles(!onlyNewFiles)}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border transition ${
                  onlyNewFiles
                    ? "bg-amber-50 border-amber-400 text-amber-700"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>File Baru Ditambahkan</span>
              </button>
            </div>

            {/* Tab Divisi + Tombol Edit Inline Khusus Admin */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={() => setSelectedDivision("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  selectedDivision === "all"
                    ? "bg-sibaa-navy text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Semua Divisi ({links.length})
              </button>

              {divisions.map((div) => {
                const count = links.filter(
                  (l) => l.divisionId === div.id
                ).length;
                const active = selectedDivision === div.id;
                return (
                  <div
                    key={div.id}
                    className={`inline-flex items-center rounded-lg border text-xs font-bold transition ${
                      active
                        ? "bg-sibaa-blue text-white border-sibaa-blue shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <button
                      onClick={() => setSelectedDivision(div.id)}
                      className="px-3 py-1.5 flex items-center gap-1.5"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: active ? "#FFFFFF" : div.color,
                        }}
                      />
                      <span>{div.name}</span>
                      <span
                        className={`text-[10px] ${
                          active ? "text-blue-100" : "text-slate-400"
                        }`}
                      >
                        ({count})
                      </span>
                    </button>

                    {/* Tombol Edit Nama Divisi hanya muncul untuk ADMIN */}
                    {role === "admin" && (
                      <button
                        onClick={() => openDivisionManager(div)}
                        title={`Edit nama divisi "${div.name}" (Khusus Admin)`}
                        className={`pr-2.5 pl-1 py-1.5 border-l ${
                          active
                            ? "border-blue-400/50 text-blue-100 hover:text-white"
                            : "border-slate-200 text-slate-400 hover:text-sibaa-blue"
                        }`}
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Grid Daftar Link */}
          {loading && !portalData ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-sm text-slate-500">
              Memuat data dari Upstash Redis...
            </div>
          ) : filteredLinks.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-2">
              <p className="text-sm font-bold text-slate-700">
                Tidak ada tautan ditemukan
              </p>
              <p className="text-xs text-slate-500">
                Ubah kata kunci pencarian atau klik &ldquo;Tambah Link&rdquo; untuk
                menambahkan dokumen baru.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredLinks.map((link) => {
                const div = divisions.find((d) => d.id === link.divisionId);
                const isNew = isRecentlyAdded(link.createdAt);
                return (
                  <div
                    key={link.id}
                    className="group bg-white rounded-2xl border border-slate-200/90 hover:border-sibaa-blue/50 p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="px-2.5 py-0.5 rounded-md text-[10px] font-bold text-white"
                            style={{
                              backgroundColor: div?.color || "#1D4ED8",
                            }}
                          >
                            {div?.name || "Umum"}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            {getCategoryIcon(link.category)}
                            {link.category}
                          </span>
                          {isNew && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                              BARU
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                          <button
                            onClick={() => openEditLinkModal(link)}
                            title="Edit Link"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-sibaa-blue hover:bg-blue-50 transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteLink(link)}
                            title="Hapus Link"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block group/title"
                      >
                        <h3 className="font-bold text-sm text-slate-900 group-hover/title:text-sibaa-blue transition flex items-center gap-1.5">
                          <span>{link.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover/title:text-sibaa-blue" />
                        </h3>
                      </a>

                      {link.description && (
                        <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                          {link.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Oleh: {link.addedBy}</span>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-sibaa-blue hover:underline"
                      >
                        Buka Drive →
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Kolom Kanan (4 kolom): Pie Chart, Reminder, Notifikasi Staf, Backup */}
        <div className="lg:col-span-4 space-y-5">
          <CategoryPieChart divisions={divisions} links={links} />

          {/* Pengingat & Deadline */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-sibaa-blue" />
                <h3 className="text-sm font-bold text-slate-800">
                  Jadwal & Deadline
                </h3>
              </div>
              <button
                onClick={() => {
                  setReminderForm({
                    title: "",
                    dueDate: "",
                    divisionId: divisions[0]?.id || "",
                    priority: "Sedang",
                    senderName: "",
                  });
                  setReminderModalOpen(true);
                }}
                className="text-xs font-bold text-sibaa-blue hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {reminders.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  Belum ada jadwal atau pengingat.
                </p>
              ) : (
                reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 ${
                      rem.completed
                        ? "bg-slate-50 border-slate-100 opacity-60"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <button
                      onClick={() =>
                        sendPortalAction("TOGGLE_REMINDER", { id: rem.id })
                      }
                      className="flex items-start gap-2 text-left"
                    >
                      {rem.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p
                          className={`font-bold ${
                            rem.completed
                              ? "line-through text-slate-400"
                              : "text-slate-800"
                          }`}
                        >
                          {rem.title}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Tenggat: {rem.dueDate} •{" "}
                          <span className="font-semibold">{rem.priority}</span>
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() =>
                        sendPortalAction("DELETE_REMINDER", { id: rem.id })
                      }
                      className="text-slate-400 hover:text-red-500"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Notifikasi Pembaruan & Pesan Staf */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-slate-800">
                Aktivitas & Catatan Terbaru
              </h3>
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-extrabold text-sibaa-navy">
                      {log.senderName}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(log.timestamp).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{log.message}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Backup & Restore Data */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-800">
              Cadangkan Data Portal
            </h3>
            <p className="text-xs text-slate-500">
              Unduh salinan JSON seluruh link, divisi, dan jadwal untuk arsip
              offline.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleDownloadBackup}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download JSON</span>
              </button>

              {role === "admin" && (
                <>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 font-bold text-xs transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Restore JSON</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleRestoreFile}
                    className="hidden"
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* === MODAL TAMBAH / EDIT LINK === */}
      {linkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-sibaa-navy text-white flex items-center justify-between">
              <h2 className="font-bold text-sm">
                {editingLink ? "Edit Tautan Dokumen" : "Tambah Tautan Baru"}
              </h2>
              <button onClick={() => setLinkModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLink} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Judul Dokumen / Link *
                </label>
                <input
                  type="text"
                  required
                  value={linkForm.title}
                  onChange={(e) =>
                    setLinkForm({ ...linkForm, title: e.target.value })
                  }
                  placeholder="Contoh: Jadwal Kelas N5 Batch Desember"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  URL Google Drive / Link *
                </label>
                <input
                  type="url"
                  required
                  value={linkForm.url}
                  onChange={(e) =>
                    setLinkForm({ ...linkForm, url: e.target.value })
                  }
                  placeholder="https://docs.google.com/..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Divisi *
                  </label>
                  <select
                    value={linkForm.divisionId}
                    onChange={(e) =>
                      setLinkForm({ ...linkForm, divisionId: e.target.value })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                  >
                    {divisions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jenis File
                  </label>
                  <select
                    value={linkForm.category}
                    onChange={(e) =>
                      setLinkForm({
                        ...linkForm,
                        category: e.target.value as PortalLink["category"],
                      })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                  >
                    <option value="Spreadsheet">Spreadsheet</option>
                    <option value="Dokumen">Dokumen</option>
                    <option value="Folder Drive">Folder Drive</option>
                    <option value="Form">Form</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  value={linkForm.description}
                  onChange={(e) =>
                    setLinkForm({ ...linkForm, description: e.target.value })
                  }
                  placeholder="Keterangan isi dokumen..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Penginput *
                  </label>
                  <input
                    type="text"
                    required
                    value={linkForm.senderName}
                    onChange={(e) =>
                      setLinkForm({ ...linkForm, senderName: e.target.value })
                    }
                    placeholder="Nama Anda"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Pesan Notifikasi (Opsional)
                  </label>
                  <input
                    type="text"
                    value={linkForm.note}
                    onChange={(e) =>
                      setLinkForm({ ...linkForm, note: e.target.value })
                    }
                    placeholder="Contoh: Update sheet terbaru"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-sibaa-blue text-white font-bold hover:bg-blue-700 disabled:bg-slate-300"
                >
                  {saving ? "Menyimpan..." : "Simpan ke Redis"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* === MODAL MANAJEMEN & EDIT NAMA DIVISI (KHUSUS ADMIN) === */}
      {divisionModalOpen && role === "admin" && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 bg-sibaa-navy text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-400" />
                <h2 className="font-bold text-sm">
                  Kelola & Edit Nama Divisi (Khusus Admin)
                </h2>
              </div>
              <button onClick={() => setDivisionModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-xs">
              {/* Daftar Divisi yang Ada */}
              <div className="space-y-2">
                <p className="font-bold text-slate-700">
                  Daftar Divisi Saat Ini (Klik ikon pensil untuk mengubah nama):
                </p>
                <div className="space-y-2">
                  {divisions.map((div) => (
                    <div
                      key={div.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        editingDivision?.id === div.id
                          ? "border-sibaa-blue bg-blue-50/60"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: div.color }}
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">
                            {div.name}
                          </p>
                          {div.description && (
                            <p className="text-[11px] text-slate-500 truncate">
                              {div.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openDivisionManager(div)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-sibaa-blue text-slate-700 hover:text-sibaa-blue font-bold transition"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit Nama</span>
                        </button>
                        {divisions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteDivision(div)}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:border-red-300 text-slate-400 hover:text-red-600 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Form Tambah / Edit Nama Divisi */}
              <form
                onSubmit={handleSaveDivision}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sibaa-navy">
                    {editingDivision
                      ? `Edit Nama Divisi: "${editingDivision.name}"`
                      : "Tambah Divisi Baru"}
                  </h3>
                  {editingDivision && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDivision(null);
                        setDivForm({
                          name: "",
                          color: "#1D4ED8",
                          description: "",
                          senderName: "Admin",
                          note: "",
                        });
                      }}
                      className="text-[11px] font-bold text-sibaa-blue hover:underline"
                    >
                      + Mode Tambah Baru
                    </button>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Divisi *
                  </label>
                  <input
                    type="text"
                    required
                    value={divForm.name}
                    onChange={(e) =>
                      setDivForm({ ...divForm, name: e.target.value })
                    }
                    placeholder="Contoh: Akademik & JLPT"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Keterangan Tugas Divisi (Opsional)
                  </label>
                  <input
                    type="text"
                    value={divForm.description}
                    onChange={(e) =>
                      setDivForm({ ...divForm, description: e.target.value })
                    }
                    placeholder="Deskripsi singkat tanggung jawab divisi"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-sibaa-blue focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Warna Label Divisi
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {DIVISION_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setDivForm({ ...divForm, color: hex })}
                        className={`w-7 h-7 rounded-full border-2 transition ${
                          divForm.color === hex
                            ? "border-slate-900 scale-110"
                            : "border-transparent"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDivisionModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-sibaa-blue text-white font-bold hover:bg-blue-700 disabled:bg-slate-300"
                  >
                    {saving
                      ? "Menyimpan..."
                      : editingDivision
                      ? "Simpan Perubahan Nama Divisi"
                      : "Tambah Divisi"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL TAMBAH PENGINGAT === */}
      {reminderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-sibaa-navy text-white flex items-center justify-between">
              <h2 className="font-bold text-sm">Tambah Pengingat / Deadline</h2>
              <button onClick={() => setReminderModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddReminder} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Agenda / Deadline *
                </label>
                <input
                  type="text"
                  required
                  value={reminderForm.title}
                  onChange={(e) =>
                    setReminderForm({ ...reminderForm, title: e.target.value })
                  }
                  placeholder="Contoh: Batas akhir pendaftaran kelas N5"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Tenggat *
                  </label>
                  <input
                    type="date"
                    required
                    value={reminderForm.dueDate}
                    onChange={(e) =>
                      setReminderForm({
                        ...reminderForm,
                        dueDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Prioritas
                  </label>
                  <select
                    value={reminderForm.priority}
                    onChange={(e) =>
                      setReminderForm({
                        ...reminderForm,
                        priority: e.target.value as "Tinggi" | "Sedang" | "Rendah",
                      })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Rendah">Rendah</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Pembuat *
                </label>
                <input
                  type="text"
                  required
                  value={reminderForm.senderName}
                  onChange={(e) =>
                    setReminderForm({
                      ...reminderForm,
                      senderName: e.target.value,
                    })
                  }
                  placeholder="Nama Anda"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReminderModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-sibaa-blue text-white font-bold"
                >
                  {saving ? "Menyimpan..." : "Simpan Jadwal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
