"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  ExternalLink,
  Trash2,
  FolderKanban,
  CheckSquare,
  MessageSquare,
  Users,
  FileSpreadsheet,
  ShieldCheck,
  Lock,
  LogOut,
  Download,
  Upload,
  CalendarClock,
  Sparkles,
  Printer,
  RefreshCw,
  Database,
  Building2,
  CheckCircle2,
  AlertCircle,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  UserCheck,
  Wallet,
  AtSign,
  FileDown,
  PieChart as PieChartIcon,
  Award,
} from "lucide-react";
import {
  AttendanceRecord,
  ChatMessage,
  DeadlineItem,
  Division,
  EmployeeBiodata,
  PayslipData,
  PortalLink,
  PortalState,
  PortalTask,
  UserRole,
} from "@/types/portal";
import { DEFAULT_PORTAL_STATE, sanitizePortalState } from "@/lib/defaultData";

type TabKey = "direktori" | "tugas" | "chat" | "hris" | "slipgaji" | "admin";

const STORAGE_AUTH_KEY = "sibaa_portal_auth_v13_full";
const STORAGE_USER_KEY = "sibaa_portal_user_v13_full";
const ITEMS_PER_PAGE = 15;
const AUTO_LOGOUT_SECONDS = 15 * 60; // 15 menit auto-logout

const PIE_COLORS = [
  "#1D4ED8",
  "#DC2626",
  "#059669",
  "#7C3AED",
  "#D97706",
  "#0891B2",
  "#4F46E5",
];

function formatRupiah(num: number): string {
  const safe = Number.isFinite(num) ? num : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(safe);
}

function getGoogleDrivePreviewUrl(rawUrl: string): string | null {
  try {
    const url = rawUrl.trim();
    // Google Docs / Sheets / Slides
    const docMatch = url.match(
      /docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/
    );
    if (docMatch) {
      return `https://docs.google.com/${docMatch[1]}/d/${docMatch[2]}/preview`;
    }
    // Google Drive File
    const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch) {
      return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
    }
    const idParamMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
    if (idParamMatch) {
      return `https://drive.google.com/file/d/${idParamMatch[1]}/preview`;
    }
    return null;
  } catch {
    return null;
  }
}

