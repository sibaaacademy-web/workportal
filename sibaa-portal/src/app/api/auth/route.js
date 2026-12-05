import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const { pin } = await request.json();
    const validPin = process.env.OFFICE_PIN || "2026";

    if (pin === validPin) {
      const response = NextResponse.json({ success: true });
      response.cookies.set("sibaa_auth", "authenticated", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      });
      return response;
    }

    return NextResponse.json(
      { success: false, message: "PIN Kantor salah. Silakan coba lagi." },
      { status: 401 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: "Terjadi kesalahan server." }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("sibaa_auth");
  return response;
}
