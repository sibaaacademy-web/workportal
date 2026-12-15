"use client";

import React, { useState, useMemo, useRef } from "react";
import { formatLastActive } from "../lib/formatters";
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
  AtSign,
  Users,
  ShieldCheck,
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

function renderMessageWithMentions(text, users = []) {
  if (!text) return null;
  const userNames = users.map((u) => u.name).filter(Boolean);
  if (userNames.length === 0) return text;

  const escapedNames = userNames
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(@(?:${escapedNames.join("|")}))\\b`, "gi");

  const parts = text.split(regex);
  return parts.map((part, i) => {
    if (part.startsWith("@")) {
      return (
        <span
          key={i}
          className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-sibaa-orange/15 text-sibaa-orangeDark font-extrabold"
        >
          {part}
        </span>
      );
    }
    return part;
  });
}

function ChatBubbleCard({
  msg,
  currentUser,
  users,
  divisions,
  isAdmin,
  onTogglePin,
  onDelete,
  onQuickMention,
}) {
  const [expanded, setExpanded] = useState(false);
  const isLong = msg.content.length > 260 || msg.content.split("\n").length > 4;

  const divObj = divisions.find((d) => d.name === msg.senderDivision);
  const badgeColor =
    msg.senderRole === "admin"
      ? "#1E293B"
      : msg.senderRole === "advisor"
      ? "#7C3AED"
      : divObj?.color || "#73A270";

  const isMentionedMe =
    currentUser?.name &&
    (msg.mentions?.some(
      (m) => m.toLowerCase() === currentUser.name.toLowerCase()
    ) ||
      msg.content
        .toLowerCase()
        .includes(`@${currentUser.name.toLowerCase()}`));

  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
        isMentionedMe
          ? "bg-gradient-to-r from-amber-50/90 to-white border-sibaa-orange/50 ring-1 ring-sibaa-orange/20 shadow-xs"
          : msg.pinned
          ? "bg-gradient-to-r from-sibaa-green/[0.04] to-white border-sibaa-green/40 shadow-xs"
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
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-extrabold text-sibaa-slate truncate">
                {msg.sender}
              </span>
              {msg.senderTitle && (
                <span className="text-[11px] font-semibold text-slate-500">
                  ({msg.senderTitle})
                </span>
              )}
              {msg.senderDivision && (
                <span
                  className="text-[10px] font-bold px-2.5 py-0.5 rounded-full text-white"
                  style={{ backgroundColor: badgeColor }}
                >
                  {msg.senderDivision}
                </span>
              )}
              {isMentionedMe && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sibaa-orange text-white">
                  <AtSign className="w-2.5 h-2.5" />
                  Menyebut Anda
                </span>
              )}
              {msg.pinned && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sibaa-green/15 text-sibaa-greenDark">
                  <Pin className="w-2.5 h-2.5" />
                  PINNED
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3" />
              {formatMsgTime(msg.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {msg.sender !== currentUser?.name && (
            <button
              type="button"
              onClick={() => onQuickMention(msg.sender)}
              title={`Balas / Mention @${msg.sender}`}
              className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:text-sibaa-orange hover:bg-sibaa-orange/10 transition"
            >
              @{msg.sender}
            </button>
          )}
          {isAdmin && (
            <>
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
            </>
          )}
        </div>
      </div>

      <div
        className={`text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed break-words pl-12 ${
          !expanded && isLong ? "line-clamp-4" : ""
        }`}
      >
        {renderMessageWithMentions(msg.content, users)}
      </div>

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
  currentUser,
  users = [],
  presence = {},
  messages = [],
  divisions = [],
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

  const isUserOnline = (userId) => {
    if (userId === currentUser?.id) return true;
    const ts = presence?.[userId];
    if (!ts) return false;
    return Date.now() - new Date(ts).getTime() <= 2 * 60 * 1000;
  };

  const onlineCount = useMemo(
    () => users.filter((u) => isUserOnline(u.id)).length,
    [users, presence, currentUser]
  );

  const sortedAndFilteredMessages = useMemo(() => {
    const filtered = messages.filter((m) => {
      if (filterDivision === "Semua") return true;
      if (filterDivision === "Mentions") {
        return (
          currentUser?.name &&
          m.content.toLowerCase().includes(`@${currentUser.name.toLowerCase()}`)
        );
      }
      return m.senderDivision === filterDivision;
    });

    return [...filtered].sort((a, b) => {
      if (Boolean(b.pinned) !== Boolean(a.pinned)) {
        return Number(b.pinned) - Number(a.pinned);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [messages, filterDivision, currentUser]);

  const mentionSuggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.division || "").toLowerCase().includes(q)
    );
  }, [mentionQuery, users]);

  const handleContentChange = (e) => {
    const val = e.target.value;
    setContent(val);

    const cursor = e.target.selectionStart || val.length;
    const textBeforeCursor = val.slice(0, cursor);
    const match = textBeforeCursor.match(/(?:^|\s)@([a-zA-Z0-9_]*)$/);
    if (match) {
      setMentionQuery(match[1]);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (userName) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setContent((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}@${userName} `);
      setMentionQuery(null);
      return;
    }

    const cursor = textarea.selectionStart || content.length;
    const before = content.slice(0, cursor);
    const after = content.slice(cursor);

    const replacedBefore = before.replace(/(?:^|\s)@[a-zA-Z0-9_]*$/, (m) => {
      const prefix = m.startsWith(" ") || m.startsWith("\n") ? m[0] : "";
      return `${prefix}@${userName} `;
    });

    const finalBefore =
      replacedBefore === before
        ? `${before}${before && !before.endsWith(" ") ? " " : ""}@${userName} `
        : replacedBefore;

    setContent(finalBefore + after);
    setMentionQuery(null);
    setTimeout(() => {
      textarea.focus();
    }, 10);
  };

  const extractMentions = (text) => {
    const found = [];
    users.forEach((u) => {
      if (text.toLowerCase().includes(`@${u.name.toLowerCase()}`)) {
        found.push(u.name);
      }
    });
    return found;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() || !currentUser) return;
    setSending(true);
    try {
      const mentions = extractMentions(content);
      await onSendMessage(content.trim(), mentions);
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
              KOMUNIKASI ANTAR DIVISI & MENTION REAL-TIME
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Room Chat Tim Sibaa Academy
            </h1>
            <p className="text-xs sm:text-sm text-white/90 mt-1 max-w-2xl leading-relaxed">
              Identitas pengirim terhubung otomatis dengan akun Anda. Ketik <strong>@Nama</strong> atau klik nama rekan tim untuk me-mention langsung.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/20 text-center">
              <span className="text-[10px] uppercase font-bold text-white/80 block">
                User Online
              </span>
              <span className="text-xl font-extrabold text-emerald-200">
                {onlineCount} / {users.length}
              </span>
            </div>
            <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-4 py-3 border border-white/20 text-center">
              <span className="text-[10px] uppercase font-bold text-white/80 block">
                Total Pesan
              </span>
              <span className="text-xl font-extrabold">{messages.length}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri (5 kolom): Identitas Otomatis + Online Users + Composer */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
          {/* Kartu Identitas Otomatis & Form Chat */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="p-3.5 rounded-2xl bg-sibaa-bg border border-sibaa-mint/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-11 h-11 rounded-2xl bg-sibaa-green text-white flex items-center justify-center font-extrabold text-sm shadow-2xs">
                    {(currentUser?.name || "U").slice(0, 2).toUpperCase()}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold text-sibaa-slate truncate">
                      {currentUser?.name}
                    </span>
                    <ShieldCheck className="w-4 h-4 text-sibaa-green shrink-0" />
                  </div>
                  <p className="text-xs font-semibold text-sibaa-greenDark truncate">
                    {currentUser?.title} • {currentUser?.division}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                Online
              </span>
            </div>

            {/* Quick Tag User Chips */}
            <div>
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 mb-1.5">
                <AtSign className="w-3.5 h-3.5 text-sibaa-orange" />
                <span>Tag Rekan Tim:</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {users
                  .filter((u) => u.id !== currentUser?.id)
                  .map((u) => {
                    const online = isUserOnline(u.id);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => insertMention(u.name)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-sibaa-orange/15 text-xs font-bold text-slate-700 hover:text-sibaa-orangeDark transition"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            online ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        />
                        <span>@{u.name}</span>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Form Tulis Pesan */}
            <form onSubmit={handleSubmit} className="space-y-3 relative">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Tulis Pesan Koordinasi *
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {content.length} karakter
                  </span>
                </div>
                <textarea
                  ref={textareaRef}
                  rows={4}
                  required
                  placeholder={`Ketik pesan sebagai ${currentUser?.name}... (gunakan @ untuk mention user)`}
                  value={content}
                  onChange={handleContentChange}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green resize-y"
                />

                {/* Autocomplete Dropdown saat mengetik @ */}
                {mentionQuery !== null && mentionSuggestions.length > 0 && (
                  <div className="mt-1.5 bg-white rounded-xl border border-slate-200 shadow-lg divide-y divide-slate-100 overflow-hidden z-20">
                    {mentionSuggestions.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => insertMention(u.name)}
                        className="w-full px-3.5 py-2 text-left hover:bg-sibaa-bg flex items-center justify-between gap-2 transition"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isUserOnline(u.id)
                                ? "bg-emerald-500"
                                : "bg-slate-300"
                            }`}
                          />
                          <span className="text-xs font-extrabold text-sibaa-slate">
                            @{u.name}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            ({u.title})
                          </span>
                        </div>
                        <span className="text-[10px] font-bold text-sibaa-greenDark">
                          {u.division}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={sending || !content.trim()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark disabled:bg-slate-300 text-white text-sm font-bold shadow-sm transition"
              >
                <Send className="w-4 h-4" />
                <span>{sending ? "Mengirim..." : "Kirim Pesan"}</span>
              </button>
            </form>
          </div>

          {/* Kartu Daftar User Online & Offline */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sibaa-green" />
                <span>Status Tim ({onlineCount} Online)</span>
              </h3>
            </div>
            <div className="space-y-2">
              {users.map((u) => {
                const lastTs = u.id === currentUser?.id ? new Date().toISOString() : (presence?.[u.id] || u.lastActiveAt || u.lastSeen);
                const activeStatus = formatLastActive(lastTs);
                const online = activeStatus.isOnline;
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50/80 border border-slate-100"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <div className="w-8 h-8 rounded-lg bg-sibaa-slate text-white flex items-center justify-center font-extrabold text-[11px]">
                          {u.name.slice(0, 2).toUpperCase()}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                            online ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-sibaa-slate truncate">
                          {u.name}{" "}
                          {u.id === currentUser?.id && (
                            <span className="text-[10px] font-bold text-sibaa-green">
                              (Anda)
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {u.title} • {u.division}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                        online
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-200/70 text-slate-500"
                      }`}
                    >
                      {activeStatus.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Kolom Kanan (7 kolom): Feed Percakapan */}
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
              Semua ({messages.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterDivision("Mentions")}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                filterDivision === "Mentions"
                  ? "bg-sibaa-orange text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              @{currentUser?.name}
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
                Belum ada pesan pada filter ini
              </p>
              <p className="text-xs text-slate-400">
                Mulai percakapan atau tag rekan tim Anda dari panel kiri.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {sortedAndFilteredMessages.map((msg) => (
                <ChatBubbleCard
                  key={msg.id}
                  msg={msg}
                  currentUser={currentUser}
                  users={users}
                  divisions={divisions}
                  isAdmin={isAdmin}
                  onTogglePin={onTogglePinMessage}
                  onDelete={onDeleteMessage}
                  onQuickMention={(name) => insertMention(name)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
