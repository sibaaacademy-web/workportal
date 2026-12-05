import { NextRequest, NextResponse } from "next/server";
import {
  createSessionCookie,
  clearSessionCookie,
  getSessionRole,
} from "@/lib/auth";
import { redis, isRedisConfigured } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const role = getSessionRole();
  if (!role) {
    return NextResponse.json({ authenticated: false, role: null });
  }
  return NextResponse.json({ authenticated: true, role });
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

    // Rate limiting sederhana via Upstash Redis (maks 10 percobaan per 5 menit)
    if (isRedisConfigured) {
      const rateKey = `sibaa:ratelimit:login:${ip}`;
      const attempts = await redis.incr(rateKey);
      if (attempts === 1) {
        await redis.expire(rateKey, 300);
      }
      if (attempts > 10) {
        return NextResponse.json(
          {
            error:
              "Terlalu banyak percobaan PIN. Silakan coba lagi dalam 5 menit.",
          },
          { status: 429 }
        );
      }
    }

    const body = await req.json();
    const pin = String(body?.pin || "").trim();

    const adminPin = String(process.env.ADMIN_PIN || "9999").trim();
    const officePin = String(process.env.OFFICE_PIN || "1234").trim();

    if (!pin) {
      return NextResponse.json(
        { error: "PIN wajib diisi." },
        { status: 400 }
      );
    }

    if (pin === adminPin) {
      createSessionCookie("admin");
      return NextResponse.json({ success: true, role: "admin" });
    }

    if (pin === officePin) {
      createSessionCookie("staff");
      return NextResponse.json({ success: true, role: "staff" });
    }

    return NextResponse.json(
      { error: "PIN salah. Periksa kembali PIN Staf atau Admin." },
      { status: 401 }
    );
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server autentikasi." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  clearSessionCookie();
  return NextResponse.json({ success: true });
}
