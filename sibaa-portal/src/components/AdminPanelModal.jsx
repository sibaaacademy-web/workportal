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
  Users,
  Eye,
  EyeOff,
  KeyRound,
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
  initialTab = "users",
  currentUser,
  users = [],
  presence = {},
  onAddUser,
  onEditUser,
  onDeleteUser,
  divisions = [],
  onAddDivision,
  onEditDivision,
  onDeleteDivision,
  deadlines = [],
  onAddDeadline,
  onDeleteDeadline,
  onExportBackup,
  onImportRestore,
  storageMode,
}) {
  const isAdmin = currentUser?.role === "admin";
  const canManageDeadlines =
    currentUser?.role === "admin" || currentUser?.role === "advisor";

  const [activeTab, setActiveTab] = useState(initialTab);

  // State User Management
  const [newUserName, setNewUserName] = useState("");
  const [newUserTitle, setNewUserTitle] = useState("");
  const [newUserRole, setNewUserRole] = useState("staff");
  const [newUserDivision, setNewUserDivision] = useState(
    divisions[0]?.name || "Akademik & Kurikulum"
  );
  const [newUserPin, setNewUserPin] = useState("");
  const [visiblePins, setVisiblePins] = useState({});

  const [editingUserId, setEditingUserId] = useState(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserTitle, setEditUserTitle] = useState("");
  const [editUserRole, setEditUserRole] = useState("staff");
  const [editUserDivision, setEditUserDivision] = useState("");
  const [editUserPin, setEditUserPin] = useState("");

  // State Tambah Divisi
  const [newDivName, setNewDivName] = useState("");
  const [newDivColor, setNewDivColor] = useState(COLOR_PRESETS[5]);

  // State Edit Nama & Warna Divisi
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
      if (!isAdmin && canManageDeadlines) {
        setActiveTab("deadlines");
      } else {
        setActiveTab(initialTab);
      }
    }
    if (!isOpen) {
      setEditingDivId(null);
      setEditingUserId(null);
    }
  }, [isOpen, initialTab, isAdmin, canManageDeadlines]);

  if (!isOpen) return null;

  const isUserOnline = (userId) => {
    const ts = presence?.[userId];
    if (!ts) return false;
    return Date.now() - new Date(ts).getTime() <= 2 * 60 * 1000;
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserPin.trim()) return;
    const assignedDiv =
      newUserRole === "admin" || newUserRole === "advisor"
        ? "Semua Divisi"
        : newUserDivision || divisions[0]?.name || "Akademik & Kurikulum";

    await onAddUser({
      name: newUserName.trim(),
      title:
        newUserTitle.trim() ||
        (newUserRole === "admin"
          ? "Manajer Operasional"
          : newUserRole === "advisor"
          ? "Advisor"
          : `Staff ${assignedDiv}`),
      role: newUserRole,
      division: assignedDiv,
      pin: newUserPin.trim(),
    });
    setNewUserName("");
    setNewUserTitle("");
    setNewUserRole("staff");
    setNewUserPin("");
  };

  const startEditUser = (u) => {
    setEditingUserId(u.id);
    setEditUserName(u.name);
    setEditUserTitle(u.title || "");
    setEditUserRole(u.role);
    setEditUserDivision(u.division || divisions[0]?.name || "");
    setEditUserPin(u.pin || "");
  };

  const saveEditUser = async (userId) => {
    if (!editUserName.trim() || !editUserPin.trim()) return;
    const assignedDiv =
      editUserRole === "admin" || editUserRole === "advisor"
        ? "Semua Divisi"
        : editUserDivision || divisions[0]?.name || "Akademik & Kurikulum";
    await onEditUser(userId, {
      name: editUserName.trim(),
      title: editUserTitle.trim(),
      role: editUserRole,
      division: assignedDiv,
      pin: editUserPin.trim(),
    });
    setEditingUserId(null);
  };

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

  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        onImportRestore(parsed);
      } catch {
        alert("Format file backup JSON tidak valid.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const tabs = isAdmin
    ? [
        { id: "users", label: "User & PIN", icon: Users },
        { id: "divisions", label: "Kelola Divisi", icon: FolderKanban },
        { id: "deadlines", label: "Jadwal & Deadline", icon: CalendarClock },
        { id: "backup", label: "Backup & Cloud", icon: DatabaseBackup },
      ]
    : [{ id: "deadlines", label: "Jadwal & Deadline", icon: CalendarClock }];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-sibaa-slate text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sibaa-orange/20 text-sibaa-orange">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                {isAdmin
                  ? "Panel Kontrol Manajer (Admin)"
                  : "Kelola Jadwal & Timeline (Advisor)"}
              </h2>
              <p className="text-[11px] text-slate-300">
                {isAdmin
                  ? "Kelola User & PIN, Divisi Kerja, Jadwal Deadline, dan Backup Data"
                  : "Tambahkan target deadline pekerjaan untuk seluruh divisi"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50/70 px-4 pt-2 gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition whitespace-nowrap ${
                  active
                    ? "bg-white text-sibaa-green border-sibaa-green shadow-2xs"
                    : "text-slate-500 border-transparent hover:text-slate-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* TAB 1: MANAJEMEN USER & PIN (KHUSUS ADMIN) */}
          {activeTab === "users" && isAdmin && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateUser}
                className="bg-sibaa-bg p-4 rounded-2xl border border-sibaa-mint/40 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-sibaa-greenDark">
                    Tambah User Baru & Buat PIN
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Total {users.length} user terdaftar
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Nama User (contoh: Rina)"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  />
                  <input
                    type="text"
                    placeholder="Jabatan (contoh: Sensei / Staff Admin)"
                    value={newUserTitle}
                    onChange={(e) => setNewUserTitle(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  >
                    <option value="staff">Staff Divisi</option>
                    <option value="advisor">Advisor (Semua Divisi)</option>
                    <option value="admin">Manajer / Admin</option>
                  </select>

                  {newUserRole === "staff" ? (
                    <select
                      value={newUserDivision}
                      onChange={(e) => setNewUserDivision(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    >
                      {divisions.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-600 flex items-center">
                      Semua Divisi
                    </div>
                  )}

                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      placeholder="Buat PIN (4-6 digit)"
                      value={newUserPin}
                      onChange={(e) => setNewUserPin(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold tracking-wider focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs sm:text-sm font-bold transition shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Simpan User & PIN Baru</span>
                </button>
              </form>

              {/* Daftar User */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Daftar User Aktif ({users.length})
                </h3>
                {users.map((u) => {
                  const isEditing = editingUserId === u.id;
                  const online = isUserOnline(u.id) || u.id === currentUser?.id;
                  const pinShown = Boolean(visiblePins[u.id]);

                  return (
                    <div
                      key={u.id}
                      className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-sibaa-green/50 transition"
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={editUserName}
                              onChange={(e) => setEditUserName(e.target.value)}
                              placeholder="Nama User"
                              className="px-3 py-2 rounded-xl border border-sibaa-green text-sm font-bold"
                            />
                            <input
                              type="text"
                              value={editUserTitle}
                              onChange={(e) => setEditUserTitle(e.target.value)}
                              placeholder="Jabatan"
                              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select
                              value={editUserRole}
                              onChange={(e) => setEditUserRole(e.target.value)}
                              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                            >
                              <option value="staff">Staff Divisi</option>
                              <option value="advisor">Advisor</option>
                              <option value="admin">Admin / Manajer</option>
                            </select>

                            {editUserRole === "staff" ? (
                              <select
                                value={editUserDivision}
                                onChange={(e) =>
                                  setEditUserDivision(e.target.value)
                                }
                                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                              >
                                {divisions.map((d) => (
                                  <option key={d.id} value={d.name}>
                                    {d.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <div className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-600 flex items-center">
                                Semua Divisi
                              </div>
                            )}

                            <input
                              type="text"
                              value={editUserPin}
                              onChange={(e) => setEditUserPin(e.target.value)}
                              placeholder="PIN Login"
                              className="px-3 py-2 rounded-xl border border-sibaa-orange text-sm font-extrabold tracking-wider"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingUserId(null)}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-600"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEditUser(u.id)}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-sibaa-green text-white text-xs font-bold"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Simpan</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative shrink-0">
                              <div className="w-10 h-10 rounded-xl bg-sibaa-slate text-white flex items-center justify-center font-extrabold text-xs">
                                {u.name.slice(0, 2).toUpperCase()}
                              </div>
                              <span
                                title={online ? "Online" : "Offline"}
                                className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${
                                  online ? "bg-emerald-500" : "bg-slate-300"
                                }`}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-sm font-extrabold text-sibaa-slate">
                                  {u.name}
                                </span>
                                <span
                                  className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                                    u.role === "admin"
                                      ? "bg-sibaa-slate text-amber-300"
                                      : u.role === "advisor"
                                      ? "bg-purple-100 text-purple-700"
                                      : "bg-sibaa-green/15 text-sibaa-greenDark"
                                  }`}
                                >
                                  {u.role}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 truncate">
                                {u.title} •{" "}
                                <span className="font-semibold text-slate-700">
                                  {u.division}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-mono font-bold text-slate-700">
                              <span>PIN: {pinShown ? u.pin : "••••"}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setVisiblePins((p) => ({
                                    ...p,
                                    [u.id]: !p[u.id],
                                  }))
                                }
                                className="text-slate-400 hover:text-slate-700"
                              >
                                {pinShown ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => startEditUser(u)}
                              title="Edit User / PIN"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-sibaa-green hover:bg-sibaa-green/10 transition"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>

                            {u.id !== currentUser?.id && (
                              <button
                                type="button"
                                onClick={() => onDeleteUser(u.id, u.name)}
                                title="Hapus User"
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
          )}

          {/* TAB 2: KELOLA DIVISI */}
          {activeTab === "divisions" && isAdmin && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateDiv}
                className="bg-sibaa-bg p-4 rounded-2xl border border-sibaa-mint/40 space-y-3"
              >
                <label className="block text-xs font-extrabold uppercase tracking-wider text-sibaa-greenDark">
                  Tambah Divisi / Kategori Baru
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Tim Penyaluran Jepang"
                    value={newDivName}
                    onChange={(e) => setNewDivName(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs sm:text-sm font-bold transition shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Divisi</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs text-slate-500 font-medium">
                    Warna Grafik:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewDivColor(c)}
                        className={`w-6 h-6 rounded-full transition transform ${
                          newDivColor === c
                            ? "scale-110 ring-2 ring-offset-2 ring-sibaa-slate"
                            : "opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </form>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    Daftar Divisi Aktif ({divisions.length})
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Klik ikon pensil untuk mengubah nama divisi
                  </span>
                </div>

                <div className="space-y-2">
                  {divisions.map((div) => {
                    const isEditing = editingDivId === div.id;

                    return (
                      <div
                        key={div.id}
                        className="p-3 rounded-xl bg-white border border-slate-200 hover:border-sibaa-green/50 transition"
                      >
                        {isEditing ? (
                          <div className="space-y-3">
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                              <input
                                type="text"
                                value={editDivName}
                                onChange={(e) => setEditDivName(e.target.value)}
                                className="flex-1 px-3 py-2 rounded-xl border border-sibaa-green text-sm font-semibold text-sibaa-slate focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                                autoFocus
                              />
                              <div className="flex items-center gap-1.5 justify-end">
                                <button
                                  type="button"
                                  onClick={() => saveEditDivision(div.id)}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold transition"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Simpan</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingDivId(null)}
                                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold transition"
                                >
                                  Batal
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-slate-500 font-medium">
                                Warna Label:
                              </span>
                              <div className="flex items-center gap-1.5 flex-wrap">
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
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0"
                                style={{ backgroundColor: div.color || "#73A270" }}
                              />
                              <span className="text-sm font-semibold text-sibaa-slate truncate">
                                {div.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEditDivision(div)}
                                title="Edit Nama & Warna Divisi"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-sibaa-green hover:bg-sibaa-green/10 transition"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteDivision(div.id, div.name)}
                                title="Hapus Divisi"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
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

          {/* TAB 3: JADWAL & DEADLINE TIMELINE (ADMIN & ADVISOR) */}
          {activeTab === "deadlines" && canManageDeadlines && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateDeadline}
                className="bg-sibaa-bg p-4 rounded-2xl border border-sibaa-mint/40 space-y-3"
              >
                <label className="block text-xs font-extrabold uppercase tracking-wider text-sibaa-greenDark">
                  Tambah Pengingat Jadwal / Timeline Deadline
                </label>

                <input
                  type="text"
                  required
                  placeholder="Nama agenda (contoh: Batas Input Nilai Ujian N5)"
                  value={dlTitle}
                  onChange={(e) => setDlTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Tanggal Target *
                    </label>
                    <input
                      type="date"
                      required
                      value={dlDate}
                      onChange={(e) => setDlDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Divisi Terkait
                    </label>
                    <select
                      value={dlCategory}
                      onChange={(e) => setDlCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    >
                      {divisions.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Prioritas
                    </label>
                    <select
                      value={dlPriority}
                      onChange={(e) => setDlPriority(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    >
                      <option value="urgent">Urgent (Mendesak)</option>
                      <option value="important">Penting</option>
                      <option value="normal">Normal</option>
                    </select>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Catatan singkat (opsional)..."
                  value={dlNote}
                  onChange={(e) => setDlNote(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs sm:text-sm font-bold transition shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Simpan Jadwal Deadline</span>
                </button>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Daftar Jadwal Aktif ({deadlines.length})
                </h3>
                {deadlines.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Belum ada jadwal deadline tersimpan.
                  </p>
                ) : (
                  deadlines.map((dl) => (
                    <div
                      key={dl.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-slate-200"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-sibaa-slate truncate">
                          {dl.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Target: <strong>{dl.dueDate}</strong> • {dl.category}
                        </p>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDeleteDeadline(dl.id, dl.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: BACKUP & RESTORE */}
          {activeTab === "backup" && isAdmin && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-sibaa-bg border border-sibaa-mint/40 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-sibaa-greenDark block">
                    Status Sinkronisasi Database
                  </span>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {storageMode === "cloud"
                      ? "Terhubung ke Upstash Redis Cloud — seluruh data tersinkronisasi antar perangkat."
                      : "Mode Penyimpanan Lokal — tambahkan KV_REST_API_URL & TOKEN di Vercel untuk Cloud."}
                  </p>
                </div>
                <CheckCircle2 className="w-6 h-6 text-sibaa-green shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="text-sm font-bold text-sibaa-slate">
                    Unduh File Backup (JSON)
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Simpan cadangan lengkap seluruh user, tautan dokumen, divisi, task bulanan, jadwal, slip gaji, dan data HRIS ke komputer Anda.
                  </p>
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Backup (.json)</span>
                  </button>
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="text-sm font-bold text-sibaa-slate">
                    Pulihkan dari Backup (Restore)
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Unggah file <code>.json</code> hasil backup sebelumnya untuk memulihkan seluruh data portal.
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-sibaa-orange text-sibaa-orange hover:bg-sibaa-orange hover:text-white text-xs font-bold transition"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Pilih File & Restore</span>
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
