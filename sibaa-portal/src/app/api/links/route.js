import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { Redis } from "@upstash/redis";
import { INITIAL_USERS, INITIAL_DIVISIONS_V11 } from "../../../utils/defaultUsers";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const INITIAL_LINKS = [
  {
    id: "1",
    title: "Master Data Siswa & Absensi N5/N4",
    description: "Rekap kehadiran kelas online & offline Yogyakarta serta progres JLPT.",
    url: "https://docs.google.com/spreadsheets/",
    division: "Akademik & Kurikulum",
    addedBy: "Tiara",
    pinned: true,
    createdAt: "2026-12-06T01:00:00.000Z",
    updatedAt: "2026-12-06T01:00:00.000Z",
  },
  {
    id: "2",
    title: "Content Calendar & Asset Sosmed Sibaa",
    description: "Jadwal posting Instagram, TikTok, copywriting, dan link aset desain.",
    url: "https://docs.google.com/spreadsheets/",
    division: "Marketing & Sosmed",
    addedBy: "Byan",
    pinned: true,
    createdAt: "2026-12-05T14:30:00.000Z",
    updatedAt: "2026-12-05T14:30:00.000Z",
  },
  {
    id: "3",
    title: "Master Operasional, RAB & SOP Program Sibaa",
    description: "Kontrol anggaran operasional bulanan, kode akun transaksi, dan SOP program.",
    url: "https://docs.google.com/spreadsheets/",
    division: "Program & Operasional",
    addedBy: "Isnandar",
    pinned: true,
    createdAt: "2026-12-06T08:00:00.000Z",
    updatedAt: "2026-12-06T08:00:00.000Z",
  },
  {
    id: "4",
    title: "Arahan Strategis & Evaluasi Kemitraan Jepang",
    description: "Catatan evaluasi lembaga penerima dan pengembangan kurikulum kerja.",
    url: "https://docs.google.com/document/",
    division: "Advisor & Direksi",
    addedBy: "Advisor",
    pinned: false,
    createdAt: "2026-12-06T09:00:00.000Z",
    updatedAt: "2026-12-06T09:00:00.000Z",
  },
  {
    id: "5",
    title: "Dokumen Perizinan Disnaker & Legalitas",
    description: "Folder arsip SK LPK, dokumen kerja sama, dan administrasi resmi.",
    url: "https://drive.google.com/drive/folders/",
    division: "HR, Legal & Disnaker",
    addedBy: "Isnandar",
    pinned: false,
    createdAt: "2026-12-03T09:00:00.000Z",
    updatedAt: "2026-12-03T09:00:00.000Z",
  },
];

const INITIAL_MESSAGES = [
  {
    id: "msg-1",
    sender: "Isnandar",
    senderDivision: "Program & Operasional",
    senderTitle: "Manajer Program dan Operasional",
    content:
      "Halo tim @Byan @Tiara @Advisor, portal v11 sudah aktif. Silakan cek tugas masing-masing divisi di menu Task & Progress.",
    mentions: ["Byan", "Tiara", "Advisor"],
    pinned: true,
    createdAt: "2026-12-08T08:30:00.000Z",
  },
];

const INITIAL_DEADLINES = [
  {
    id: "dl-1",
    title: "Rapat Launch Marketing & Tender Agency",
    dueDate: "2026-12-07",
    category: "Marketing & Sosmed",
    priority: "urgent",
    note: "Finalisasi materi presentasi dan brand assets",
    createdBy: "Isnandar",
  },
  {
    id: "dl-2",
    title: "Target Rampung Video Pembelajaran N4",
    dueDate: "2027-01-15",
    category: "Akademik & Kurikulum",
    priority: "important",
    note: "Seluruh rekaman bab N4 siap untuk kelas Januari 2027",
    createdBy: "Advisor",
  },
];

