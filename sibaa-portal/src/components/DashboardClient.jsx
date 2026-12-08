"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Search,
  Plus,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  Pin,
  Lock,
  LogOut,
  FileSpreadsheet,
  FileText,
  Presentation,
  Folder,
  Globe,
  X,
  RefreshCw,
  Clock,
  ShieldCheck,
  Bell,
  SlidersHorizontal,
  Edit3,
  AlertTriangle,
  LayoutDashboard,
  FolderKanban,
  CalendarClock,
  MessageSquare,
  ListTodo,
  Menu,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  PanelLeftClose,
  PanelLeftOpen,
  Calendar,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import DivisionPieChart from "./DivisionPieChart";
import AdminPanelModal from "./AdminPanelModal";
import DeadlineTracker from "./DeadlineTracker";
import DivisionDirectoryView from "./DivisionDirectoryView";
import TimelineView from "./TimelineView";
import RoomChatView from "./RoomChatView";
import TaskProgressView from "./TaskProgressView";
import { INITIAL_USERS, INITIAL_DIVISIONS_V11 } from "../utils/defaultUsers";
import {
  getCurrentYearMonth,
  formatPeriodMonthLabel,
  shiftPeriodMonth,
  getTaskTimeAlert,
  computeMonthlyTaskStats,
  computeAnnualTaskStats,
} from "../utils/taskPeriod";

const READ_NOTIFS_KEY = "sibaa_read_notif_ids_v11";
const SELECTED_PERIOD_KEY = "sibaa_task_period_v11";

const DEFAULT_DIVISIONS = INITIAL_DIVISIONS_V11;

