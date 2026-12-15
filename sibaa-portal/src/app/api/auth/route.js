import { NextResponse } from "next/server";
import { loadPortalStore, savePortalStore } from "../../../lib/serverStore";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const cleanPin = String(body?.pin || "").trim();

    if (!cleanPin) {
      return NextResponse.json(
        { success: false, message: "Masukkan PIN terlebih dahulu." },
        { status: 400 }
      );
    }

    const store = await loadPortalStore();
    let matchedUser = (store.users || []).find(
      (u) => String(u.pin || "").trim() === cleanPin
    );

    // Fallback ke Environment Variable PIN jika dikonfigurasi di Vercel / Cloudflare
    if (!matchedUser) {
      const envAdminPin = String(process.env.ADMIN_PIN || "").trim();
      const envAdvisorPin = String(process.env.ADVISOR_PIN || "").trim();
      const envOfficePin = String(process.env.OFFICE_PIN || "").trim();

      if (envAdminPin && cleanPin === envAdminPin) {
        matchedUser = store.users.find((u) => u.role === "admin") || store.users[0];
      } else if (envAdvisorPin && cleanPin === envAdvisorPin) {
        matchedUser = store.users.find((u) => u.role === "advisor");
      } else if (envOfficePin && cleanPin === envOfficePin) {
        matchedUser = store.users.find((u) => u.role === "staff");
      }
    }

    if (!matchedUser) {
      return NextResponse.json(
        { success: false, message: "PIN tidak terdaftar. Hubungi Manajer Operasional (Admin)." },
        { status: 401 }
      );
    }

    const updatedPresence = {
      ...(store.presence || {}),
      [matchedUser.id]: new Date().toISOString(),
    };
    await savePortalStore({ presence: updatedPresence });

    const { pin: _hiddenPin, ...safeUser } = matchedUser;
    const response = NextResponse.json({
      success: true,
      role: matchedUser.role,
      user: safeUser,
    });

    const cookieOpts = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    };

    response.cookies.set("sibaa_auth", matchedUser.role, cookieOpts);
    response.cookies.set("sibaa_user_id", matchedUser.id, cookieOpts);

    return response;
  } catch (error) {
    console.error("Auth POST error:", error);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan server saat verifikasi PIN." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("sibaa_auth");
  response.cookies.delete("sibaa_user_id");
  return response;
}
