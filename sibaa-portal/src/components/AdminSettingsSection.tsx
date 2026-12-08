"use client";

import React, { useRef, useState } from "react";
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  Download,
  Upload,
  FolderPlus,
  Database,
  CheckCircle2,
} from "lucide-react";
import { PortalData, PortalUser, UserRole } from "@/types/portal";

interface AdminSettingsSectionProps {
  data: PortalData;
  currentUser: PortalUser;
  storageMode: string;
  onUpdateData: (newData: PortalData, logAction?: { action: string; target: string }) => void;
}

const AVATAR_COLORS = ["#0F2942", "#9B1C1C", "#1D4ED8", "#047857", "#B45309", "#6D28D9"];

export function AdminSettingsSection({
  data,
  currentUser,
  storageMode,
  onUpdateData,
}: AdminSettingsSectionProps) {
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("Staf");
  const [newDivision, setNewDivision] = useState(data.divisions[0] || "");
  const [newPin, setNewPin] = useState("");

  const [divisionInput, setDivisionInput] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canManageAdmin = currentUser.role === "Admin" || currentUser.role === "Advisor";

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || newPin.length < 4) return;
    const created: PortalUser = {
      id: `usr-${Date.now()}`,
      name: newName.trim(),
      role: newRole,
      division: newDivision,
      pin: newPin.trim(),
      avatarColor: AVATAR_COLORS[data.users.length % AVATAR_COLORS.length],
      lastSeen: new Date().toISOString(),
    };
    onUpdateData(
      { ...data, users: [...data.users, created] },
      { action: "menambahkan anggota tim baru", target: `${created.name} (${created.role})` }
    );
    setNewName("");
    setNewPin("");
    showToast(`Akun ${created.name} (${created.role}) berhasil ditambahkan.`);
  };

  const handleDeleteUser = (userId: string, name: string) => {
    if (userId === currentUser.id) return;
    onUpdateData(
      { ...data, users: data.users.filter((u) => u.id !== userId) },
      { action: "menghapus akun anggota", target: name }
    );
    showToast(`Akun ${name} telah dihapus.`);
  };

  const handleAddDivision = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = divisionInput.trim();
    if (!trimmed || data.divisions.includes(trimmed)) return;
    onUpdateData(
      { ...data, divisions: [...data.divisions, trimmed] },
      { action: "menambahkan divisi baru", target: trimmed }
    );
    setDivisionInput("");
    showToast(`Divisi "${trimmed}" berhasil ditambahkan.`);
  };

  const handleDeleteDivision = (div: string) => {
    if (data.divisions.length <= 1) return;
    onUpdateData(
      { ...data, divisions: data.divisions.filter((d) => d !== div) },
      { action: "menghapus divisi", target: div }
    );
  };

  // Backup JSON
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `sibaa-workportal-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("File backup JSON berhasil diunduh.");
  };

  // Restore JSON
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result)) as PortalData;
        if (!parsed.users || !parsed.links) {
          alert("Format file JSON tidak dikenali sebagai backup Sibaa Work Portal.");
          return;
        }
        onUpdateData(parsed, {
          action: "melakukan restore database dari file",
          target: file.name,
        });
        showToast("Database berhasil dipulihkan (Restore) dari file JSON!");
      } catch {
        alert("Gagal membaca file JSON. Pastikan file tidak rusak.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {statusMsg}
        </div>
      )}

      {/* Status Database & Backup/Restore */}
      <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
              <Database className="h-5 w-5 text-[#C81E1E]" />
              Sinkronisasi Database & Backup / Restore JSON
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Status Penyimpanan:{" "}
              <span className="font-semibold text-emerald-700 uppercase">{storageMode}</span> •
              Terakhir diperbarui: {new Date(data.updatedAt).toLocaleString("id-ID")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5A]"
            >
              <Download className="h-4 w-4" /> Export Backup (.JSON)
            </button>

            {canManageAdmin && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Upload className="h-4 w-4" /> Restore dari JSON
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Manajemen Multi-User & Role (Admin, Advisor, Staf) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 lg:col-span-7">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-4">
            <ShieldCheck className="h-5 w-5 text-[#C81E1E]" />
            Manajemen Anggota & Hak Akses (Admin / Advisor / Staf)
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="pb-2">Nama</th>
                  <th className="pb-2">Role</th>
                  <th className="pb-2">Divisi</th>
                  <th className="pb-2">PIN</th>
                  {currentUser.role === "Admin" && <th className="pb-2 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 font-semibold text-slate-800">{u.name}</td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.role === "Admin"
                            ? "bg-red-100 text-red-800"
                            : u.role === "Advisor"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-slate-600">{u.division}</td>
                    <td className="py-2.5 font-mono text-xs text-slate-500">
                      {currentUser.role === "Admin" || u.id === currentUser.id ? u.pin : "••••"}
                    </td>
                    {currentUser.role === "Admin" && (
                      <td className="py-2.5 text-right">
                        {u.id !== currentUser.id && (
                          <button
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Hapus User"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {currentUser.role === "Admin" && (
            <form onSubmit={handleAddUser} className="mt-5 pt-4 border-t border-slate-200 space-y-3">
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <UserPlus className="h-4 w-4 text-[#0F2942]" /> Tambah Akun Baru
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="Staf">Staf</option>
                  <option value="Advisor">Advisor</option>
                  <option value="Admin">Admin</option>
                </select>
                <select
                  value={newDivision}
                  onChange={(e) => setNewDivision(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  {data.divisions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="PIN (4-6 digit)"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F2942] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5A] shrink-0"
                  >
                    Tambah
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Manajemen Divisi Dinamis */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 lg:col-span-5">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-4">
            <FolderPlus className="h-5 w-5 text-[#C81E1E]" />
            Daftar Divisi Aktif
          </h3>

          <div className="space-y-2 mb-4">
            {data.divisions.map((div) => (
              <div
                key={div}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                <span>{div}</span>
                {canManageAdmin && data.divisions.length > 1 && (
                  <button
                    onClick={() => handleDeleteDivision(div)}
                    className="text-slate-400 hover:text-red-600"
                    title="Hapus Divisi"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {canManageAdmin && (
            <form onSubmit={handleAddDivision} className="flex gap-2">
              <input
                type="text"
                value={divisionInput}
                onChange={(e) => setDivisionInput(e.target.value)}
                placeholder="Nama divisi baru..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#C81E1E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#9B1C1C]"
              >
                Tambah
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
