import { NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

const INITIAL_DIVISIONS = [
  { id: "div-1", name: "Akademik & Kurikulum", color: "#73A270" },
  { id: "div-2", name: "Marketing & Sosmed", color: "#FF6337" },
  { id: "div-3", name: "HR, Legal & Disnaker", color: "#3B82F6" },
  { id: "div-4", name: "Keuangan & Admin", color: "#F59E0B" },
  { id: "div-5", name: "Asrama & Operasional", color: "#7BB092" },
];

const INITIAL_LINKS = [
  {
    id: "1",
    title: "Master Data Siswa & Absensi N5/N4",
    description: "Rekap kehadiran kelas online & offline Yogyakarta serta progres JLPT.",
    url: "https://docs.google.com/spreadsheets/",
    division: "Akademik & Kurikulum",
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
    pinned: true,
    createdAt: "2026-12-05T14:30:00.000Z",
    updatedAt: "2026-12-05T14:30:00.000Z",
  },
  {
    id: "3",
    title: "Dokumen Perizinan Disnaker & Legalitas",
    description: "Folder arsip SK LPK, dokumen kerja sama, dan administrasi resmi.",
    url: "https://drive.google.com/drive/folders/",
    division: "HR, Legal & Disnaker",
    pinned: false,
    createdAt: "2026-12-03T09:00:00.000Z",
    updatedAt: "2026-12-03T09:00:00.000Z",
  },
  {
    id: "4",
    title: "Laporan Cashflow & Cashback JLPT",
    description: "Pencatatan SPP, operasional asrama gratis, dan pencairan cashback siswa lulus.",
    url: "https://docs.google.com/spreadsheets/",
    division: "Keuangan & Admin",
    pinned: false,
    createdAt: "2026-12-01T10:15:00.000Z",
    updatedAt: "2026-12-01T10:15:00.000Z",
  },
  {
    id: "5",
    title: "SOP & Inventaris Asrama Yogyakarta",
    description: "Daftar penghuni asrama, tata tertib, dan pengecekan fasilitas bulanan.",
    url: "https://docs.google.com/document/",
    division: "Asrama & Operasional",
    pinned: false,
    createdAt: "2026-11-28T08:00:00.000Z",
    updatedAt: "2026-11-28T08:00:00.000Z",
  },
];

const INITIAL_MESSAGES = [
  {
    id: "msg-1",
    sender: "Admin Sibaa",
    content:
      "Selamat datang di Workspace Portal Sibaa Academy! Silakan gunakan papan pesan ini untuk meninggalkan memo singkat atau pengumuman panjang antar tim.",
    pinned: true,
    createdAt: "2026-12-06T01:30:00.000Z",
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
  },
  {
    id: "dl-2",
    title: "Penutupan Pendaftaran Kelas N5 Online & Offline Jogja",
    dueDate: "2026-12-15",
    category: "Akademik & Kurikulum",
    priority: "important",
    note: "Verifikasi kuota asrama gratis & berkas siswa baru",
  },
  {
    id: "dl-3",
    title: "Laporan Berkala Lembaga ke Disnaker",
    dueDate: "2026-12-28",
    category: "HR, Legal & Disnaker",
    priority: "normal",
    note: "Rekap jumlah peserta pelatihan semester berjalan",
  },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: "notif-msg-1",
    action: "message",
    title: "Admin Sibaa",
    messagePreview:
      "Selamat datang di Workspace Portal Sibaa Academy! Silakan gunakan papan pesan ini untuk meninggalkan memo singkat atau pengumuman panjang antar tim.",
    messageId: "msg-1",
    division: "Pesan Tim",
    timestamp: "2026-12-06T01:30:00.000Z",
  },
  {
    id: "notif-1",
    action: "added",
    title: "Master Data Siswa & Absensi N5/N4",
    division: "Akademik & Kurikulum",
    timestamp: "2026-12-06T01:00:00.000Z",
  },
];

let memoryStore = [...INITIAL_LINKS];
let memoryMessages = [...INITIAL_MESSAGES];
let memoryNotifications = [...INITIAL_NOTIFICATIONS];
let memoryDivisions = [...INITIAL_DIVISIONS];
let memoryDeadlines = [...INITIAL_DEADLINES];

function getRedisClient() {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  return null;
}

export async function GET() {
  try {
    const redis = getRedisClient();
    if (redis) {
      let [links, messages, notifications, divisions, deadlines] = await Promise.all([
        redis.get("sibaa_links"),
        redis.get("sibaa_messages"),
        redis.get("sibaa_notifications"),
        redis.get("sibaa_divisions"),
        redis.get("sibaa_deadlines"),
      ]);

      if (!links) {
        await redis.set("sibaa_links", INITIAL_LINKS);
        links = INITIAL_LINKS;
      }
      if (!messages) {
        await redis.set("sibaa_messages", INITIAL_MESSAGES);
        messages = INITIAL_MESSAGES;
      }
      if (!notifications) {
        await redis.set("sibaa_notifications", INITIAL_NOTIFICATIONS);
        notifications = INITIAL_NOTIFICATIONS;
      }
      if (!divisions) {
        await redis.set("sibaa_divisions", INITIAL_DIVISIONS);
        divisions = INITIAL_DIVISIONS;
      }
      if (!deadlines) {
        await redis.set("sibaa_deadlines", INITIAL_DEADLINES);
        deadlines = INITIAL_DEADLINES;
      }

      return NextResponse.json({
        links,
        messages,
        notifications,
        divisions,
        deadlines,
        storage: "cloud",
      });
    }

    return NextResponse.json({
      links: memoryStore,
      messages: memoryMessages,
      notifications: memoryNotifications,
      divisions: memoryDivisions,
      deadlines: memoryDeadlines,
      storage: "local",
    });
  } catch (error) {
    return NextResponse.json({
      links: memoryStore,
      messages: memoryMessages,
      notifications: memoryNotifications,
      divisions: memoryDivisions,
      deadlines: memoryDeadlines,
      storage: "local",
    });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { links, messages, notifications, divisions, deadlines } = body;
    const redis = getRedisClient();

    if (redis) {
      const tasks = [];
      if (links !== undefined) tasks.push(redis.set("sibaa_links", links));
      if (messages !== undefined) tasks.push(redis.set("sibaa_messages", messages));
      if (notifications !== undefined) tasks.push(redis.set("sibaa_notifications", notifications));
      if (divisions !== undefined) tasks.push(redis.set("sibaa_divisions", divisions));
      if (deadlines !== undefined) tasks.push(redis.set("sibaa_deadlines", deadlines));
      await Promise.all(tasks);
    } else {
      if (links !== undefined) memoryStore = links;
      if (messages !== undefined) memoryMessages = messages;
      if (notifications !== undefined) memoryNotifications = notifications;
      if (divisions !== undefined) memoryDivisions = divisions;
      if (deadlines !== undefined) memoryDeadlines = deadlines;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
