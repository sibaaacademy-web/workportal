import { NextResponse } from "next/server";
import { loadPortalStore, savePortalStore } from "../../../lib/serverStore";

export async function POST(request) {
  try {
    const { pin } = await request.json();
    const cleanPin = String(pin || "").trim();

    if (!cleanPin) {
      return NextResponse.json(
        { success: false, message: "Masukkan PIN terlebih dahulu." },
        { status: 400 }
      );
    }

    const store = await loadPortalStore();
    const matchedUser = store.users.find((u) => String(u.pin).trim() === cleanPin);

    if (!matchedUser) {
      return NextResponse.json(
        { success: false, message: "PIN tidak terdaftar. Hubungi Manajer Operasional (Admin)." },
        { status: 401 }
      );
    }

    // Update presence lastSeenAt saat login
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
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    };

    response.cookies.set("sibaa_auth", matchedUser.role, cookieOpts);
    response.cookies.set("sibaa_user_id", matchedUser.id, cookieOpts);

    return response;
  } catch (error) {
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan server." },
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
