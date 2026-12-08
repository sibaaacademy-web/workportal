"use client";

import React, { useMemo, useRef, useState } from "react";
import { Send, AtSign, Hash, MessageSquare, UserCheck } from "lucide-react";
import { ChatMessage, PortalUser } from "@/types/portal";

interface TeamChatSectionProps {
  messages: ChatMessage[];
  users: PortalUser[];
  currentUser: PortalUser;
  onlineUserIds: string[];
  onSendMessage: (channel: string, text: string, mentions: string[]) => void;
}

const CHANNELS = [
  "Umum",
  "Program & Operasional",
  "Marketing & Sosmed",
  "Akademik & Kurikulum",
];

export function TeamChatSection({
  messages,
  users,
  currentUser,
  onlineUserIds,
  onSendMessage,
}: TeamChatSectionProps) {
  const [activeChannel, setActiveChannel] = useState("Umum");
  const [text, setText] = useState("");
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const channelMessages = useMemo(() => {
    return messages.filter((m) => m.channel === activeChannel);
  }, [messages, activeChannel]);

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.division.toLowerCase().includes(q) ||
        u.title.toLowerCase().includes(q)
    );
  }, [mentionQuery, users]);

  const handleInputChange = (val: string) => {
    setText(val);
    const match = val.match(/(?:^|\s)@([a-zA-Z0-9_ ]*)$/);
    if (match) {
      setMentionQuery(match[1]);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMention = (userName: string) => {
    const replaced = text.replace(/(?:^|\s)@([a-zA-Z0-9_ ]*)$/, (full) => {
      const leadingSpace = full.startsWith(" ") ? " " : "";
      return `${leadingSpace}@${userName} `;
    });
    if (replaced === text) {
      setText((prev) => `${prev}${prev.endsWith(" ") || !prev ? "" : " "}@${userName} `);
    } else {
      setText(replaced);
    }
    setMentionQuery(null);
    inputRef.current?.focus();
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const mentionedNames: string[] = [];
    users.forEach((u) => {
      if (text.toLowerCase().includes(`@${u.name.toLowerCase()}`)) {
        mentionedNames.push(u.name);
      }
    });

    onSendMessage(activeChannel, text.trim(), mentionedNames);
    setText("");
    setMentionQuery(null);
  };

  const renderMessageText = (msgText: string) => {
    const sortedNames = [...users]
      .map((u) => u.name)
      .sort((a, b) => b.length - a.length)
      .map((n) => n.replace(/[.*+?^${}()|[\]\]/g, "\$&"));
    if (sortedNames.length === 0) return msgText;

    const regex = new RegExp(`(@(?:${sortedNames.join("|")}))`, "gi");
    const parts = msgText.split(regex);

    return parts.map((part, i) => {
      if (part.startsWith("@")) {
        const isMe = part.toLowerCase() === `@${currentUser.name.toLowerCase()}`;
        return (
          <span
            key={i}
            className={`inline-block rounded px-1.5 py-0.5 font-bold ${
              isMe ? "bg-amber-300 text-slate-950" : "bg-blue-100 text-blue-800"
            }`}
          >
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Sidebar Channel & Daftar User Online */}
      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Ruang Diskusi
          </h3>
          <div className="space-y-1">
            {CHANNELS.map((ch) => {
              const count = messages.filter((m) => m.channel === ch).length;
              return (
                <button
                  key={ch}
                  onClick={() => setActiveChannel(ch)}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    activeChannel === ch
                      ? "bg-[#0F2942] text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Hash className="h-4 w-4 opacity-75 shrink-0" />
                    <span className="truncate">{ch}</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${
                      activeChannel === ch
                        ? "bg-white/20 text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status Online User & Quick @Tag */}
        <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Status User Online ({onlineUserIds.length}/{users.length})
            </h3>
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
          </div>
          <div className="space-y-2">
            {users.map((u) => {
              const isOnline = onlineUserIds.includes(u.id);
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <div
                        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: u.avatarColor }}
                      >
                        {u.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${
                          isOnline ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {u.name} {u.id === currentUser.id && "(Anda)"}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">
                        {isOnline ? "● Online" : "Offline"} • {u.division}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => insertMention(u.name)}
                    className="ml-2 shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-[#0F2942] hover:bg-slate-100"
                    title={`Tag @${u.name}`}
                  >
                    @Tag
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Area Chat Utama (Identitas Otomatis dari Akun Login) */}
      <div className="flex flex-col rounded-2xl bg-white shadow-sm border border-slate-200 lg:col-span-8 h-[570px]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#C81E1E]" />
            <div>
              <h3 className="text-sm font-bold text-[#0F2942]"># {activeChannel}</h3>
              <p className="text-[11px] text-slate-500">
                Ketik <code className="rounded bg-slate-100 px-1">@Nama</code> untuk menyebut rekan tim
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
            <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
            Identitas Otomatis: {currentUser.name} ({currentUser.division})
          </div>
        </div>

        {/* Feed Pesan */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-slate-50/40">
          {channelMessages.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Belum ada pesan di saluran #{activeChannel}.
            </div>
          ) : (
            channelMessages.map((msg) => {
              const isOwn = msg.senderId === currentUser.id;
              const isMentioned = msg.mentions?.some(
                (m) => m.toLowerCase() === currentUser.name.toLowerCase()
              );
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
                >
                  <div className="flex flex-wrap items-center gap-1.5 mb-1 px-1">
                    <span className="text-xs font-bold text-slate-800">{msg.senderName}</span>
                    <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                      {msg.senderTitle || msg.senderRole} • {msg.senderDivision}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(msg.createdAt).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                      isOwn
                        ? "bg-[#0F2942] text-white rounded-tr-xs"
                        : isMentioned
                        ? "bg-amber-50 text-slate-900 border-2 border-amber-300 rounded-tl-xs"
                        : "bg-white text-slate-800 border border-slate-200 rounded-tl-xs"
                    }`}
                  >
                    {renderMessageText(msg.text)}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Input Chat Langsung (Tanpa Konfirmasi Identitas Manual) */}
        <div className="relative border-t border-slate-200 p-3.5 bg-white rounded-b-2xl">
          {mentionCandidates.length > 0 && (
            <div className="absolute bottom-full left-4 mb-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-20">
              <p className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">
                Tag Rekan Tim
              </p>
              {mentionCandidates.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => insertMention(u.name)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <span>@{u.name}</span>
                  <span className="text-[10px] text-slate-400 truncate max-w-[130px]">
                    {u.division}
                  </span>
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSend} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleInputChange(text + (text.endsWith(" ") || !text ? "@" : " @"))}
              className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942]"
              title="Sisipkan @Tag User"
            >
              <AtSign className="h-4 w-4" />
            </button>
            <input
              ref={inputRef}
              type="text"
              value={text}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder={`Kirim pesan sebagai ${currentUser.name} ke #${activeChannel} (ketik @ untuk tag)...`}
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-[#0F2942] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C81E1E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9B1C1C] transition"
            >
              <Send className="h-4 w-4" /> Kirim
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