const INITIAL_TASKS = [
  {
    id: "task-1",
    periodMonth: "2026-12",
    title: "Finalisasi Materi Key Visual & Konten Reels N5",
    division: "Marketing & Sosmed",
    status: "dikerjakan",
    estimatedEndAt: "2026-12-12T17:00",
    picName: "Byan",
    assignedBy: "Advisor",
    note: "Siapkan 3 variasi desain untuk Instagram, TikTok, dan Threads.",
    responses: [
      {
        id: "resp-1",
        responderName: "Byan",
        responderDivision: "Marketing & Sosmed",
        message: "Draft feed dan script reels minggu pertama sudah diunggah ke Drive Marketing.",
        statusSnapshot: "dikerjakan",
        createdAt: "2026-12-08T09:15:00.000Z",
      },
    ],
    createdAt: "2026-12-06T08:00:00.000Z",
    updatedAt: "2026-12-08T09:15:00.000Z",
  },
  {
    id: "task-2",
    periodMonth: "2026-12",
    title: "Penyelesaian Rekaman Video & Modul Latihan N4",
    division: "Akademik & Kurikulum",
    status: "dikerjakan",
    estimatedEndAt: "2026-12-28T15:00",
    picName: "Tiara",
    assignedBy: "Isnandar",
    note: "Rekaman materi N4 sesuai timeline Januari 2027.",
    responses: [
      {
        id: "resp-2",
        responderName: "Tiara",
        responderDivision: "Akademik & Kurikulum",
        message: "Materi bab 1-15 sudah selesai direkam dan masuk folder Google Drive Akademik.",
        statusSnapshot: "dikerjakan",
        createdAt: "2026-12-08T10:00:00.000Z",
      },
    ],
    createdAt: "2026-12-04T10:00:00.000Z",
    updatedAt: "2026-12-08T10:00:00.000Z",
  },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: "notif-msg-1",
    action: "message",
    title: "Isnandar (Program & Operasional)",
    messagePreview:
      "Halo tim @Byan @Tiara @Advisor, portal v11 sudah aktif. Silakan cek tugas masing-masing divisi di menu Task & Progress.",
    messageId: "msg-1",
    division: "Room Chat",
    timestamp: "2026-12-08T08:30:00.000Z",
  },
];

let memoryStore = [...INITIAL_LINKS];
let memoryMessages = [...INITIAL_MESSAGES];
let memoryNotifications = [...INITIAL_NOTIFICATIONS];
let memoryDivisions = [...INITIAL_DIVISIONS_V11];
let memoryDeadlines = [...INITIAL_DEADLINES];
let memoryTasks = [...INITIAL_TASKS];
let memoryUsers = [...INITIAL_USERS];

function getRedisClient() {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    return new Redis({ url, token });
  }
  return null;
}

function getAuthSession() {
  const cookieStore = cookies();
  const raw = cookieStore.get("sibaa_auth")?.value;
  if (!raw) return null;

  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed.role) {
        return {
          role: parsed.role,
          userId: parsed.userId || null,
        };
      }
    } catch {
      return null;
    }
  }

  if (raw === "admin") return { role: "admin", userId: "usr-isnandar" };
  if (raw === "staff" || raw === "authenticated") {
    return { role: "staff", userId: "usr-byan" };
  }
  return null;
}

function mergeRequiredDivisions(existingDivs) {
  const list = Array.isArray(existingDivs) ? [...existingDivs] : [];
  for (const reqDiv of INITIAL_DIVISIONS_V11) {
    if (!list.some((d) => d.name.toLowerCase() === reqDiv.name.toLowerCase())) {
      list.push(reqDiv);
    }
  }
  return list;
}

export async function GET() {
  const session = getAuthSession();
  if (!session) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan masukkan PIN terlebih dahulu." },
      { status: 401 }
    );
  }

  const noCacheHeaders = {
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  };

  try {
    const redis = getRedisClient();
    if (redis) {
      let [links, messages, notifications, divisions, deadlines, tasks, users] =
        await Promise.all([
          redis.get("sibaa_links"),
          redis.get("sibaa_messages"),
          redis.get("sibaa_notifications"),
          redis.get("sibaa_divisions"),
          redis.get("sibaa_deadlines"),
          redis.get("sibaa_tasks"),
          redis.get("sibaa_users"),
        ]);

      const initOps = [];
      if (!links) {
        links = INITIAL_LINKS;
        initOps.push(redis.set("sibaa_links", INITIAL_LINKS));
      }
      if (!messages) {
        messages = INITIAL_MESSAGES;
        initOps.push(redis.set("sibaa_messages", INITIAL_MESSAGES));
      }
      if (!notifications) {
        notifications = INITIAL_NOTIFICATIONS;
        initOps.push(redis.set("sibaa_notifications", INITIAL_NOTIFICATIONS));
      }
      if (!divisions) {
        divisions = INITIAL_DIVISIONS_V11;
        initOps.push(redis.set("sibaa_divisions", INITIAL_DIVISIONS_V11));
      } else {
        const mergedDivs = mergeRequiredDivisions(divisions);
        if (mergedDivs.length !== divisions.length) {
          divisions = mergedDivs;
          initOps.push(redis.set("sibaa_divisions", mergedDivs));
        }
      }
      if (!deadlines) {
        deadlines = INITIAL_DEADLINES;
        initOps.push(redis.set("sibaa_deadlines", INITIAL_DEADLINES));
      }
      if (!tasks) {
        tasks = INITIAL_TASKS;
        initOps.push(redis.set("sibaa_tasks", INITIAL_TASKS));
      }
      if (!Array.isArray(users) || users.length === 0) {
        users = INITIAL_USERS;
        initOps.push(redis.set("sibaa_users", INITIAL_USERS));
      }

      if (initOps.length > 0) {
        await Promise.all(initOps);
      }

      const activeUser =
        users.find((u) => u.id === session.userId) ||
        users.find((u) => u.role === session.role) ||
        users[0];

      const safeUsers =
        session.role === "admin"
          ? users
          : users.map(({ pin, ...rest }) => rest);

      const { pin: _p, ...safeCurrentUser } = activeUser;

      return NextResponse.json(
        {
          links,
          messages,
          notifications,
          divisions,
          deadlines,
          tasks,
          users: safeUsers,
          currentUser: safeCurrentUser,
          storage: "cloud",
        },
        { headers: noCacheHeaders }
      );
    }

    const activeUser =
      memoryUsers.find((u) => u.id === session.userId) ||
      memoryUsers.find((u) => u.role === session.role) ||
      memoryUsers[0];
    const safeUsers =
      session.role === "admin"
        ? memoryUsers
        : memoryUsers.map(({ pin, ...rest }) => rest);
    const { pin: _p, ...safeCurrentUser } = activeUser;

    return NextResponse.json(
      {
        links: memoryStore,
        messages: memoryMessages,
        notifications: memoryNotifications,
        divisions: memoryDivisions,
        deadlines: memoryDeadlines,
        tasks: memoryTasks,
        users: safeUsers,
        currentUser: safeCurrentUser,
        storage: "local",
      },
      { headers: noCacheHeaders }
    );
  } catch (error) {
    return NextResponse.json(
      {
        links: memoryStore,
        messages: memoryMessages,
        notifications: memoryNotifications,
        divisions: memoryDivisions,
        deadlines: memoryDeadlines,
        tasks: memoryTasks,
        users: memoryUsers.map(({ pin, ...rest }) => rest),
        currentUser: memoryUsers[0],
        storage: "local",
      },
      { headers: noCacheHeaders }
    );
  }
}

