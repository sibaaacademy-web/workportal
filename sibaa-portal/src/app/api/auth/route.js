import { NextResponse } from "next/server";
import { Redis } from "@upstash/redis";
import { INITIAL_USERS } from "../../../utils/defaultUsers";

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

export async function GET() {
  try {
    const redis = getRedisClient();
    let users = INITIAL_USERS;
    if (redis) {
      const storedUsers = await redis.get("sibaa_users");
      if (Array.isArray(storedUsers) && storedUsers.length > 0) {
        users = storedUsers;
      } else {
        await redis.set("sibaa_users", INITIAL_USERS);
      }
    }
    const publicUsers = users.map(({ pin, ...rest }) => rest);
    return NextResponse.json({ users: publicUsers });
  } catch {
    const publicUsers = INITIAL_USERS.map(({ pin, ...rest }) => rest);
    return NextResponse.json({ users: publicUsers });
  }
}

export async function POST(request) {
  try {
    const { userId, pin } = await request.json();
    const redis = getRedisClient();

    let users = INITIAL_USERS;
    if (redis) {
      const storedUsers = await redis.get("sibaa_users");
      if (Array.isArray(storedUsers) && storedUsers.length > 0) {
        users = storedUsers;
      } else {
        await redis.set("sibaa_users", INITIAL_USERS);
      }
    }

    let matchedUser = null;
    if (userId) {
      matchedUser = users.find(
        (u) => u.id === userId && String(u.pin) === String(pin || "").trim()
      );
    } else if (pin) {
      matchedUser = users.find(
        (u) => String(u.pin) === String(pin).trim()
      );
    }

    if (!matchedUser && pin) {
      const adminPin = process.env.ADMIN_PIN;
      const officePin = process.env.OFFICE_PIN;
      if (adminPin && pin === adminPin) {
        matchedUser = users.find((u) => u.role === "admin") || users[0];
      } else if (officePin && pin === officePin) {
        matchedUser = users.find((u) => u.role === "staff") || users[1];
      }
    }

    if (matchedUser) {
      const nowIso = new Date().toISOString();
      const updatedUsers = users.map((u) =>
        u.id === matchedUser.id
          ? { ...u, lastSeen: nowIso, isOnline: true }
          : u
      );
      if (redis) {
        await redis.set("sibaa_users", updatedUsers);
      }

      const { pin: _omitPin, ...safeUser } = {
        ...matchedUser,
        lastSeen: nowIso,
        isOnline: true,
      };

      const cookiePayload = JSON.stringify({
        userId: safeUser.id,
        role: safeUser.role,
      });

      const response = NextResponse.json({
        success: true,
        role: safeUser.role,
        user: safeUser,
      });
      response.cookies.set("sibaa_auth", cookiePayload, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      });
      return response;
    }

    return NextResponse.json(
      {
        success: false,
        message: "PIN tidak cocok dengan akun yang dipilih. Silakan coba lagi.",
      },
      { status: 401 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const cookieVal = request.cookies.get("sibaa_auth")?.value;
    if (cookieVal && cookieVal.startsWith("{")) {
      const parsed = JSON.parse(cookieVal);
      const redis = getRedisClient();
      if (redis && parsed.userId) {
        const storedUsers = await redis.get("sibaa_users");
        if (Array.isArray(storedUsers)) {
          const nextUsers = storedUsers.map((u) =>
            u.id === parsed.userId ? { ...u, isOnline: false } : u
          );
          await redis.set("sibaa_users", nextUsers);
        }
      }
    }
  } catch {
    // ignore
  }
  const response = NextResponse.json({ success: true });
  response.cookies.delete("sibaa_auth");
  return response;
}
