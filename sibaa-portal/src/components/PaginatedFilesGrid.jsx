"use client";

import React, { useEffect, useMemo, useState } from "react";

export function PaginatedFilesGrid({
  files = [],
  activeDivision = "ALL",
  searchQuery = "",
  itemsPerPage = 6,
}) {
  const [currentPage, setCurrentPage] = useState(1);

  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      const matchDiv =
        activeDivision === "ALL" ||
        String(file.division || "").toLowerCase() === activeDivision.toLowerCase();
      const matchQuery =
        !searchQuery.trim() ||
        String(file.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(file.division || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchDiv && matchQuery;
    });
  }, [files, activeDivision, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeDivision, searchQuery]);

  const totalItems = filteredFiles.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedFiles = filteredFiles.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-4">
      {paginatedFiles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#7BB092] bg-white p-8 text-center text-sm text-slate-500">
          Tidak ada file yang ditemukan untuk filter ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedFiles.map((file) => (
            <a
              key={file.id}
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-2xl border border-[#7BB092]/30 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#73A270] hover:shadow-md"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#73A270]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#73A270]">
                    {file.division}
                  </span>
                  {file.category && (
                    <span className="text-[11px] text-slate-400">{file.category}</span>
                  )}
                </div>
                <h4 className="line-clamp-2 text-sm font-bold text-[#1E293B] group-hover:text-[#73A270]">
                  {file.title}
                </h4>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                <span className="text-slate-400">
                  {file.updatedAt ? `Diperbarui ${file.updatedAt}` : "Dokumen Kerja"}
                </span>
                <span className="font-semibold text-[#FF6337] group-hover:underline">
                  Buka →
                </span>
              </div>
            </a>
          ))}
        </div>
      )}

      {totalItems > itemsPerPage && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#7BB092]/30 bg-white px-4 py-3 sm:flex-row">
          <p className="text-xs text-slate-500">
            Menampilkan{" "}
            <span className="font-semibold text-[#1E293B]">
              {startIndex + 1}–{Math.min(startIndex + itemsPerPage, totalItems)}
            </span>{" "}
            dari <span className="font-semibold text-[#1E293B]">{totalItems}</span> file
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#1E293B] transition hover:bg-[#F8FAF8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`h-8 w-8 rounded-lg text-xs font-bold transition ${
                  safePage === page
                    ? "bg-[#73A270] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-[#1E293B] hover:bg-[#F8FAF8]"
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#1E293B] transition hover:bg-[#F8FAF8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
