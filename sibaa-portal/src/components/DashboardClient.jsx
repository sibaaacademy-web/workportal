"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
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
  Bell,
  Clock,
  FolderPlus,
  MessageSquare,
  ShieldCheck,
  Copy,
  Check,
  RefreshCw,
  CloudCheck,
} from "lucide-react";
import DivisionPieChart from "./DivisionPieChart";
import MessageBoardModal from "./MessageBoardModal";
import DeadlineTracker from "./DeadlineTracker";
import AdminPanelModal from "./AdminPanelModal";

const DEFAULT_DIVISIONS = [
  { id: "div-1", name: "Akademik & Kurikulum", color: "#73A270" },
  { id: "div-2", name: "Marketing & Sosmed", color: "#FF6337" },
  { id: "div-3", name: "HR, Legal & Disnaker", color: "#3B82F6" },
  { id: "div-4", name: "Keuangan & Admin", color: "#F59E0B" },
  { id: "div-5", name: "Asrama & Operasional", color: "#7BB092" },
];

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
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
  return Date.now() - created <= threeDaysMs;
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

export default function DashboardClient({ initialRole }) {
  const [role, setRole] = useState(initialRole); // "admin" | "staff" | null
  const isAuthenticated = Boolean(role);
  const isAdmin = role === "admin";

  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [links, setLinks] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [divisions, setDivisions] = useState(DEFAULT_DIVISIONS);
  const [deadlines, setDeadlines] = useState([]);
  const [storageMode, setStorageMode] = useState("local");

  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState("divisions");
  const notifRef = useRef(null);

  const [loadingLinks, setLoadingLinks] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("Semua");
  const [copiedId, setCopiedId] = useState(null);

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
      fetchAllData();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  };

  const fetchAllData = async () => {
    setLoadingLinks(true);
    setSyncing(true);
    try {
      const res = await fetch("/api/links", { cache: "no-store" });
      if (res.status === 401) {
        setRole(null);
        return;
      }
      const data = await res.json();
      if (data.storage) setStorageMode(data.storage);
      if (data.links) {
        setLinks(data.links);
        localStorage.setItem("sibaa_backup_links", JSON.stringify(data.links));
      }
      if (data.messages) {
        setMessages(data.messages);
        localStorage.setItem("sibaa_backup_messages", JSON.stringify(data.messages));
      }
      if (data.divisions && data.divisions.length > 0) {
        setDivisions(data.divisions);
      }
      if (data.deadlines) {
        setDeadlines(data.deadlines);
      }
      if (data.notifications) {
        setNotifications(data.notifications);
        const lastSeen = localStorage.getItem("sibaa_last_seen_notif");
        if (!lastSeen) {
          setUnreadCount(data.notifications.length);
        } else {
          const newOnes = data.notifications.filter(
            (n) => new Date(n.timestamp).getTime() > Number(lastSeen)
          );
          setUnreadCount(newOnes.length);
        }
      }
    } catch {
      const savedLinks = localStorage.getItem("sibaa_backup_links");
      const savedMessages = localStorage.getItem("sibaa_backup_messages");
      if (savedLinks) setLinks(JSON.parse(savedLinks));
      if (savedMessages) setMessages(JSON.parse(savedMessages));
    } finally {
      setLoadingLinks(false);
      setSyncing(false);
    }
  };

  const saveToServer = async ({
    updatedLinks,
    updatedMessages,
    updatedNotifications,
    updatedDivisions,
    updatedDeadlines,
  }) => {
    if (updatedLinks !== undefined) {
      setLinks(updatedLinks);
      localStorage.setItem("sibaa_backup_links", JSON.stringify(updatedLinks));
    }
    if (updatedMessages !== undefined) {
      setMessages(updatedMessages);
      localStorage.setItem("sibaa_backup_messages", JSON.stringify(updatedMessages));
    }
    if (updatedNotifications !== undefined) {
      setNotifications(updatedNotifications);
    }
    if (updatedDivisions !== undefined) {
      setDivisions(updatedDivisions);
    }
    if (updatedDeadlines !== undefined) {
      setDeadlines(updatedDeadlines);
    }

    setSyncing(true);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          links: updatedLinks,
          messages: updatedMessages,
          notifications: updatedNotifications,
          divisions: updatedDivisions,
          deadlines: updatedDeadlines,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        showToast(err.error || "Gagal menyinkronkan data ke server.");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleOpenNotifications = () => {
    const nextState = !isNotifOpen;
    setIsNotifOpen(nextState);
    if (nextState) {
      setUnreadCount(0);
      localStorage.setItem("sibaa_last_seen_notif", Date.now().toString());
    }
  };

  const pushNotification = (action, title, division, extra = {}) => {
    const newNotif = {
      id: `notif-${Date.now()}`,
      action,
      title,
      division,
      timestamp: new Date().toISOString(),
      ...extra,
    };
    return [newNotif, ...notifications].slice(0, 25);
  };

  // ==========================================
  // HANDLER PESAN TIM
  // ==========================================
  const handleSendMessage = async (sender, content) => {
    const nowIso = new Date().toISOString();
    const newMsg = {
      id: `msg-${Date.now()}`,
      sender,
      content,
      pinned: false,
      createdAt: nowIso,
    };
    const updatedMessages = [newMsg, ...messages];
    const updatedNotifs = pushNotification("message", sender, "Pesan Tim", {
      messagePreview: content,
      messageId: newMsg.id,
    });

    localStorage.setItem("sibaa_last_seen_notif", Date.now().toString());
    await saveToServer({
      updatedMessages,
      updatedNotifications: updatedNotifs,
    });
    showToast(`Pesan dari ${sender} terkirim & masuk ke notifikasi!`);
  };

  const handleTogglePinMessage = async (id) => {
    if (!isAdmin) return;
    const updatedMessages = messages.map((m) =>
      m.id === id ? { ...m, pinned: !m.pinned } : m
    );
    await saveToServer({ updatedMessages });
  };

  const handleDeleteMessage = async (id, sender) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus pesan dari "${sender}"?`)) return;
    const updatedMessages = messages.filter((m) => m.id !== id);
    await saveToServer({ updatedMessages });
    showToast("Pesan dihapus oleh Admin.");
  };

  // ==========================================
  // HANDLER ADMIN: DIVISI (TAMBAH, EDIT NAMA & WARNA, HAPUS), DEADLINE & BACKUP
  // ==========================================
  const handleAddDivision = async (name, color) => {
    if (!isAdmin) return;
    if (divisions.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
      showToast("Nama divisi tersebut sudah ada.");
      return;
    }
    const newDiv = { id: `div-${Date.now()}`, name, color };
    const updatedDivisions = [...divisions, newDiv];
    await saveToServer({ updatedDivisions });
    showToast(`Divisi "${name}" ditambahkan!`);
  };

  const handleEditDivision = async (id, newName, newColor) => {
    if (!isAdmin) return;
    const targetDiv = divisions.find((d) => d.id === id);
    if (!targetDiv) return;

    const duplicate = divisions.some(
      (d) => d.id !== id && d.name.toLowerCase() === newName.toLowerCase()
    );
    if (duplicate) {
      showToast("Nama divisi tersebut sudah digunakan.");
      return;
    }

    const oldName = targetDiv.name;
    const updatedDivisions = divisions.map((d) =>
      d.id === id ? { ...d, name: newName, color: newColor } : d
    );

    // Otomatis perbarui nama divisi pada semua tautan dokumen & jadwal yang memakai nama lama
    const updatedLinks = links.map((l) =>
      l.division === oldName ? { ...l, division: newName } : l
    );
    const updatedDeadlines = deadlines.map((dl) =>
      dl.category === oldName ? { ...dl, category: newName } : dl
    );

    if (selectedDivision === oldName) {
      setSelectedDivision(newName);
    }

    const updatedNotifs =
      oldName !== newName
        ? pushNotification("updated", `Divisi: ${oldName} → ${newName}`, newName)
        : notifications;

    await saveToServer({
      updatedDivisions,
      updatedLinks,
      updatedDeadlines,
      updatedNotifications: updatedNotifs,
    });
    showToast(`Divisi "${newName}" berhasil diperbarui!`);
  };

  const handleDeleteDivision = async (id, name) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus divisi "${name}" dari daftar kategori?`)) return;
    const updatedDivisions = divisions.filter((d) => d.id !== id);
    if (selectedDivision === name) setSelectedDivision("Semua");
    await saveToServer({ updatedDivisions });
    showToast(`Divisi "${name}" dihapus.`);
  };

  const handleAddDeadline = async (dlObj) => {
    if (!isAdmin) return;
    const newDl = { id: `dl-${Date.now()}`, ...dlObj };
    const updatedDeadlines = [...deadlines, newDl];
    const updatedNotifs = pushNotification(
      "deadline",
      dlObj.title,
      `Target: ${dlObj.dueDate}`
    );
    await saveToServer({
      updatedDeadlines,
      updatedNotifications: updatedNotifs,
    });
    showToast(`Jadwal "${dlObj.title}" ditambahkan!`);
  };

  const handleDeleteDeadline = async (id, title) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus jadwal "${title}"?`)) return;
    const updatedDeadlines = deadlines.filter((d) => d.id !== id);
    await saveToServer({ updatedDeadlines });
    showToast("Jadwal dihapus.");
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      portal: "Sibaa Academy Workspace Portal",
      links,
      messages,
      divisions,
      deadlines,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `sibaa-portal-backup-${dateTag}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("File backup JSON berhasil diunduh!");
  };

  const handleImportRestore = async (parsedData) => {
    if (!isAdmin) return;
    if (!parsedData || !Array.isArray(parsedData.links)) {
      showToast("File backup tidak memiliki data links yang valid.");
      return;
    }
    if (
      !window.confirm(
        `Pulihkan ${parsedData.links.length} tautan dokumen dan ${
          parsedData.messages?.length || 0
        } pesan dari file backup ini? Data saat ini akan diganti.`
      )
    ) {
      return;
    }

    await saveToServer({
      updatedLinks: parsedData.links,
      updatedMessages: parsedData.messages || messages,
      updatedDivisions:
        parsedData.divisions && parsedData.divisions.length > 0
          ? parsedData.divisions
          : divisions,
      updatedDeadlines: parsedData.deadlines || deadlines,
    });
    showToast("Seluruh data berhasil dipulihkan dari backup!");
    setIsAdminModalOpen(false);
  };

  // ==========================================
  // HANDLER LOGIN & DOKUMEN
  // ==========================================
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
      if (data.success && data.role) {
        setRole(data.role);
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
    setRole(null);
    setPinInput("");
  };

  const handleCopyUrl = (id, url) => {
    navigator.clipboard?.writeText(url);
    setCopiedId(id);
    showToast("Link berhasil disalin ke clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const divisionNames = useMemo(
    () => divisions.map((d) => d.name),
    [divisions]
  );

  const filterTabs = useMemo(
    () => ["Semua", "File Baru Ditambahkan", ...divisionNames],
    [divisionNames]
  );

  const newFilesCount = useMemo(() => {
    return links.filter((item) => isRecentlyAdded(item.createdAt || item.updatedAt)).length;
  }, [links]);

  const latestPinnedOrRecentMessage = useMemo(() => {
    if (!messages.length) return null;
    const pinned = messages.find((m) => m.pinned);
    return pinned || messages[0];
  }, [messages]);

  const filteredLinks = useMemo(() => {
    let result = links.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        item.title.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q) ||
        item.division.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (selectedDivision === "Semua") return true;
      if (selectedDivision === "File Baru Ditambahkan") {
        return isRecentlyAdded(item.createdAt || item.updatedAt);
      }
      return item.division === selectedDivision;
    });

    if (selectedDivision === "File Baru Ditambahkan") {
      return result.sort(
        (a, b) =>
          new Date(b.createdAt || b.updatedAt).getTime() -
          new Date(a.createdAt || a.updatedAt).getTime()
      );
    }

    return result.sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [links, searchQuery, selectedDivision]);

  const openAddModal = () => {
    setEditingItem(null);
    const defaultDiv = divisionNames.includes(selectedDivision)
      ? selectedDivision
      : divisionNames[0] || "Akademik & Kurikulum";
    setFormData({
      title: "",
      description: "",
      url: "",
      division: defaultDiv,
      pinned: false,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    if (!isAdmin) return;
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
    const nowIso = new Date().toISOString();
    let formattedUrl = formData.url.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = "https://" + formattedUrl;
    }

    let updatedLinks;
    let updatedNotifs;

    if (editingItem && isAdmin) {
      updatedLinks = links.map((item) =>
        item.id === editingItem.id
          ? { ...item, ...formData, url: formattedUrl, updatedAt: nowIso }
          : item
      );
      updatedNotifs = pushNotification("updated", formData.title, formData.division);
      showToast(`Update kerjaan: "${formData.title}" berhasil disimpan!`);
    } else {
      const newItem = {
        id: Date.now().toString(),
        ...formData,
        pinned: isAdmin ? formData.pinned : false,
        url: formattedUrl,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      updatedLinks = [newItem, ...links];
      updatedNotifs = pushNotification("added", formData.title, formData.division);
      showToast(`File baru "${formData.title}" ditambahkan!`);
    }

    localStorage.setItem("sibaa_last_seen_notif", Date.now().toString());
    await saveToServer({
      updatedLinks,
      updatedNotifications: updatedNotifs,
    });
    setIsModalOpen(false);
  };

  const handleDelete = async (id, title, division) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus tautan "${title}" dari dashboard?`)) return;
    const updatedLinks = links.filter((item) => item.id !== id);
    const updatedNotifs = pushNotification("deleted", title, division);
    localStorage.setItem("sibaa_last_seen_notif", Date.now().toString());
    await saveToServer({
      updatedLinks,
      updatedNotifications: updatedNotifs,
    });
    showToast(`Tautan "${title}" dihapus.`);
  };

  const handleTogglePin = async (id) => {
    if (!isAdmin) return;
    const updatedLinks = links.map((item) =>
      item.id === id ? { ...item, pinned: !item.pinned } : item
    );
    await saveToServer({ updatedLinks });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F4F8F4] via-sibaa-bg to-[#EEF5F0] px-4 relative overflow-hidden">
        {/* Dekorasi Latar Halus Sesuai Brand */}
        <div className="absolute -top-28 -right-28 w-80 h-80 rounded-full bg-sibaa-green/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-28 -left-28 w-80 h-80 rounded-full bg-sibaa-orange/10 blur-3xl pointer-events-none" />

        <div className="max-w-md w-full bg-white/95 backdrop-blur-md rounded-3xl shadow-xl shadow-sibaa-green/5 border border-sibaa-mint/40 p-8 sm:p-10 text-center relative z-10">
          <div className="flex justify-center mb-6">
            <img
              src="/logo-sibaa.png"
              alt="Sibaa Academy Logo"
              className="h-16 sm:h-20 object-contain"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-sibaa-green/10 text-sibaa-greenDark text-xs font-bold tracking-wide mb-3">
            <Lock className="w-3.5 h-3.5" />
            INTERNAL WORKSPACE PORTAL
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-sibaa-slate tracking-tight mb-1.5">
            Akses Khusus Staf & Admin
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mb-7 leading-relaxed">
            Masukkan <strong className="text-slate-700">PIN Staf</strong> untuk akses harian atau{" "}
            <strong className="text-slate-700">PIN Admin</strong> untuk kontrol penuh divisi & sistem.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              placeholder="••••"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full text-center tracking-[0.45em] text-xl font-extrabold px-4 py-3.5 rounded-2xl bg-slate-50/80 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-green focus:border-transparent transition"
              required
            />
            {authError && (
              <p className="text-xs font-semibold text-sibaa-orange bg-sibaa-orange/10 py-2 px-3 rounded-xl">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sibaa-green to-sibaa-greenDark hover:opacity-95 text-white font-bold text-sm transition shadow-md shadow-sibaa-green/20"
            >
              {authLoading ? "Memverifikasi PIN..." : "Masuk ke Workspace"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-sibaa-bg">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-sibaa-slate text-white px-4 py-3 rounded-2xl shadow-xl border border-white/10 text-xs sm:text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4 text-sibaa-mint shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navbar */}
      <header className="bg-white/90 backdrop-blur-md border-b border-sibaa-mint/30 sticky top-0 z-30 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo-sibaa.png"
              alt="Sibaa Academy"
              className="h-10 sm:h-12 object-contain"
            />
            <div className="hidden lg:block h-8 w-[1.5px] bg-sibaa-mint/40 mx-1" />
            <div className="hidden lg:block">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-sibaa-greenDark">
                  Workspace Hub
                </span>
                <span
                  className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                    isAdmin
                      ? "bg-sibaa-slate text-amber-300 shadow-2xs"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {isAdmin ? "Mode Admin" : "Mode Staf"}
                </span>
                {storageMode === "cloud" && (
                  <span
                    title="Tersinkronisasi dengan Upstash Redis Cloud"
                    className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                  >
                    <CloudCheck className="w-3 h-3" />
                    Cloud Sync
                  </span>
                )}
              </div>
              <span className="text-xs text-slate-500">
                Direktori Dokumen & Operasional Sibaa Academy
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Tombol Refresh Data dari Cloud */}
            <button
              onClick={fetchAllData}
              title="Segarkan Data dari Cloud"
              className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-sibaa-green hover:border-sibaa-green/50 transition bg-white"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin text-sibaa-green" : ""}`} />
            </button>

            {/* Tombol Panel Admin (Khusus Role Admin) */}
            {isAdmin && (
              <button
                onClick={() => {
                  setAdminInitialTab("divisions");
                  setIsAdminModalOpen(true);
                }}
                title="Panel Kontrol Admin (Kelola & Edit Divisi)"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-amber-300 text-xs sm:text-sm font-bold transition shadow-xs"
              >
                <ShieldCheck className="w-4 h-4" />
                <span className="hidden md:inline">Admin</span>
              </button>
            )}

            {/* Tombol Pesan Tim */}
            <button
              onClick={() => setIsMessageModalOpen(true)}
              title="Papan Pesan & Memo Tim"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-sibaa-green/35 bg-sibaa-green/10 hover:bg-sibaa-green/15 text-sibaa-greenDark text-xs sm:text-sm font-bold transition"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Pesan</span>
              <span className="px-1.5 py-0.2 rounded-full bg-sibaa-green text-white text-[11px] font-bold">
                {messages.length}
              </span>
            </button>

            {/* Tombol Notifikasi Terbaru */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={handleOpenNotifications}
                title="Notifikasi Terbaru (Dokumen, Pesan & Jadwal)"
                className="relative p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-sibaa-green hover:border-sibaa-green/50 transition bg-white"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-sibaa-orange text-white text-[11px] font-bold flex items-center justify-center shadow-xs">
                    {unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-sibaa-bg border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-sibaa-slate">
                      Notifikasi Terbaru
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false);
                        setIsMessageModalOpen(true);
                      }}
                      className="text-[11px] text-sibaa-orange hover:underline font-bold"
                    >
                      + Tulis Pesan
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        Belum ada aktivitas terbaru.
                      </div>
                    ) : (
                      notifications.map((notif) => {
                        const isMessageNotif = notif.action === "message";
                        return (
                          <div
                            key={notif.id}
                            onClick={() => {
                              if (isMessageNotif) {
                                setIsNotifOpen(false);
                                setIsMessageModalOpen(true);
                              }
                            }}
                            className={`p-3.5 transition ${
                              isMessageNotif
                                ? "hover:bg-sibaa-green/5 cursor-pointer"
                                : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isMessageNotif
                                    ? "bg-sibaa-green/15 text-sibaa-greenDark"
                                    : notif.action === "deadline"
                                    ? "bg-purple-100 text-purple-700"
                                    : notif.action === "added"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : notif.action === "updated"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {isMessageNotif
                                  ? "PESAN BARU"
                                  : notif.action === "deadline"
                                  ? "JADWAL BARU"
                                  : notif.action === "added"
                                  ? "FILE BARU"
                                  : notif.action === "updated"
                                  ? "UPDATE KERJAAN"
                                  : "DIHAPUS"}
                              </span>
                              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatRelativeTime(notif.timestamp)}
                              </span>
                            </div>

                            <p className="text-xs font-bold text-sibaa-slate line-clamp-1">
                              {isMessageNotif ? `Dari: ${notif.title}` : notif.title}
                            </p>

                            {isMessageNotif && notif.messagePreview ? (
                              <p className="text-xs text-slate-600 line-clamp-2 mt-0.5 leading-relaxed">
                                “{notif.messagePreview}”
                              </p>
                            ) : (
                              <p className="text-[11px] text-slate-500">
                                {notif.division}
                              </p>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs sm:text-sm font-bold shadow-sm shadow-sibaa-orange/20 transition"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Tambah Link</span>
            </button>

            <button
              onClick={handleLogout}
              title="Kunci Dashboard"
              className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-sibaa-orange hover:border-sibaa-orange/40 transition bg-white"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* Hero Search Banner */}
        <div className="bg-gradient-to-br from-[#5B8758] via-sibaa-green to-sibaa-mint rounded-3xl p-6 sm:p-8 text-white shadow-md shadow-sibaa-green/15 mb-5 relative overflow-hidden">
          <div className="absolute -right-12 -bottom-16 w-64 h-64 rounded-full bg-white/10 pointer-events-none" />
          <div className="max-w-2xl relative z-10">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide bg-white/20 backdrop-blur-xs px-3 py-1 rounded-full mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              BAHASA PINTU DUNIA — INTERNAL PORTAL
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
              Cari dokumen kerja lebih cepat
            </h1>
            <p className="text-white/90 text-xs sm:text-sm mb-5 leading-relaxed">
              Akses langsung seluruh Google Sheets, Docs, dan folder Drive divisi Sibaa Academy dalam satu tempat.
            </p>

            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Ketik nama pekerjaan, dokumen, absensi, laporan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-10 py-3.5 rounded-2xl bg-white text-sibaa-slate placeholder-slate-400 text-sm font-medium shadow-lg shadow-black/5 focus:outline-none focus:ring-2 focus:ring-sibaa-orange"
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

        {/* Banner Sorotan Pesan Tim Terbaru */}
        {!loadingLinks && (
          <div className="bg-white rounded-2xl border border-sibaa-mint/40 p-4 sm:px-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-sibaa-orange/10 text-sibaa-orange shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-sibaa-orange">
                    Pesan Tim Terbaru
                  </span>
                  {latestPinnedOrRecentMessage && (
                    <span className="text-xs font-bold text-sibaa-slate">
                      • {latestPinnedOrRecentMessage.sender}
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-600 line-clamp-1 mt-0.5">
                  {latestPinnedOrRecentMessage
                    ? latestPinnedOrRecentMessage.content
                    : "Belum ada pesan tim. Klik tombol di kanan untuk menulis pesan."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsMessageModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold transition shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Buka / Tulis Pesan ({messages.length})</span>
            </button>
          </div>
        )}

        {/* Pengingat Deadline & Jadwal Penting */}
        {!loadingLinks && (
          <DeadlineTracker
            deadlines={deadlines}
            isAdmin={isAdmin}
            onOpenAdminDeadlines={() => {
              setAdminInitialTab("deadlines");
              setIsAdminModalOpen(true);
            }}
            onDeleteDeadline={handleDeleteDeadline}
          />
        )}

        {/* Grafik Pie Chart Distribusi Dokumen/Kerjaan per Divisi */}
        {!loadingLinks && (
          <DivisionPieChart
            links={links}
            divisions={divisions}
            selectedDivision={selectedDivision}
            onSelectDivision={setSelectedDivision}
          />
        )}

        {/* Filter Tabs Divisi + Tab "File Baru Ditambahkan" + Tombol Edit Divisi Khusus Admin */}
        <div className="flex items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {filterTabs.map((div) => {
              const active = selectedDivision === div;
              const isNewTab = div === "File Baru Ditambahkan";

              return (
                <button
                  key={div}
                  onClick={() => setSelectedDivision(div)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                    active
                      ? isNewTab
                        ? "bg-sibaa-orange text-white shadow-sm"
                        : "bg-sibaa-green text-white shadow-sm"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-sibaa-green hover:text-sibaa-green"
                  }`}
                >
                  {isNewTab && <FolderPlus className="w-3.5 h-3.5" />}
                  <span>{div}</span>
                  {isNewTab && newFilesCount > 0 && (
                    <span
                      className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                        active
                          ? "bg-white text-sibaa-orange"
                          : "bg-sibaa-orange/15 text-sibaa-orange"
                      }`}
                    >
                      {newFilesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setAdminInitialTab("divisions");
                setIsAdminModalOpen(true);
              }}
              title="Edit Nama atau Tambah Divisi (Khusus Admin)"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-slate-200 hover:border-sibaa-green text-xs font-bold text-sibaa-slate hover:text-sibaa-green shrink-0 transition shadow-2xs"
            >
              <Pencil className="w-3.5 h-3.5 text-sibaa-green" />
              <span>Edit Divisi</span>
            </button>
          )}
        </div>

        {/* Daftar Kartu Dokumen */}
        {loadingLinks ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Memuat daftar dokumen Sibaa Academy...
          </div>
        ) : filteredLinks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
            <p className="text-slate-600 font-semibold mb-1">
              {selectedDivision === "File Baru Ditambahkan"
                ? "Belum ada file baru dalam 3 hari terakhir"
                : "Dokumen tidak ditemukan"}
            </p>
            <p className="text-slate-400 text-sm mb-4">
              Coba pilih kategori lain atau tambahkan tautan baru ke daftar ini.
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
                          <IconComponent className={`w-3.5 h-3.5 ${typeInfo.iconColor}`} />
                          {typeInfo.label}
                        </span>

                        {isNew && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-sibaa-orange text-white tracking-wide">
                            BARU
                          </span>
                        )}
                      </div>

                      {/* Aksi Kartu: Salin Link (Semua) + Pin/Edit/Hapus (Khusus Admin) */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleCopyUrl(item.id, item.url)}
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
                              title="Edit Tautan (Admin)"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-sibaa-green hover:bg-slate-100 transition"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id, item.title, item.division)}
                              title="Hapus Tautan (Admin)"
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
                        Diperbarui {formatRelativeTime(item.updatedAt || item.createdAt)}
                      </span>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-sibaa-greenDark bg-sibaa-green/10 px-2.5 py-1 rounded-md truncate">
                        {item.division}
                      </span>

                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-sibaa-orange hover:text-sibaa-orangeDark transition shrink-0"
                      >
                        <span>Buka File</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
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

      {/* Modal Papan Pesan Tim */}
      <MessageBoardModal
        isOpen={isMessageModalOpen}
        onClose={() => setIsMessageModalOpen(false)}
        isAdmin={isAdmin}
        messages={messages}
        onSendMessage={handleSendMessage}
        onTogglePinMessage={handleTogglePinMessage}
        onDeleteMessage={handleDeleteMessage}
      />

      {/* Modal Panel Kontrol Admin */}
      {isAdmin && (
        <AdminPanelModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          initialTab={adminInitialTab}
          divisions={divisions}
          onAddDivision={handleAddDivision}
          onEditDivision={handleEditDivision}
          onDeleteDivision={handleDeleteDivision}
          deadlines={deadlines}
          onAddDeadline={handleAddDeadline}
          onDeleteDeadline={handleDeleteDeadline}
          onExportBackup={handleExportBackup}
          onImportRestore={handleImportRestore}
          storageMode={storageMode}
        />
      )}

      {/* Modal Tambah / Edit Link */}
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
                    {divisionNames.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>

                {isAdmin && (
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
                )}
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
