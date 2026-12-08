"use client";

import React, { useState, useMemo } from "react";
import {
  MessageSquare,
  Send,
  Pin,
  Trash2,
  Clock,
  User,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Filter,
  Building2,
  UserCheck,
  Edit3,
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

function ChatBubbleCard({ msg, divisions, isAdmin, onTogglePin, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = msg.content.length > 260 || msg.content.split("\n").length > 4;

  const divObj = divisions.find((d) => d.name === msg.senderDivision);
  const badgeColor = divObj?.color || "#73A270";

  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
        msg.pinned
          ? "bg-gradient-to-r from-sibaa-orange/[0.04] to-white border-sibaa-orange/40 shadow-xs"
          : "bg-white border-slate-200/80 hover:border-sibaa-green/40"
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-2xs"
            style={{ backgroundColor: badgeColor }}
          >
            {(msg.sender || "U").slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-sibaa-slate truncate">
                {msg.sender}
              </span>
              {msg.senderDivision && (
                <span
                  className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
                  style={{ backgroundColor: badgeColor }}
                >
                  {msg.senderDivision}
                </span>
              )}
              {msg.pinned && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sibaa-orange/15 text-sibaa-orange">
                  <Pin className="w-2.5 h-2.5" />
                  DISEMATKAN
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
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
                  : "text-slate-400 hover:text-sibaa-orange hover:bg-slate-100"
              }`}
            >
              <Pin className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(msg.id, msg.sender)}
              title="Hapus Pesan (Admin)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <p
        className={`text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed break-words pl-12 ${
          !expanded && isLong ? "line-clamp-4" : ""
        }`}
      >
        {msg.content}
      </p>

      {isLong && (
        <div className="pl-12 mt-2">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="inline-flex items-center gap-1 text-xs font-bold text-sibaa-green hover:text-sibaa-greenDark"
          >
            {expanded ? (
              <>
                <span>Tampilkan lebih ringkas</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Baca selengkapnya</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default function RoomChatView({
  messages = [],
  divisions = [],
  isAdmin,
  onSendMessage,
  onTogglePinMessage,
  onDeleteMessage,
}) {
  const [senderName, setSenderName] = useState("");
  const [senderDivision, setSenderDivision] = useState(
    divisions[0]?.name || "Akademik & Kurikulum"
  );
  const [identityLocked, setIdentityLocked] = useState(false);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [filterDivision, setFilterDivision] = useState("Semua");

  const sortedAndFilteredMessages = useMemo(() => {
    const filtered = messages.filter((m) => {
      if (filterDivision === "Semua") return true;
      return m.senderDivision === filterDivision;
    });

    return [...filtered].sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) {
        return Number(b.pinned) - Number(a.pinned);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [messages, filterDivision]);

  const handleConfirmIdentity = (e) => {
    e.preventDefault();
    if (!senderName.trim()) return;
    setIdentityLocked(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!senderName.trim() || !content.trim()) return;
    setSending(true);
    try {
      await onSendMessage(
        senderName.trim(),
        content.trim(),
        senderDivision || divisions[0]?.name || "Umum"
      );
      setContent("");
      setIdentityLocked(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner Room Chat */}
      <div className="bg-gradient-to-r from-[#5B8758] via-sibaa-green to-sibaa-mint rounded-3xl p-6 sm:p-7 text-white shadow-md shadow-sibaa-green/15">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/20 px-3 py-1 rounded-full mb-2.5">
              <Sparkles className="w-3.5 h-3.5" />
              KOMUNIKASI ANTAR DIVISI SIBAA ACADEMY
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Room Chat & Memo Tim
            </h1>
            <p className="text-xs sm:text-sm text-white/90 mt-1 max-w-2xl leading-relaxed">
              Ruang koordinasi lintas divisi. Masukkan identitas nama & divisi Anda secara manual sebelum mengirim pesan atau pengumuman.
            </p>
          </div>
          <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/20 shrink-0">
            <span className="text-[11px] uppercase font-bold text-white/80 block">
              Total Diskusi
            </span>
            <span className="text-2xl font-extrabold">{messages.length} Pesan</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri (5 kolom): Identitas Manual & Form Kirim Pesan */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-sibaa-green/10 text-sibaa-green">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-sibaa-slate">
                    Identitas Pengirim (Manual)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Wajib diisi untuk setiap sesi chat
                  </p>
                </div>
              </div>

              {identityLocked && (
                <button
                  type="button"
                  onClick={() => setIdentityLocked(false)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-sibaa-orange hover:underline"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Ganti</span>
                </button>
              )}
            </div>

            {!identityLocked ? (
              <form onSubmit={handleConfirmIdentity} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lengkap / Panggilan *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Sensei Rina / Isnandar"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Asal Divisi *
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <select
                      value={senderDivision}
                      onChange={(e) => setSenderDivision(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    >
                      {divisions.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-white text-xs font-bold transition"
                >
                  Konfirmasi Identitas Chat
                </button>
              </form>
            ) : (
              <div className="p-3.5 rounded-xl bg-sibaa-green/10 border border-sibaa-green/30 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sibaa-greenDark block">
                    Aktif Sebagai
                  </span>
                  <p className="text-sm font-extrabold text-sibaa-slate">
                    {senderName}
                  </p>
                  <p className="text-xs font-semibold text-sibaa-greenDark">
                    Divisi: {senderDivision}
                  </p>
                </div>
                <UserCheck className="w-6 h-6 text-sibaa-green shrink-0" />
              </div>
            )}

            {/* Form Tulis Pesan */}
            <form
              onSubmit={handleSubmit}
              className="pt-3 border-t border-slate-100 space-y-3"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Tulis Pesan Antar Divisi *
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {content.length} karakter
                  </span>
                </div>
                <textarea
                  rows={4}
                  required
                  disabled={!senderName.trim()}
                  placeholder={
                    senderName.trim()
                      ? `Tulis koordinasi atau info dari divisi ${senderDivision}...`
                      : "Isi nama Anda di atas terlebih dahulu untuk menulis pesan..."
                  }
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green disabled:bg-slate-50 disabled:text-slate-400 resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={sending || !senderName.trim() || !content.trim()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark disabled:bg-slate-300 text-white text-sm font-bold shadow-sm transition"
              >
                <Send className="w-4 h-4" />
                <span>{sending ? "Mengirim ke Room..." : "Kirim ke Room Chat"}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Kolom Kanan (7 kolom): Feed Percakapan Antar Divisi */}
        <div className="lg:col-span-7 space-y-4">
          {/* Filter Divisi Pengirim */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 px-2 shrink-0">
              <Filter className="w-3.5 h-3.5" />
              <span>Filter:</span>
            </div>
            <button
              type="button"
              onClick={() => setFilterDivision("Semua")}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                filterDivision === "Semua"
                  ? "bg-sibaa-green text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Semua Divisi ({messages.length})
            </button>
            {divisions.map((div) => (
              <button
                key={div.id}
                type="button"
                onClick={() => setFilterDivision(div.name)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  filterDivision === div.name
                    ? "bg-sibaa-green text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {div.name}
              </button>
            ))}
          </div>

          {/* Daftar Pesan */}
          {sortedAndFilteredMessages.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">
                Belum ada pesan pada kategori ini
              </p>
              <p className="text-xs text-slate-400">
                Masukkan identitas Anda di panel kiri untuk memulai percakapan antar divisi.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {sortedAndFilteredMessages.map((msg) => (
                <ChatBubbleCard
                  key={msg.id}
                  msg={msg}
                  divisions={divisions}
                  isAdmin={isAdmin}
                  onTogglePin={onTogglePinMessage}
                  onDelete={onDeleteMessage}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
