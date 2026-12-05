import { NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

const INITIAL_LINKS = [
  {
    id: "1",
    title: "Master Data Siswa & Absensi N5/N4",
    description: "Rekap kehadiran kelas online & offline Yogyakarta serta progres JLPT.",
    url: "https://docs.google.com/spreadsheets/",
    division: "Akademik & Kurikulum",
    pinned: true,
    updatedAt: "2026-12-05",
  },
  {
    id: "2",
    title: "Content Calendar & Asset Sosmed Sibaa",
    description: "Jadwal posting Instagram, TikTok, copywriting, dan link aset desain.",
    url: "https://docs.google.com/spreadsheets/",
    division: "Marketing & Sosmed",
    pinned: true,
    updatedAt: "2026-12-05",
  },
  {
    id: "3",
    title: "Dokumen Perizinan Disnaker & Legalitas",
    description: "Folder arsip SK LPK, dokumen kerja sama, dan administrasi resmi.",
    url: "https://drive.google.com/drive/folders/",
    division: "HR, Legal & Disnaker",
    pinned: false,
    updatedAt: "2026-12-04",
  },
  {
    id: "4",
    title: "Laporan Cashflow & Cashback JLPT",
    description: "Pencatatan SPP, operasional asrama gratis, dan pencairan cashback siswa lulus.",
    url: "https://docs.google.com/spreadsheets/",
    division: "Keuangan & Admin",
    pinned: false,
    updatedAt: "2026-12-04",
  },
  {
    id: "5",
    title: "SOP & Inventaris Asrama Yogyakarta",
    description: "Daftar penghuni asrama, tata tertib, dan pengecekan fasilitas bulanan.",
    url: "https://docs.google.com/document/",
    division: "Asrama & Operasional",
    pinned: false,
    updatedAt: "2026-12-03",
  },
];

let memoryStore = [...INITIAL_LINKS];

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
      let links = await redis.get("sibaa_links");
      if (!links) {
        await redis.set("sibaa_links", INITIAL_LINKS);
        links = INITIAL_LINKS;
      }
      return NextResponse.json({ links, storage: "cloud" });
    }
    return NextResponse.json({ links: memoryStore, storage: "local" });
  } catch (error) {
    return NextResponse.json({ links: memoryStore, storage: "local" });
  }
}

export async function POST(request) {
  try {
    const { links } = await request.json();
    const redis = getRedisClient();
    if (redis) {
      await redis.set("sibaa_links", links);
    } else {
      memoryStore = links;
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
