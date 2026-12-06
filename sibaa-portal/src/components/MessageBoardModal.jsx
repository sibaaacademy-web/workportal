"use client";

import React, { useState } from "react";
import {
  MessageSquare,
  Send,
  X,
  Pin,
  Trash2,
  Clock,
  User,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

function formatMsgTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MessageCard({ msg, isAdmin, onTogglePin, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = msg.content.length > 220 || msg.content.split("\n").length > 3;

  return (
    <div
      className={`p-4 rounded-2xl border transition-all ${
        msg.pinned
          ? "bg-sibaa-orange/[0.03] border-sibaa-orange/40"
          : "bg-slate-50/70 border-slate-200/80"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-full bg-sibaa-green/15 text-sibaa-green flex items-center justify-center shrink-0">
            <User className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-sibaa-slate truncate">
                {msg.sender}
              </span>
              {msg.pinned && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sibaa-orange/15 text-sibaa-orange">
                  DISEMATKAN
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatMsgTime(msg.createdAt)}
            </span>
          </div>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onTogglePin(msg.id)}
              title={msg.pinned ? "Lepas Pin" : "Sematkan Pesan"}
              className={`p-1.5 rounded-lg transition ${
                msg.pinned
                  ? "text-sibaa-orange bg-sibaa-orange/10"
                  : "text-slate-400 hover:text-sibaa-orange hover:bg-white"
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(msg.id, msg.sender)}
              title="Hapus Pesan (Admin)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-white transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      <p
        className={`text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed break-words ${
          !expanded && isLong ? "line-clamp-3" : ""
        }`}
      >
        {msg.content}
      </p>

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-sibaa-green hover:text-sibaa-greenDark"
        >
          {expanded ? (
            <>
              <span>Tampilkan lebih ringkas</span>
              <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              <span>Baca pesan selengkapnya</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      )}
    </div>
  );
}

export default function MessageBoardModal({
  isOpen,
  onClose,
  isAdmin,
  messages,
  onSendMessage,
  onTogglePinMessage,
  onDeleteMessage,
}) {
  const [sender, setSender] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const sortedMessages = [...messages].sort((a, b) => {
    if (Boolean(b.pinned) !== Boolean(a.pinned)) {
      return Number(b.pinned) - Number(a.pinned);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!sender.trim() || !content.trim()) return;
    setSending(true);
    try {
      await onSendMessage(sender.trim(), content.trim());
      setContent("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 bg-sibaa-bg border-b border-slate-200/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sibaa-green text-white">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-sibaa-slate">
                Papan Pesan & Memo Tim Sibaa
              </h2>
              <p className="text-xs text-slate-500">
                Tulis pesan singkat atau pengumuman panjang — otomatis muncul di notifikasi terbaru
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 border-b border-slate-100 bg-white space-y-3"
        >
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nama Pengirim *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Sensei Rina / Admin / Isnandar"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Isi Pesan (Singkat atau Panjang) *
              </label>
              <span className="text-[11px] text-slate-400">
                {content.length} karakter
              </span>
            </div>
            <textarea
              rows={3}
              required
              placeholder="Tulis catatan kerja, info rapat, atau pengumuman panjang untuk tim di sini..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green resize-y"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? "Mengirim..." : "Kirim Pesan"}</span>
            </button>
          </div>
        </form>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3 bg-white">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Riwayat Pesan Tim ({messages.length})
            </span>
          </div>

          {sortedMessages.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
              Belum ada pesan. Jadilah yang pertama menulis pesan untuk tim!
            </div>
          ) : (
            sortedMessages.map((msg) => (
              <MessageCard
                key={msg.id}
                msg={msg}
                isAdmin={isAdmin}
                onTogglePin={onTogglePinMessage}
                onDelete={onDeleteMessage}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
