"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Plus,
  ExternalLink,
  Pin,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FileText,
  Folder,
  Link2,
  Lock,
  LogOut,
  X,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

const DIVISIONS = [
  "Semua",
  "Akademik & Kurikulum",
  "Marketing & Sosmed",
  "HR, Legal & Disnaker",
  "Keuangan & Admin",
  "Asrama & Operasional",
];

function getLinkTypeInfo(url) {
  const lower = url.toLowerCase();
  if (lower.includes("spreadsheets") || lower.includes(".xlsx") || lower.includes(".csv")) {
    return {
      label: "Google Sheets",
      icon: FileSpreadsheet,
      badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
      iconColor: "text-emerald-600",
    };
  }
  if (lower.includes("document") || lower.includes(".doc")) {
    return {
      label: "Google Docs",
      icon: FileText,
      badgeBg: "bg-blue-50 text-blue-700 border-blue-200",
      iconColor: "text-blue-600",
    };
  }
  if (lower.includes("folders") || lower.includes("drive.google.com")) {
    return {
      label: "Google Drive",
      icon: Folder,
      badgeBg: "bg-amber-50 text-amber-700 border-amber-200",
      iconColor: "text-amber-600",
    };
  }
  return {
    label: "Tautan Kerja",
    icon: Link2,
    badgeBg: "bg-slate-100 text-slate-700 border-slate-200",
    iconColor: "text-sibaa-green",
  };
}