export default function DashboardClient() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [loginNameInput, setLoginNameInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Auto-logout 15 menit countdown
  const [idleSecondsLeft, setIdleSecondsLeft] = useState(AUTO_LOGOUT_SECONDS);

  const [state, setState] = useState<PortalState>(DEFAULT_PORTAL_STATE);
  const [storageMode, setStorageMode] = useState<"upstash-redis" | "memory-fallback">(
    "upstash-redis"
  );
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>("direktori");
  const [activeUserName, setActiveUserName] = useState("Isnandar");

  // Tab 1: Direktori & Pie Chart & Drive Preview & Pagination (15/page)
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivision, setSelectedDivision] = useState<string>("ALL");
  const [onlyNewFilter, setOnlyNewFilter] = useState(false);
  const [linkPage, setLinkPage] = useState(1);
  const [previewLink, setPreviewLink] = useState<PortalLink | null>(null);

  const [showAddLink, setShowAddLink] = useState(false);
  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [newLinkDiv, setNewLinkDiv] = useState("div-ops");
  const [newLinkCat, setNewLinkCat] = useState<PortalLink["category"]>("Spreadsheet");
  const [newLinkDesc, setNewLinkDesc] = useState("");

  // Tab 2: Task Progress (15/page) & Timeline Deadline
  const [taskPage, setTaskPage] = useState(1);
  const [taskPeriodFilter, setTaskPeriodFilter] = useState<"ALL" | "Bulanan" | "Tahunan">("ALL");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDiv, setTaskDiv] = useState("div-ops");
  const [taskPeriod, setTaskPeriod] = useState<"Bulanan" | "Tahunan">("Bulanan");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskDue, setTaskDue] = useState("2026-12-30");

  const [dlTitle, setDlTitle] = useState("");
  const [dlDate, setDlDate] = useState("2026-12-30");
  const [dlDiv, setDlDiv] = useState("Manajemen & Operasional");
  const [dlPriority, setDlPriority] = useState<DeadlineItem["priority"]>("Tinggi");
  const [dlNote, setDlNote] = useState("");

  // Tab 3: Room Chat Otomatis & @mention
  const [chatText, setChatText] = useState("");
  const [mentionFilter, setMentionFilter] = useState(false);

  // Tab 4: HRIS Biodata Karyawan & Absensi Harian
  const [hrisSubTab, setHrisSubTab] = useState<"absensi" | "biodata">("absensi");
  const [attStatus, setAttStatus] = useState<AttendanceRecord["status"]>("Hadir");
  const [attDiv, setAttDiv] = useState("Manajemen & Operasional");
  const [attNote, setAttNote] = useState("");

  const [empCode, setEmpCode] = useState("");
  const [empFullName, setEmpFullName] = useState("");
  const [empPosition, setEmpPosition] = useState("");
  const [empDivision, setEmpDivision] = useState("Akademik & Kurikulum");
  const [empPhone, setEmpPhone] = useState("");
  const [empEmail, setEmpEmail] = useState("");
  const [empJoinDate, setEmpJoinDate] = useState("2026-01-01");
  const [empStatus, setEmpStatus] = useState<EmployeeBiodata["employmentStatus"]>("Tetap");
  const [empBank, setEmpBank] = useState("");
  const [empAddress, setEmpAddress] = useState("");
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);

  // Tab 5: Slip Gaji Personal & Administratif
  const [payEmpId, setPayEmpId] = useState("");
  const [payName, setPayName] = useState("");
  const [payPos, setPayPos] = useState("Sensei Bahasa Jepang");
  const [payDiv, setPayDiv] = useState("Akademik & Kurikulum");
  const [payPeriod, setPayPeriod] = useState("Desember 2026");
  const [payBase, setPayBase] = useState("3500000");
  const [payAllow, setPayAllow] = useState("500000");
  const [payBonus, setPayBonus] = useState("0");
  const [payDeduct, setPayDeduct] = useState("0");
  const [payStatus, setPayStatus] = useState<PayslipData["status"]>("Disetujui");
  const [payNote, setPayNote] = useState("");
  const [selectedPayslip, setSelectedPayslip] = useState<PayslipData | null>(null);

  // Tab 6: Admin Division & Backup
  const [divName, setDivName] = useState("");
  const [divColor, setDivColor] = useState("#1D4ED8");
  const [divDesc, setDivDesc] = useState("");

  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const canManageAll = role === "admin" || role === "advisor";

  const showToast = useCallback((type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const handleLogout = useCallback((reason?: string) => {
    setRole(null);
    setSelectedPayslip(null);
    setPreviewLink(null);
    try {
      localStorage.removeItem(STORAGE_AUTH_KEY);
    } catch {
      // ignore
    }
    if (reason) {
      setAuthError(reason);
    }
  }, []);

  // Hydrate auth & active user
  useEffect(() => {
    try {
      const savedRole = localStorage.getItem(STORAGE_AUTH_KEY) as UserRole | null;
      if (savedRole === "admin" || savedRole === "advisor" || savedRole === "staff") {
        setRole(savedRole);
      }
      const savedUser = localStorage.getItem(STORAGE_USER_KEY);
      if (savedUser) {
        setActiveUserName(savedUser);
        setLoginNameInput(savedUser);
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  // Auto-Logout 15 Menit saat idle
  useEffect(() => {
    if (!role) return;

    setIdleSecondsLeft(AUTO_LOGOUT_SECONDS);

    const resetIdle = () => {
      setIdleSecondsLeft(AUTO_LOGOUT_SECONDS);
    };

    const events = ["mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));

    const timer = setInterval(() => {
      setIdleSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleLogout("Sesi otomatis berakhir karena tidak ada aktivitas selama 15 menit.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetIdle));
    };
  }, [role, handleLogout]);

  const fetchPortalData = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch("/api/portal", { cache: "no-store" });
      const json = await res.json();
      if (json?.state) {
        const clean = sanitizePortalState(json.state);
        setState(clean);
        if (clean.divisions.length > 0) {
          setNewLinkDiv(clean.divisions[0].id);
          setTaskDiv(clean.divisions[0].id);
        }
      }
      if (json?.storageMode) {
        setStorageMode(json.storageMode);
      }
    } catch (err) {
      console.error("Failed to fetch portal state:", err);
      setState(sanitizePortalState(DEFAULT_PORTAL_STATE));
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (role) {
      fetchPortalData();
    }
  }, [role, fetchPortalData]);

  const persistState = async (nextState: PortalState, successMsg?: string) => {
    const clean = sanitizePortalState(nextState);
    setState(clean);
    setSaving(true);
    try {
      const res = await fetch("/api/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: clean }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        showToast("err", json?.error || "Gagal menyimpan ke server.");
        return;
      }
      if (json?.state) {
        setState(sanitizePortalState(json.state));
      }
      if (json?.storageMode) {
        setStorageMode(json.storageMode);
      }
      if (successMsg) {
        showToast("ok", successMsg);
      }
    } catch {
      showToast("err", "Koneksi bermasalah saat menyimpan data.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      const json = await res.json();
      if (
        json?.ok &&
        (json.role === "admin" || json.role === "advisor" || json.role === "staff")
      ) {
        const chosenName =
          loginNameInput.trim() ||
          (json.role === "admin"
            ? "Isnandar"
            : json.role === "advisor"
            ? "Bu Avi"
            : "Tim Sibaa");
        setRole(json.role);
        setActiveUserName(chosenName);
        try {
          localStorage.setItem(STORAGE_AUTH_KEY, json.role);
          localStorage.setItem(STORAGE_USER_KEY, chosenName);
        } catch {
          // ignore
        }
        setPinInput("");
      } else {
        setAuthError(json?.error || "PIN tidak valid.");
      }
    } catch {
      setAuthError("Gagal terhubung ke server autentikasi.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Safe defensive arrays
  const divisions = Array.isArray(state?.divisions) ? state.divisions : [];
  const links = Array.isArray(state?.links) ? state.links : [];
  const tasks = Array.isArray(state?.tasks) ? state.tasks : [];
  const deadlines = Array.isArray(state?.deadlines) ? state.deadlines : [];
  const messages = Array.isArray(state?.messages) ? state.messages : [];
  const employees = Array.isArray(state?.employees) ? state.employees : [];
  const attendance = Array.isArray(state?.attendance) ? state.attendance : [];
  const payslips = Array.isArray(state?.payslips) ? state.payslips : [];

  // Filtered & Paginated Links (15 per page)
  const filteredLinks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return links.filter((item) => {
      if (!item) return false;
      if (selectedDivision !== "ALL" && item.divisionId !== selectedDivision) return false;
      if (onlyNewFilter && !item.isNew) return false;
      if (!q) return true;
      return (
        (item.title || "").toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q) ||
        (item.updatedBy || "").toLowerCase().includes(q)
      );
    });
  }, [links, searchQuery, selectedDivision, onlyNewFilter]);

  useEffect(() => {
    setLinkPage(1);
  }, [searchQuery, selectedDivision, onlyNewFilter]);

  const totalLinkPages = Math.max(1, Math.ceil(filteredLinks.length / ITEMS_PER_PAGE));
  const paginatedLinks = useMemo(() => {
    const start = (linkPage - 1) * ITEMS_PER_PAGE;
    return filteredLinks.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredLinks, linkPage]);

  // SVG Pie Chart Data
  const pieChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    links.forEach((l) => {
      const cat = l?.category || "Lainnya";
      counts[cat] = (counts[cat] || 0) + 1;
    });
    const entries = Object.entries(counts);
    const total = links.length || 1;
    let cumulative = 0;
    return entries.map(([label, count], idx) => {
      const pct = (count / total) * 100;
      const startPct = cumulative;
      cumulative += pct;
      return {
        label,
        count,
        pct: Math.round(pct),
        startPct,
        endPct: cumulative,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      };
    });
  }, [links]);

  // Filtered & Paginated Tasks (15 per page)
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!t) return false;
      if (taskPeriodFilter !== "ALL" && t.period !== taskPeriodFilter) return false;
      return true;
    });
  }, [tasks, taskPeriodFilter]);

  const totalTaskPages = Math.max(1, Math.ceil(filteredTasks.length / ITEMS_PER_PAGE));
  const paginatedTasks = useMemo(() => {
    const start = (taskPage - 1) * ITEMS_PER_PAGE;
    return filteredTasks.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredTasks, taskPage]);

  // Sorted Deadlines Timeline
  const sortedDeadlines = useMemo(() => {
    return [...deadlines].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  }, [deadlines]);

  // Filtered Chat Messages
  const displayedMessages = useMemo(() => {
    if (!mentionFilter) return messages;
    const tag = `@${activeUserName.toLowerCase()}`;
    return messages.filter(
      (m) =>
        (m.message || "").toLowerCase().includes(tag) ||
        (m.mentions || []).some((x) => x.toLowerCase().includes(activeUserName.toLowerCase()))
    );
  }, [messages, mentionFilter, activeUserName]);

  // Personal vs Admin Payslips
  const visiblePayslips = useMemo(() => {
    if (canManageAll) return payslips;
    const me = activeUserName.toLowerCase().trim();
    return payslips.filter((p) => (p.employeeName || "").toLowerCase().includes(me));
  }, [payslips, canManageAll, activeUserName]);

  // Helper to push system notification to Room Chat
  const buildSystemChat = (text: string): ChatMessage => ({
    id: "msg-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    sender: activeUserName,
    role:
      role === "admin"
        ? "Admin"
        : role === "advisor"
        ? "Advisor"
        : "Staff",
    message: text,
    isSystem: true,
    timestamp: new Date().toLocaleString("id-ID", {
      dateStyle: "short",
      timeStyle: "short",
    }),
  });

  // === HANDLERS ===
  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkTitle.trim() || !newLinkUrl.trim()) return;
    let formattedUrl = newLinkUrl.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = "https://" + formattedUrl;
    }

    const created: PortalLink = {
      id: "lnk-" + Date.now(),
      title: newLinkTitle.trim(),
      url: formattedUrl,
      divisionId: newLinkDiv || divisions[0]?.id || "div-ops",
      category: newLinkCat,
      description: newLinkDesc.trim(),
      isNew: true,
      updatedAt: new Date().toISOString().slice(0, 10),
      updatedBy: activeUserName,
    };

    await persistState(
      {
        ...state,
        links: [created, ...links],
        messages: [
          buildSystemChat(`Menambahkan dokumen baru: "${created.title}" (${created.category})`),
          ...messages,
        ].slice(0, 80),
      },
      "Dokumen berhasil ditambahkan ke direktori!"
    );

    setNewLinkTitle("");
    setNewLinkUrl("");
    setNewLinkDesc("");
    setShowAddLink(false);
  };

  const handleDeleteLink = async (id: string) => {
    await persistState(
      {
        ...state,
        links: links.filter((l) => l.id !== id),
      },
      "Dokumen dihapus dari direktori."
    );
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const assigneeName = taskAssignee.trim() || activeUserName;
    const newTask: PortalTask = {
      id: "tsk-" + Date.now(),
      title: taskTitle.trim(),
      divisionId: taskDiv || divisions[0]?.id || "div-ops",
      period: taskPeriod,
      assignee: assigneeName,
      assignedBy: activeUserName,
      dueDate: taskDue,
      progress: 0,
      status: "Belum Mulai",
    };
    await persistState(
      {
        ...state,
        tasks: [newTask, ...tasks],
        messages: [
          buildSystemChat(
            `Menugaskan "${newTask.title}" (${newTask.period}) kepada @${assigneeName}`
          ),
          ...messages,
        ].slice(0, 80),
      },
      "Target kerja berhasil ditambahkan."
    );
    setTaskTitle("");
    setTaskAssignee("");
  };

  const handleUpdateTaskProgress = async (id: string, progress: number) => {
    const safeProgress = Math.max(0, Math.min(100, progress));
    const nextTasks = tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            progress: safeProgress,
            status:
              safeProgress === 100
                ? ("Selesai" as const)
                : safeProgress > 0
                ? ("Berjalan" as const)
                : ("Belum Mulai" as const),
          }
        : t
    );
    await persistState({ ...state, tasks: nextTasks });
  };

  const handleDeleteTask = async (id: string) => {
    await persistState(
      { ...state, tasks: tasks.filter((t) => t.id !== id) },
      "Target tugas dihapus."
    );
  };

  const handleAddDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlTitle.trim()) return;
    const item: DeadlineItem = {
      id: "dl-" + Date.now(),
      title: dlTitle.trim(),
      date: dlDate,
      division: dlDiv,
      priority: dlPriority,
      note: dlNote.trim(),
    };
    await persistState(
      {
        ...state,
        deadlines: [item, ...deadlines],
        messages: [
          buildSystemChat(`Menambahkan deadline baru: "${item.title}" (${item.date})`),
          ...messages,
        ].slice(0, 80),
      },
      "Jadwal timeline berhasil ditambahkan."
    );
    setDlTitle("");
    setDlNote("");
  };

  const handleDeleteDeadline = async (id: string) => {
    await persistState(
      { ...state, deadlines: deadlines.filter((d) => d.id !== id) },
      "Agenda timeline dihapus."
    );
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;

    const foundMentions = Array.from(chatText.matchAll(/@([a-zA-Z0-9_.-]+)/g)).map(
      (m) => m[1]
    );

    const msg: ChatMessage = {
      id: "msg-" + Date.now(),
      sender: activeUserName,
      role:
        role === "admin"
          ? "Admin"
          : role === "advisor"
          ? "Advisor"
          : "Staff Sibaa",
      message: chatText.trim(),
      mentions: foundMentions,
      isSystem: false,
      timestamp: new Date().toLocaleString("id-ID", {
        dateStyle: "short",
        timeStyle: "short",
      }),
    };

    await persistState(
      { ...state, messages: [msg, ...messages].slice(0, 80) },
      "Pesan terkirim ke Room Chat."
    );
    setChatText("");
  };

  const insertMention = (name: string) => {
    const cleanTag = `@${name.split(" ")[0]} `;
    setChatText((prev) => (prev ? `${prev} ${cleanTag}` : cleanTag));
  };

  // HRIS: Attendance
  const handleAddAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    const nowTime = new Date().toTimeString().slice(0, 5);
    const today = new Date().toISOString().slice(0, 10);
    const rec: AttendanceRecord = {
      id: "att-" + Date.now(),
      employeeName: activeUserName,
      division: attDiv,
      date: today,
      clockIn: nowTime,
      clockOut: "-",
      status: attStatus,
      note: attNote.trim() || "Kantor Pusat Yogyakarta",
    };
    await persistState(
      { ...state, attendance: [rec, ...attendance] },
      `Absensi masuk ${activeUserName} (${nowTime}) tercatat!`
    );
    setAttNote("");
  };

  const handleClockOut = async (id: string) => {
    const nowTime = new Date().toTimeString().slice(0, 5);
    const nextAtt = attendance.map((a) =>
      a.id === id ? { ...a, clockOut: nowTime } : a
    );
    await persistState({ ...state, attendance: nextAtt }, `Jam pulang (${nowTime}) tercatat.`);
  };

  const handleExportAttendanceCSV = () => {
    const header = "Tanggal,Nama,Divisi,Jam Masuk,Jam Pulang,Status,Catatan\n";
    const rows = attendance
      .map(
        (a) =>
          `"${a.date}","${a.employeeName}","${a.division}","${a.clockIn}","${a.clockOut}","${a.status}","${(a.note || "").replace(/"/g, "'")}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `absensi-sibaa-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("ok", "Rekap absensi CSV berhasil diunduh.");
  };

  // HRIS: Biodata Karyawan
  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empFullName.trim()) return;

    if (editingEmpId) {
      const nextEmployees = employees.map((emp) =>
        emp.id === editingEmpId
          ? {
              ...emp,
              employeeCode: empCode.trim() || emp.employeeCode,
              fullName: empFullName.trim(),
              position: empPosition.trim() || emp.position,
              division: empDivision,
              phone: empPhone.trim(),
              email: empEmail.trim(),
              joinDate: empJoinDate,
              employmentStatus: empStatus,
              bankAccount: empBank.trim(),
              address: empAddress.trim(),
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : emp
      );
      await persistState(
        { ...state, employees: nextEmployees },
        "Biodata karyawan berhasil diperbarui."
      );
      setEditingEmpId(null);
    } else {
      const created: EmployeeBiodata = {
        id: "emp-" + Date.now(),
        employeeCode: empCode.trim() || `SBA-00${employees.length + 1}`,
        fullName: empFullName.trim(),
        position: empPosition.trim() || "Staff / Sensei",
        division: empDivision,
        phone: empPhone.trim(),
        email: empEmail.trim(),
        joinDate: empJoinDate,
        employmentStatus: empStatus,
        bankAccount: empBank.trim(),
        address: empAddress.trim() || "Yogyakarta",
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      await persistState(
        { ...state, employees: [created, ...employees] },
        "Biodata karyawan baru berhasil disimpan."
      );
    }

    setEmpCode("");
    setEmpFullName("");
    setEmpPosition("");
    setEmpPhone("");
    setEmpEmail("");
    setEmpBank("");
    setEmpAddress("");
  };

  const startEditEmployee = (emp: EmployeeBiodata) => {
    setEditingEmpId(emp.id);
    setEmpCode(emp.employeeCode);
    setEmpFullName(emp.fullName);
    setEmpPosition(emp.position);
    setEmpDivision(emp.division);
    setEmpPhone(emp.phone);
    setEmpEmail(emp.email);
    setEmpJoinDate(emp.joinDate);
    setEmpStatus(emp.employmentStatus);
    setEmpBank(emp.bankAccount);
    setEmpAddress(emp.address);
  };

  // Slip Gaji
  const handleSelectEmployeeForPayslip = (empId: string) => {
    setPayEmpId(empId);
    const found = employees.find((e) => e.id === empId);
    if (found) {
      setPayName(found.fullName);
      setPayPos(found.position);
      setPayDiv(found.division);
    }
  };

  const handleCreatePayslip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payName.trim()) return;
    const slip: PayslipData = {
      id: "pay-" + Date.now(),
      employeeId: payEmpId || undefined,
      employeeName: payName.trim(),
      position: payPos.trim() || "Staff",
      division: payDiv,
      period: payPeriod.trim() || "Desember 2026",
      baseSalary: Number(payBase) || 0,
      allowance: Number(payAllow) || 0,
      bonus: Number(payBonus) || 0,
      deduction: Number(payDeduct) || 0,
      status: payStatus,
      approvedBy: payStatus === "Disetujui" ? activeUserName : undefined,
      note: payNote.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    await persistState(
      {
        ...state,
        payslips: [slip, ...payslips],
        messages: [
          buildSystemChat(
            `Menerbitkan slip gaji periode ${slip.period} untuk @${slip.employeeName.split(" ")[0]}`
          ),
          ...messages,
        ].slice(0, 80),
      },
      "Slip gaji berhasil dibuat."
    );
    setSelectedPayslip(slip);
    setPayName("");
    setPayNote("");
  };

  const handleApprovePayslip = async (id: string) => {
    const nextPayslips = payslips.map((p) =>
      p.id === id
        ? { ...p, status: "Disetujui" as const, approvedBy: activeUserName }
        : p
    );
    await persistState(
      { ...state, payslips: nextPayslips },
      "Slip gaji telah disetujui."
    );
  };

  const handleExportPayslipsCSV = () => {
    const header =
      "Periode,Nama,Jabatan,Divisi,Gaji Pokok,Tunjangan,Bonus,Potongan,Total Bersih,Status\n";
    const rows = visiblePayslips
      .map((p) => {
        const net = p.baseSalary + p.allowance + p.bonus - p.deduction;
        return `"${p.period}","${p.employeeName}","${p.position}","${p.division}",${p.baseSalary},${p.allowance},${p.bonus},${p.deduction},${net},"${p.status}"`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-payroll-sibaa-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("ok", "Rekap payroll CSV berhasil diunduh.");
  };

  // Admin: Divisions & JSON Backup
  const handleAddDivision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!divName.trim()) return;
    const newDiv: Division = {
      id: "div-" + Date.now(),
      name: divName.trim(),
      color: divColor,
      description: divDesc.trim(),
    };
    await persistState(
      { ...state, divisions: [...divisions, newDiv] },
      "Divisi baru berhasil ditambahkan."
    );
    setDivName("");
    setDivDesc("");
  };

  const handleDeleteDivision = async (id: string) => {
    if (divisions.length <= 1) {
      showToast("err", "Minimal harus ada 1 divisi aktif.");
      return;
    }
    await persistState(
      { ...state, divisions: divisions.filter((d) => d.id !== id) },
      "Divisi dihapus."
    );
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sibaa-portal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("ok", "File backup JSON lengkap berhasil diunduh.");
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || "{}"));
        const restored = sanitizePortalState(parsed);
        await persistState(restored, "Seluruh database berhasil di-restore dari JSON!");
      } catch {
        showToast("err", "Format file JSON backup tidak valid.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-500 animate-pulse">
          Memuat Sibaa WorkPortal...
        </div>
      </div>
    );
  }

  // === LOGIN SCREEN (3-LEVEL PIN: STAFF / ADVISOR / ADMIN) ===
  if (!role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0F2547] via-[#173668] to-[#1D4ED8] p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
          <div className="bg-[#0F2547] px-6 py-7 text-white text-center">
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
              <Building2 className="w-7 h-7 text-red-400" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">SIBAA WORKPORTAL</h1>
            <p className="text-xs text-blue-200 mt-1">
              Lembaga Pelatihan Bahasa Jepang & Persiapan Karier — Yogyakarta
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Nama Pengguna (Identitas Chat, Absensi & Slip Gaji)
              </label>
              <input
                type="text"
                value={loginNameInput}
                onChange={(e) => setLoginNameInput(e.target.value)}
                placeholder="Contoh: Isnandar / Tiara / Byan / Bu Avi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 outline-none text-sm text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                PIN Akses (Staff / Advisor / Admin)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Masukkan PIN..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-slate-900 tracking-widest"
                  required
                />
              </div>
            </div>

            {authError && (
              <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm transition shadow-sm disabled:opacity-60"
            >
              {authLoading ? "Memverifikasi..." : "Masuk ke Portal"}
            </button>

            <p className="text-[11px] text-center text-slate-400">
              Keamanan otomatis: Auto-logout aktif setelah 15 menit tanpa aktivitas.
            </p>
          </form>
        </div>
      </div>
    );
  }

  const idleMin = Math.floor(idleSecondsLeft / 60);
  const idleSec = String(idleSecondsLeft % 60).padStart(2, "0");

  // === MAIN PORTAL DASHBOARD ===
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 no-print">
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white ${
              toast.type === "ok" ? "bg-emerald-600" : "bg-red-600"
            }`}
          >
            {toast.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Modal Pratinjau File Google Drive */}
      {previewLink && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F2547] text-white flex items-center justify-between gap-3">
              <div className="truncate">
                <h3 className="font-bold text-sm truncate">{previewLink.title}</h3>
                <p className="text-[11px] text-blue-200 truncate">
                  Pratinjau Dokumen • {previewLink.category}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold"
                >
                  Buka Tab Baru
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => setPreviewLink(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 relative">
              {getGoogleDrivePreviewUrl(previewLink.url) ? (
                <iframe
                  src={getGoogleDrivePreviewUrl(previewLink.url) || ""}
                  className="w-full h-full border-0"
                  title={previewLink.title}
                  allow="autoplay"
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <FolderKanban className="w-12 h-12 text-blue-600" />
                  <p className="text-sm font-bold text-slate-800">
                    Link ini berupa Folder Drive atau URL Eksternal
                  </p>
                  <p className="text-xs text-slate-500 max-w-md">
                    Pratinjau langsung mendukung file Google Docs, Google Sheets, Google Slides, dan file PDF/gambar Google Drive.
                  </p>
                  <a
                    href={previewLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold"
                  >
                    Buka Langsung di Google Drive
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top Navigation */}
      <header className="bg-[#0F2547] text-white sticky top-0 z-30 shadow-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center font-extrabold text-lg shadow-inner">
              S
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-bold text-base sm:text-lg tracking-tight">
                  Sibaa WorkPortal
                </h1>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    role === "admin"
                      ? "bg-amber-400 text-slate-950"
                      : role === "advisor"
                      ? "bg-emerald-400 text-slate-950"
                      : "bg-blue-500/30 text-blue-100 border border-blue-400/30"
                  }`}
                >
                  {role === "admin"
                    ? "Admin"
                    : role === "advisor"
                    ? "Advisor"
                    : "Staff"}{" "}
                  • {activeUserName}
                </span>
              </div>
              <p className="text-[11px] text-blue-200 flex items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Database className="w-3 h-3" />
                  {storageMode === "upstash-redis"
                    ? "Upstash Cloud Redis"
                    : "Mode Lokal"}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-blue-100">
                  <Clock className="w-3 h-3" />
                  Auto-logout: {idleMin}:{idleSec}
                </span>
                {saving && <span className="text-amber-300">• Menyimpan...</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchPortalData}
              title="Segarkan Data"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={() => handleLogout()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600/90 hover:bg-red-600 text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-[#16325C] border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex overflow-x-auto gap-1 py-1.5">
            {[
              { key: "direktori", label: "Direktori & Pie Chart", icon: FolderKanban },
              { key: "tugas", label: "Task Progress & Timeline", icon: CheckSquare },
              { key: "chat", label: "Room Chat (@mention)", icon: MessageSquare },
              { key: "hris", label: "HRIS Biodata & Absensi", icon: UserCheck },
              { key: "slipgaji", label: "Slip Gaji & Payroll", icon: Wallet },
              ...(role === "admin"
                ? [{ key: "admin", label: "Admin Divisi & Backup", icon: ShieldCheck }]
                : []),
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as TabKey)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? "bg-white text-[#0F2547] shadow-sm"
                      : "text-blue-100 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 space-y-6">
        {/* ================================================================= */}
        {/* TAB 1: DIREKTORI DOKUMEN + PIE CHART + DRIVE PREVIEW + PAGINASI   */}
        {/* ================================================================= */}
        {activeTab === "direktori" && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <aside className="space-y-4">
              {/* Filter Divisi */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Direktori Per Divisi
                </h2>
                <div className="space-y-1">
                  <button
                    onClick={() => setSelectedDivision("ALL")}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex justify-between items-center transition ${
                      selectedDivision === "ALL"
                        ? "bg-blue-700 text-white"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span>Semua Divisi</span>
                    <span className="text-[11px] opacity-80">{links.length}</span>
                  </button>
                  {divisions.map((div) => {
                    const count = links.filter((l) => l.divisionId === div.id).length;
                    const isSel = selectedDivision === div.id;
                    return (
                      <button
                        key={div.id}
                        onClick={() => setSelectedDivision(div.id)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex justify-between items-center transition ${
                          isSel
                            ? "bg-blue-700 text-white font-semibold"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: isSel ? "#fff" : div.color }}
                          />
                          <span className="truncate">{div.name}</span>
                        </span>
                        <span className="text-[11px] opacity-80 ml-2">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grafik Pie Chart SVG Distribusi Dokumen */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <PieChartIcon className="w-3.5 h-3.5 text-blue-700" />
                  Pie Chart Distribusi Dokumen
                </h2>
                {pieChartData.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada dokumen.</p>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <svg viewBox="0 0 36 36" className="w-32 h-32 -rotate-90">
                      {pieChartData.map((slice) => {
                        const dash = `${slice.pct} ${100 - slice.pct}`;
                        const offset = -slice.startPct;
                        return (
                          <circle
                            key={slice.label}
                            r="15.9155"
                            cx="18"
                            cy="18"
                            fill="transparent"
                            stroke={slice.color}
                            strokeWidth="6"
                            strokeDasharray={dash}
                            strokeDashoffset={offset}
                          />
                        );
                      })}
                    </svg>
                    <div className="w-full space-y-1.5">
                      {pieChartData.map((slice) => (
                        <div
                          key={slice.label}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="flex items-center gap-1.5 text-slate-700">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: slice.color }}
                            />
                            {slice.label}
                          </span>
                          <span className="font-semibold text-slate-600">
                            {slice.count} ({slice.pct}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </aside>

            <section className="lg:col-span-3 space-y-4">
              {/* Search & Action Bar */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari cepat dokumen, spreadsheet, modul JLPT, atau PIC..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:border-blue-600 outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOnlyNewFilter(!onlyNewFilter)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                      onlyNewFilter
                        ? "bg-red-50 border-red-300 text-red-700"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    File Baru Ditambahkan
                  </button>

                  <button
                    onClick={() => setShowAddLink(!showAddLink)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Dokumen
                  </button>
                </div>
              </div>

              {/* Form Tambah Dokumen */}
              {showAddLink && (
                <form
                  onSubmit={handleAddLink}
                  className="bg-white rounded-2xl border border-blue-200 p-5 shadow-md space-y-4"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    Tambah Link Google Drive / Dokumen Baru
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={newLinkTitle}
                      onChange={(e) => setNewLinkTitle(e.target.value)}
                      placeholder="Judul Dokumen"
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                      placeholder="URL Google Drive / Sheets / Docs"
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <select
                      value={newLinkDiv}
                      onChange={(e) => setNewLinkDiv(e.target.value)}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {divisions.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newLinkCat}
                      onChange={(e) =>
                        setNewLinkCat(e.target.value as PortalLink["category"])
                      }
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="Spreadsheet">Spreadsheet</option>
                      <option value="Dokumen">Dokumen</option>
                      <option value="Folder Drive">Folder Drive</option>
                      <option value="Presentasi">Presentasi</option>
                      <option value="Form">Form</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={newLinkDesc}
                    onChange={(e) => setNewLinkDesc(e.target.value)}
                    placeholder="Keterangan singkat isi file (opsional)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddLink(false)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800"
                    >
                      Simpan ke Direktori
                    </button>
                  </div>
                </form>
              )}

              {/* Grid Cards + Pratinjau Drive */}
              {paginatedLinks.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
                  <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    Tidak ada dokumen ditemukan
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {paginatedLinks.map((link) => {
                    const div = divisions.find((d) => d.id === link.divisionId);
                    return (
                      <div
                        key={link.id}
                        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full text-white"
                              style={{ backgroundColor: div?.color || "#1D4ED8" }}
                            >
                              {div?.name || "Umum"}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {link.isNew && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                                  BARU
                                </span>
                              )}
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                {link.category}
                              </span>
                            </div>
                          </div>

                          <h3 className="font-bold text-slate-900 text-sm leading-snug">
                            {link.title}
                          </h3>
                          {link.description && (
                            <p className="text-xs text-slate-600 line-clamp-2">
                              {link.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-400">
                            {link.updatedAt} {link.updatedBy ? `• ${link.updatedBy}` : ""}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setPreviewLink(link)}
                              title="Pratinjau Google Drive"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Pratinjau
                            </button>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-700 text-blue-700 hover:text-white text-xs font-semibold transition"
                            >
                              Buka
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            {canManageAll && (
                              <button
                                onClick={() => handleDeleteLink(link.id)}
                                title="Hapus Link"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Paginasi 15 item per halaman */}
              {filteredLinks.length > ITEMS_PER_PAGE && (
                <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Menampilkan {(linkPage - 1) * ITEMS_PER_PAGE + 1}–
                    {Math.min(linkPage * ITEMS_PER_PAGE, filteredLinks.length)} dari{" "}
                    <strong>{filteredLinks.length}</strong> dokumen (15/halaman)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      disabled={linkPage <= 1}
                      onClick={() => setLinkPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-2 font-semibold">
                      Hal {linkPage} / {totalLinkPages}
                    </span>
                    <button
                      disabled={linkPage >= totalLinkPages}
                      onClick={() => setLinkPage((p) => Math.min(totalLinkPages, p + 1))}
                      className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: TASK PROGRESS BULANAN/TAHUNAN (15/PAGE) & TIMELINE DEADLINE*/}
        {/* ================================================================= */}
        {activeTab === "tugas" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {/* Form Penugasan (Advisor & Admin lintas divisi, Staff juga bisa input target) */}
              <form
                onSubmit={handleAddTask}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900">
                    {canManageAll
                      ? "Assign Target Kerja Lintas Divisi (Admin & Advisor)"
                      : "Tambah Target Kerja Bulanan / Tahunan"}
                  </h2>
                  <div className="flex gap-1">
                    {(["ALL", "Bulanan", "Tahunan"] as const).map((p) => (
                      <button
                        type="button"
                        key={p}
                        onClick={() => {
                          setTaskPeriodFilter(p);
                          setTaskPage(1);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          taskPeriodFilter === p
                            ? "bg-blue-700 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {p === "ALL" ? "Semua" : p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Nama program / target kerja..."
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    placeholder="PIC / Ditugaskan ke (misal: Tiara / Byan)"
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <select
                    value={taskDiv}
                    onChange={(e) => setTaskDiv(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {divisions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <select
                      value={taskPeriod}
                      onChange={(e) =>
                        setTaskPeriod(e.target.value as "Bulanan" | "Tahunan")
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="Bulanan">Bulanan</option>
                      <option value="Tahunan">Tahunan</option>
                    </select>
                    <input
                      type="date"
                      value={taskDue}
                      onChange={(e) => setTaskDue(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                >
                  + Simpan & Assign Target
                </button>
              </form>

              <div className="space-y-3">
                {paginatedTasks.map((t) => {
                  const div = divisions.find((d) => d.id === t.divisionId);
                  return (
                    <div
                      key={t.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                              {t.period}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {div?.name || "Umum"} • PIC: <strong>{t.assignee}</strong>
                              {t.assignedBy ? ` (oleh ${t.assignedBy})` : ""}
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-slate-900">{t.title}</h3>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-blue-700">
                            {t.progress}%
                          </span>
                          {canManageAll && (
                            <button
                              onClick={() => handleDeleteTask(t.id)}
                              className="p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={t.progress}
                        onChange={(e) =>
                          handleUpdateTaskProgress(t.id, Number(e.target.value))
                        }
                        className="w-full accent-blue-700 cursor-pointer"
                      />

                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Status: {t.status}</span>
                        <span>Deadline: {t.dueDate}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredTasks.length > ITEMS_PER_PAGE && (
                <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Halaman {taskPage} dari {totalTaskPages} ({filteredTasks.length} tugas)
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      disabled={taskPage <= 1}
                      onClick={() => setTaskPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      disabled={taskPage >= totalTaskPages}
                      onClick={() => setTaskPage((p) => Math.min(totalTaskPages, p + 1))}
                      className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Visual Timeline Deadline */}
            <div className="space-y-4">
              {canManageAll && (
                <form
                  onSubmit={handleAddDeadline}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3"
                >
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-red-600" />
                    Kelola Timeline Deadline (Admin/Advisor)
                  </h2>
                  <input
                    type="text"
                    required
                    value={dlTitle}
                    onChange={(e) => setDlTitle(e.target.value)}
                    placeholder="Agenda / Deadline penting..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={dlDate}
                      onChange={(e) => setDlDate(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <select
                      value={dlPriority}
                      onChange={(e) =>
                        setDlPriority(e.target.value as DeadlineItem["priority"])
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="Tinggi">Tinggi</option>
                      <option value="Sedang">Sedang</option>
                      <option value="Normal">Normal</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    value={dlDiv}
                    onChange={(e) => setDlDiv(e.target.value)}
                    placeholder="Divisi terkait"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    value={dlNote}
                    onChange={(e) => setDlNote(e.target.value)}
                    placeholder="Catatan singkat (opsional)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                  >
                    + Tambah ke Timeline
                  </button>
                </form>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Timeline Deadline Pekerjaan
                </h3>
                <div className="relative pl-4 border-l-2 border-blue-200 space-y-4">
                  {sortedDeadlines.map((d) => (
                    <div key={d.id} className="relative">
                      <span
                        className={`w-3 h-3 rounded-full absolute -left-[23px] top-1.5 border-2 border-white ${
                          d.priority === "Tinggi"
                            ? "bg-red-600"
                            : d.priority === "Sedang"
                            ? "bg-amber-500"
                            : "bg-blue-600"
                        }`}
                      />
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-[11px] font-bold text-blue-800">
                            {d.date}
                          </span>
                          <div className="flex items-center gap-1">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                d.priority === "Tinggi"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {d.priority}
                            </span>
                            {canManageAll && (
                              <button
                                onClick={() => handleDeleteDeadline(d.id)}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs font-bold text-slate-900">{d.title}</p>
                        <p className="text-[11px] text-slate-500">{d.division}</p>
                        {d.note && (
                          <p className="text-[11px] text-slate-600 italic">{d.note}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: ROOM CHAT OTOMATIS DENGAN @MENTION & LOG NOTIFIKASI        */}
        {/* ================================================================= */}
        {activeTab === "chat" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleSendChat}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Room Chat Internal Tim
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  Pengirim: {activeUserName}
                </span>
              </div>

              <div>
                <p className="text-[11px] text-slate-500 mb-1.5 flex items-center gap-1">
                  <AtSign className="w-3 h-3" /> Klik cepat untuk @mention rekan tim:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {["Isnandar", "Tiara", "Byan", "Bu_Avi", "All"].map((person) => (
                    <button
                      type="button"
                      key={person}
                      onClick={() => insertMention(person)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-100 hover:text-blue-800 text-[11px] font-semibold text-slate-700 transition"
                    >
                      @{person}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={4}
                required
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Ketik pesan koordinasi atau gunakan @nama untuk mention..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
              >
                Kirim ke Room Chat
              </button>
            </form>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Percakapan & Log Pembaruan Sistem
                </h2>
                <button
                  onClick={() => setMentionFilter(!mentionFilter)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    mentionFilter
                      ? "bg-amber-50 border-amber-300 text-amber-800"
                      : "bg-white border-slate-200 text-slate-600"
                  }`}
                >
                  {mentionFilter
                    ? `Menampilkan @${activeUserName}`
                    : `Filter Mention Saya (@${activeUserName})`}
                </button>
              </div>

              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {displayedMessages.map((m) => {
                  const isMentionedMe = (m.message || "")
                    .toLowerCase()
                    .includes(`@${activeUserName.toLowerCase()}`);
                  return (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-2xl border space-y-1 ${
                        isMentionedMe
                          ? "bg-amber-50/70 border-amber-300"
                          : m.isSystem
                          ? "bg-blue-50/50 border-blue-100"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{m.sender}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                            {m.role}
                          </span>
                          {m.isSystem && (
                            <span className="text-[10px] font-semibold text-blue-700">
                              • Aktivitas Portal
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">{m.timestamp}</span>
                      </div>
                      <p className="text-sm text-slate-800 whitespace-pre-wrap">
                        {m.message}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: HRIS (ABSENSI HARIAN & BIODATA KARYAWAN)                   */}
        {/* ================================================================= */}
        {activeTab === "hris" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex gap-2">
                <button
                  onClick={() => setHrisSubTab("absensi")}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    hrisSubTab === "absensi"
                      ? "bg-blue-700 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Absensi Harian Tim
                </button>
                <button
                  onClick={() => setHrisSubTab("biodata")}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    hrisSubTab === "biodata"
                      ? "bg-blue-700 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  Biodata Karyawan & Sensei ({employees.length})
                </button>
              </div>

              {hrisSubTab === "absensi" && (
                <button
                  onClick={handleExportAttendanceCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
                >
                  <FileDown className="w-4 h-4" />
                  Ekspor Absensi (.CSV)
                </button>
              )}
            </div>

            {hrisSubTab === "absensi" ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleAddAttendance}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 h-fit"
                >
                  <h2 className="text-sm font-bold text-slate-900">
                    Check-In Absensi ({activeUserName})
                  </h2>
                  <select
                    value={attDiv}
                    onChange={(e) => setAttDiv(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {divisions.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={attStatus}
                    onChange={(e) =>
                      setAttStatus(e.target.value as AttendanceRecord["status"])
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Hadir">Hadir (Kampus Pusat Yogyakarta)</option>
                    <option value="WFA">WFA / Dinas Luar</option>
                    <option value="Izin">Izin</option>
                    <option value="Sakit">Sakit</option>
                  </select>
                  <input
                    type="text"
                    value={attNote}
                    onChange={(e) => setAttNote(e.target.value)}
                    placeholder="Catatan kegiatan / kelas hari ini"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Clock In Sekarang
                  </button>
                </form>

                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    Log Kehadiran Karyawan
                  </h2>
                  <div className="space-y-2.5 max-h-[480px] overflow-y-auto">
                    {attendance.map((a) => (
                      <div
                        key={a.id}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">
                            {a.employeeName}{" "}
                            <span className="font-normal text-slate-500">
                              • {a.division}
                            </span>
                          </p>
                          <p className="text-slate-600 mt-0.5">
                            {a.date} | Masuk: <strong>{a.clockIn}</strong> | Pulang:{" "}
                            <strong>{a.clockOut}</strong> •{" "}
                            <span className="font-semibold text-emerald-700">
                              {a.status}
                            </span>
                          </p>
                          {a.note && (
                            <p className="text-[11px] text-slate-500 mt-0.5">{a.note}</p>
                          )}
                        </div>
                        {a.clockOut === "-" && (
                          <button
                            onClick={() => handleClockOut(a.id)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-semibold"
                          >
                            Clock Out
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* BIODATA KARYAWAN */
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleSaveEmployee}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 h-fit"
                >
                  <h2 className="text-sm font-bold text-slate-900">
                    {editingEmpId ? "Edit Biodata Karyawan" : "Input / Update Biodata"}
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={empCode}
                      onChange={(e) => setEmpCode(e.target.value)}
                      placeholder="ID Staf (SBA-004)"
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <select
                      value={empStatus}
                      onChange={(e) =>
                        setEmpStatus(
                          e.target.value as EmployeeBiodata["employmentStatus"]
                        )
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="Tetap">Tetap</option>
                      <option value="Kontrak">Kontrak</option>
                      <option value="Part-Time / Sensei">Part-Time / Sensei</option>
                      <option value="Magang">Magang</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={empFullName}
                    onChange={(e) => setEmpFullName(e.target.value)}
                    placeholder="Nama Lengkap Sesuai KTP"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    value={empPosition}
                    onChange={(e) => setEmpPosition(e.target.value)}
                    placeholder="Jabatan (misal: Sensei N4 / Admin Keuangan)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <select
                    value={empDivision}
                    onChange={(e) => setEmpDivision(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {divisions.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={empPhone}
                      onChange={(e) => setEmpPhone(e.target.value)}
                      placeholder="No. WhatsApp"
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="email"
                      value={empEmail}
                      onChange={(e) => setEmpEmail(e.target.value)}
                      placeholder="Email"
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    value={empBank}
                    onChange={(e) => setEmpBank(e.target.value)}
                    placeholder="Bank & No. Rekening Payroll"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    value={empAddress}
                    onChange={(e) => setEmpAddress(e.target.value)}
                    placeholder="Alamat Domisili Yogyakarta"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="flex gap-2">
                    {editingEmpId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEmpId(null);
                          setEmpFullName("");
                        }}
                        className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                      >
                        Batal
                      </button>
                    )}
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                    >
                      {editingEmpId ? "Simpan Perubahan" : "Simpan Biodata"}
                    </button>
                  </div>
                </form>

                <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {employees.map((emp) => {
                    const isMine =
                      emp.fullName.toLowerCase().includes(activeUserName.toLowerCase()) ||
                      canManageAll;
                    return (
                      <div
                        key={emp.id}
                        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                              {emp.employeeCode} • {emp.employmentStatus}
                            </span>
                            <h3 className="font-bold text-sm text-slate-900 mt-1">
                              {emp.fullName}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {emp.position} — {emp.division}
                            </p>
                          </div>
                          {isMine && (
                            <button
                              onClick={() => startEditEmployee(emp)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700"
                            >
                              Edit
                            </button>
                          )}
                        </div>
                        <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                          <p>WA: {emp.phone || "-"} • Email: {emp.email || "-"}</p>
                          <p>Alamat: {emp.address || "-"}</p>
                          {isMine && (
                            <p className="text-slate-800 font-medium">
                              Rekening: {emp.bankAccount || "-"}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 5: SLIP GAJI PERSONAL & ADMINISTRATIF (ADMIN/ADVISOR APPROVE) */}
        {/* ================================================================= */}
        {activeTab === "slipgaji" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 no-print">
              {/* Form Administratif hanya muncul untuk Admin & Advisor */}
              {canManageAll && (
                <form
                  onSubmit={handleCreatePayslip}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 h-fit"
                >
                  <h2 className="text-sm font-bold text-slate-900">
                    Terbitkan Slip Gaji (Admin & Advisor)
                  </h2>
                  <div>
                    <label className="text-[11px] text-slate-500">
                      Pilih dari Biodata Karyawan
                    </label>
                    <select
                      value={payEmpId}
                      onChange={(e) => handleSelectEmployeeForPayslip(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="">-- Pilih Karyawan atau Isi Manual --</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.fullName} ({emp.position})
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={payName}
                    onChange={(e) => setPayName(e.target.value)}
                    placeholder="Nama Karyawan"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={payPos}
                      onChange={(e) => setPayPos(e.target.value)}
                      placeholder="Jabatan"
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      value={payPeriod}
                      onChange={(e) => setPayPeriod(e.target.value)}
                      placeholder="Periode"
                      className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-500">Gaji Pokok</label>
                      <input
                        type="number"
                        value={payBase}
                        onChange={(e) => setPayBase(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500">Tunjangan</label>
                      <input
                        type="number"
                        value={payAllow}
                        onChange={(e) => setPayAllow(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500">Bonus</label>
                      <input
                        type="number"
                        value={payBonus}
                        onChange={(e) => setPayBonus(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500">Potongan</label>
                      <input
                        type="number"
                        value={payDeduct}
                        onChange={(e) => setPayDeduct(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <select
                    value={payStatus}
                    onChange={(e) =>
                      setPayStatus(e.target.value as PayslipData["status"])
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Disetujui">Disetujui Langsung</option>
                    <option value="Draft">Draft (Menunggu Approval)</option>
                  </select>
                  <input
                    type="text"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Catatan slip gaji (opsional)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                  >
                    Terbitkan & Preview Slip Gaji
                  </button>
                </form>
              )}

              {/* Daftar Slip Gaji (Personal untuk Staff, Semua untuk Admin/Advisor) */}
              <div
                className={`${
                  canManageAll ? "lg:col-span-2" : "lg:col-span-3"
                } bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {canManageAll
                        ? "Daftar Slip Gaji Seluruh Karyawan"
                        : `Slip Gaji Personal (${activeUserName})`}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Klik "Cetak / PDF" untuk menyimpan slip gaji resmi Sibaa Academy.
                    </p>
                  </div>
                  {visiblePayslips.length > 0 && (
                    <button
                      onClick={handleExportPayslipsCSV}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold"
                    >
                      <FileDown className="w-4 h-4" />
                      Ekspor CSV
                    </button>
                  )}
                </div>

                {visiblePayslips.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500">
                    Belum ada slip gaji yang diterbitkan untuk akun <strong>{activeUserName}</strong>.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {visiblePayslips.map((p) => {
                      const net = p.baseSalary + p.allowance + p.bonus - p.deduction;
                      return (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-slate-900">
                                {p.employeeName}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  p.status === "Disetujui"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {p.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {p.position} • Periode: <strong>{p.period}</strong> • Take Home Pay:{" "}
                              <strong className="text-blue-800">{formatRupiah(net)}</strong>
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {canManageAll && p.status !== "Disetujui" && (
                              <button
                                onClick={() => handleApprovePayslip(p.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                              >
                                <Award className="w-3.5 h-3.5" />
                                Setujui
                              </button>
                            )}
                            <button
                              onClick={() => setSelectedPayslip(p)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 text-white text-xs font-semibold"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Lihat / Cetak PDF
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Preview Slip Gaji Siap Print PDF */}
            {selectedPayslip && (
              <div className="bg-white rounded-2xl border-2 border-slate-300 p-6 max-w-2xl mx-auto shadow-md space-y-4">
                <div className="flex justify-between items-start border-b border-slate-200 pb-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#0F2547]">
                      SIBAA ACADEMY YOGYAKARTA
                    </h3>
                    <p className="text-xs text-slate-500">
                      Lembaga Pelatihan Bahasa Jepang & Persiapan Karier
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold uppercase px-2.5 py-1 rounded bg-blue-50 text-blue-800">
                      SLIP GAJI ({selectedPayslip.status})
                    </span>
                    <p className="text-xs text-slate-500 mt-1">
                      Periode: {selectedPayslip.period}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500">Nama:</span>{" "}
                    <strong>{selectedPayslip.employeeName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Jabatan:</span>{" "}
                    <strong>{selectedPayslip.position}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Divisi:</span>{" "}
                    <strong>{selectedPayslip.division}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Disetujui Oleh:</span>{" "}
                    <strong>{selectedPayslip.approvedBy || "-"}</strong>
                  </div>
                </div>

                <div className="border-t border-b border-slate-200 py-3 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span>Gaji Pokok</span>
                    <span>{formatRupiah(selectedPayslip.baseSalary)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tunjangan</span>
                    <span>{formatRupiah(selectedPayslip.allowance)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Bonus / Insentif</span>
                    <span>{formatRupiah(selectedPayslip.bonus)}</span>
                  </div>
                  <div className="flex justify-between text-red-600">
                    <span>Potongan</span>
                    <span>- {formatRupiah(selectedPayslip.deduction)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base pt-2 border-t border-slate-200 text-[#0F2547]">
                    <span>Total Diterima (Take Home Pay)</span>
                    <span>
                      {formatRupiah(
                        selectedPayslip.baseSalary +
                          selectedPayslip.allowance +
                          selectedPayslip.bonus -
                          selectedPayslip.deduction
                      )}
                    </span>
                  </div>
                </div>

                {selectedPayslip.note && (
                  <p className="text-xs text-slate-500 italic">
                    Catatan: {selectedPayslip.note}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2 no-print">
                  <button
                    onClick={() => setSelectedPayslip(null)}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600"
                  >
                    Tutup Preview
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold"
                  >
                    <Printer className="w-4 h-4" />
                    Cetak / Simpan PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 6: ADMIN DIVISI & BACKUP JSON                                 */}
        {/* ================================================================= */}
        {activeTab === "admin" && role === "admin" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-bold text-slate-900">
                Manajemen Divisi Dinamis
              </h2>
              <form onSubmit={handleAddDivision} className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={divName}
                    onChange={(e) => setDivName(e.target.value)}
                    placeholder="Nama Divisi Baru"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="color"
                    value={divColor}
                    onChange={(e) => setDivColor(e.target.value)}
                    className="w-12 h-10 rounded-xl border border-slate-300 cursor-pointer"
                  />
                </div>
                <input
                  type="text"
                  value={divDesc}
                  onChange={(e) => setDivDesc(e.target.value)}
                  placeholder="Deskripsi tanggung jawab divisi"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold"
                >
                  + Tambah Divisi
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                {divisions.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full"
                        style={{ backgroundColor: d.color }}
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-900">{d.name}</p>
                        {d.description && (
                          <p className="text-[11px] text-slate-500">{d.description}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteDivision(d.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 h-fit">
              <h2 className="text-sm font-bold text-slate-900">
                Backup & Restore Seluruh Database (JSON)
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mencakup seluruh direktori dokumen, divisi, task progress, timeline deadline, room chat, biodata karyawan, absensi, dan riwayat slip gaji.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={handleExportBackup}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Download className="w-4 h-4" />
                  Download Backup (.JSON)
                </button>

                <button
                  onClick={() => restoreInputRef.current?.click()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
                >
                  <Upload className="w-4 h-4" />
                  Restore dari File (.JSON)
                </button>
                <input
                  ref={restoreInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