function detectDocType(url = "") {
  const lower = url.toLowerCase();
  if (lower.includes("spreadsheets") || lower.includes(".xlsx") || lower.includes(".csv")) {
    return {
      label: "Google Sheets",
      icon: FileSpreadsheet,
      badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (lower.includes("document") || lower.includes(".doc") || lower.includes(".pdf")) {
    return {
      label: "Google Docs",
      icon: FileText,
      badgeBg: "bg-sky-50 text-sky-700 border-sky-200",
    };
  }
  if (lower.includes("presentation") || lower.includes(".ppt")) {
    return {
      label: "Google Slides",
      icon: Presentation,
      badgeBg: "bg-amber-50 text-amber-700 border-amber-200",
    };
  }
  if (lower.includes("drive.google.com/drive/folders")) {
    return {
      label: "Folder Drive",
      icon: Folder,
      badgeBg: "bg-orange-50 text-orange-700 border-orange-200",
    };
  }
  return {
    label: "Link Web / Drive",
    icon: Globe,
    badgeBg: "bg-slate-100 text-slate-700 border-slate-200",
  };
}

function formatRelativeTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getGreetingIndo() {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return "Ohayou Gozaimasu • Selamat Pagi";
  if (hour >= 11 && hour < 15) return "Konnichiwa • Selamat Siang";
  if (hour >= 15 && hour < 18) return "Konnichiwa • Selamat Sore";
  return "Konbanwa • Selamat Malam";
}

function getTodayFormattedIndo() {
  return new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function DashboardClient({ initialRole, initialUserId }) {
  const [role, setRole] = useState(initialRole);
  const [selectedLoginUserId, setSelectedLoginUserId] = useState(
    initialUserId || INITIAL_USERS[0].id
  );
  const [loginUsers, setLoginUsers] = useState(INITIAL_USERS);
  const [users, setUsers] = useState(INITIAL_USERS);
  const [currentUserId, setCurrentUserId] = useState(
    initialUserId || INITIAL_USERS[0].id
  );

  const isAdmin = role === "admin";
  const isAdvisor = role === "advisor";
  const canDeleteTask = isAdmin || isAdvisor;
  const canManageTimeline = isAdmin || isAdvisor;

  const currentUser = useMemo(() => {
    return (
      users.find((u) => u.id === currentUserId) ||
      users.find((u) => u.role === role) ||
      users[0]
    );
  }, [users, currentUserId, role]);

  const onlineUserIds = useMemo(() => {
    const cutoff = Date.now() - 2 * 60 * 1000;
    const activeIds = users
      .filter(
        (u) =>
          u.id === currentUser?.id ||
          (u.isOnline && u.lastSeen && new Date(u.lastSeen).getTime() >= cutoff)
      )
      .map((u) => u.id);
    return activeIds;
  }, [users, currentUser]);

  // Menu Navigasi Aktif
  const [activeNav, setActiveNav] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Periode Bulan & Tahun Aktif untuk Task & Progress
  const [selectedPeriodMonth, setSelectedPeriodMonth] = useState(() =>
    getCurrentYearMonth()
  );

  // Auth State
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [verifying, setVerifying] = useState(false);

  // Portal Data States
  const [links, setLinks] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [divisions, setDivisions] = useState(DEFAULT_DIVISIONS);
  const [deadlines, setDeadlines] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [storageMode, setStorageMode] = useState("loading");
  const [loadingData, setLoadingData] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Notification Bell States
  const [notifOpen, setNotifOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState([]);
  const notifDropdownRef = useRef(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("Semua");
  const [copiedId, setCopiedId] = useState(null);

  // Modal Tambah / Edit Link
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState(null);
  const [formState, setFormState] = useState({
    title: "",
    description: "",
    url: "",
    division: DEFAULT_DIVISIONS[0].name,
    addedBy: "",
    pinned: false,
  });

  // Modal Admin Panel
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [adminPanelInitialTab, setAdminPanelInitialTab] = useState("divisions");

  // Toast Notification
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3400);
  };

  // Load Daftar User Publik di Layar Login
  useEffect(() => {
    if (!role) {
      fetch("/api/auth")
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.users) && d.users.length > 0) {
            setLoginUsers(d.users);
            if (!d.users.some((u) => u.id === selectedLoginUserId)) {
              setSelectedLoginUserId(d.users[0].id);
            }
          }
        })
        .catch(() => {});
    }
  }, [role]);

  // Load Read Notification IDs & Saved Period Month dari localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(READ_NOTIFS_KEY);
      if (saved) setReadNotifIds(JSON.parse(saved));

      const savedPeriod = localStorage.getItem(SELECTED_PERIOD_KEY);
      if (savedPeriod && /^\d{4}-\d{2}$/.test(savedPeriod)) {
        setSelectedPeriodMonth(savedPeriod);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleChangePeriodMonth = (newYm) => {
    setSelectedPeriodMonth(newYm);
    try {
      localStorage.setItem(SELECTED_PERIOD_KEY, newYm);
    } catch {
      // ignore
    }
  };

  // Close Notification Dropdown on Outside Click
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        notifDropdownRef.current &&
        !notifDropdownRef.current.contains(e.target)
      ) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchPortalData = async (silent = false) => {
    if (!role) return;
    if (!silent) setLoadingData(true);
    try {
      const res = await fetch(`/api/links?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        setRole(null);
        return;
      }
      const data = await res.json();
      setLinks(Array.isArray(data.links) ? data.links : []);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setNotifications(
        Array.isArray(data.notifications) ? data.notifications : []
      );
      if (Array.isArray(data.divisions) && data.divisions.length > 0) {
        setDivisions(data.divisions);
      }
      if (Array.isArray(data.deadlines)) {
        setDeadlines(data.deadlines);
      }
      if (Array.isArray(data.tasks)) {
        setTasks(data.tasks);
      }
      if (Array.isArray(data.users) && data.users.length > 0) {
        setUsers(data.users);
      }
      if (data.currentUser?.id) {
        setCurrentUserId(data.currentUser.id);
      }
      setStorageMode(data.storage || "local");
    } catch {
      if (!silent) showToast("Gagal memuat data dari server", "error");
    } finally {
      if (!silent) setLoadingData(false);
    }
  };

  useEffect(() => {
    if (role) {
      fetchPortalData();
    }
  }, [role]);

  // Auto-refresh & Live Online Heartbeat setiap 25 detik
  useEffect(() => {
    if (!role) return;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchPortalData(true);
        if (currentUser?.id) {
          fetch("/api/links", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ heartbeatUserId: currentUser.id }),
          })
            .then((r) => r.json())
            .then((d) => {
              if (Array.isArray(d.users)) setUsers(d.users);
            })
            .catch(() => {});
        }
      }
    }, 25000);
    return () => clearInterval(interval);
  }, [role, currentUser?.id]);

  // Filter notifikasi yang relevan untuk user saat ini
  const visibleNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (n.targetUserId && currentUser?.id) {
        return n.targetUserId === currentUser.id;
      }
      if (n.targetDivision && currentUser?.division && !isAdmin && !isAdvisor) {
        return (
          n.targetDivision.toLowerCase() === currentUser.division.toLowerCase()
        );
      }
      return true;
    });
  }, [notifications, currentUser, isAdmin, isAdvisor]);

  const unreadCount = useMemo(() => {
    return visibleNotifications.filter((n) => !readNotifIds.includes(n.id))
      .length;
  }, [visibleNotifications, readNotifIds]);

  const markAllNotificationsRead = () => {
    const allIds = visibleNotifications.map((n) => n.id);
    const merged = Array.from(new Set([...readNotifIds, ...allIds]));
    setReadNotifIds(merged);
    try {
      localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
  };

  const handleNotificationItemClick = (notifItem) => {
    const merged = Array.from(new Set([...readNotifIds, notifItem.id]));
    setReadNotifIds(merged);
    try {
      localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
    setNotifOpen(false);
    if (notifItem.action === "message") {
      setActiveNav("chat");
    } else if (notifItem.action === "task" || notifItem.action === "task_response") {
      if (notifItem.periodMonth) {
        handleChangePeriodMonth(notifItem.periodMonth);
      }
      setActiveNav("tasks");
    }
  };

  const syncAllToServer = async ({
    nextLinks,
    nextMessages,
    nextNotifications,
    nextDivisions,
    nextDeadlines,
    nextTasks,
    nextUsers,
    actionType,
  }) => {
    setSyncing(true);
    try {
      const payload = {};
      if (nextLinks !== undefined) payload.links = nextLinks;
      if (nextMessages !== undefined) payload.messages = nextMessages;
      if (nextNotifications !== undefined)
        payload.notifications = nextNotifications;
      if (nextDivisions !== undefined) payload.divisions = nextDivisions;
      if (nextDeadlines !== undefined) payload.deadlines = nextDeadlines;
      if (nextTasks !== undefined) payload.tasks = nextTasks;
      if (nextUsers !== undefined) payload.users = nextUsers;
      if (actionType) payload.actionType = actionType;

      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan perubahan.");
      }
      return true;
    } catch (err) {
      showToast(err.message || "Gagal sinkronisasi ke cloud", "error");
      return false;
    } finally {
      setSyncing(false);
    }
  };

  const handleVerifyPin = async (e) => {
    e.preventDefault();
    setVerifying(true);
    setPinError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedLoginUserId,
          pin: pinInput,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRole(data.role);
        if (data.user?.id) {
          setCurrentUserId(data.user.id);
        }
        setPinInput("");
        showToast(
          `Selamat datang, ${data.user?.name || "Tim Sibaa"} (${
            data.user?.division || ""
          })!`
        );
      } else {
        setPinError(data.message || "PIN tidak cocok dengan akun yang dipilih.");
      }
    } catch {
      setPinError("Gagal terhubung ke server.");
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    setRole(null);
    setLinks([]);
    setMessages([]);
    setNotifications([]);
    setTasks([]);
  };

  // =========================================================================
  // CRUD LINK DOKUMEN
  // =========================================================================
  const openAddLinkModal = (defaultDiv) => {
    setEditingLinkId(null);
    setFormState({
      title: "",
      description: "",
      url: "",
      division: defaultDiv || currentUser?.division || divisions[0]?.name || "",
      addedBy: currentUser?.name || "",
      pinned: false,
    });
    setIsAddModalOpen(true);
  };

  const openEditLinkModal = (item) => {
    setEditingLinkId(item.id);
    setFormState({
      title: item.title || "",
      description: item.description || "",
      url: item.url || "",
      division: item.division || divisions[0]?.name || "",
      addedBy: item.addedBy || currentUser?.name || "",
      pinned: Boolean(item.pinned),
    });
    setIsAddModalOpen(true);
  };

  const handleSaveLink = async (e) => {
    e.preventDefault();
    if (!formState.title.trim() || !formState.url.trim()) return;

    let formattedUrl = formState.url.trim();
    if (
      !formattedUrl.startsWith("http://") &&
      !formattedUrl.startsWith("https://")
    ) {
      formattedUrl = `https://${formattedUrl}`;
    }

    const nowIso = new Date().toISOString();
    let updatedLinks;
    let newNotif;

    if (editingLinkId) {
      updatedLinks = links.map((l) =>
        l.id === editingLinkId
          ? {
              ...l,
              title: formState.title.trim(),
              description: formState.description.trim(),
              url: formattedUrl,
              division: formState.division,
              addedBy:
                formState.addedBy.trim() || currentUser?.name || "Tim Sibaa",
              pinned: formState.pinned,
              updatedAt: nowIso,
            }
          : l
      );
      newNotif = {
        id: `notif-${Date.now()}`,
        action: "edit",
        title: formState.title.trim(),
        division: formState.division,
        timestamp: nowIso,
      };
    } else {
      const newEntry = {
        id: Date.now().toString(),
        title: formState.title.trim(),
        description: formState.description.trim(),
        url: formattedUrl,
        division: formState.division,
        addedBy: formState.addedBy.trim() || currentUser?.name || "Tim Sibaa",
        pinned: formState.pinned,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      updatedLinks = [newEntry, ...links];
      newNotif = {
        id: `notif-${Date.now()}`,
        action: "add",
        title: newEntry.title,
        division: newEntry.division,
        timestamp: nowIso,
      };
    }

    const updatedNotifs = [newNotif, ...notifications].slice(0, 40);
    setLinks(updatedLinks);
    setNotifications(updatedNotifs);
    setIsAddModalOpen(false);
    setEditingLinkId(null);

    const ok = await syncAllToServer({
      nextLinks: updatedLinks,
      nextNotifications: updatedNotifs,
    });
    if (ok) {
      showToast(
        editingLinkId
          ? "Perubahan dokumen berhasil disimpan"
          : "Link dokumen baru berhasil ditambahkan"
      );
    }
  };

  const handleDeleteLink = async (id, title) => {
    if (!isAdmin) {
      showToast("Hanya Admin yang dapat menghapus dokumen.", "error");
      return;
    }
    if (!window.confirm(`Hapus dokumen "${title}" dari portal?`)) return;

    const updatedLinks = links.filter((l) => l.id !== id);
    const updatedNotifs = [
      {
        id: `notif-${Date.now()}`,
        action: "delete",
        title,
        division: "Admin",
        timestamp: new Date().toISOString(),
      },
      ...notifications,
    ].slice(0, 40);

    setLinks(updatedLinks);
    setNotifications(updatedNotifs);
    const ok = await syncAllToServer({
      nextLinks: updatedLinks,
      nextNotifications: updatedNotifs,
    });
    if (ok) showToast("Link dokumen berhasil dihapus");
  };

  const handleTogglePin = async (id) => {
    const nowIso = new Date().toISOString();
    const updatedLinks = links.map((l) =>
      l.id === id ? { ...l, pinned: !l.pinned, updatedAt: nowIso } : l
    );
    setLinks(updatedLinks);
    await syncAllToServer({ nextLinks: updatedLinks });
  };

  const handleCopyUrl = (id, url) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    showToast("Tautan disalin ke clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  // =========================================================================
  // ROOM CHAT & @MENTION NOTIFICATIONS
  // =========================================================================
  const handleSendMessage = async (
    sender,
    content,
    senderDivision,
    mentions = []
  ) => {
    const nowIso = new Date().toISOString();
    const newMsg = {
      id: `msg-${Date.now()}`,
      sender: sender || currentUser?.name || "Tim Sibaa",
      senderDivision: senderDivision || currentUser?.division || "Umum",
      senderTitle: currentUser?.title || "",
      content,
      mentions,
      pinned: false,
      createdAt: nowIso,
    };

    const generatedNotifs = [];

    // Notifikasi khusus untuk user yang di-@mention
    mentions.forEach((mName) => {
      const targetUser = users.find(
        (u) => u.name.toLowerCase() === mName.toLowerCase()
      );
      if (targetUser && targetUser.id !== currentUser?.id) {
        generatedNotifs.push({
          id: `notif-mention-${Date.now()}-${targetUser.id}`,
          action: "message",
          targetUserId: targetUser.id,
          title: `@${targetUser.name} disebut oleh ${newMsg.sender}`,
          messagePreview: content,
          messageId: newMsg.id,
          division: newMsg.senderDivision,
          timestamp: nowIso,
        });
      }
    });

    // Notifikasi umum room chat
    generatedNotifs.push({
      id: `notif-msg-${Date.now()}`,
      action: "message",
      title: `${newMsg.sender} (${newMsg.senderDivision})`,
      messagePreview: content,
      messageId: newMsg.id,
      division: "Room Chat",
      timestamp: nowIso,
    });

    const updatedMessages = [newMsg, ...messages];
    const updatedNotifs = [...generatedNotifs, ...notifications].slice(0, 50);

    setMessages(updatedMessages);
    setNotifications(updatedNotifs);

    const ok = await syncAllToServer({
      nextMessages: updatedMessages,
      nextNotifications: updatedNotifs,
    });
    if (ok) showToast("Pesan terkirim ke Room Chat tim");
  };

  const handleTogglePinMessage = async (msgId) => {
    if (!isAdmin) return;
    const updatedMessages = messages.map((m) =>
      m.id === msgId ? { ...m, pinned: !m.pinned } : m
    );
    setMessages(updatedMessages);
    await syncAllToServer({ nextMessages: updatedMessages });
  };

  const handleDeleteMessage = async (msgId, senderName) => {
    if (!isAdmin) {
      showToast("Hanya Admin yang dapat menghapus pesan tim.", "error");
      return;
    }
    if (!window.confirm(`Hapus pesan dari "${senderName}"?`)) return;
    const updatedMessages = messages.filter((m) => m.id !== msgId);
    setMessages(updatedMessages);
    const ok = await syncAllToServer({ nextMessages: updatedMessages });
    if (ok) showToast("Pesan berhasil dihapus");
  };

  // =========================================================================
  // TASK & PROGRESS (1 DIVISI TUJUAN, RESPON EKSKLUSIF, NOTIFIKASI DIVISI)
  // =========================================================================
  const handleAddTask = async (taskData) => {
    const nowIso = new Date().toISOString();
    const targetPeriod = taskData.periodMonth || selectedPeriodMonth;
    const newTask = {
      id: `task-${Date.now()}`,
      periodMonth: targetPeriod,
      title: taskData.title,
      division: taskData.division,
      status: taskData.status || "diserahkan",
      estimatedEndAt: taskData.estimatedEndAt,
      picName: taskData.picName || currentUser?.name || "Tim Sibaa",
      assignedBy: taskData.assignedBy || currentUser?.name || "Tim Sibaa",
      note: taskData.note || "",
      responses: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const updatedTasks = [newTask, ...tasks];
    const newNotif = {
      id: `notif-task-${Date.now()}`,
      action: "task",
      targetDivision: newTask.division,
      periodMonth: targetPeriod,
      title: `Task Baru untuk ${newTask.division}: ${newTask.title}`,
      messagePreview: `Diserahkan oleh ${newTask.assignedBy} • Periode ${formatPeriodMonthLabel(
        targetPeriod
      )}`,
      division: newTask.division,
      timestamp: nowIso,
    };
    const updatedNotifs = [newNotif, ...notifications].slice(0, 50);

    setTasks(updatedTasks);
    setNotifications(updatedNotifs);

    const ok = await syncAllToServer({
      nextTasks: updatedTasks,
      nextNotifications: updatedNotifs,
    });
    if (ok) {
      showToast(
        `Tugas diserahkan ke divisi ${newTask.division} (${formatPeriodMonthLabel(
          targetPeriod
        )})`
      );
    }
  };

  const handleUpdateTaskStatus = async (taskId, nextStatus) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

    const isSameDivision =
      (currentUser?.division || "").toLowerCase() ===
      (targetTask.division || "").toLowerCase();

    if (!isAdmin && !isSameDivision) {
      showToast(
        `Hanya divisi ${targetTask.division} yang dapat mengubah status task ini.`,
        "error"
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const updatedTasks = tasks.map((t) =>
      t.id === taskId ? { ...t, status: nextStatus, updatedAt: nowIso } : t
    );
    setTasks(updatedTasks);

    const statusLabelMap = {
      diserahkan: "Diserahkan",
      dikerjakan: "Dikerjakan",
      selesai: "Selesai",
    };

    const newNotif = {
      id: `notif-task-st-${Date.now()}`,
      action: "task_response",
      periodMonth: targetTask.periodMonth,
      title: `Update Task [${statusLabelMap[nextStatus] || nextStatus}]: ${
        targetTask.title
      }`,
      messagePreview: `Diperbarui oleh ${currentUser?.name} (${targetTask.division})`,
      division: targetTask.division,
      timestamp: nowIso,
    };
    const updatedNotifs = [newNotif, ...notifications].slice(0, 50);
    setNotifications(updatedNotifs);

    const ok = await syncAllToServer({
      nextTasks: updatedTasks,
      nextNotifications: updatedNotifs,
    });
    if (ok) {
      showToast(
        `Status tugas diperbarui menjadi "${
          statusLabelMap[nextStatus] || nextStatus
        }"`
      );
    }
  };

  const handleRespondTask = async (taskId, messageText) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    if (!targetTask) return;

    const isSameDivision =
      (currentUser?.division || "").toLowerCase() ===
      (targetTask.division || "").toLowerCase();

    if (!isAdmin && !isSameDivision) {
      showToast(
        `Hanya divisi ${targetTask.division} yang dapat merespons task ini.`,
        "error"
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const newResp = {
      id: `resp-${Date.now()}`,
      responderName: currentUser?.name || "Anggota Divisi",
      responderDivision: currentUser?.division || targetTask.division,
      message: messageText,
      statusSnapshot: targetTask.status,
      createdAt: nowIso,
    };

    const updatedTasks = tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            responses: [...(Array.isArray(t.responses) ? t.responses : []), newResp],
            updatedAt: nowIso,
          }
        : t
    );

    const newNotif = {
      id: `notif-resp-${Date.now()}`,
      action: "task_response",
      periodMonth: targetTask.periodMonth,
      title: `Respon Progres dari ${newResp.responderName} (${newResp.responderDivision})`,
      messagePreview: `${targetTask.title}: "${messageText}"`,
      division: targetTask.division,
      timestamp: nowIso,
    };
    const updatedNotifs = [newNotif, ...notifications].slice(0, 50);

    setTasks(updatedTasks);
    setNotifications(updatedNotifs);

    const ok = await syncAllToServer({
      nextTasks: updatedTasks,
      nextNotifications: updatedNotifs,
    });
    if (ok) showToast("Respon progres divisi berhasil dikirim");
  };

  const handleDeleteTask = async (taskId, taskTitle) => {
    if (!canDeleteTask) {
      showToast("Hanya Admin atau Advisor yang dapat menghapus tugas.", "error");
      return;
    }
    if (!window.confirm(`Hapus tugas "${taskTitle}"?`)) return;
    const updatedTasks = tasks.filter((t) => t.id !== taskId);
    setTasks(updatedTasks);
    const ok = await syncAllToServer({
      nextTasks: updatedTasks,
      actionType: "delete_task",
    });
    if (ok) showToast("Tugas berhasil dihapus");
  };

  // =========================================================================
  // ADMIN PANEL: DIVISI, USER & PIN, DEADLINE, BACKUP
  // =========================================================================
  const handleAddDivision = async (name, color) => {
    if (!isAdmin) return;
    if (divisions.some((d) => d.name.toLowerCase() === name.toLowerCase())) {
      showToast("Nama divisi sudah ada!", "error");
      return;
    }
    const updatedDivs = [
      ...divisions,
      { id: `div-${Date.now()}`, name, color },
    ];
    setDivisions(updatedDivs);
    const ok = await syncAllToServer({ nextDivisions: updatedDivs });
    if (ok) showToast(`Divisi "${name}" berhasil ditambahkan`);
  };

  const handleEditDivision = async (id, newName, newColor) => {
    if (!isAdmin) return;
    const targetDiv = divisions.find((d) => d.id === id);
    if (!targetDiv) return;

    const trimmedName = newName.trim();
    if (!trimmedName) return;

    if (
      divisions.some(
        (d) =>
          d.id !== id && d.name.toLowerCase() === trimmedName.toLowerCase()
      )
    ) {
      showToast("Nama divisi tersebut sudah digunakan!", "error");
      return;
    }

    const oldName = targetDiv.name;
    const updatedDivs = divisions.map((d) =>
      d.id === id ? { ...d, name: trimmedName, color: newColor || d.color } : d
    );

    const updatedLinks =
      oldName !== trimmedName
        ? links.map((l) =>
            l.division === oldName ? { ...l, division: trimmedName } : l
          )
        : links;

    const updatedDeadlines =
      oldName !== trimmedName
        ? deadlines.map((dl) =>
            dl.category === oldName ? { ...dl, category: trimmedName } : dl
          )
        : deadlines;

    const updatedTasks =
      oldName !== trimmedName
        ? tasks.map((t) =>
            t.division === oldName ? { ...t, division: trimmedName } : t
          )
        : tasks;

    const updatedUsers =
      oldName !== trimmedName
        ? users.map((u) =>
            u.division === oldName ? { ...u, division: trimmedName } : u
          )
        : users;

    setDivisions(updatedDivs);
    setLinks(updatedLinks);
    setDeadlines(updatedDeadlines);
    setTasks(updatedTasks);
    setUsers(updatedUsers);
    if (selectedDivision === oldName) {
      setSelectedDivision(trimmedName);
    }

    const ok = await syncAllToServer({
      nextDivisions: updatedDivs,
      nextLinks: updatedLinks,
      nextDeadlines: updatedDeadlines,
      nextTasks: updatedTasks,
      nextUsers: updatedUsers,
    });
    if (ok) showToast(`Divisi berhasil diperbarui menjadi "${trimmedName}"`);
  };

  const handleDeleteDivision = async (id, name) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus divisi "${name}"?`)) return;
    const updatedDivs = divisions.filter((d) => d.id !== id);
    setDivisions(updatedDivs);
    const ok = await syncAllToServer({ nextDivisions: updatedDivs });
    if (ok) showToast(`Divisi "${name}" dihapus`);
  };

  const handleAddUser = async (userPayload) => {
    if (!isAdmin) return;
    const newUser = {
      id: `usr-${Date.now()}`,
      name: userPayload.name,
      title: userPayload.title,
      role: userPayload.role || "staff",
      division: userPayload.division,
      pin: userPayload.pin,
      color: "#5B8758",
      lastSeen: new Date().toISOString(),
      isOnline: false,
    };
    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    const ok = await syncAllToServer({ nextUsers: updatedUsers });
    if (ok) showToast(`Akun "${newUser.name}" berhasil ditambahkan`);
  };

  const handleEditUser = async (userId, updates) => {
    if (!isAdmin) return;
    const updatedUsers = users.map((u) =>
      u.id === userId ? { ...u, ...updates } : u
    );
    setUsers(updatedUsers);
    const ok = await syncAllToServer({ nextUsers: updatedUsers });
    if (ok) showToast("Data akun & PIN user berhasil diperbarui");
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus akun user "${userName}"?`)) return;
    const updatedUsers = users.filter((u) => u.id !== userId);
    setUsers(updatedUsers);
    const ok = await syncAllToServer({ nextUsers: updatedUsers });
    if (ok) showToast(`Akun "${userName}" dihapus`);
  };

  const handleAddDeadline = async (dlData) => {
    if (!canManageTimeline) return;
    const newDl = {
      id: `dl-${Date.now()}`,
      title: dlData.title,
      dueDate: dlData.dueDate,
      category: dlData.category,
      priority: dlData.priority,
      note: dlData.note,
      createdBy: dlData.createdBy || currentUser?.name || "Advisor / Admin",
      completed: false,
    };
    const updatedDeadlines = [...deadlines, newDl];
    setDeadlines(updatedDeadlines);
    const ok = await syncAllToServer({ nextDeadlines: updatedDeadlines });
    if (ok) showToast("Jadwal deadline baru berhasil ditambahkan");
  };

  const handleToggleDeadlineDone = async (id) => {
    const updatedDeadlines = deadlines.map((d) =>
      d.id === id ? { ...d, completed: !d.completed } : d
    );
    setDeadlines(updatedDeadlines);
    await syncAllToServer({ nextDeadlines: updatedDeadlines });
  };

  const handleDeleteDeadline = async (id, title) => {
    if (!canManageTimeline) return;
    if (!window.confirm(`Hapus jadwal "${title}"?`)) return;
    const updatedDeadlines = deadlines.filter((d) => d.id !== id);
    setDeadlines(updatedDeadlines);
    const ok = await syncAllToServer({ nextDeadlines: updatedDeadlines });
    if (ok) showToast("Jadwal deadline dihapus");
  };

  const handleExportBackup = () => {
    const backupPayload = {
      exportedAt: new Date().toISOString(),
      portal: "Sibaa Academy Work Portal v11.0",
      divisions,
      users,
      links,
      messages,
      deadlines,
      tasks,
    };
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sibaa-portal-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("File backup JSON berhasil diunduh");
  };

  const handleImportRestore = async (parsedData) => {
    if (!isAdmin) return;
    const nextLinks = Array.isArray(parsedData.links) ? parsedData.links : links;
    const nextMessages = Array.isArray(parsedData.messages)
      ? parsedData.messages
      : messages;
    const nextDivisions = Array.isArray(parsedData.divisions)
      ? parsedData.divisions
      : divisions;
    const nextDeadlines = Array.isArray(parsedData.deadlines)
      ? parsedData.deadlines
      : deadlines;
    const nextTasks = Array.isArray(parsedData.tasks) ? parsedData.tasks : tasks;
    const nextUsers = Array.isArray(parsedData.users) ? parsedData.users : users;

    setLinks(nextLinks);
    setMessages(nextMessages);
    setDivisions(nextDivisions);
    setDeadlines(nextDeadlines);
    setTasks(nextTasks);
    setUsers(nextUsers);

    const ok = await syncAllToServer({
      nextLinks,
      nextMessages,
      nextDivisions,
      nextDeadlines,
      nextTasks,
      nextUsers,
    });
    if (ok) {
      showToast("Seluruh data berhasil dipulihkan ke cloud!");
      setIsAdminPanelOpen(false);
    }
  };

  const openAdminModal = (tab = "divisions") => {
    setAdminPanelInitialTab(tab);
    setIsAdminPanelOpen(true);
  };

  // Filtered & Sorted Links untuk Overview
  const filteredLinks = useMemo(() => {
    return links
      .filter((item) => {
        const matchesDiv =
          selectedDivision === "Semua" || item.division === selectedDivision;
        const q = searchQuery.toLowerCase();
        const matchesQuery =
          !q ||
          item.title.toLowerCase().includes(q) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.addedBy && item.addedBy.toLowerCase().includes(q)) ||
          item.division.toLowerCase().includes(q);
        return matchesDiv && matchesQuery;
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [links, selectedDivision, searchQuery]);

  // Statistik Tugas Bulanan & Tahunan untuk Overview & Sidebar
  const activePeriodStats = useMemo(
    () => computeMonthlyTaskStats(tasks, selectedPeriodMonth),
    [tasks, selectedPeriodMonth]
  );

  const activeYear = selectedPeriodMonth.slice(0, 4);
  const annualTaskStats = useMemo(
    () => computeAnnualTaskStats(tasks, activeYear),
    [tasks, activeYear]
  );

  const urgentTasksCount = activePeriodStats.urgentAlerts.length;
  const activeDeadlinesCount = deadlines.filter((d) => !d.completed).length;

  // =========================================================================
  // VIEW 1: LAYAR PILIH AKUN & MASUKKAN PIN PERSONAL
  // =========================================================================
  if (!role) {
    const selectedLoginUser =
      loginUsers.find((u) => u.id === selectedLoginUserId) || loginUsers[0];

    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#F4F8F4] via-white to-[#EEF5EE]">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-sibaa-mint/30 p-7 sm:p-9">
          <div className="flex flex-col items-center text-center mb-6">
            <img
              src="/logo-sibaa.png"
              alt="Sibaa Academy - Bahasa Pintu Dunia"
              className="h-16 sm:h-20 w-auto object-contain mb-3"
            />
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sibaa-green bg-sibaa-green/10 px-3 py-1 rounded-full mb-2">
              <Lock className="w-3.5 h-3.5" />
              Internal Office Workspace v11
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-sibaa-slate">
              Portal Kerja Sibaa Academy
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Pilih akun pengguna Anda dan masukkan PIN personal untuk masuk.
            </p>
          </div>

          <form onSubmit={handleVerifyPin} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                1. Pilih Akun Pengguna
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-0.5">
                {loginUsers.map((u) => {
                  const isPicked = u.id === selectedLoginUser?.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setSelectedLoginUserId(u.id);
                        setPinError("");
                      }}
                      className={`w-full flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition ${
                        isPicked
                          ? "bg-sibaa-green/10 border-sibaa-green ring-1 ring-sibaa-green/30"
                          : "bg-slate-50/70 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-extrabold text-xs shrink-0"
                          style={{ backgroundColor: u.color || "#5B8758" }}
                        >
                          {(u.name || "U").slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-sibaa-slate truncate">
                              {u.name}
                            </span>
                            {u.role === "admin" && (
                              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                ADMIN
                              </span>
                            )}
                            {u.role === "advisor" && (
                              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                                ADVISOR
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            {u.title} • {u.division}
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          isPicked
                            ? "border-sibaa-green bg-sibaa-green"
                            : "border-slate-300"
                        }`}
                      >
                        {isPicked && (
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                2. Masukkan PIN ({selectedLoginUser?.name})
              </label>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••"
                className="w-full text-center text-2xl tracking-[0.45em] font-bold py-3 px-4 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sibaa-green focus:border-transparent bg-slate-50/70"
              />
              {pinError && (
                <p className="text-xs text-red-600 font-medium mt-2 text-center">
                  {pinError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={verifying || !pinInput}
              className="w-full py-3.5 px-4 rounded-2xl bg-sibaa-green hover:bg-sibaa-greenDark disabled:bg-slate-300 text-white font-semibold text-sm transition shadow-md shadow-sibaa-green/20"
            >
              {verifying
                ? "Memverifikasi PIN..."
                : `Masuk sebagai ${selectedLoginUser?.name || "User"}`}
            </button>
          </form>

          <p className="text-[11px] text-center text-slate-400 mt-5">
            Yogyakarta • Lembaga Pelatihan Bahasa & Persiapan Kerja Jepang
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // NAVIGATION MENU ITEMS
  // =========================================================================
  const navItems = [
    {
      id: "overview",
      label: "Ringkasan Utama",
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: "divisions",
      label: "Direktori Divisi",
      icon: FolderKanban,
      badge: `${links.length}`,
    },
    {
      id: "tasks",
      label: "Task & Progress",
      icon: ListTodo,
      badge:
        urgentTasksCount > 0
          ? `${urgentTasksCount}!`
          : `${activePeriodStats.completionPct}%`,
      urgentBadge: urgentTasksCount > 0,
    },
    {
      id: "timeline",
      label: "Timeline Deadline",
      icon: CalendarClock,
      badge: activeDeadlinesCount > 0 ? `${activeDeadlinesCount}` : null,
    },
    {
      id: "chat",
      label: "Room Chat Tim",
      icon: MessageSquare,
      badge: messages.length > 0 ? `${messages.length}` : null,
    },
  ];

  // =========================================================================
  // VIEW 2: DASHBOARD UTAMA DENGAN COLLAPSIBLE SIDEBAR NAVIGATION
  // =========================================================================
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-sibaa-bg">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-lg text-sm font-medium text-white transition-all ${
            toast.type === "error" ? "bg-red-600" : "bg-sibaa-slate"
          }`}
        >
          <Check className="w-4 h-4 text-sibaa-mint" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* =====================================================================
          DESKTOP LEFT SIDEBAR (COLLAPSIBLE)
      ===================================================================== */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-white border-r border-sibaa-mint/35 sticky top-0 h-screen transition-all duration-300 ease-in-out ${
          isSidebarCollapsed ? "lg:w-[82px]" : "lg:w-64"
        }`}
      >
        {/* Logo & Collapse Button */}
        <div
          className={`border-b border-slate-100 flex items-center transition-all ${
            isSidebarCollapsed
              ? "flex-col justify-center gap-2.5 py-4 px-2"
              : "justify-between px-4 py-4"
          }`}
        >
          {isSidebarCollapsed ? (
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(false)}
              title="Buka Sidebar"
              className="w-11 h-11 rounded-2xl bg-sibaa-bg border border-sibaa-mint/50 flex items-center justify-center overflow-hidden hover:border-sibaa-green transition"
            >
              <img
                src="/logo-sibaa.png"
                alt="Sibaa"
                className="h-7 w-auto object-contain"
              />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/logo-sibaa.png"
                alt="Sibaa Academy"
                className="h-10 w-auto object-contain shrink-0"
              />
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sibaa-green/10 text-sibaa-greenDark">
                v11.0
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            title={
              isSidebarCollapsed
                ? "Perluas Menu Sidebar"
                : "Kecilkan Menu Sidebar"
            }
            className="p-2 rounded-xl text-slate-400 hover:text-sibaa-green hover:bg-sibaa-bg transition shrink-0"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Kartu Profil User Login Aktif */}
        {!isSidebarCollapsed && currentUser && (
          <div className="mx-3 mt-3 p-3 rounded-2xl bg-sibaa-bg border border-sibaa-mint/40">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-extrabold text-xs shrink-0"
                style={{ backgroundColor: currentUser.color || "#5B8758" }}
              >
                {(currentUser.name || "U").slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-sibaa-slate truncate">
                    {currentUser.name}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                </div>
                <p className="text-[10px] font-semibold text-sibaa-greenDark truncate">
                  {currentUser.division}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-2.5 py-4 space-y-1.5 overflow-y-auto">
          {!isSidebarCollapsed && (
            <span className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-2">
              Menu Utama
            </span>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                title={isSidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center rounded-2xl text-xs sm:text-sm font-bold transition-all relative ${
                  isSidebarCollapsed
                    ? "justify-center p-3"
                    : "justify-between px-3.5 py-3"
                } ${
                  isActive
                    ? "bg-sibaa-green text-white shadow-sm shadow-sibaa-green/20"
                    : "text-slate-600 hover:bg-sibaa-bg hover:text-sibaa-slate"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isSidebarCollapsed && (
                    <span className="truncate">{item.label}</span>
                  )}
                </div>

                {!isSidebarCollapsed && item.badge && (
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                      isActive
                        ? "bg-white/20 text-white"
                        : item.urgentBadge
                        ? "bg-red-100 text-red-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}

                {isSidebarCollapsed && item.urgentBadge && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500" />
                )}
              </button>
            );
          })}

          {/* Admin Quick Menu di Sidebar */}
          {isAdmin && (
            <div
              className={`pt-4 mt-4 border-t border-slate-100 space-y-1.5 ${
                isSidebarCollapsed ? "flex flex-col items-center" : ""
              }`}
            >
              {!isSidebarCollapsed && (
                <span className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-amber-700 block mb-1.5">
                  Kontrol Admin
                </span>
              )}
              <button
                type="button"
                onClick={() => openAdminModal("divisions")}
                title={isSidebarCollapsed ? "Kelola Divisi" : undefined}
                className={`w-full flex items-center rounded-2xl text-xs font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-900 transition ${
                  isSidebarCollapsed
                    ? "justify-center p-3"
                    : "gap-2.5 px-3.5 py-2.5"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 text-amber-600 shrink-0" />
                {!isSidebarCollapsed && <span>Kelola Divisi</span>}
              </button>
              <button
                type="button"
                onClick={() => openAdminModal("users")}
                title={isSidebarCollapsed ? "Kelola User & PIN" : undefined}
                className={`w-full flex items-center rounded-2xl text-xs font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-900 transition ${
                  isSidebarCollapsed
                    ? "justify-center p-3"
                    : "gap-2.5 px-3.5 py-2.5"
                }`}
              >
                <Users className="w-4 h-4 text-sibaa-green shrink-0" />
                {!isSidebarCollapsed && <span>Kelola User & PIN</span>}
              </button>
              <button
                type="button"
                onClick={() => openAdminModal("deadlines")}
                title={isSidebarCollapsed ? "Kelola Deadline" : undefined}
                className={`w-full flex items-center rounded-2xl text-xs font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-900 transition ${
                  isSidebarCollapsed
                    ? "justify-center p-3"
                    : "gap-2.5 px-3.5 py-2.5"
                }`}
              >
                <CalendarClock className="w-4 h-4 text-sibaa-orange shrink-0" />
                {!isSidebarCollapsed && <span>Kelola Deadline</span>}
              </button>
            </div>
          )}
        </nav>

        {/* Sidebar Footer Status & Role Badge */}
        <div className="p-3 border-t border-slate-100 space-y-2">
          {!isSidebarCollapsed ? (
            <div className="px-3 py-2 rounded-xl bg-slate-50 flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-semibold">Online Tim</span>
              <span className="font-bold text-sibaa-greenDark">
                {onlineUserIds.length}/{users.length} Aktif
              </span>
            </div>
          ) : (
            <div
              title={`Tim Online: ${onlineUserIds.length}/${users.length}`}
              className="flex justify-center py-1"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-sibaa-green" />
            </div>
          )}

          {isAdmin ? (
            <div
              title="Admin Mode Aktif"
              className={`rounded-xl bg-amber-100 text-amber-800 border border-amber-300 text-xs font-extrabold flex items-center justify-center ${
                isSidebarCollapsed ? "p-2.5" : "px-3 py-2 gap-1.5"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              {!isSidebarCollapsed && <span>ADMIN MODE</span>}
            </div>
          ) : (
            <div
              title={`${currentUser?.name} (${currentUser?.division})`}
              className={`rounded-xl bg-sibaa-green/10 text-sibaa-greenDark border border-sibaa-green/30 text-xs font-bold flex items-center justify-center ${
                isSidebarCollapsed ? "p-2.5" : "px-3 py-2 gap-1.5"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              {!isSidebarCollapsed && (
                <span className="truncate">{currentUser?.name}</span>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* =====================================================================
          MOBILE SLIDE-OVER DRAWER NAVIGATION
      ===================================================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[82vw] bg-white h-full shadow-2xl flex flex-col z-10">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <img
                src="/logo-sibaa.png"
                alt="Sibaa Academy"
                className="h-9 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {currentUser && (
              <div className="mx-4 mt-4 p-3 rounded-2xl bg-sibaa-bg border border-sibaa-mint/40">
                <p className="text-xs font-extrabold text-sibaa-slate">
                  {currentUser.name}
                </p>
                <p className="text-[11px] font-semibold text-sibaa-greenDark">
                  {currentUser.title} • {currentUser.division}
                </p>
              </div>
            )}

            <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-sm font-bold transition ${
                      isActive
                        ? "bg-sibaa-green text-white"
                        : "text-slate-600 hover:bg-sibaa-bg"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {isAdmin && (
                <div className="pt-4 mt-4 border-t border-slate-100 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAdminModal("divisions");
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-700 hover:bg-amber-50"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-amber-600" />
                    <span>Kelola Divisi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAdminModal("users");
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-slate-700 hover:bg-amber-50"
                  >
                    <Users className="w-4 h-4 text-sibaa-green" />
                    <span>Kelola User & PIN</span>
                  </button>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* =====================================================================
          MAIN WORKSPACE AREA (RIGHT CONTENT)
      ===================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-sibaa-mint/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
                aria-label="Buka Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <img
                src="/logo-sibaa.png"
                alt="Sibaa Academy"
                className="h-8 w-auto object-contain lg:hidden"
              />
              <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500">
                <span>Sibaa Work Portal</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-extrabold text-sibaa-slate">
                  {navItems.find((n) => n.id === activeNav)?.label}
                </span>
              </div>
            </div>

            {/* Right Action Buttons */}
            <div className="flex items-center gap-2">
              {currentUser && (
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-sibaa-bg border border-sibaa-mint/40 text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-extrabold text-sibaa-slate">
                    {currentUser.name}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="font-semibold text-sibaa-greenDark">
                    {currentUser.division}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => fetchPortalData()}
                title="Muat ulang data terbaru"
                className="p-2 rounded-xl text-slate-500 hover:text-sibaa-green hover:bg-sibaa-green/10 transition"
              >
                <RefreshCw
                  className={`w-4 h-4 ${
                    loadingData || syncing ? "animate-spin text-sibaa-green" : ""
                  }`}
                />
              </button>

              {/* Notification Bell */}
              <div className="relative" ref={notifDropdownRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen(!notifOpen)}
                  title="Notifikasi Aktivitas & Mention"
                  className="relative p-2 rounded-xl text-slate-600 hover:text-sibaa-green hover:bg-sibaa-green/10 transition"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-sibaa-orange text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-sibaa-slate">
                        Notifikasi ({visibleNotifications.length})
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] font-bold text-sibaa-green hover:underline"
                        >
                          Tandai semua dibaca
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {visibleNotifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">
                          Belum ada aktivitas tercatat.
                        </div>
                      ) : (
                        visibleNotifications.map((n) => {
                          const isUnread = !readNotifIds.includes(n.id);
                          const isChatNotif = n.action === "message";
                          const isTaskNotif =
                            n.action === "task" || n.action === "task_response";
                          return (
                            <div
                              key={n.id}
                              onClick={() => handleNotificationItemClick(n)}
                              className={`px-4 py-3 text-xs transition cursor-pointer hover:bg-slate-50 ${
                                isUnread ? "bg-sibaa-green/[0.05]" : "bg-white"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-0.5">
                                <span
                                  className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                                    isChatNotif
                                      ? "bg-sibaa-green/15 text-sibaa-greenDark"
                                      : isTaskNotif
                                      ? "bg-blue-50 text-blue-700"
                                      : n.action === "add"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : n.action === "delete"
                                      ? "bg-red-50 text-red-700"
                                      : "bg-amber-50 text-amber-700"
                                  }`}
                                >
                                  {isChatNotif
                                    ? "Chat / Mention"
                                    : isTaskNotif
                                    ? "Task Divisi"
                                    : n.action === "add"
                                    ? "Dokumen Baru"
                                    : n.action === "delete"
                                    ? "Dihapus"
                                    : "Diperbarui"}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {formatRelativeTime(n.timestamp)}
                                </span>
                              </div>
                              <p className="font-bold text-sibaa-slate line-clamp-1">
                                {n.title}
                              </p>
                              {n.messagePreview ? (
                                <p className="text-slate-600 line-clamp-2 mt-0.5 italic">
                                  &ldquo;{n.messagePreview}&rdquo;
                                </p>
                              ) : (
                                <span className="text-[11px] text-slate-500">
                                  Divisi: {n.division}
                                </span>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openAdminModal("divisions")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sibaa-slate hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Admin</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openAddLinkModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs sm:text-sm font-semibold shadow-sm shadow-sibaa-orange/25 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Link</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                title="Ganti Akun / Keluar"
                className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* ===================================================================
            MAIN PAGE CONTAINER (SWITCHES BY ACTIVE NAVIGATION MENU)
        =================================================================== */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* MENU 1: RINGKASAN UTAMA */}
          {activeNav === "overview" && (
            <>
              {/* Compact Greeting & Operational Banner */}
              <section className="bg-gradient-to-r from-[#5B8758] via-sibaa-green to-sibaa-mint rounded-3xl p-5 sm:p-6 text-white shadow-md shadow-sibaa-green/15">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/20 px-3 py-0.5 rounded-full">
                      <span>{getGreetingIndo()}</span>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                      Halo, {currentUser?.name} — {currentUser?.division}
                    </h1>
                    <p className="text-xs text-white/90">
                      {getTodayFormattedIndo()} • Pusat kendali dokumen kerja,
                      progres divisi, dan deadline tim Sibaa Academy.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-3.5 py-2.5 border border-white/20 text-center min-w-[78px]">
                      <span className="text-[10px] uppercase font-bold text-white/80 block">
                        Dokumen
                      </span>
                      <span className="text-xl font-extrabold">
                        {links.length}
                      </span>
                    </div>
                    <div
                      onClick={() => setActiveNav("tasks")}
                      className="cursor-pointer bg-white/15 hover:bg-white/25 transition backdrop-blur-xs rounded-2xl px-3.5 py-2.5 border border-white/20 text-center min-w-[92px]"
                    >
                      <span className="text-[10px] uppercase font-bold text-white/80 block">
                        Task ({formatPeriodMonthLabel(selectedPeriodMonth).slice(0, 3)})
                      </span>
                      <span className="text-xl font-extrabold">
                        {activePeriodStats.completionPct}%
                      </span>
                    </div>
                    <div
                      onClick={() => setActiveNav("timeline")}
                      className="cursor-pointer bg-white/15 hover:bg-white/25 transition backdrop-blur-xs rounded-2xl px-3.5 py-2.5 border border-white/20 text-center min-w-[78px]"
                    >
                      <span className="text-[10px] uppercase font-bold text-white/80 block">
                        Deadline
                      </span>
                      <span className="text-xl font-extrabold">
                        {activeDeadlinesCount}
                      </span>
                    </div>
                    <div
                      onClick={() => setActiveNav("chat")}
                      className="cursor-pointer bg-white/15 hover:bg-white/25 transition backdrop-blur-xs rounded-2xl px-3.5 py-2.5 border border-white/20 text-center min-w-[78px]"
                    >
                      <span className="text-[10px] uppercase font-bold text-white/80 block">
                        Online
                      </span>
                      <span className="text-xl font-extrabold">
                        {onlineUserIds.length}/{users.length}
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Urgent Task Alert Banner di Ringkasan Utama */}
              {urgentTasksCount > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-red-100 text-red-600 shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-extrabold text-red-800">
                        {urgentTasksCount} Task Bulan{" "}
                        {formatPeriodMonthLabel(selectedPeriodMonth)} Mendekati
                        atau Melewati Estimasi Selesai!
                      </p>
                      <p className="text-xs text-red-700/85 line-clamp-1">
                        {activePeriodStats.urgentAlerts
                          .map((u) => u.task.title)
                          .join(" • ")}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNav("tasks")}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shrink-0 self-start sm:self-auto"
                  >
                    Cek Task & Progress
                  </button>
                </div>
              )}

              {/* Pie Chart & Monthly Task Progress Ringkasan */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-6">
                  <DivisionPieChart
                    links={links}
                    divisions={divisions}
                    selectedDivision={selectedDivision}
                    onSelectDivision={setSelectedDivision}
                  />
                </div>

                <div className="lg:col-span-6 bg-white rounded-3xl border border-sibaa-mint/35 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-sibaa-orange/10 text-sibaa-orange">
                          <ListTodo className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-sm sm:text-base font-extrabold text-sibaa-slate">
                            Persentase Tugas Bulanan
                          </h2>
                          <p className="text-xs text-slate-500">
                            Kelompok tugas{" "}
                            <strong className="text-sibaa-slate">
                              {formatPeriodMonthLabel(selectedPeriodMonth)}
                            </strong>{" "}
                            • Tahun {activeYear}
                          </p>
                        </div>
                      </div>

                      <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
                        <button
                          type="button"
                          onClick={() =>
                            handleChangePeriodMonth(
                              shiftPeriodMonth(selectedPeriodMonth, -1)
                            )
                          }
                          className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-sibaa-green transition"
                          title="Bulan Sebelumnya"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-[11px] font-extrabold text-sibaa-slate">
                          {formatPeriodMonthLabel(selectedPeriodMonth)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleChangePeriodMonth(
                              shiftPeriodMonth(selectedPeriodMonth, 1)
                            )
                          }
                          className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-sibaa-green transition"
                          title="Bulan Berikutnya"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-sibaa-bg border border-sibaa-mint/40">
                      <div className="flex items-end justify-between mb-2">
                        <div>
                          <span className="text-[11px] font-bold uppercase text-slate-400 block">
                            Terpenuhi ({formatPeriodMonthLabel(selectedPeriodMonth)})
                          </span>
                          <span className="text-3xl font-extrabold text-sibaa-greenDark">
                            {activePeriodStats.completionPct}%
                          </span>
                        </div>
                        <span className="text-xs font-bold text-slate-600">
                          {activePeriodStats.selesai} dari{" "}
                          {activePeriodStats.total} Task Selesai
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sibaa-green to-sibaa-orange transition-all duration-500"
                          style={{
                            width: `${activePeriodStats.completionPct}%`,
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 mt-4">
                        <div className="bg-white p-2.5 rounded-xl border border-amber-200/80 text-center">
                          <span className="text-[10px] font-bold text-amber-700 block">
                            Diserahkan
                          </span>
                          <span className="text-base font-extrabold text-amber-600">
                            {activePeriodStats.diserahkan}
                          </span>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-blue-200/80 text-center">
                          <span className="text-[10px] font-bold text-blue-700 block">
                            Dikerjakan
                          </span>
                          <span className="text-base font-extrabold text-blue-600">
                            {activePeriodStats.dikerjakan}
                          </span>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-emerald-200/80 text-center">
                          <span className="text-[10px] font-bold text-emerald-700 block">
                            Selesai
                          </span>
                          <span className="text-base font-extrabold text-emerald-600">
                            {activePeriodStats.selesai}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-200/80">
                        <div className="flex items-center justify-between text-[11px] mb-1.5">
                          <span className="font-bold text-slate-500 inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-sibaa-green" />
                            Rekap Tahun {activeYear} (Klik bulan untuk pindah)
                          </span>
                          <span className="font-extrabold text-sibaa-slate inline-flex items-center gap-1">
                            <TrendingUp className="w-3 h-3 text-sibaa-orange" />
                            Avg {annualTaskStats.averageMonthlyCompletionPct}%
                          </span>
                        </div>
                        <div className="grid grid-cols-6 gap-1">
                          {annualTaskStats.monthlyBreakdown.map((m) => {
                            const isSel =
                              m.periodMonth === selectedPeriodMonth;
                            return (
                              <button
                                key={m.periodMonth}
                                type="button"
                                onClick={() =>
                                  handleChangePeriodMonth(m.periodMonth)
                                }
                                className={`py-1 px-1 rounded-lg text-[10px] font-bold border transition ${
                                  isSel
                                    ? "bg-sibaa-green text-white border-sibaa-green"
                                    : m.hasTasks
                                    ? "bg-white text-sibaa-slate border-sibaa-mint/50 hover:bg-sibaa-green/10"
                                    : "bg-slate-50 text-slate-400 border-slate-200/60 hover:bg-slate-100"
                                }`}
                              >
                                {m.shortLabel}{" "}
                                {m.hasTasks ? `${m.completionPct}%` : "-"}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveNav("tasks")}
                    className="mt-4 w-full py-2.5 px-4 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-bold transition shadow-2xs"
                  >
                    Kelola Task ({formatPeriodMonthLabel(selectedPeriodMonth)}) &
                    Beri Tugas Baru
                  </button>
                </div>
              </section>

              {/* Pengingat Timeline Deadline */}
              <DeadlineTracker
                deadlines={deadlines}
                divisions={divisions}
                isAdmin={canManageTimeline}
                onToggleDone={handleToggleDeadlineDone}
                onOpenAdminDeadlines={() => setActiveNav("timeline")}
              />

              {/* Pencarian & Filter Divisi Dokumen */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari dokumen (contoh: RAB, Absensi, N5, Sosmed)..."
                      className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white border border-slate-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveNav("divisions")}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-sibaa-green text-xs font-bold text-sibaa-slate transition"
                  >
                    <FolderKanban className="w-4 h-4 text-sibaa-green" />
                    <span>Buka Tampilan Kelompok per Divisi</span>
                  </button>
                </div>

                {/* Division Filter Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedDivision("Semua")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                      selectedDivision === "Semua"
                        ? "bg-sibaa-green text-white shadow-sm"
                        : "bg-white text-slate-600 border border-slate-200/80 hover:border-sibaa-green/50"
                    }`}
                  >
                    Semua ({links.length})
                  </button>
                  {divisions.map((div) => {
                    const count = links.filter(
                      (l) => l.division === div.name
                    ).length;
                    const active = selectedDivision === div.name;
                    return (
                      <button
                        key={div.id}
                        type="button"
                        onClick={() => setSelectedDivision(div.name)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                          active
                            ? "bg-sibaa-green text-white shadow-sm"
                            : "bg-white text-slate-600 border border-slate-200/80 hover:border-sibaa-green/50"
                        }`}
                      >
                        {div.name} ({count})
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Cards Grid */}
              <section>
                {loadingData ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-44 rounded-2xl bg-white border border-slate-100 p-5 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredLinks.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">
                    <p className="text-slate-600 font-semibold">
                      Tidak ada dokumen yang cocok
                    </p>
                    <p className="text-xs text-slate-400 mt-1 mb-4">
                      Coba ubah kata kunci pencarian atau tambahkan link baru.
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddLinkModal()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sibaa-green text-white text-xs font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      Tambah Link Pertama
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredLinks.map((item) => {
                      const docMeta = detectDocType(item.url);
                      const DocIcon = docMeta.icon;
                      const isCopied = copiedId === item.id;
                      const divObj = divisions.find(
                        (d) => d.name === item.division
                      );

                      return (
                        <article
                          key={item.id}
                          className={`group bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all hover:shadow-md ${
                            item.pinned
                              ? "border-sibaa-mint ring-1 ring-sibaa-mint/30"
                              : "border-slate-200/80 hover:border-sibaa-green/50"
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <span
                                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${docMeta.badgeBg}`}
                              >
                                <DocIcon className="w-3.5 h-3.5" />
                                {docMeta.label}
                              </span>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePin(item.id)}
                                  title={
                                    item.pinned
                                      ? "Lepas sematan"
                                      : "Sematkan di atas"
                                  }
                                  className={`p-1.5 rounded-lg transition ${
                                    item.pinned
                                      ? "text-sibaa-orange bg-sibaa-orange/10"
                                      : "text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                                  }`}
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openEditLinkModal(item)}
                                  title="Edit Dokumen"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-sibaa-green hover:bg-sibaa-green/10 transition"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>

                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteLink(item.id, item.title)
                                    }
                                    title="Hapus Dokumen (Admin)"
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <h3 className="font-bold text-sibaa-slate text-base leading-snug mb-1.5 group-hover:text-sibaa-greenDark transition">
                              {item.title}
                            </h3>
                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
                              {item.description ||
                                "Dokumen kerja internal tim Sibaa Academy."}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-100 space-y-3">
                            <div className="flex items-center justify-between text-[11px] text-slate-400">
                              <span
                                className="font-semibold px-2 py-0.5 rounded-md text-white truncate max-w-[175px]"
                                style={{
                                  backgroundColor: divObj?.color || "#73A270",
                                }}
                              >
                                {item.division}
                              </span>
                              <span className="inline-flex items-center gap-1 truncate max-w-[125px]">
                                <Clock className="w-3 h-3 shrink-0" />
                                {formatRelativeTime(
                                  item.updatedAt || item.createdAt
                                )}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-sibaa-green hover:bg-sibaa-greenDark text-white text-xs font-semibold transition"
                              >
                                <span>Buka Dokumen</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopyUrl(item.id, item.url)}
                                title="Salin Link"
                                className="p-2 rounded-xl border border-slate-200 hover:border-sibaa-green text-slate-600 hover:text-sibaa-green transition"
                              >
                                {isCopied ? (
                                  <Check className="w-4 h-4 text-sibaa-green" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {/* MENU 2: DIREKTORI DIVISI (KELOMPOK DOKUMEN PER DIVISI) */}
          {activeNav === "divisions" && (
            <DivisionDirectoryView
              links={links}
              divisions={divisions}
              isAdmin={isAdmin}
              copiedId={copiedId}
              onCopyUrl={handleCopyUrl}
              onTogglePin={handleTogglePin}
              onEditLink={openEditLinkModal}
              onDeleteLink={handleDeleteLink}
              onOpenAddLinkForDivision={(divName) => openAddLinkModal(divName)}
              onOpenAdminDivisions={() => openAdminModal("divisions")}
            />
          )}

          {/* MENU 3: TASK & PROGRESS */}
          {activeNav === "tasks" && (
            <TaskProgressView
              tasks={tasks}
              divisions={divisions}
              currentUser={currentUser}
              isAdmin={isAdmin}
              canDeleteTask={canDeleteTask}
              selectedPeriodMonth={selectedPeriodMonth}
              onChangePeriodMonth={handleChangePeriodMonth}
              onAddTask={handleAddTask}
              onUpdateTaskStatus={handleUpdateTaskStatus}
              onRespondTask={handleRespondTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {/* MENU 4: TIMELINE DEADLINE PEKERJAAN */}
          {activeNav === "timeline" && (
            <TimelineView
              deadlines={deadlines}
              divisions={divisions}
              canManageTimeline={canManageTimeline}
              currentUser={currentUser}
              onAddDeadline={handleAddDeadline}
              onToggleDeadlineDone={handleToggleDeadlineDone}
              onDeleteDeadline={handleDeleteDeadline}
            />
          )}

          {/* MENU 5: ROOM CHAT TIM */}
          {activeNav === "chat" && (
            <RoomChatView
              messages={messages}
              divisions={divisions}
              users={users}
              currentUser={currentUser}
              onlineUserIds={onlineUserIds}
              isAdmin={isAdmin}
              onSendMessage={handleSendMessage}
              onTogglePinMessage={handleTogglePinMessage}
              onDeleteMessage={handleDeleteMessage}
            />
          )}
        </main>
      </div>

      {/* =====================================================================
          MODAL TAMBAH / EDIT LINK DOKUMEN
      ===================================================================== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-sibaa-slate">
                  {editingLinkId
                    ? "Edit Link Dokumen Kerja"
                    : "Tambah Link Dokumen Baru"}
                </h2>
                <p className="text-xs text-slate-500">
                  Link tersimpan di cloud dan langsung tampil di dashboard tim.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingLinkId(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLink} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Dokumen / Folder *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Jadwal Kelas N5 Batch Januari"
                  value={formState.title}
                  onChange={(e) =>
                    setFormState({ ...formState, title: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  URL Google Drive / Sheets / Docs / Link Web *
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://docs.google.com/..."
                  value={formState.url}
                  onChange={(e) =>
                    setFormState({ ...formState, url: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Divisi / Kategori
                  </label>
                  <select
                    value={formState.division}
                    onChange={(e) =>
                      setFormState({ ...formState, division: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  >
                    {divisions.map((div) => (
                      <option key={div.id} value={div.name}>
                        {div.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ditambahkan / Diubah Oleh
                  </label>
                  <input
                    type="text"
                    placeholder="Nama PIC"
                    value={formState.addedBy}
                    onChange={(e) =>
                      setFormState({ ...formState, addedBy: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deskripsi Singkat (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Keterangan isi dokumen..."
                  value={formState.description}
                  onChange={(e) =>
                    setFormState({ ...formState, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sibaa-green"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.pinned}
                  onChange={(e) =>
                    setFormState({ ...formState, pinned: e.target.checked })
                  }
                  className="rounded text-sibaa-green focus:ring-sibaa-green"
                />
                Sematkan (Pin) dokumen ini di urutan paling atas
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingLinkId(null);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-sibaa-orange hover:bg-sibaa-orangeDark text-white text-xs font-semibold shadow-sm"
                >
                  {editingLinkId ? "Simpan Perubahan" : "Simpan ke Portal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          ADMIN PANEL MODAL (DIVISI, USER & PIN, DEADLINE, BACKUP/RESTORE)
      ===================================================================== */}
      <AdminPanelModal
        isOpen={isAdminPanelOpen}
        onClose={() => setIsAdminPanelOpen(false)}
        initialTab={adminPanelInitialTab}
        divisions={divisions}
        onAddDivision={handleAddDivision}
        onEditDivision={handleEditDivision}
        onDeleteDivision={handleDeleteDivision}
        users={users}
        onAddUser={handleAddUser}
        onEditUser={handleEditUser}
        onDeleteUser={handleDeleteUser}
        deadlines={deadlines}
        onAddDeadline={handleAddDeadline}
        onDeleteDeadline={handleDeleteDeadline}
        onExportBackup={handleExportBackup}
        onImportRestore={handleImportRestore}
        storageMode={storageMode}
      />
    </div>
  );
}
