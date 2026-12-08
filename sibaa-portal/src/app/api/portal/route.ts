import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
import { DEFAULT_PORTAL_DATA } from "@/lib/defaultData";
import { PortalData } from "@/types/portal";

const PORTAL_KEY = "sibaa:workportal:data:v1";

// In-memory fallback jika env Upstash Redis belum disetel
let memoryFallback: PortalData = structuredClone(DEFAULT_PORTAL_DATA);

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export async function GET() {
  try {
    const redis = getRedisClient();
    if (!redis) {
      return NextResponse.json({
        data: memoryFallback,
        storage: "memory-fallback",
      });
    }

    const stored = await redis.get<PortalData>(PORTAL_KEY);
    if (!stored) {
      await redis.set(PORTAL_KEY, DEFAULT_PORTAL_DATA);
      return NextResponse.json({
        data: DEFAULT_PORTAL_DATA,
        storage: "upstash-redis",
      });
    }

    // Pastikan field baru selalu tersedia jika migrasi dari versi lama
    const merged: PortalData = {
      ...DEFAULT_PORTAL_DATA,
      ...stored,
      users: stored.users?.length ? stored.users : DEFAULT_PORTAL_DATA.users,
      divisions: stored.divisions?.length ? stored.divisions : DEFAULT_PORTAL_DATA.divisions,
      tasks: Array.isArray(stored.tasks) ? stored.tasks : DEFAULT_PORTAL_DATA.tasks,
      links: Array.isArray(stored.links) ? stored.links : DEFAULT_PORTAL_DATA.links,
      deadlines: Array.isArray(stored.deadlines) ? stored.deadlines : DEFAULT_PORTAL_DATA.deadlines,
      messages: Array.isArray(stored.messages) ? stored.messages : DEFAULT_PORTAL_DATA.messages,
      activities: Array.isArray(stored.activities) ? stored.activities : DEFAULT_PORTAL_DATA.activities,
    };

    return NextResponse.json({
      data: merged,
      storage: "upstash-redis",
    });
  } catch (error) {
    console.error("GET /api/portal error:", error);
    return NextResponse.json(
      {
        data: memoryFallback,
        storage: "error-fallback",
        error: "Gagal membaca dari Redis, menggunakan data cadangan sementara.",
      },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const incoming: PortalData = body.data;

    if (!incoming || typeof incoming !== "object") {
      return NextResponse.json({ error: "Payload data tidak valid" }, { status: 400 });
    }

    incoming.updatedAt = new Date().toISOString();
    memoryFallback = incoming;

    const redis = getRedisClient();
    if (!redis) {
      return NextResponse.json({
        ok: true,
        data: incoming,
        storage: "memory-fallback",
      });
    }

    await redis.set(PORTAL_KEY, incoming);
    return NextResponse.json({
      ok: true,
      data: incoming,
      storage: "upstash-redis",
    });
  } catch (error) {
    console.error("POST /api/portal error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data ke server." },
      { status: 500 }
    );
  }
}
