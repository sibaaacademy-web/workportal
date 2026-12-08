import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { Redis } from "@upstash/redis";

export const dynamic = "force-dynamic";
export const revalidate = 0;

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
    senderDivision: "Keuangan & Admin",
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

const INITIAL_TASKS = [
  {
    id: "task-1",
    periodMonth: "2026-12",
    title: "Finalisasi Materi Key Visual & Konten Reels N5",
    division: "Marketing & Sosmed",
    status: "dikerjakan",
    estimatedEndAt: "2026-12-12T17:00",
    picName: "Tim Sosmed",
    note: "Siapkan 3 variasi desain untuk Instagram, TikTok, dan Threads.",
    createdAt: "2026-12-06T08:00:00.000Z",
    updatedAt: "2026-12-07T09:00:00.000Z",
  },
  {
    id: "task-2",
    periodMonth: "2026-12",
    title: "Susun Silabus & Modul Latihan Choukai N4",
    division: "Akademik & Kurikulum",
    status: "selesai",
    estimatedEndAt: "2026-12-07T15:00",
    picName: "Sensei Koordinator",
    note: "Sudah diunggah ke folder Google Drive Akademik.",
    createdAt: "2026-12-04T10:00:00.000Z",
    updatedAt: "2026-12-07T14:20:00.000Z",
  },
  {
    id: "task-3",
    periodMonth: "2026-12",
    title: "Verifikasi Berkas Pendaftaran Pelatihan Disnaker",
    division: "HR, Legal & Disnaker",
    status: "diserahkan",
    estimatedEndAt: "2026-12-15T16:00",
    picName: "Admin Legal",
    note: "Cek kelengkapan KTP dan domisili peserta luar Yogyakarta.",
    createdAt: "2026-12-07T08:30:00.000Z",
    updatedAt: "2026-12-07T08:30:00.000Z",
  },
  {
    id: "task-4",
    periodMonth: "2027-01",
    title: "Orientasi Siswa Baru Batch Januari & Penempatan Asrama",
    division: "Asrama & Operasional",
    status: "diserahkan",
    estimatedEndAt: "2027-01-10T15:00",
    picName: "Koordinator Asrama",
    note: "Persiapan kamar asrama gratis Yogyakarta dan jadwal kelas perdana.",
    createdAt: "2026-12-08T09:00:00.000Z",
    updatedAt: "2026-12-08T09:00:00.000Z",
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
let memoryTasks = [...INITIAL_TASKS];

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

function getAuthRole() {
  const cookieStore = cookies();
  const role = cookieStore.get("sibaa_auth")?.value;
  if (role === "admin") return "admin";
  if (role === "staff" || role === "authenticated") return "staff";
  return null;
}

export async function GET() {
  const role = getAuthRole();
  if (!role) {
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
      let [links, messages, notifications, divisions, deadlines, tasks] =
        await Promise.all([
          redis.get("sibaa_links"),
          redis.get("sibaa_messages"),
          redis.get("sibaa_notifications"),
          redis.get("sibaa_divisions"),
          redis.get("sibaa_deadlines"),
          redis.get("sibaa_tasks"),
        ]);

      const initTasks = [];
      if (!links) {
        links = INITIAL_LINKS;
        initTasks.push(redis.set("sibaa_links", INITIAL_LINKS));
      }
      if (!messages) {
        messages = INITIAL_MESSAGES;
        initTasks.push(redis.set("sibaa_messages", INITIAL_MESSAGES));
      }
      if (!notifications) {
        notifications = INITIAL_NOTIFICATIONS;
        initTasks.push(redis.set("sibaa_notifications", INITIAL_NOTIFICATIONS));
      }
      if (!divisions) {
        divisions = INITIAL_DIVISIONS;
        initTasks.push(redis.set("sibaa_divisions", INITIAL_DIVISIONS));
      }
      if (!deadlines) {
        deadlines = INITIAL_DEADLINES;
        initTasks.push(redis.set("sibaa_deadlines", INITIAL_DEADLINES));
      }
      if (!tasks) {
        tasks = INITIAL_TASKS;
        initTasks.push(redis.set("sibaa_tasks", INITIAL_TASKS));
      }

      if (initTasks.length > 0) {
        await Promise.all(initTasks);
      }

      return NextResponse.json(
        {
          links,
          messages,
          notifications,
          divisions,
          deadlines,
          tasks,
          storage: "cloud",
        },
        { headers: noCacheHeaders }
      );
    }

    return NextResponse.json(
      {
        links: memoryStore,
        messages: memoryMessages,
        notifications: memoryNotifications,
        divisions: memoryDivisions,
        deadlines: memoryDeadlines,
        tasks: memoryTasks,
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
        storage: "local",
      },
      { headers: noCacheHeaders }
    );
  }
}

export async function POST(request) {
  const role = getAuthRole();
  if (!role) {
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
      actionType,
    } = body;

    // Proteksi server-side: perubahan daftar/nama divisi hanya boleh dilakukan Admin
    if (divisions !== undefined && role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya Admin yang diizinkan mengubah divisi." },
        { status: 403 }
      );
    }

    // Proteksi server-side: penghapusan task hanya boleh dilakukan Admin
    if (actionType === "delete_task" && role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya Admin yang diizinkan menghapus task." },
        { status: 403 }
      );
    }

    const redis = getRedisClient();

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
      await Promise.all(saveOps);
    } else {
      if (links !== undefined) memoryStore = links;
      if (messages !== undefined) memoryMessages = messages;
      if (notifications !== undefined) memoryNotifications = notifications;
      if (divisions !== undefined) memoryDivisions = divisions;
      if (deadlines !== undefined) memoryDeadlines = deadlines;
      if (tasks !== undefined) memoryTasks = tasks;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
