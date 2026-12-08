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
  Cloud,
  LayoutDashboard,
  FolderKanban,
  CalendarClock,
  Menu,
  ArrowRight,
  PanelLeftClose,
  PanelLeftOpen,
  ListTodo,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Calendar,
  TrendingUp,
} from "lucide-react";
import DivisionPieChart from "./DivisionPieChart";
import DeadlineTracker from "./DeadlineTracker";
import AdminPanelModal from "./AdminPanelModal";
import DivisionDirectoryView from "./DivisionDirectoryView";
import RoomChatView from "./RoomChatView";
import TimelineView from "./TimelineView";
import TaskProgressView from "./TaskProgressView";
import {
  getCurrentYearMonth,
  formatPeriodMonthLabel,
  shiftPeriodMonth,
  getTaskTimeAlert,
  computeMonthlyTaskStats,
  computeAnnualTaskStats,
} from "../utils/taskPeriod";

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

  // Navigation Menu State: "dashboard" | "division" | "chat" | "timeline"
  const [activePage, setActivePage] = useState("dashboard");
  const [activeDivisionDetail, setActiveDivisionDetail] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [links, setLinks] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [divisions, setDivisions] = useState(DEFAULT_DIVISIONS);
  const [deadlines, setDeadlines] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedTaskPeriodMonth, setSelectedTaskPeriodMonth] = useState(() =>
    getCurrentYearMonth()
  );
  const [storageMode, setStorageMode] = useState("local");

  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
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
    const savedSidebar = localStorage.getItem("sibaa_sidebar_open");
    if (savedSidebar !== null) {
      setSidebarOpen(savedSidebar === "true");
    }
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      localStorage.setItem("sibaa_sidebar_open", String(next));
      return next;
    });
  };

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
      if (data.tasks) {
        setTasks(data.tasks);
        localStorage.setItem("sibaa_backup_tasks", JSON.stringify(data.tasks));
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
      const savedTasks = localStorage.getItem("sibaa_backup_tasks");
      if (savedLinks) setLinks(JSON.parse(savedLinks));
      if (savedMessages) setMessages(JSON.parse(savedMessages));
      if (savedTasks) setTasks(JSON.parse(savedTasks));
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
    updatedTasks,
    actionType,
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
    if (updatedTasks !== undefined) {
      setTasks(updatedTasks);
      localStorage.setItem("sibaa_backup_tasks", JSON.stringify(updatedTasks));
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
          tasks: updatedTasks,
          actionType,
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
  // NAVIGASI MENU PANEL
  // ==========================================
  const navigateTo = (pageId, divisionName = null) => {
    setActivePage(pageId);
    setActiveDivisionDetail(divisionName);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ==========================================
  // HANDLER TASK & PROGRESS
  // ==========================================
  const handleAddTask = async (taskPayload) => {
    const nowIso = new Date().toISOString();
    const newTask = {
      id: `task-${Date.now()}`,
      ...taskPayload,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const updatedTasks = [newTask, ...tasks];
    const periodLabel = formatPeriodMonthLabel(
      taskPayload.periodMonth || selectedTaskPeriodMonth
    );
    const updatedNotifs = pushNotification(
      "task_added",
      `${taskPayload.title} (${taskPayload.status.toUpperCase()})`,
      `${taskPayload.division} • ${periodLabel}`
    );
    localStorage.setItem("sibaa_last_seen_notif", Date.now().toString());
    await saveToServer({
      updatedTasks,
      updatedNotifications: updatedNotifs,
    });
    showToast(`Task "${taskPayload.title}" berhasil ditambahkan!`);
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target || target.status === newStatus) return;

    const nowIso = new Date().toISOString();
    const updatedTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, status: newStatus, updatedAt: nowIso } : t
    );

    const statusLabelMap = {
      diserahkan: "Diserahkan",
      dikerjakan: "Dikerjakan",
      selesai: "Selesai",
    };
    const updatedNotifs = pushNotification(
      "task_status",
      `${target.title} → ${statusLabelMap[newStatus] || newStatus}`,
      target.division
    );
    localStorage.setItem("sibaa_last_seen_notif", Date.now().toString());
    await saveToServer({
      updatedTasks,
      updatedNotifications: updatedNotifs,
    });
    showToast(
      `Status task "${target.title}" diubah menjadi ${
        statusLabelMap[newStatus] || newStatus
      }.`
    );
  };

  const handleDeleteTask = async (taskId, title) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus task "${title}" dari daftar?`)) return;
    const updatedTasks = tasks.filter((t) => t.id !== taskId);
    await saveToServer({
      updatedTasks,
      actionType: "delete_task",
    });
    showToast(`Task "${title}" dihapus oleh Admin.`);
  };

  // ==========================================
  // HANDLER ROOM CHAT (IDENTITAS MANUAL)
  // ==========================================
  const handleSendMessage = async (sender, content, senderDivision = "Umum") => {
    const nowIso = new Date().toISOString();
    const newMsg = {
      id: `msg-${Date.now()}`,
      sender,
      senderDivision,
      content,
      pinned: false,
      createdAt: nowIso,
    };
    const updatedMessages = [newMsg, ...messages];
    const updatedNotifs = pushNotification(
      "message",
      `${sender} (${senderDivision})`,
      "Room Chat",
      {
        messagePreview: content,
        messageId: newMsg.id,
      }
    );

    localStorage.setItem("sibaa_last_seen_notif", Date.now().toString());
    await saveToServer({
      updatedMessages,
      updatedNotifications: updatedNotifs,
    });
    showToast(`Pesan dari ${sender} terkirim ke Room Chat!`);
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
  // HANDLER ADMIN: DIVISI, TIMELINE DEADLINE & BACKUP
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

    const updatedLinks = links.map((l) =>
      l.division === oldName ? { ...l, division: newName } : l
    );
    const updatedDeadlines = deadlines.map((dl) =>
      dl.category === oldName ? { ...dl, category: newName } : dl
    );

    if (selectedDivision === oldName) {
      setSelectedDivision(newName);
    }
    if (activeDivisionDetail === oldName) {
      setActiveDivisionDetail(newName);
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
    if (activeDivisionDetail === name) setActiveDivisionDetail(null);
    await saveToServer({ updatedDivisions });
    showToast(`Divisi "${name}" dihapus.`);
  };

  const handleAddDeadline = async (dlObj) => {
    if (!isAdmin) return;
    const newDl = { id: `dl-${Date.now()}`, completed: false, ...dlObj };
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

  const handleToggleDeadlineDone = async (id) => {
    const updatedDeadlines = deadlines.map((dl) =>
      dl.id === id ? { ...dl, completed: !dl.completed } : dl
    );
    await saveToServer({ updatedDeadlines });
    showToast("Status progres deadline diperbarui!");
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
      tasks,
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
      updatedTasks: parsedData.tasks || tasks,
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

  const taskProgressSummary = useMemo(() => {
    const monthly = computeMonthlyTaskStats(tasks, selectedTaskPeriodMonth);
    const selectedYear = (selectedTaskPeriodMonth || getCurrentYearMonth()).slice(0, 4);
    const annual = computeAnnualTaskStats(tasks, selectedYear);

    const globalUrgentAlerts = tasks
      .map((t) => ({
        task: t,
        alert: getTaskTimeAlert(t.estimatedEndAt, t.status),
      }))
      .filter((item) => item.alert.isUrgentAlert);

    return {
      ...monthly,
      urgentAlerts: globalUrgentAlerts,
      selectedYear,
      annual,
    };
  }, [tasks, selectedTaskPeriodMonth]);

  const totalBadgeNotifCount = unreadCount + taskProgressSummary.urgentAlerts.length;

  const activeDeadlinesCount = useMemo(() => {
    return deadlines.filter((d) => !d.completed).length;
  }, [deadlines]);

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

  const openAddModal = (presetDivision = null) => {
    setEditingItem(null);
    const defaultDiv =
      presetDivision && divisionNames.includes(presetDivision)
        ? presetDivision
        : divisionNames.includes(selectedDivision)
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

  // ==========================================
  // HALAMAN LOGIN GATE
  // ==========================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F4F8F4] via-sibaa-bg to-[#EEF5F0] px-4 relative overflow-hidden">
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

  const NAV_ITEMS = [
    {
      id: "dashboard",
      label: "Dashboard",
      desc: "Ringkasan & pencarian cepat",
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: "tasks",
      label: "Task & Progress",
      desc: "Tugas & progres divisi",
      icon: ListTodo,
      badge:
        taskProgressSummary.total > 0
          ? `${taskProgressSummary.completionPct}%`
          : null,
    },
    {
      id: "division",
      label: "Division",
      desc: "Direktori file per divisi",
      icon: FolderKanban,
      badge: divisions.length,
    },
    {
      id: "chat",
      label: "Room Chat",
      desc: "Komunikasi antar divisi",
      icon: MessageSquare,
      badge: messages.length,
    },
    {
      id: "timeline",
      label: "Timeline",
      desc: "List deadline pekerjaan",
      icon: CalendarClock,
      badge: activeDeadlinesCount > 0 ? activeDeadlinesCount : null,
    },
  ];

  return (
    <div className="min-h-screen flex bg-sibaa-bg text-sibaa-slate">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-sibaa-slate text-white px-4 py-3 rounded-2xl shadow-xl border border-white/10 text-xs sm:text-sm font-semibold">
          <CheckCircle2 className="w-4 h-4 text-sibaa-mint shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* =================================================================
          LEFT SIDEBAR MENU PANEL (DESKTOP - COLLAPSIBLE / BISA DIBUKA & TUTUP)
      ================================================================= */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-sibaa-mint/30 z-30 shadow-[2px_0_12px_rgba(15,23,42,0.02)] transition-all duration-300 ease-in-out ${
          sidebarOpen ? "lg:w-72" : "lg:w-20"
        }`}
      >
        {/* Brand Logo Header & Collapse Button */}
        <div
          className={`h-20 flex items-center border-b border-slate-100 transition-all duration-300 ${
            sidebarOpen ? "px-5 justify-between" : "px-2 justify-center"
          }`}
        >
          {sidebarOpen ? (
            <>
              <button
                type="button"
                onClick={() => navigateTo("dashboard")}
                className="flex items-center gap-2.5 text-left min-w-0"
              >
                <img
                  src="/logo-sibaa.png"
                  alt="Sibaa Academy"
                  className="h-11 object-contain"
                />
              </button>
              <button
                type="button"
                onClick={toggleSidebar}
                title="Tutup Panel Menu"
                className="p-2 rounded-xl text-slate-400 hover:text-sibaa-green hover:bg-sibaa-bg border border-transparent hover:border-sibaa-mint/40 transition shrink-0"
              >
                <PanelLeftClose className="w-5 h-5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={toggleSidebar}
              title="Buka Panel Menu"
              className="p-2.5 rounded-xl bg-sibaa-bg text-sibaa-green hover:bg-sibaa-green hover:text-white border border-sibaa-mint/40 transition shadow-2xs"
            >
              <PanelLeftOpen className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Role & Sync Status Card */}
        {sidebarOpen ? (
          <div className="px-4 pt-5 pb-2">
            <div className="p-3.5 rounded-2xl bg-sibaa-bg border border-sibaa-mint/35 space-y-2">
              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                    isAdmin
                      ? "bg-sibaa-slate text-amber-300"
                      : "bg-sibaa-green/15 text-sibaa-greenDark"
                  }`}
                >
                  {isAdmin ? "Mode Admin" : "Mode Staf"}
                </span>
                {storageMode === "cloud" && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                    <Cloud className="w-3 h-3" />
                    Cloud
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Portal Kerja & Direktori Divisi Sibaa Academy
              </p>
            </div>
          </div>
        ) : (
          <div className="pt-4 pb-2 flex flex-col items-center gap-2">
            <span
              title={isAdmin ? "Mode Admin" : "Mode Staf"}
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-[10px] font-extrabold uppercase ${
                isAdmin
                  ? "bg-sibaa-slate text-amber-300"
                  : "bg-sibaa-green/15 text-sibaa-greenDark"
              }`}
            >
              {isAdmin ? "ADM" : "STF"}
            </span>
          </div>
        )}

        {/* Main Navigation Menu */}
        <nav
          className={`flex-1 py-3 space-y-1.5 overflow-y-auto ${
            sidebarOpen ? "px-4" : "px-2.5"
          }`}
        >
          {sidebarOpen && (
            <span className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-2">
              Menu Utama
            </span>
          )}

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;

            if (!sidebarOpen) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  title={`${item.label} — ${item.desc}`}
                  className={`relative w-full flex items-center justify-center p-3 rounded-2xl transition-all ${
                    isActive
                      ? "bg-gradient-to-r from-sibaa-green to-sibaa-greenDark text-white shadow-md shadow-sibaa-green/20"
                      : "text-slate-500 hover:bg-sibaa-bg hover:text-sibaa-slate"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.badge !== null && (
                    <span
                      className={`absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center ${
                        isActive
                          ? "bg-white text-sibaa-greenDark"
                          : "bg-sibaa-orange text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-2xl text-left transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-sibaa-green to-sibaa-greenDark text-white shadow-md shadow-sibaa-green/20"
                    : "text-slate-600 hover:bg-sibaa-bg hover:text-sibaa-slate"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-xl shrink-0 ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-extrabold block leading-tight">
                      {item.label}
                    </span>
                    <span
                      className={`text-[11px] block truncate mt-0.5 ${
                        isActive ? "text-white/85" : "text-slate-400"
                      }`}
                    >
                      {item.desc}
                    </span>
                  </div>
                </div>

                {item.badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${
                      isActive
                        ? "bg-white text-sibaa-greenDark"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Admin & Logout Actions */}
        <div
          className={`border-t border-slate-100 space-y-2 ${
            sidebarOpen ? "p-4" : "p-2.5 flex flex-col items-center"
          }`}
        >
          {isAdmin &&
            (sidebarOpen ? (
              <button
                type="button"
                onClick={() => {
                  setAdminInitialTab("divisions");
                  setIsAdminModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-amber-300 text-xs font-bold transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Panel Kontrol Admin</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAdminInitialTab("divisions");
                  setIsAdminModalOpen(true);
                }}
                title="Panel Kontrol Admin"
                className="w-full flex items-center justify-center p-2.5 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-amber-300 transition"
              >
                <ShieldCheck className="w-4 h-4" />
              </button>
            ))}

          {sidebarOpen ? (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:border-sibaa-orange/50 text-slate-500 hover:text-sibaa-orange text-xs font-bold transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Kunci / Logout</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              title="Kunci / Logout"
              className="w-full flex items-center justify-center p-2.5 rounded-xl border border-slate-200 hover:border-sibaa-orange/50 text-slate-500 hover:text-sibaa-orange transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* =================================================================
          MOBILE DRAWER MENU PANEL
      ================================================================= */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-2xl z-10">
            <div className="h-20 px-5 flex items-center justify-between border-b border-slate-100">
              <img
                src="/logo-sibaa.png"
                alt="Sibaa Academy"
                className="h-10 object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-1.5 flex-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-2xl text-left transition ${
                      isActive
                        ? "bg-sibaa-green text-white font-bold shadow-sm"
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <div>
                        <span className="text-sm font-bold block">
                          {item.label}
                        </span>
                        <span
                          className={`text-[11px] block ${
                            isActive ? "text-white/80" : "text-slate-400"
                          }`}
                        >
                          {item.desc}
                        </span>
                      </div>
                    </div>
                    {item.badge !== null && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isActive
                            ? "bg-white text-sibaa-greenDark"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-4 border-t border-slate-100 space-y-2">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAdminInitialTab("divisions");
                    setIsAdminModalOpen(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sibaa-slate text-amber-300 text-xs font-bold"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Panel Kontrol Admin</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          MAIN AREA (TOP BAR + PAGE CONTENT)
      ================================================================= */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
          sidebarOpen ? "lg:pl-72" : "lg:pl-20"
        }`}
      >
        {/* Top Bar */}
        <header className="bg-white/90 backdrop-blur-md border-b border-sibaa-mint/30 sticky top-0 z-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                title="Buka Menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => navigateTo("dashboard")}
                  className="hidden lg:flex items-center mr-1"
                >
                  <img
                    src="/logo-sibaa.png"
                    alt="Sibaa Academy"
                    className="h-9 object-contain"
                  />
                </button>
              )}

              <img
                src="/logo-sibaa.png"
                alt="Sibaa Academy"
                className="h-9 lg:hidden object-contain"
              />

              <div className="hidden sm:block">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-sibaa-slate">
                    {activePage === "dashboard" && "Dashboard Utama"}
                    {activePage === "tasks" && "Task & Progress Pekerjaan"}
                    {activePage === "division" &&
                      (activeDivisionDetail
                        ? `Divisi: ${activeDivisionDetail}`
                        : "Direktori Kategori Divisi")}
                    {activePage === "chat" && "Room Chat Antar Divisi"}
                    {activePage === "timeline" && "Timeline Deadline Pekerjaan"}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Sibaa Academy — Bahasa Pintu Dunia
                </p>
              </div>
            </div>

            {/* Right Action Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={fetchAllData}
                title="Sinkronkan Data dari Cloud"
                className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-sibaa-green hover:border-sibaa-green/50 transition bg-white"
              >
                <RefreshCw
                  className={`w-4 h-4 ${
                    syncing ? "animate-spin text-sibaa-green" : ""
                  }`}
                />
              </button>

              {/* Notifikasi Terbaru */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={handleOpenNotifications}
                  title="Notifikasi Terbaru"
                  className="relative p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-sibaa-green hover:border-sibaa-green/50 transition bg-white"
                >
                  <Bell className="w-4 h-4" />
                  {totalBadgeNotifCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-sibaa-orange text-white text-[11px] font-bold flex items-center justify-center shadow-xs">
                      {totalBadgeNotifCount}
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
                          navigateTo("chat");
                        }}
                        className="text-[11px] text-sibaa-orange hover:underline font-bold"
                      >
                        Buka Room Chat →
                      </button>
                    </div>
                    <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                      {taskProgressSummary.urgentAlerts.map(({ task, alert }) => (
                        <div
                          key={`alert-${task.id}`}
                          onClick={() => {
                            setIsNotifOpen(false);
                            if (task.periodMonth) {
                              setSelectedTaskPeriodMonth(task.periodMonth);
                            }
                            navigateTo("tasks");
                          }}
                          className="p-3.5 bg-red-50/80 hover:bg-red-100/70 cursor-pointer transition"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-red-600 text-white">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              {alert.state === "overdue"
                                ? "TASK LEWAT BATAS"
                                : "MENDEKATI BATAS WAKTU"}
                            </span>
                            <span className="text-[10px] font-bold text-red-700">
                              {task.division}
                            </span>
                          </div>
                          <p className="text-xs font-extrabold text-red-900 line-clamp-1">
                            {task.title}
                          </p>
                          <p className="text-[11px] font-semibold text-red-700 mt-0.5">
                            {alert.label} • Klik untuk buka Task & Progress
                          </p>
                        </div>
                      ))}

                      {notifications.length === 0 &&
                      taskProgressSummary.urgentAlerts.length === 0 ? (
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
                                  navigateTo("chat");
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
                                    ? "ROOM CHAT"
                                    : notif.action === "task_added"
                                    ? "TASK BARU"
                                    : notif.action === "task_status"
                                    ? "UPDATE TASK"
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
                                {isMessageNotif ? notif.title : notif.title}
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
                onClick={() => openAddModal(activeDivisionDetail)}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs sm:text-sm font-bold shadow-sm shadow-sibaa-orange/20 transition"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Tambah Link</span>
              </button>
            </div>
          </div>

          {/* Mobile Quick Tab Bar */}
          <div className="lg:hidden flex border-t border-slate-100 bg-white px-2 py-1.5 gap-1 overflow-x-auto no-scrollbar">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                    isActive
                      ? "bg-sibaa-green text-white"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* ===============================================================
            DYNAMIC PAGE VIEWPORT
        =============================================================== */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7">
          {/* 1. HALAMAN DASHBOARD (HALAMAN MUKA) */}
          {activePage === "dashboard" && (
            <>
              {/* Hero Search Banner */}
              <div className="bg-gradient-to-br from-[#5B8758] via-sibaa-green to-sibaa-mint rounded-3xl p-6 sm:p-8 text-white shadow-md shadow-sibaa-green/15 mb-6 relative overflow-hidden">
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

              {/* 4 Quick Navigation Summary Cards */}
              {!loadingLinks && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
                  <button
                    type="button"
                    onClick={() => navigateTo("division")}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-sibaa-green text-left transition shadow-2xs group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="p-2 rounded-xl bg-sibaa-green/10 text-sibaa-green">
                        <FolderKanban className="w-4 h-4" />
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-sibaa-green transition" />
                    </div>
                    <span className="text-2xl font-extrabold text-sibaa-slate block">
                      {divisions.length}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Kategori Divisi
                    </span>
                  </button>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200/80 text-left shadow-2xs">
                    <div className="flex items-center justify-between mb-2">
                      <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                        <FileSpreadsheet className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        +{newFilesCount} Baru
                      </span>
                    </div>
                    <span className="text-2xl font-extrabold text-sibaa-slate block">
                      {links.length}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Total Dokumen Drive
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateTo("chat")}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-sibaa-green text-left transition shadow-2xs group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                        <MessageSquare className="w-4 h-4" />
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-sibaa-green transition" />
                    </div>
                    <span className="text-2xl font-extrabold text-sibaa-slate block">
                      {messages.length}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Room Chat Tim
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo("timeline")}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-sibaa-orange text-left transition shadow-2xs group"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="p-2 rounded-xl bg-sibaa-orange/10 text-sibaa-orange">
                        <CalendarClock className="w-4 h-4" />
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-sibaa-orange transition" />
                    </div>
                    <span className="text-2xl font-extrabold text-sibaa-slate block">
                      {activeDeadlinesCount}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Deadline Aktif
                    </span>
                  </button>
                </div>
              )}

              {/* Widget Persentase Task & Progress Bulanan & Tahunan di Dashboard */}
              {!loadingLinks && (
                <div className="bg-white rounded-3xl border border-sibaa-mint/45 p-5 sm:p-6 mb-6 shadow-xs space-y-5">
                  {/* Top Bar: Judul, Peringatan Batas Waktu & Tombol Buka Halaman Task */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sibaa-greenDark bg-sibaa-green/10 px-3 py-1 rounded-full">
                        <ListTodo className="w-3.5 h-3.5 text-sibaa-green" />
                        Task & Progress Bulanan & Tahunan
                      </span>
                      {taskProgressSummary.urgentAlerts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => navigateTo("tasks")}
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-red-100 hover:bg-red-200/80 text-red-700 border border-red-200 transition"
                        >
                          <AlertTriangle className="w-3 h-3" />
                          {taskProgressSummary.urgentAlerts.length} Mendekati / Lewat Batas Waktu
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateTo("tasks")}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-white text-xs font-bold shadow-2xs transition self-start sm:self-auto"
                    >
                      <ListTodo className="w-4 h-4 text-sibaa-orange" />
                      <span>Kelola Task & Progress</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Two-Column Split: Kiri = Progress Bulanan | Kanan = Progress Tahunan (Rata-rata Setahun) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {/* KIRI (6 Kolom): PROGRESS BULANAN */}
                    <div className="lg:col-span-6 rounded-2xl bg-sibaa-bg/70 border border-sibaa-mint/40 p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sibaa-slate">
                            <Calendar className="w-4 h-4 text-sibaa-green" />
                            Progress Bulanan
                          </span>

                          {/* Month Switcher langsung di Dashboard */}
                          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-2xs">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedTaskPeriodMonth((prev) =>
                                  shiftPeriodMonth(prev, -1)
                                )
                              }
                              title="Bulan Sebelumnya"
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-extrabold text-sibaa-slate min-w-[112px] text-center">
                              {formatPeriodMonthLabel(selectedTaskPeriodMonth)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedTaskPeriodMonth((prev) =>
                                  shiftPeriodMonth(prev, 1)
                                )
                              }
                              title="Bulan Berikutnya"
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-baseline justify-between gap-2 mb-2">
                          <div className="flex items-baseline gap-2.5">
                            <span className="text-3xl sm:text-4xl font-extrabold text-sibaa-slate">
                              {taskProgressSummary.completionPct}%
                            </span>
                            <span className="text-xs font-bold text-sibaa-greenDark">
                              Terpenuhi ({taskProgressSummary.selesai}/
                              {taskProgressSummary.total} task)
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-500">
                            Berjalan: {taskProgressSummary.activeProgressPct}%
                          </span>
                        </div>

                        {/* Monthly Progress Bar */}
                        <div className="w-full h-3 rounded-full bg-white border border-slate-200/70 overflow-hidden mb-3.5">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sibaa-green to-sibaa-mint transition-all duration-500"
                            style={{
                              width: `${taskProgressSummary.completionPct}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Monthly Status Breakdown */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                          Diserahkan: {taskProgressSummary.diserahkan}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                          Dikerjakan: {taskProgressSummary.dikerjakan}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                          Selesai: {taskProgressSummary.selesai}
                        </span>
                      </div>
                    </div>

                    {/* KANAN (6 Kolom): PROGRESS TAHUNAN (RATA-RATA SELESAI SETAHUN) */}
                    <div className="lg:col-span-6 rounded-2xl bg-gradient-to-br from-sibaa-slate to-[#26364F] text-white p-4 sm:p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                            <TrendingUp className="w-4 h-4" />
                            Rata-rata Selesai Tahun {taskProgressSummary.selectedYear}
                          </span>

                          {/* Year Switcher */}
                          <div className="inline-flex items-center gap-1 bg-white/10 rounded-xl p-0.5">
                            {["2026", "2027"].map((yr) => (
                              <button
                                key={yr}
                                type="button"
                                onClick={() =>
                                  setSelectedTaskPeriodMonth(
                                    `${yr}-${selectedTaskPeriodMonth.slice(5, 7)}`
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                                  taskProgressSummary.selectedYear === yr
                                    ? "bg-sibaa-orange text-white"
                                    : "text-slate-300 hover:text-white"
                                }`}
                              >
                                {yr}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-baseline justify-between gap-2 mb-3">
                          <div className="flex items-baseline gap-2.5">
                            <span className="text-3xl sm:text-4xl font-extrabold text-white">
                              {taskProgressSummary.annual.averageMonthlyCompletionPct}%
                            </span>
                            <span className="text-xs font-semibold text-slate-300">
                              Rata-rata / bulan ({taskProgressSummary.annual.activeMonthsCount} bulan aktif)
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-emerald-300">
                            {taskProgressSummary.annual.totalCompletedYear}/
                            {taskProgressSummary.annual.totalTasksYear} task
                          </span>
                        </div>
                      </div>

                      {/* 12-Month Mini Bar Chart (Jan - Des) */}
                      <div>
                        <div className="grid grid-cols-12 gap-1.5 items-end h-16 pt-2 px-1 bg-white/5 rounded-xl border border-white/10">
                          {taskProgressSummary.annual.monthlyBreakdown.map(
                            (m) => {
                              const isSelectedMonth =
                                m.periodMonth === selectedTaskPeriodMonth;
                              const barHeightPct = m.hasTasks
                                ? Math.max(18, m.completionPct)
                                : 10;

                              return (
                                <button
                                  key={m.periodMonth}
                                  type="button"
                                  onClick={() =>
                                    setSelectedTaskPeriodMonth(m.periodMonth)
                                  }
                                  title={`${m.fullLabel} ${taskProgressSummary.selectedYear}: ${m.completionPct}% (${m.selesai}/${m.total} selesai)`}
                                  className="flex flex-col items-center justify-end h-full pb-1 group"
                                >
                                  <div
                                    className={`w-full max-w-[14px] rounded-t transition-all duration-300 ${
                                      isSelectedMonth
                                        ? "bg-sibaa-orange ring-2 ring-white/60"
                                        : m.hasTasks
                                        ? m.completionPct === 100
                                          ? "bg-emerald-400 group-hover:bg-emerald-300"
                                          : "bg-sibaa-mint group-hover:bg-white"
                                        : "bg-white/15 group-hover:bg-white/30"
                                    }`}
                                    style={{ height: `${barHeightPct}%` }}
                                  />
                                </button>
                              );
                            }
                          )}
                        </div>
                        <div className="grid grid-cols-12 gap-1.5 text-center mt-1">
                          {taskProgressSummary.annual.monthlyBreakdown.map(
                            (m) => (
                              <span
                                key={m.periodMonth}
                                className={`text-[9px] font-bold ${
                                  m.periodMonth === selectedTaskPeriodMonth
                                    ? "text-sibaa-orange"
                                    : "text-slate-400"
                                }`}
                              >
                                {m.shortLabel.slice(0, 1)}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Banner Sorotan Room Chat Terbaru */}
              {!loadingLinks && (
                <div className="bg-white rounded-2xl border border-sibaa-mint/40 p-4 sm:px-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-xl bg-sibaa-orange/10 text-sibaa-orange shrink-0">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-sibaa-orange">
                          Room Chat Terbaru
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
                          : "Belum ada pesan tim. Masuk ke Room Chat untuk mulai berdiskusi."}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateTo("chat")}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold transition shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Masuk Room Chat ({messages.length})</span>
                  </button>
                </div>
              )}

              {/* Ringkasan Pengingat Deadline */}
              {!loadingLinks && (
                <DeadlineTracker
                  deadlines={deadlines.filter((d) => !d.completed)}
                  isAdmin={isAdmin}
                  onOpenAdminDeadlines={() => {
                    setAdminInitialTab("deadlines");
                    setIsAdminModalOpen(true);
                  }}
                  onDeleteDeadline={handleDeleteDeadline}
                />
              )}

              {/* Grafik Pie Chart Distribusi Dokumen per Divisi */}
              {!loadingLinks && (
                <DivisionPieChart
                  links={links}
                  divisions={divisions}
                  selectedDivision={selectedDivision}
                  onSelectDivision={setSelectedDivision}
                />
              )}

              {/* Filter Tabs Divisi + Tab "File Baru Ditambahkan" */}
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
                    onClick={() => openAddModal()}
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
                                <IconComponent
                                  className={`w-3.5 h-3.5 ${typeInfo.iconColor}`}
                                />
                                {typeInfo.label}
                              </span>

                              {isNew && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-sibaa-orange text-white tracking-wide">
                                  BARU
                                </span>
                              )}
                            </div>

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
                                    title={
                                      item.pinned ? "Lepas Pin" : "Sematkan di atas"
                                    }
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
                                    onClick={() =>
                                      handleDelete(item.id, item.title, item.division)
                                    }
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
                              Diperbarui{" "}
                              {formatRelativeTime(
                                item.updatedAt || item.createdAt
                              )}
                            </span>
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                navigateTo("division", item.division)
                              }
                              className="text-[11px] font-semibold text-sibaa-greenDark bg-sibaa-green/10 hover:bg-sibaa-green/20 px-2.5 py-1 rounded-md truncate transition"
                            >
                              {item.division}
                            </button>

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
            </>
          )}

          {/* 1B. HALAMAN TASK & PROGRESS */}
          {activePage === "tasks" && (
            <TaskProgressView
              tasks={tasks}
              divisions={divisions}
              isAdmin={isAdmin}
              selectedPeriodMonth={selectedTaskPeriodMonth}
              onChangePeriodMonth={setSelectedTaskPeriodMonth}
              onAddTask={handleAddTask}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {/* 2. HALAMAN DIVISION (KATEGORI DIVISI -> DETAIL DOKUMEN DIVISI) */}
          {activePage === "division" && (
            <DivisionDirectoryView
              divisions={divisions}
              links={links}
              deadlines={deadlines}
              activeDivisionName={activeDivisionDetail}
              onSelectDivisionName={(divName) =>
                setActiveDivisionDetail(divName)
              }
              isAdmin={isAdmin}
              onOpenAdminDivisions={() => {
                setAdminInitialTab("divisions");
                setIsAdminModalOpen(true);
              }}
              onOpenAddModalForDivision={(divName) => openAddModal(divName)}
              onOpenEditLink={openEditModal}
              onDeleteLink={handleDelete}
              onTogglePinLink={handleTogglePin}
            />
          )}

          {/* 3. HALAMAN ROOM CHAT (KOMUNIKASI ANTAR DIVISI + IDENTITAS MANUAL) */}
          {activePage === "chat" && (
            <RoomChatView
              messages={messages}
              divisions={divisions}
              isAdmin={isAdmin}
              onSendMessage={handleSendMessage}
              onTogglePinMessage={handleTogglePinMessage}
              onDeleteMessage={handleDeleteMessage}
            />
          )}

          {/* 4. HALAMAN TIMELINE (LIST DEADLINE PEKERJAAN) */}
          {activePage === "timeline" && (
            <TimelineView
              deadlines={deadlines}
              divisions={divisions}
              isAdmin={isAdmin}
              onOpenAdminDeadlines={() => {
                setAdminInitialTab("deadlines");
                setIsAdminModalOpen(true);
              }}
              onToggleDeadlineDone={handleToggleDeadlineDone}
              onDeleteDeadline={handleDeleteDeadline}
            />
          )}
        </main>

        <footer className="py-6 text-center text-xs text-slate-400 border-t border-slate-200/60 bg-white">
          © {new Date().getFullYear()} Sibaa Academy — Internal Office Dashboard
        </footer>
      </div>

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