export default function DashboardClient({ initialAuth }) {
  const [isAuthenticated, setIsAuthenticated] = useState(initialAuth);
  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [links, setLinks] = useState([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("Semua");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    url: "",
    division: "Akademik & Kurikulum",
    pinned: false,
  });
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      fetchLinks();
    }
  }, [isAuthenticated]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3000);
  };

  const fetchLinks = async () => {
    setLoadingLinks(true);
    try {
      const res = await fetch("/api/links");
      const data = await res.json();
      if (data.links) {
        setLinks(data.links);
        localStorage.setItem("sibaa_backup_links", JSON.stringify(data.links));
      }
    } catch {
      const saved = localStorage.getItem("sibaa_backup_links");
      if (saved) setLinks(JSON.parse(saved));
    } finally {
      setLoadingLinks(false);
    }
  };

  const saveLinksToServer = async (updatedLinks) => {
    setLinks(updatedLinks);
    localStorage.setItem("sibaa_backup_links", JSON.stringify(updatedLinks));
    await fetch("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ links: updatedLinks }),
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
      } else {
        setAuthError(data.message || "PIN tidak valid");
      }
    } catch {
      setAuthError("Gagal terhubung ke server.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    setIsAuthenticated(false);
    setPinInput("");
  };

  const filteredLinks = useMemo(() => {
    return links
      .filter((item) => {
        const matchesDivision =
          selectedDivision === "Semua" || item.division === selectedDivision;
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.division.toLowerCase().includes(q);
        return matchesDivision && matchesSearch;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [links, searchQuery, selectedDivision]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      title: "",
      description: "",
      url: "",
      division: selectedDivision !== "Semua" ? selectedDivision : "Akademik & Kurikulum",
      pinned: false,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      title: item.title,
      description: item.description,
      url: item.url,
      division: item.division,
      pinned: item.pinned,
    });
    setIsModalOpen(true);
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    const today = new Date().toISOString().split("T")[0];
    let formattedUrl = formData.url.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = "https://" + formattedUrl;
    }

    let updated;
    if (editingItem) {
      updated = links.map((item) =>
        item.id === editingItem.id
          ? { ...item, ...formData, url: formattedUrl, updatedAt: today }
          : item
      );
      showToast("Dokumen berhasil diperbarui!");
    } else {
      const newItem = {
        id: Date.now().toString(),
        ...formData,
        url: formattedUrl,
        updatedAt: today,
      };
      updated = [newItem, ...links];
      showToast("Dokumen baru ditambahkan ke dashboard!");
    }

    await saveLinksToServer(updated);
    setIsModalOpen(false);
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Hapus tautan "${title}" dari dashboard?`)) return;
    const updated = links.filter((item) => item.id !== id);
    await saveLinksToServer(updated);
    showToast("Tautan dihapus.");
  };

  const handleTogglePin = async (id) => {
    const updated = links.map((item) =>
      item.id === id ? { ...item, pinned: !item.pinned } : item
    );
    await saveLinksToServer(updated);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-sibaa-bg px-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-sibaa-mint/30 p-8 text-center">
          <div className="flex justify-center mb-5">
            <img
              src="/logo-sibaa.png"
              alt="Sibaa Academy Logo"
              className="h-16 object-contain"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sibaa-green/10 text-sibaa-green text-xs font-semibold mb-3">
            <Lock className="w-3.5 h-3.5" />
            INTERNAL WORKSPACE PORTAL
          </div>
          <h1 className="text-xl font-bold text-sibaa-slate mb-1">
            Akses Khusus Staf Sibaa Academy
          </h1>
          <p className="text-sm text-slate-500 mb-6">
            Masukkan PIN kantor untuk mengakses direktori dokumen & spreadsheet kerja.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              placeholder="Masukkan PIN Kantor..."
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full text-center tracking-widest text-lg font-bold px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sibaa-green focus:border-transparent"
              required
            />
            {authError && (
              <p className="text-xs font-medium text-sibaa-orange">{authError}</p>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white font-semibold transition shadow-sm"
            >
              {authLoading ? "Memverifikasi..." : "Masuk ke Dashboard"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-sibaa-bg">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-sibaa-slate text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-sibaa-mint" />
          {toastMessage}
        </div>
      )}

      <header className="bg-white border-b border-sibaa-mint/30 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo-sibaa.png"
              alt="Sibaa Academy"
              className="h-11 sm:h-12 object-contain"
            />
            <div className="hidden sm:block h-8 w-[1.5px] bg-sibaa-mint/40 mx-1" />
            <div className="hidden sm:block">
              <span className="text-xs font-bold uppercase tracking-wider text-sibaa-green block">
                Workspace Hub
              </span>
              <span className="text-xs text-slate-500">
                Direktori Dokumen & Operasional
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-sm font-semibold shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Link</span>
            </button>
            <button
              onClick={handleLogout}
              title="Kunci Dashboard"
              className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-sibaa-orange hover:border-sibaa-orange/40 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="bg-gradient-to-r from-sibaa-green to-sibaa-mint rounded-2xl p-6 sm:p-8 text-white shadow-sm mb-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/20 px-3 py-1 rounded-full mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              BAHASA PINTU DUNIA — INTERNAL PORTAL
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">
              Cari dokumen kerja lebih cepat
            </h1>
            <p className="text-white/90 text-sm mb-5">
              Akses langsung seluruh Google Sheets, Docs, dan folder Drive divisi Sibaa Academy dalam satu tempat.
            </p>

            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Ketik nama pekerjaan, dokumen, absensi, laporan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-10 py-3.5 rounded-xl bg-white text-sibaa-slate placeholder-slate-400 text-sm font-medium shadow-md focus:outline-none focus:ring-2 focus:ring-sibaa-orange"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar">
          {DIVISIONS.map((div) => {
            const active = selectedDivision === div;
            return (
              <button
                key={div}
                onClick={() => setSelectedDivision(div)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  active
                    ? "bg-sibaa-green text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-sibaa-green hover:text-sibaa-green"
                }`}
              >
                {div}
              </button>
            );
          })}
        </div>

        {loadingLinks ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Memuat daftar dokumen Sibaa Academy...
          </div>
        ) : filteredLinks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <p className="text-slate-600 font-semibold mb-1">
              Dokumen tidak ditemukan
            </p>
            <p className="text-slate-400 text-sm mb-4">
              Coba kata kunci lain atau tambahkan tautan baru ke daftar ini.
            </p>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sibaa-orange text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Tambah Dokumen Baru
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLinks.map((item) => {
              const typeInfo = getLinkTypeInfo(item.url);
              const IconComponent = typeInfo.icon;

              return (
                <div
                  key={item.id}
                  className={`group bg-white rounded-2xl p-5 border transition-all flex flex-col justify-between hover:shadow-md ${
                    item.pinned
                      ? "border-sibaa-orange/50 ring-1 ring-sibaa-orange/20"
                      : "border-slate-200/80 hover:border-sibaa-green/60"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${typeInfo.badgeBg}`}
                      >
                        <IconComponent className={`w-3.5 h-3.5 ${typeInfo.iconColor}`} />
                        {typeInfo.label}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleTogglePin(item.id)}
                          title={item.pinned ? "Lepas Pin" : "Sematkan di atas"}
                          className={`p-1.5 rounded-lg transition ${
                            item.pinned
                              ? "text-sibaa-orange bg-sibaa-orange/10"
                              : "text-slate-400 hover:text-sibaa-orange hover:bg-slate-100"
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          title="Edit Tautan"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sibaa-green hover:bg-slate-100 transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.title)}
                          title="Hapus Tautan"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block group-hover:text-sibaa-green transition"
                    >
                      <h3 className="font-bold text-base text-sibaa-slate mb-1.5 line-clamp-2">
                        {item.title}
                      </h3>
                    </a>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                      {item.description || "Tidak ada catatan tambahan."}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-sibaa-green bg-sibaa-green/10 px-2.5 py-1 rounded-md">
                      {item.division}
                    </span>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-sibaa-orange hover:text-sibaa-orangeDark transition"
                    >
                      <span>Buka File</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="py-6 text-center text-xs text-slate-400 border-t border-slate-200/60 bg-white">
        © {new Date().getFullYear()} Sibaa Academy — Internal Office Dashboard
      </footer>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-5">
              <h2 className="text-lg font-bold text-sibaa-slate">
                {editingItem ? "Edit Tautan Dokumen" : "Tambah Tautan Dokumen Baru"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Dokumen / Pekerjaan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Jadwal Mengajar Sensei N5 Batch 4"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Link Google Drive / Sheets / Docs *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Divisi / Kategori *
                  </label>
                  <select
                    value={formData.division}
                    onChange={(e) =>
                      setFormData({ ...formData, division: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  >
                    {DIVISIONS.filter((d) => d !== "Semua").map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={formData.pinned}
                      onChange={(e) =>
                        setFormData({ ...formData, pinned: e.target.checked })
                      }
                      className="w-4 h-4 accent-sibaa-orange rounded"
                    />
                    <span>Sematkan di paling atas (Pin)</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Singkat (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Keterangan isi file atau PIC yang bertanggung jawab..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-sm font-semibold shadow-sm"
                >
                  {editingItem ? "Simpan Perubahan" : "Simpan Tautan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
