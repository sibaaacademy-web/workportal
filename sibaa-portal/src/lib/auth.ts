import { cookies } from "next/headers";
import crypto from "crypto";
import { UserRole } from "@/types/portal";

const COOKIE_NAME = "sibaa_portal_session";
const SECRET = process.env.SESSION_SECRET || "sibaa-academy-default-secret-2026";

function signPayload(payload: string): string {
  const hmac = crypto.createHmac("sha256", SECRET);
  hmac.update(payload);
  return `${payload}.${hmac.digest("hex")}`;
}

function verifySignedPayload(signed: string): string | null {
  const lastDot = signed.lastIndexOf(".");
  if (lastDot === -1) return null;
  const payload = signed.slice(0, lastDot);
  const expected = signPayload(payload);
  if (signed.length !== expected.length) return null;
  const isValid = crypto.timingSafeEqual(
    Buffer.from(signed),
    Buffer.from(expected)
  );
  return isValid ? payload : null;
}

export function createSessionCookie(role: UserRole) {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 hari
  const raw = JSON.stringify({ role, exp });
  const encoded = Buffer.from(raw).toString("base64url");
  const signed = signPayload(encoded);

  cookies().set(COOKIE_NAME, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function clearSessionCookie() {
  cookies().delete(COOKIE_NAME);
}

export function getSessionRole(): UserRole | null {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySignedPayload(token);
  if (!payload) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf-8")
    );
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (parsed.role === "admin" || parsed.role === "staff") {
      return parsed.role;
    }
    return null;
  } catch {
    return null;
  }
}
