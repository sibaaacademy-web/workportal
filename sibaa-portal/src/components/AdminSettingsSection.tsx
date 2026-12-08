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

const AVATAR_COLORS = ["#0F2942", "#1D4ED8", "#047857", "#9B1C1C", "#B45309", "#6D28D9"];

export function AdminSettingsSection({
  data,
  currentUser,
  storageMode,
  onUpdateData,
}: AdminSettingsSectionProps) {
  const [newName, setNewName] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("Staf");
  const [newDivision, setNewDivision] = useState(data.divisions[0] || "");
  const [newPin, setNewPin] = useState("");

  const [divisionInput, setDivisionInput] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = currentUser.role === "Admin";
  const canManageDivisions = currentUser.role === "Admin" || currentUser.role === "Advisor";

  const showToast = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !newName.trim() || newPin.length < 4) return;
    const created: PortalUser = {
      id: `usr-${Date.now()}`,
      name: newName.trim(),
      title: newTitle.trim() || newRole,
      role: newRole,
      division: newDivision,
      pin: newPin.trim(),
      avatarColor: AVATAR_COLORS[data.users.length % AVATAR_COLORS.length],
      lastSeen: new Date().toISOString(),
      isOnline: false,
    };
    onUpdateData(
      { ...data, users: [...data.users, created] },
      { action: "menambahkan user baru", target: `${created.name} — Divisi ${created.division}` }
    );
    setNewName("");
    setNewTitle("");
    setNewPin("");
    showToast(`User ${created.name} (Divisi ${created.division}) berhasil ditambahkan.`);
  };

  const handleDeleteUser = (userId: string, name: string) => {
    if (!isAdmin || userId === currentUser.id) return;
    onUpdateData(
      { ...data, users: data.users.filter((u) => u.id !== userId) },
      { action: "menghapus akun user", target: name }
    );
    showToast(`User ${name} telah dihapus.`);
  };

  const handleAddDivision = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = divisionInput.trim();
    if (!canManageDivisions || !trimmed || data.divisions.includes(trimmed)) return;
    onUpdateData(
      { ...data, divisions: [...data.divisions, trimmed] },
      { action: "menambahkan divisi baru", target: trimmed }
    );
    setDivisionInput("");
    showToast(`Divisi "${trimmed}" berhasil ditambahkan.`);
  };

  const handleDeleteDivision = (div: string) => {
    if (!isAdmin || data.divisions.length <= 1) return;
    onUpdateData(
      { ...data, divisions: data.divisions.filter((d) => d !== div) },
      { action: "menghapus divisi", target: div }
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `sibaa-portal-v11-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("File backup JSON berhasil diunduh.");
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result)) as PortalData;
        if (!parsed.users || !parsed.links) {
          alert("Format file JSON tidak dikenali sebagai backup Sibaa Portal.");
          return;
        }
        onUpdateData(parsed, {
          action: "melakukan restore data dari file",
          target: file.name,
        });
        showToast("Data berhasil dipulihkan (Restore) dari JSON!");
      } catch {
        alert("Gagal membaca file JSON.");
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

      {/* Database & Backup */}
      <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
              <Database className="h-5 w-5 text-[#C81E1E]" />
              Sinkronisasi Upstash Redis & Backup / Restore JSON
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

            {isAdmin && (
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
                  <Upload className="h-4 w-4" /> Restore JSON
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Manajemen User & PIN (Admin Only untuk Tambah/Hapus) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 lg:col-span-8">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-1">
            <ShieldCheck className="h-5 w-5 text-[#C81E1E]" />
            Daftar User, Divisi & PIN Akses
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Manajer (Admin) dapat menambahkan anggota tim baru beserta divisi dan PIN masuknya.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="pb-2">Nama & Jabatan</th>
                  <th className="pb-2">Role</th>
                  <th className="pb-2">Divisi</th>
                  <th className="pb-2">PIN</th>
                  {isAdmin && <th className="pb-2 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5">
                      <p className="font-bold text-slate-800">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{u.title}</p>
                    </td>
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
                    <td className="py-2.5 text-xs font-medium text-slate-700">{u.division}</td>
                    <td className="py-2.5 font-mono text-xs text-slate-600">
                      {isAdmin || u.id === currentUser.id ? u.pin : "••••"}
                    </td>
                    {isAdmin && (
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

          {isAdmin && (
            <form onSubmit={handleAddUser} className="mt-5 pt-4 border-t border-slate-200 space-y-3">
              <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <UserPlus className="h-4 w-4 text-[#0F2942]" /> Tambah User Baru (Manajer / Admin)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Nama User"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Jabatan (mis. Staf / Sensei)"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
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
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="Staf">Staf</option>
                  <option value="Advisor">Advisor</option>
                  <option value="Admin">Admin (Manajer)</option>
                </select>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="Buat PIN"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F2942] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5A] shrink-0"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Manajemen Divisi */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 lg:col-span-4">
          <h3 className="text-base font-bold text-[#0F2942] flex items-center gap-2 mb-4">
            <FolderPlus className="h-5 w-5 text-[#C81E1E]" />
            Divisi Sibaa Academy
          </h3>

          <div className="space-y-2 mb-4">
            {data.divisions.map((div) => (
              <div
                key={div}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                <span>{div}</span>
                {isAdmin && data.divisions.length > 1 && (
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

          {canManageDivisions && (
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
