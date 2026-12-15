"use client";

import React from "react";
import { X, ExternalLink, Eye, ShieldCheck } from "lucide-react";
import { parseGoogleDrivePreview } from "../lib/driveUtils";

export default function DrivePreviewModal({ item, onClose }) {
  if (!item) return null;

  const { canEmbed, embedUrl, kind } = parseGoogleDrivePreview(item.url);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-2 sm:p-5">
      <div className="bg-white rounded-3xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-[#F8FAF8]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sibaa-green/15 text-sibaa-greenDark">
                <Eye className="w-3 h-3" />
                Preview {kind}
              </span>
              {item.division && (
                <span className="text-[11px] font-semibold text-slate-500 truncate">
                  • {item.division}
                </span>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-sibaa-slate truncate mt-0.5">
              {item.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs font-bold transition shadow-2xs"
            >
              <span>Buka / Edit di Tab Baru</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition"
              title="Tutup Preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-5 py-2 bg-emerald-50/80 border-b border-emerald-100 flex items-center justify-between gap-2 text-[11px] text-emerald-800">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            Menggunakan sesi akun Google yang sedang aktif di browser Anda. Jika muncul permintaan izin akses, klik <strong>Buka / Edit di Tab Baru</strong>.
          </span>
        </div>

        <div className="flex-1 bg-slate-100 relative">
          {canEmbed ? (
            <iframe
              src={embedUrl}
              title={item.title}
              className="w-full h-full border-0"
              allow="autoplay; clipboard-read; clipboard-write"
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
              <p className="text-sm font-bold text-sibaa-slate">
                Tautan eksternal ini tidak mendukung pratinjau langsung di dalam frame.
              </p>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sibaa-green text-white text-xs font-bold"
              >
                <span>Buka Tautan Sekarang</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
