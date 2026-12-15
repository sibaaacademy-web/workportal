import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const pin = String(body?.pin || "").trim();

    const officePin = (process.env.OFFICE_PIN || "1234").trim();
    const advisorPin = (process.env.ADVISOR_PIN || "5678").trim();
    const adminPin = (process.env.ADMIN_PIN || "9999").trim();

    if (!pin) {
      return NextResponse.json(
        { ok: false, error: "Masukkan PIN terlebih dahulu." },
        { status: 400 }
      );
    }

    if (pin === adminPin) {
      return NextResponse.json({ ok: true, role: "admin" });
    }

    if (pin === advisorPin) {
      return NextResponse.json({ ok: true, role: "advisor" });
    }

    if (pin === officePin) {
      return NextResponse.json({ ok: true, role: "staff" });
    }

    return NextResponse.json(
      { ok: false, error: "PIN salah. Periksa kembali PIN Staff, Advisor, atau Admin." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Terjadi gangguan verifikasi PIN." },
      { status: 500 }
    );
  }
}