export async function POST(request) {
  const session = getAuthSession();
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Sesi berakhir. Silakan login ulang." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const {
      links,
      messages,
      notifications,
      divisions,
      deadlines,
      tasks,
      users,
      heartbeatUserId,
      actionType,
    } = body;

    const redis = getRedisClient();

    if (heartbeatUserId) {
      const nowIso = new Date().toISOString();
      if (redis) {
        const storedUsers = (await redis.get("sibaa_users")) || INITIAL_USERS;
        const nextUsers = storedUsers.map((u) =>
          u.id === heartbeatUserId
            ? { ...u, lastSeen: nowIso, isOnline: true }
            : u
        );
        await redis.set("sibaa_users", nextUsers);
        return NextResponse.json({
          success: true,
          users:
            session.role === "admin"
              ? nextUsers
              : nextUsers.map(({ pin, ...rest }) => rest),
        });
      } else {
        memoryUsers = memoryUsers.map((u) =>
          u.id === heartbeatUserId
            ? { ...u, lastSeen: nowIso, isOnline: true }
            : u
        );
        return NextResponse.json({
          success: true,
          users: memoryUsers.map(({ pin, ...rest }) => rest),
        });
      }
    }

    if (divisions !== undefined && session.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya Admin (Manajer) yang diizinkan mengubah divisi." },
        { status: 403 }
      );
    }

    if (users !== undefined && session.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya Admin (Manajer) yang diizinkan mengelola user & PIN." },
        { status: 403 }
      );
    }

    if (
      actionType === "delete_task" &&
      session.role !== "admin" &&
      session.role !== "advisor"
    ) {
      return NextResponse.json(
        { success: false, error: "Hanya Admin atau Advisor yang diizinkan menghapus task." },
        { status: 403 }
      );
    }

    if (redis) {
      const saveOps = [];
      if (links !== undefined) saveOps.push(redis.set("sibaa_links", links));
      if (messages !== undefined)
        saveOps.push(redis.set("sibaa_messages", messages));
      if (notifications !== undefined)
        saveOps.push(redis.set("sibaa_notifications", notifications));
      if (divisions !== undefined)
        saveOps.push(redis.set("sibaa_divisions", divisions));
      if (deadlines !== undefined)
        saveOps.push(redis.set("sibaa_deadlines", deadlines));
      if (tasks !== undefined) saveOps.push(redis.set("sibaa_tasks", tasks));
      if (users !== undefined) saveOps.push(redis.set("sibaa_users", users));
      await Promise.all(saveOps);
    } else {
      if (links !== undefined) memoryStore = links;
      if (messages !== undefined) memoryMessages = messages;
      if (notifications !== undefined) memoryNotifications = notifications;
      if (divisions !== undefined) memoryDivisions = divisions;
      if (deadlines !== undefined) memoryDeadlines = deadlines;
      if (tasks !== undefined) memoryTasks = tasks;
      if (users !== undefined) memoryUsers = users;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
