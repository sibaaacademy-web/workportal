"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  FolderKanban,
  MessageSquare,
  CalendarClock,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Plus,
  ExternalLink,
  Trash2,
  Pin,
  LogOut,
  Bell,
  Sparkles,
  PieChart,
  Lock,
  Menu,
  X,
} from "lucide-react";
import { DEFAULT_PORTAL_DATA } from "@/lib/defaultData";
import {
  DeadlineItem,
  DriveLinkItem,
  PortalData,
  PortalUser,
  TaskItem,
} from "@/types/portal";
import { SibaaLogo } from "./SibaaLogo";
import { TaskProgressSection } from "./TaskProgressSection";
import { TeamChatSection } from "./TeamChatSection";
import { AdminSettingsSection } from "./AdminSettingsSection";

type ActiveTab = "workspace" | "tasks" | "chat" | "deadlines" | "settings";

export function PortalClient() {
  const [data, setData] = useState<PortalData>(DEFAULT_PORTAL_DATA);
  const [storageMode, setStorageMode] = useState<string>("loading...");
  const [loading, setLoading] = useState<boolean>(true);

  // Auth State
  const [currentUser, setCurrentUser] = useState<PortalUser | null>(null);
  const [selectedLoginUserId, setSelectedLoginUserId] = useState<string>("usr-isnandar");
  const [pinInput, setPinInput] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");

  // Navigation & Collapsible Sidebar
  const [activeTab, setActiveTab] = useState<ActiveTab>("workspace");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Workspace Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("ALL");
  const [onlyRecentFilter, setOnlyRecentFilter] = useState(false);

  // Modal Tambah File / Tautan (Terkunci sesuai divisi user!)
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkCategory, setLinkCategory] = useState<DriveLinkItem["category"]>("Spreadsheet");
  const [linkDesc, setLinkDesc] = useState("");

  // Modal Tambah Timeline Deadline (Khusus Advisor & Admin)
  const [showDeadlineModal, setShowDeadlineModal] = useState(false);
  const [dlTitle, setDlTitle] = useState("");
  const [dlDivision, setDlDivision] = useState(DEFAULT_PORTAL_DATA.divisions[0]);
  const [dlDate, setDlDate] = useState("2026-12-31");
  const [dlNotes, setDlNotes] = useState("");

  const fetchPortalData = useCallback(async () => {
    try {
      const res = await fetch("/api/portal", { cache: "no-store" });
      const json = await res.json();
      if (json.data) {
        setData(json.data);
        setStorageMode(json.storage || "upstash-redis");
      }
    } catch (err) {
      console.error("Gagal memuat data portal:", err);
      setStorageMode("offline-local");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPortalData();
  }, [fetchPortalData]);

  // Polling periodik agar status online user, chat, dan tugas selalu tersinkronisasi antar perangkat
  useEffect(() => {
    if (!currentUser) return;
    const syncInterval = setInterval(() => {
      fetchPortalData();
    }, 15000);
    return () => clearInterval(syncInterval);
  }, [currentUser, fetchPortalData]);

  const persistPortalData = useCallback(
    async (nextData: PortalData, logAction?: { action: string; target: string }) => {
      let finalData: PortalData = { ...nextData, updatedAt: new Date().toISOString() };
      if (logAction && currentUser) {
        finalData = {
          ...finalData,
          activities: [
            {
              id: `act-${Date.now()}`,
              actorName: currentUser.name,
              actorDivision: currentUser.division,
              action: logAction.action,
              target: logAction.target,
              createdAt: new Date().toISOString(),
            },
            ...finalData.activities.slice(0, 29),
          ],
        };
      }

      setData(finalData);
      try {
        const res = await fetch("/api/portal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: finalData }),
        });
        const json = await res.json();
        if (json.storage) setStorageMode(json.storage);
      } catch (err) {
        console.error("Gagal menyimpan data ke server:", err);
      }
    },
    [currentUser]
  );

  // Heartbeat kehadiran online user ke Redis
  useEffect(() => {
    if (!currentUser) return;
    const sendHeartbeat = async () => {
      try {
        const res = await fetch("/api/portal", { cache: "no-store" });
        const json = await res.json();
        const latest: PortalData = json.data || data;
        const nowIso = new Date().toISOString();
        const updatedUsers = latest.users.map((u) =>
          u.id === currentUser.id ? { ...u, lastSeen: nowIso, isOnline: true } : u
        );
        await fetch("/api/portal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: { ...latest, users: updatedUsers } }),
        });
        setData((prev) => ({ ...prev, users: updatedUsers }));
      } catch {
        // abaikan jika offline sementara
      }
    };

    const hbTimer = setInterval(sendHeartbeat, 25000);
    return () => clearInterval(hbTimer);
  }, [currentUser]);

  // Hitung daftar ID user yang sedang Online (aktif dalam 2 menit terakhir & tidak logout)
  const onlineUserIds = useMemo(() => {
    const now = Date.now();
    return data.users
      .filter((u) => {
        if (currentUser && u.id === currentUser.id) return true;
        if (u.isOnline === false) return false;
        if (!u.lastSeen) return false;
        return now - new Date(u.lastSeen).getTime() < 2 * 60 * 1000;
      })
      .map((u) => u.id);
  }, [data.users, currentUser]);

  const mentionCount = useMemo(() => {
    if (!currentUser) return 0;
    return data.messages.filter((m) =>
      m.mentions?.some((name) => name.toLowerCase() === currentUser.name.toLowerCase())
    ).length;
  }, [data.messages, currentUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUser = data.users.find((u) => u.id === selectedLoginUserId);
    if (!targetUser) {
      setLoginError("Pilih akun terlebih dahulu.");
      return;
    }
    if (targetUser.pin !== pinInput.trim()) {
      setLoginError("PIN salah. Periksa kembali PIN Anda.");
      return;
    }

    const nowIso = new Date().toISOString();
    const loggedInUser: PortalUser = { ...targetUser, lastSeen: nowIso, isOnline: true };
    setCurrentUser(loggedInUser);
    setPinInput("");
    setLoginError("");

    const nextUsers = data.users.map((u) => (u.id === loggedInUser.id ? loggedInUser : u));
    await persistPortalData({ ...data, users: nextUsers });
  };

  const handleLogout = async () => {
    if (currentUser) {
      const nextUsers = data.users.map((u) =>
        u.id === currentUser.id ? { ...u, isOnline: false } : u
      );
      await persistPortalData({ ...data, users: nextUsers });
    }
    setCurrentUser(null);
  };

  // Filter Dokumen & Tautan
  const filteredLinks = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 86400000;
    return data.links
      .filter((item) => {
        if (divisionFilter !== "ALL" && item.division !== divisionFilter) return false;
        if (onlyRecentFilter && new Date(item.createdAt).getTime() < sevenDaysAgo) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            item.title.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.division.toLowerCase().includes(q) ||
            item.addedBy.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [data.links, divisionFilter, onlyRecentFilter, searchQuery]);

  const divisionBreakdown = useMemo(() => {
    const total = data.links.length || 1;
    return data.divisions.map((div) => {
      const count = data.links.filter((l) => l.division === div).length;
      return {
        division: div,
        count,
        percent: Math.round((count / total) * 100),
      };
    });
  }, [data.divisions, data.links]);

  // Tambah file/tautan: OTOMATIS sesuai divisi user yang login!
  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTitle.trim() || !linkUrl.trim() || !currentUser) return;
    const formattedUrl = linkUrl.startsWith("http") ? linkUrl.trim() : `https://${linkUrl.trim()}`;
    const newItem: DriveLinkItem = {
      id: `lnk-${Date.now()}`,
      title: linkTitle.trim(),
      url: formattedUrl,
      division: currentUser.division, // Terkunci otomatis sesuai divisi user
      category: linkCategory,
      description: linkDesc.trim(),
      addedBy: currentUser.name,
      addedByDivision: currentUser.division,
      createdAt: new Date().toISOString(),
      pinned: false,
    };
    persistPortalData(
      { ...data, links: [newItem, ...data.links] },
      { action: `menambahkan file divisi ${currentUser.division}:`, target: newItem.title }
    );
    setLinkTitle("");
    setLinkUrl("");
    setLinkDesc("");
    setShowLinkModal(false);
  };

  // Advisor & Admin dapat membuat timeline deadline pekerjaan
  const canCreateDeadline = currentUser?.role === "Advisor" || currentUser?.role === "Admin";

  const handleAddDeadline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlTitle.trim() || !currentUser || !canCreateDeadline) return;
    const newDl: DeadlineItem = {
      id: `dl-${Date.now()}`,
      title: dlTitle.trim(),
      division: dlDivision,
      targetDate: dlDate,
      notes: dlNotes.trim(),
      createdBy: currentUser.name,
      createdByRole: currentUser.role,
    };
    persistPortalData(
      { ...data, deadlines: [...data.deadlines, newDl] },
      { action: "membuat timeline deadline pekerjaan", target: `${newDl.title} (${newDl.division})` }
    );
    setDlTitle("");
    setDlNotes("");
    setShowDeadlineModal(false);
  };

  // Halaman Login
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0F2942] via-[#153657] to-[#091929] p-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl border border-white/10">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C81E1E] text-white shadow-lg">
              <Lock className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#0F2942]">Sibaa Portal v11</h1>
            <p className="text-xs text-slate-500 mt-1">
              Masuk dengan akun & PIN divisi Anda
            </p>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Menghubungkan ke database Sibaa Academy...
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Pilih Akun Tim
                </label>
                <select
                  value={selectedLoginUserId}
                  onChange={(e) => {
                    setSelectedLoginUserId(e.target.value);
                    setLoginError("");
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:border-[#0F2942] focus:bg-white focus:outline-none"
                >
                  {data.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.title} ({u.division})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Masukkan PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setLoginError("");
                  }}
                  placeholder="••••"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-center text-lg font-mono tracking-[0.4em] text-slate-900 focus:border-[#0F2942] focus:bg-white focus:outline-none"
                />
              </div>

              {loginError && (
                <p className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 text-center">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0F2942] py-3 text-sm font-bold text-white shadow-md hover:bg-[#1B3B5A] transition"
              >
                Masuk ke Portal
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: "workspace",
      label: "File & Drive Divisi",
      icon: <LayoutDashboard className="h-5 w-5 shrink-0" />,
      badge: data.links.length,
    },
    {
      id: "tasks",
      label: "Tugas & Respon Divisi",
      icon: <FolderKanban className="h-5 w-5 shrink-0" />,
      badge: data.tasks.filter((t) => t.status !== "Selesai").length,
    },
    {
      id: "chat",
      label: "Room Chat & @Tag",
      icon: <MessageSquare className="h-5 w-5 shrink-0" />,
      badge: mentionCount > 0 ? mentionCount : undefined,
    },
    {
      id: "deadlines",
      label: "Timeline Deadline",
      icon: <CalendarClock className="h-5 w-5 shrink-0" />,
      badge: data.deadlines.length,
    },
    {
      id: "settings",
      label: "User, Divisi & Backup",
      icon: <Settings className="h-5 w-5 shrink-0" />,
    },
  ];

  return (
    <div className="min-h-screen flex bg-[#F1F5F9]">
      {/* Sidebar Desktop Collapsible */}
      <aside
        className={`hidden md:flex flex-col justify-between bg-[#0F2942] text-white transition-all duration-300 shrink-0 ${
          sidebarCollapsed ? "w-20" : "w-72"
        }`}
      >
        <div className="p-4 space-y-6">
          <div className="flex items-center justify-between">
            <SibaaLogo collapsed={sidebarCollapsed} />
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition"
              title={sidebarCollapsed ? "Perluas Sidebar" : "Perkecil Sidebar"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <PanelLeftClose className="h-5 w-5" />
              )}
            </button>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[#C81E1E] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3 overflow-hidden">
                    {item.icon}
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        active ? "bg-white/20 text-white" : "bg-white/10 text-slate-200"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Indikator Online User Real-Time di Sidebar */}
          {!sidebarCollapsed && (
            <div className="rounded-2xl bg-white/5 p-3.5 border border-white/10">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  User Online ({onlineUserIds.length}/{data.users.length})
                </span>
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <div className="space-y-2">
                {data.users.map((u) => {
                  const isOnline = onlineUserIds.includes(u.id);
                  return (
                    <div key={u.id} className="flex items-center justify-between text-xs gap-2">
                      <span className="flex items-center gap-2 truncate text-slate-200">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            isOnline ? "bg-emerald-400" : "bg-slate-500"
                          }`}
                        />
                        <span className="truncate font-medium">{u.name}</span>
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[110px]">
                        {u.division}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Profil User Aktif */}
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ring-2 ring-emerald-400"
                style={{ backgroundColor: currentUser.avatarColor }}
              >
                {currentUser.name.slice(0, 2).toUpperCase()}
              </div>
              {!sidebarCollapsed && (
                <div className="overflow-hidden">
                  <p className="truncate text-xs font-bold text-white">{currentUser.name}</p>
                  <p className="truncate text-[10px] text-emerald-300">
                    ● Online • {currentUser.division}
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              title="Keluar / Ganti Akun"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative flex w-72 flex-col justify-between bg-[#0F2942] p-4 text-white z-10">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <SibaaLogo />
                <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-slate-300">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1.5">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      activeTab === item.id ? "bg-[#C81E1E] text-white" : "text-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      {item.label}
                    </span>
                  </button>
                ))}
              </nav>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-semibold text-white"
            >
              <LogOut className="h-4 w-4" /> Keluar ({currentUser.name})
            </button>
          </div>
        </div>
      )}

      {/* Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold text-[#0F2942]">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500">
                {currentUser.title} • Divisi {currentUser.division}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab("chat")}
              className="relative rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100"
              title="Mention & Pesan Tim"
            >
              <Bell className="h-4 w-4" />
              {mentionCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C81E1E] text-[10px] font-bold text-white">
                  {mentionCount}
                </span>
              )}
            </button>

            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-bold text-slate-800">{currentUser.name}</span>
              <span className="rounded bg-[#0F2942] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {currentUser.division}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* TAB 1: FILE & DRIVE DIVISI */}
          {activeTab === "workspace" && (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm border border-slate-200 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari file, spreadsheet, modul N4/N5, atau konten marketing..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-sm focus:border-[#0F2942] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={divisionFilter}
                    onChange={(e) => setDivisionFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    <option value="ALL">Semua Divisi</option>
                    {data.divisions.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => setOnlyRecentFilter(!onlyRecentFilter)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      onlyRecentFilter
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" /> File Baru
                  </button>

                  {/* Semua user dapat menambahkan file, otomatis sesuai divisinya */}
                  <button
                    onClick={() => setShowLinkModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5A]"
                  >
                    <Plus className="h-4 w-4" /> Tambah File ({currentUser.division})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8 content-start">
                  {filteredLinks.length === 0 ? (
                    <div className="sm:col-span-2 rounded-2xl bg-white p-10 text-center text-sm text-slate-500 border border-slate-200">
                      Tidak ada file/tautan yang cocok dengan filter saat ini.
                    </div>
                  ) : (
                    filteredLinks.map((item) => {
                      const canManageFile =
                        currentUser.role === "Admin" || item.division === currentUser.division;
                      return (
                        <div
                          key={item.id}
                          className="group flex flex-col justify-between rounded-2xl bg-white p-5 shadow-sm border border-slate-200 hover:border-[#0F2942]/40 hover:shadow-md transition"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <span className="rounded-lg bg-[#0F2942]/10 px-2.5 py-1 text-[11px] font-bold text-[#0F2942]">
                                {item.category}
                              </span>
                              <div className="flex items-center gap-1">
                                {canManageFile && (
                                  <>
                                    <button
                                      onClick={() => {
                                        const updated = data.links.map((l) =>
                                          l.id === item.id ? { ...l, pinned: !l.pinned } : l
                                        );
                                        persistPortalData({ ...data, links: updated });
                                      }}
                                      className={`rounded p-1 ${
                                        item.pinned
                                          ? "text-[#C81E1E]"
                                          : "text-slate-300 hover:text-slate-600"
                                      }`}
                                      title="Sematkan File"
                                    >
                                      <Pin className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      onClick={() =>
                                        persistPortalData(
                                          {
                                            ...data,
                                            links: data.links.filter((l) => l.id !== item.id),
                                          },
                                          { action: "menghapus file", target: item.title }
                                        )
                                      }
                                      className="rounded p-1 text-slate-300 hover:text-red-600"
                                      title="Hapus File"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0F2942]">
                              {item.title}
                            </h3>
                            <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                              {item.description || "Dokumen divisi Sibaa Academy"}
                            </p>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-[#0F2942] truncate">
                                {item.division}
                              </p>
                              <p className="text-[10px] text-slate-400">Oleh {item.addedBy}</p>
                            </div>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0F2942] hover:bg-[#0F2942] hover:text-white transition"
                            >
                              Buka <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Kolom Kanan: Distribusi Divisi & Aktivitas */}
                <div className="space-y-4 lg:col-span-4">
                  <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
                    <h3 className="text-sm font-bold text-[#0F2942] flex items-center gap-2 mb-3">
                      <PieChart className="h-4 w-4 text-[#C81E1E]" />
                      Distribusi File per Divisi
                    </h3>
                    <div className="space-y-3">
                      {divisionBreakdown.map((d) => (
                        <div key={d.division}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium text-slate-700 truncate pr-2">
                              {d.division}
                            </span>
                            <span className="font-bold text-slate-900">{d.count}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0F2942]"
                              style={{ width: `${d.percent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
                    <h3 className="text-sm font-bold text-[#0F2942] mb-3">Log Aktivitas Tim</h3>
                    <div className="space-y-2.5 max-h-60 overflow-y-auto">
                      {data.activities.slice(0, 8).map((act) => (
                        <div
                          key={act.id}
                          className="text-xs border-l-2 border-[#C81E1E] pl-2.5 py-0.5"
                        >
                          <p className="text-slate-700">
                            <strong className="text-slate-900">{act.actorName}</strong> {act.action}{" "}
                            <span className="font-semibold text-[#0F2942]">{act.target}</span>
                          </p>
                          <span className="text-[10px] text-slate-400">
                            {new Date(act.createdAt).toLocaleString("id-ID")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TUGAS & RESPON DIVISI */}
          {activeTab === "tasks" && (
            <TaskProgressSection
              tasks={data.tasks}
              divisions={data.divisions}
              currentUser={currentUser}
              onAddTask={(newTask) => {
                const created: TaskItem = {
                  ...newTask,
                  id: `tsk-${Date.now()}`,
                  responses: [],
                  updatedAt: new Date().toISOString(),
                };
                persistPortalData(
                  { ...data, tasks: [created, ...data.tasks] },
                  {
                    action: `memberikan tugas ke divisi ${created.division}:`,
                    target: created.title,
                  }
                );
              }}
              onUpdateTask={(updatedTask, logText) => {
                const nextTasks = data.tasks.map((t) =>
                  t.id === updatedTask.id ? updatedTask : t
                );
                persistPortalData(
                  { ...data, tasks: nextTasks },
                  logText ? { action: logText, target: "" } : undefined
                );
              }}
              onDeleteTask={(id) => {
                const target = data.tasks.find((t) => t.id === id);
                persistPortalData(
                  { ...data, tasks: data.tasks.filter((t) => t.id !== id) },
                  { action: "menghapus tugas", target: target?.title || id }
                );
              }}
            />
          )}

          {/* TAB 3: ROOM CHAT OTOMATIS + @TAG */}
          {activeTab === "chat" && (
            <TeamChatSection
              messages={data.messages}
              users={data.users}
              currentUser={currentUser}
              onlineUserIds={onlineUserIds}
              onSendMessage={(channel, text, mentions) => {
                const newMsg = {
                  id: `msg-${Date.now()}`,
                  senderId: currentUser.id,
                  senderName: currentUser.name,
                  senderTitle: currentUser.title,
                  senderDivision: currentUser.division,
                  senderRole: currentUser.role,
                  channel,
                  text,
                  mentions,
                  createdAt: new Date().toISOString(),
                };
                persistPortalData({
                  ...data,
                  messages: [...data.messages, newMsg],
                });
              }}
            />
          )}

          {/* TAB 4: TIMELINE DEADLINE PEKERJAAN (ADVISOR & ADMIN) */}
          {activeTab === "deadlines" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
                <div>
                  <h2 className="text-lg font-bold text-[#0F2942]">Timeline Deadline Pekerjaan</h2>
                  <p className="text-xs text-slate-500">
                    Advisor dan Manajer (Admin) menetapkan target waktu penyelesaian pekerjaan tiap divisi
                  </p>
                </div>
                {canCreateDeadline && (
                  <button
                    onClick={() => setShowDeadlineModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3B5A]"
                  >
                    <Plus className="h-4 w-4" /> Buat Timeline Deadline
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {data.deadlines.map((dl) => {
                  const daysLeft = Math.ceil(
                    (new Date(dl.targetDate).getTime() - Date.now()) / 86400000
                  );
                  return (
                    <div
                      key={dl.id}
                      className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="rounded-lg bg-[#0F2942]/10 px-2.5 py-1 text-[11px] font-bold text-[#0F2942]">
                            {dl.division}
                          </span>
                          <span
                            className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                              daysLeft < 0
                                ? "bg-red-100 text-red-700"
                                : daysLeft <= 14
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {daysLeft < 0
                              ? `Lewat ${Math.abs(daysLeft)} hari`
                              : `${daysLeft} hari lagi`}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">{dl.title}</h3>
                        <p className="mt-1 text-xs text-slate-600">{dl.notes}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          Deadline: <strong>{dl.targetDate}</strong> • Dibuat oleh{" "}
                          <strong>{dl.createdBy}</strong> ({dl.createdByRole})
                        </span>
                        {canCreateDeadline && (
                          <button
                            onClick={() =>
                              persistPortalData({
                                ...data,
                                deadlines: data.deadlines.filter((d) => d.id !== dl.id),
                              })
                            }
                            className="text-slate-400 hover:text-red-600"
                            title="Hapus Deadline"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: ADMIN, USER & BACKUP */}
          {activeTab === "settings" && (
            <AdminSettingsSection
              data={data}
              currentUser={currentUser}
              storageMode={storageMode}
              onUpdateData={persistPortalData}
            />
          )}
        </main>
      </div>

      {/* Modal Tambah File (Otomatis terkunci pada divisi user yang login) */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0F2942] mb-1">Tambah File / Tautan Drive</h3>
            <p className="text-xs text-slate-500 mb-4">
              File otomatis tersimpan ke divisi Anda: <strong>{currentUser.division}</strong>
            </p>
            <form onSubmit={handleAddLink} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Divisi (Terkunci Sesuai Akun)
                </label>
                <input
                  type="text"
                  disabled
                  value={currentUser.division}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 cursor-not-allowed"
                />
              </div>

              <input
                type="text"
                required
                placeholder="Judul File / Dokumen / Folder"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="url"
                required
                placeholder="https://drive.google.com/... atau https://docs.google.com/..."
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={linkCategory}
                onChange={(e) => setLinkCategory(e.target.value as DriveLinkItem["category"])}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="Spreadsheet">Spreadsheet</option>
                <option value="Dokumen">Dokumen</option>
                <option value="Presentasi">Presentasi</option>
                <option value="Folder">Folder</option>
                <option value="Form & Lainnya">Form & Lainnya</option>
              </select>
              <textarea
                rows={2}
                placeholder="Deskripsi singkat isi file..."
                value={linkDesc}
                onChange={(e) => setLinkDesc(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLinkModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white"
                >
                  Simpan File Divisi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Timeline Deadline (Advisor & Admin) */}
      {showDeadlineModal && canCreateDeadline && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#0F2942] mb-4">Buat Timeline Deadline Pekerjaan</h3>
            <form onSubmit={handleAddDeadline} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Judul Target / Milestone Pekerjaan"
                value={dlTitle}
                onChange={(e) => setDlTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={dlDivision}
                onChange={(e) => setDlDivision(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {data.divisions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={dlDate}
                onChange={(e) => setDlDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Catatan instruksi deadline..."
                value={dlNotes}
                onChange={(e) => setDlNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeadlineModal(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white"
                >
                  Simpan Timeline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
