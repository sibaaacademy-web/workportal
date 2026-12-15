import { NextResponse } from "next/server";
import { getRedisClient } from "../../../lib/serverStore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const redis = await getRedisClient();
    if (!redis) {
      return NextResponse.json(
        { ok: false, storage: "local", message: "Environment variable Redis belum terdeteksi." },
        { status: 500 }
      );
    }
    const pong = await redis.ping();
    return NextResponse.json({
      ok: true,
      storage: "cloud",
      ping: pong,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, storage: "local", error: err?.message || "Redis ping gagal" },
      { status: 500 }
    );
  }
}
