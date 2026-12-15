import { NextRequest, NextResponse } from "next/server";
import { loadPortalState, savePortalState } from "@/lib/redis";
import { sanitizePortalState } from "@/lib/defaultData";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { state, storageMode } = await loadPortalState();
    return NextResponse.json({
      ok: true,
      state,
      storageMode,
    });
  } catch (err) {
    console.error("GET /api/portal failed:", err);
    return NextResponse.json({
      ok: true,
      state: sanitizePortalState(null),
      storageMode: "memory-fallback",
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const incomingState = body?.state ?? body;
    const { state, storageMode } = await savePortalState(incomingState);
    return NextResponse.json({
      ok: true,
      state,
      storageMode,
    });
  } catch (err) {
    console.error("POST /api/portal failed:", err);
    return NextResponse.json(
      { ok: false, error: "Gagal menyimpan perubahan data." },
      { status: 500 }
    );
  }
}
