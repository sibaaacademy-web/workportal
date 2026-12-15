"use client";

import React, { useState, useMemo } from "react";
import {
  FolderKanban,
  ArrowLeft,
  Plus,
  Search,
  ExternalLink,
  Pin,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FileText,
  Folder,
  Link2,
  Clock,
  Copy,
  Check,
  ChevronRight,
  ChevronLeft,
  CalendarClock,
  Sparkles,
  X,
  Lock,
  Eye,
} from "lucide-react";
import DrivePreviewModal from "./DrivePreviewModal";

export const FILES_PER_PAGE = 15;

function getLinkTypeInfo(url) {
  const lower = url.toLowerCase();
  if (lower.includes("spreadsheets") || lower.includes(".xlsx") || lower.includes(".csv")) {
    return {
      label: "Google Sheets",
      icon: FileSpreadsheet,
      badgeBg: "bg-emerald-50/90 text-emerald-700 border-emerald-200/80",
      iconColor: "text-emerald-600",
    };
  }
  if (lower.includes("document") || lower.includes(".doc")) {
    return {
      label: "Google Docs",
      icon: FileText,
      badgeBg: "bg-blue-50/90 text-blue-700 border-blue-200/80",
      iconColor: "text-blue-600",
    };
  }
  if (lower.includes("folders") || lower.includes("drive.google.com")) {
    return {
      label: "Google Drive",
      icon: Folder,
      badgeBg: "bg-amber-50/90 text-amber-700 border-amber-200/80",
      iconColor: "text-amber-600",
    };
  }
  return {
    label: "Tautan Kerja",
    icon: Link2,
    badgeBg: "bg-slate-100/90 text-slate-700 border-slate-200/80",
    iconColor: "text-sibaa-green",
  };
}

function isRecentlyAdded(dateString) {
  if (!dateString) return false;
  const created = new Date(dateString).getTime();
  if (Number.isNaN(created)) return false;
  return Date.now() - created <= 3 * 24 * 60 * 60 * 1000;
}

function formatRelativeTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export default function DivisionDirectoryView({
  divisions = [],
  links = [],
  deadlines = [],
  activeDivisionName,
  onSelectDivisionName,
  currentUser,
  isAdmin,
  onOpenAdminDivisions,
  onOpenAddModalForDivision,
  onOpenEditLink,
  onDeleteLink,
  onTogglePinLink,
}) {
  const [innerSearch, setInnerSearch] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [previewItem, setPreviewItem] = useState(null);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [activeDivisionName, innerSearch]);

  const selectedDivObj = useMemo(
    () => divisions.find((d) => d.name === activeDivisionName) || null,
    [divisions, activeDivisionName]
  );

  const divisionLinks = useMemo(() => {
    if (!selectedDivObj) return [];
    const q = innerSearch.toLowerCase();
    return links
      .filter((l) => l.division === selectedDivObj.name)
      .filter(
        (l) =>
          !q ||
          l.title.toLowerCase().includes(q) ||
          (l.description || "").toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [links, selectedDivObj, innerSearch]);

  const totalPages = Math.max(1, Math.ceil(divisionLinks.length / FILES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedFiles = useMemo(() => {
    const startIdx = (safePage - 1) * FILES_PER_PAGE;
    return divisionLinks.slice(startIdx, startIdx + FILES_PER_PAGE);
  }, [divisionLinks, safePage]);

  const handleCopy = (id, url) => {
    navigator.clipboard?.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // =========================================================
  // TAMPILAN 2: DETAIL DOKUMEN & PEKERJAAN SATU DIVISI (MAKS 15 / HALAMAN)
  // =========================================================
  if (selectedDivObj) {
    const divColor = selectedDivObj.color || "#73A270";
    const divDeadlines = deadlines.filter(
      (dl) => dl.category === selectedDivObj.name && !dl.completed
    );
    const startItemNum =
      divisionLinks.length === 0 ? 0 : (safePage - 1) * FILES_PER_PAGE + 1;
    const endItemNum = Math.min(safePage * FILES_PER_PAGE, divisionLinks.length);

    return (
      <div className="space-y-6">
        {/* Top Breadcrumb & Back */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setInnerSearch("");
              setCurrentPage(1);
              onSelectDivisionName(null);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-sibaa-green text-xs sm:text-sm font-bold text-sibaa-slate hover:text-sibaa-green transition shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Daftar Divisi</span>
          </button>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdminDivisions}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-amber-300 text-xs font-bold transition"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Nama / Warna Divisi</span>
              </button>
            )}
            {isAdmin ||
            currentUser?.role === "advisor" ||
            currentUser?.division === selectedDivObj.name ? (
              <button
                type="button"
                onClick={() => onOpenAddModalForDivision(selectedDivObj.name)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Link di Divisi Ini</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold">
                <Lock className="w-3.5 h-3.5" />
                <span>Hanya divisi {selectedDivObj.name} yang dapat menambah file</span>
              </span>
            )}
          </div>
        </div>

        {/* Division Header Banner */}
        <div
          className="rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${divColor} 0%, #1E293B 140%)`,
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full mb-2.5">
                <FolderKanban className="w-3.5 h-3.5" />
                DIREKTORI KERJA DIVISI • MAKS. 15 FILE / HALAMAN
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {selectedDivObj.name}
              </h1>
              <p className="text-xs sm:text-sm text-white/90 mt-1">
                Semua Google Sheets, Docs, dan folder Drive yang dikelola oleh divisi {selectedDivObj.name}.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/20 text-center">
                <span className="text-[10px] uppercase font-bold text-white/80 block">
                  Dokumen
                </span>
                <span className="text-2xl font-extrabold">
                  {divisionLinks.length}
                </span>
              </div>
              <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/20 text-center">
                <span className="text-[10px] uppercase font-bold text-white/80 block">
                  Deadline Aktif
                </span>
                <span className="text-2xl font-extrabold">
                  {divDeadlines.length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Search & Pagination Info di dalam divisi */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1">
            <Search className="w-4 h-4 text-slate-400 ml-2 shrink-0" />
            <input
              type="text"
              value={innerSearch}
              onChange={(e) => setInnerSearch(e.target.value)}
              placeholder={`Cari dokumen atau pekerjaan di divisi ${selectedDivObj.name}...`}
              className="w-full text-sm text-sibaa-slate placeholder-slate-400 focus:outline-none"
            />
            {innerSearch && (
              <button
                type="button"
                onClick={() => setInnerSearch("")}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {divisionLinks.length > 0 && (
            <span className="text-xs font-bold text-slate-500 px-2 shrink-0">
              Menampilkan {startItemNum}–{endItemNum} dari {divisionLinks.length} file (Hal. {safePage}/{totalPages})
            </span>
          )}
        </div>

        {/* Grid Dokumen Divisi (Maksimal 15 file per halaman) */}
        {paginatedFiles.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700">
              Belum ada tautan dokumen pada divisi {selectedDivObj.name}
            </p>
            <p className="text-xs text-slate-400 mb-4">
              Klik tombol di bawah untuk menambahkan spreadsheet, docs, atau folder Drive baru ke divisi ini.
            </p>
            {(isAdmin ||
              currentUser?.role === "advisor" ||
              currentUser?.division === selectedDivObj.name) && (
              <button
                type="button"
                onClick={() => onOpenAddModalForDivision(selectedDivObj.name)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sibaa-orange text-white text-xs sm:text-sm font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Link Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedFiles.map((item) => {
              const typeInfo = getLinkTypeInfo(item.url);
              const IconComponent = typeInfo.icon;
              const isNew = isRecentlyAdded(item.createdAt || item.updatedAt);

              return (
                <div
                  key={item.id}
                  className={`group bg-white rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60 ${
                    item.pinned
                      ? "border-sibaa-orange/50 ring-1 ring-sibaa-orange/20"
                      : "border-slate-200/80 hover:border-sibaa-green/60"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${typeInfo.badgeBg}`}
                        >
                          <IconComponent
                            className={`w-3.5 h-3.5 ${typeInfo.iconColor}`}
                          />
                          {typeInfo.label}
                        </span>
                        {isNew && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-sibaa-orange text-white">
                            BARU
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(item.id, item.url)}
                          title="Salin Link"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sibaa-green hover:bg-slate-100 transition"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => onTogglePinLink(item.id)}
                              title={item.pinned ? "Lepas Pin" : "Sematkan"}
                              className={`p-1.5 rounded-lg transition ${
                                item.pinned
                                  ? "text-sibaa-orange bg-sibaa-orange/10"
                                  : "text-slate-400 hover:text-sibaa-orange hover:bg-slate-100"
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenEditLink(item)}
                              title="Edit Tautan"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-sibaa-green hover:bg-slate-100 transition"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDeleteLink(item.id, item.title, item.division)
                              }
                              title="Hapus Tautan"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block group-hover:text-sibaa-green transition"
                    >
                      <h3 className="font-bold text-base text-sibaa-slate mb-1.5 line-clamp-2 leading-snug">
                        {item.title}
                      </h3>
                    </a>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                      {item.description || "Tidak ada catatan tambahan."}
                    </p>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-400 mb-2.5 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>
                        Diperbarui{" "}
                        {formatRelativeTime(item.updatedAt || item.createdAt)}
                      </span>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-bold px-2.5 py-1 rounded-md text-white truncate"
                        style={{ backgroundColor: divColor }}
                      >
                        {item.division}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sibaa-green/10 hover:bg-sibaa-green/20 text-xs font-bold text-sibaa-greenDark transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview</span>
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-sibaa-orange hover:text-sibaa-orangeDark"
                        >
                          <span>Buka File</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Controls for Division Files (15 per halaman) */}
        {totalPages > 1 && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-500">
              Halaman <strong>{safePage}</strong> dari <strong>{totalPages}</strong> • {divisionLinks.length} file (maks. {FILES_PER_PAGE}/halaman)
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
        <DrivePreviewModal
          item={previewItem}
          onClose={() => setPreviewItem(null)}
        />
      </div>
    );
  }

  // =========================================================
  // TAMPILAN 1: DAFTAR KATEGORI DIVISI
  // =========================================================
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#5B8758] via-sibaa-green to-sibaa-mint rounded-3xl p-6 sm:p-7 text-white shadow-md shadow-sibaa-green/15">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/20 px-3 py-1 rounded-full mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              STRUKTUR & DIREKTORI DIVISI
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Kategori Divisi Sibaa Academy
            </h1>
            <p className="text-xs sm:text-sm text-white/90 mt-1 max-w-2xl leading-relaxed">
              Pilih salah satu divisi di bawah ini untuk membuka seluruh daftar dokumen, spreadsheet, dan folder kerja divisi tersebut (maksimal 15 file per halaman).
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminDivisions}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-sibaa-slate hover:bg-slate-800 text-amber-300 text-xs sm:text-sm font-bold shadow-md transition shrink-0 self-start md:self-auto"
            >
              <Pencil className="w-4 h-4" />
              <span>Kelola & Edit Nama Divisi</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {divisions.map((div) => {
          const divLinks = links.filter((l) => l.division === div.name);
          const divDeadlines = deadlines.filter(
            (dl) => dl.category === div.name && !dl.completed
          );
          const latestLink = [...divLinks].sort(
            (a, b) =>
              new Date(b.updatedAt || b.createdAt).getTime() -
              new Date(a.updatedAt || a.createdAt).getTime()
          )[0];

          return (
            <div
              key={div.id}
              onClick={() => onSelectDivisionName(div.name)}
              className="group cursor-pointer bg-white rounded-3xl border border-slate-200/90 hover:border-sibaa-green p-6 shadow-xs hover:shadow-xl hover:shadow-slate-200/60 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-sm"
                    style={{ backgroundColor: div.color || "#73A270" }}
                  >
                    <FolderKanban className="w-6 h-6" />
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 group-hover:text-sibaa-green transition">
                    <span>Buka Divisi</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>

                <h2 className="text-lg font-extrabold text-sibaa-slate group-hover:text-sibaa-green transition mb-2">
                  {div.name}
                </h2>

                <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
                  <span className="inline-flex items-center gap-1 font-semibold bg-slate-100 px-2.5 py-1 rounded-lg text-slate-700">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-sibaa-green" />
                    {divLinks.length} Dokumen
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold bg-slate-100 px-2.5 py-1 rounded-lg text-slate-700">
                    <CalendarClock className="w-3.5 h-3.5 text-sibaa-orange" />
                    {divDeadlines.length} Deadline
                  </span>
                </div>
              </div>

              <div className="pt-3.5 border-t border-slate-100">
                {latestLink ? (
                  <p className="text-[11px] text-slate-500 truncate">
                    Terbaru:{" "}
                    <span className="font-semibold text-slate-700">
                      {latestLink.title}
                    </span>
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">
                    Belum ada dokumen tersimpan
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
