"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  MessageSquare,
  Send,
  Pin,
  Trash2,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Filter,
  UserCheck,
  AtSign,
  Users,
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

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function ChatBubbleCard({
  msg,
  divisions,
  users,
  currentUser,
  isAdmin,
  onTogglePin,
  onDelete,
}) {
  const [expanded, setExpanded] = useState(false);
  const isLong = msg.content.length > 260 || msg.content.split("\n").length > 4;

  const divObj = divisions.find((d) => d.name === msg.senderDivision);
  const badgeColor = divObj?.color || "#73A270";

  const isMentionedMe =
    currentUser &&
    Array.isArray(msg.mentions) &&
    msg.mentions.some(
      (m) => m.toLowerCase() === (currentUser.name || "").toLowerCase()
    );

  const renderHighlightedContent = (text) => {
    const names = (users || [])
      .map((u) => u.name)
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)
      .map((n) => escapeRegExp(n));

    if (names.length === 0) return text;
    const regex = new RegExp(`(@(?:${names.join("|")}))`, "gi");
    const parts = text.split(regex);

    return parts.map((part, idx) => {
      if (part.startsWith("@")) {
        const isMe =
          currentUser &&
          part.toLowerCase() === `@${(currentUser.name || "").toLowerCase()}`;
        return (
          <span
            key={idx}
            className={`inline-block rounded-md px-1.5 py-0.5 font-extrabold ${
              isMe
                ? "bg-sibaa-orange text-white"
                : "bg-sibaa-green/15 text-sibaa-greenDark"
            }`}
          >
            {part}
          </span>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
        msg.pinned
          ? "bg-gradient-to-r from-sibaa-orange/[0.04] to-white border-sibaa-orange/40 shadow-xs"
          : isMentionedMe
          ? "bg-amber-50/40 border-sibaa-orange/45 shadow-2xs"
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
              {isMentionedMe && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sibaa-orange text-white">
                  MENTION ANDA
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
        {renderHighlightedContent(msg.content)}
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
  users = [],
  currentUser,
  onlineUserIds = [],
  isAdmin,
  onSendMessage,
  onTogglePinMessage,
  onDeleteMessage,
}) {
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [filterDivision, setFilterDivision] = useState("Semua");
  const [mentionQuery, setMentionQuery] = useState(null);
  const textareaRef = useRef(null);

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

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return users.filter(
      (u) =>
        (u.name || "").toLowerCase().includes(q) ||
        (u.division || "").toLowerCase().includes(q)
    );
  }, [mentionQuery, users]);

  const handleContentChange = (val) => {
    setContent(val);
    const match = val.match(/(?:^|\s)@([a-zA-Z0-9_ ]*)$/);
    if (match) {
      setMentionQuery(match[1]);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMentionTag = (userName) => {
    const replaced = content.replace(/(?:^|\s)@([a-zA-Z0-9_ ]*)$/, (full) => {
      const lead = full.startsWith(" ") ? " " : "";
      return `${lead}@${userName} `;
    });
    if (replaced === content) {
      setContent(
        (prev) => `${prev}${prev.endsWith(" ") || !prev ? "" : " "}@${userName} `
      );
    } else {
      setContent(replaced);
    }
    setMentionQuery(null);
    textareaRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() || !currentUser) return;
    setSending(true);
    try {
      const detectedMentions = [];
      users.forEach((u) => {
        if (content.toLowerCase().includes(`@${u.name.toLowerCase()}`)) {
          detectedMentions.push(u.name);
        }
      });

      await onSendMessage(
        currentUser.name,
        content.trim(),
        currentUser.division || divisions[0]?.name || "Umum",
        detectedMentions
      );
      setContent("");
      setMentionQuery(null);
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
              Identitas pengirim terhubung otomatis dengan akun login Anda. Ketik{" "}
              <code className="bg-white/20 px-1.5 py-0.5 rounded font-bold">@Nama</code>{" "}
              untuk menyebut rekan tim secara langsung.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/20">
              <span className="text-[11px] uppercase font-bold text-white/80 block">
                User Online
              </span>
              <span className="text-2xl font-extrabold">
                {onlineUserIds.length}/{users.length}
              </span>
            </div>
            <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/20">
              <span className="text-[11px] uppercase font-bold text-white/80 block">
                Total Diskusi
              </span>
              <span className="text-2xl font-extrabold">{messages.length} Pesan</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri (5 kolom): Identitas Otomatis, Status Online & Form Kirim Pesan */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="p-3.5 rounded-xl bg-sibaa-green/10 border border-sibaa-green/30 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-sibaa-greenDark block">
                  Identitas Pengirim (Otomatis)
                </span>
                <p className="text-sm font-extrabold text-sibaa-slate truncate">
                  {currentUser?.name}
                </p>
                <p className="text-xs font-semibold text-sibaa-greenDark truncate">
                  {currentUser?.title} • Divisi {currentUser?.division}
                </p>
              </div>
              <UserCheck className="w-6 h-6 text-sibaa-green shrink-0" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sibaa-green" />
                  Tim & Status Online (Klik @Tag)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {users.map((u) => {
                  const isOnline = onlineUserIds.includes(u.id);
                  return (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200/80 bg-slate-50/60"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            isOnline
                              ? "bg-emerald-500 ring-2 ring-emerald-200"
                              : "bg-slate-300"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-sibaa-slate truncate">
                            {u.name}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {isOnline ? "Online" : "Offline"} • {u.division}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => insertMentionTag(u.name)}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-sibaa-green text-[11px] font-extrabold text-sibaa-greenDark shrink-0 transition"
                      >
                        @Tag
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="pt-3 border-t border-slate-100 space-y-3 relative"
            >
              {mentionCandidates.length > 0 && (
                <div className="rounded-xl border border-sibaa-green/40 bg-white p-1.5 shadow-lg space-y-1">
                  <span className="px-2.5 py-1 text-[10px] font-extrabold uppercase text-slate-400 block">
                    Pilih Rekan untuk @Tag
                  </span>
                  {mentionCandidates.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => insertMentionTag(u.name)}
                      className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-sibaa-bg text-left text-xs font-bold text-sibaa-slate"
                    >
                      <span>@{u.name}</span>
                      <span className="text-[10px] text-slate-500">
                        {u.division}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Tulis Pesan Antar Divisi *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      handleContentChange(
                        content + (content.endsWith(" ") || !content ? "@" : " @")
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-sibaa-green hover:underline"
                  >
                    <AtSign className="w-3 h-3" />
                    <span>Sisipkan @Tag</span>
                  </button>
                </div>
                <textarea
                  ref={textareaRef}
                  rows={4}
                  required
                  placeholder={`Tulis koordinasi atau info dari divisi ${
                    currentUser?.division || ""
                  } (ketik @ untuk tag rekan tim)...`}
                  value={content}
                  onChange={(e) => handleContentChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={sending || !content.trim()}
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

          {sortedAndFilteredMessages.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">
                Belum ada pesan pada kategori ini
              </p>
              <p className="text-xs text-slate-400">
                Tulis pesan di panel kiri untuk memulai percakapan antar divisi.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {sortedAndFilteredMessages.map((msg) => (
                <ChatBubbleCard
                  key={msg.id}
                  msg={msg}
                  divisions={divisions}
                  users={users}
                  currentUser={currentUser}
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
