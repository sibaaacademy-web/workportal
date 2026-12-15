import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { loadPortalStore, savePortalStore, resolveCurrentUser } from "../../../lib/serverStore";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(req) {
  try {
    const cookieStore = cookies();
    const { user, store } = await resolveCurrentUser(cookieStore, req.headers);
    let body = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const userId = body?.userId || user?.id;
    if (!userId) {
      return NextResponse.json({ error: "userId wajib diisi" }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const updatedPresence = {
      ...(store.presence || {}),
      [userId]: nowIso,
    };

    const updatedUsers = (store.users || []).map((u) =>
      u.id === userId ? { ...u, lastActiveAt: nowIso, lastSeen: nowIso } : u
    );

    await savePortalStore({
      presence: updatedPresence,
      users: updatedUsers,
    });

    return NextResponse.json({ ok: true, userId, lastActiveAt: nowIso });
  } catch (err) {
    console.error("Presence POST error:", err);
    return NextResponse.json({ error: "Gagal memperbarui status aktif" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const store = await loadPortalStore();
    const presenceMap = store.presence || {};
    const users = store.users || [];

    const enrichedUsers = users.map((user) => ({
      id: user.id,
      name: user.name,
      role: user.role,
      jabatan: user.jabatan || user.title || "",
      division: user.division,
      lastActiveAt: presenceMap[user.id] || user.lastActiveAt || user.lastSeen || null,
    }));

    return NextResponse.json({ users: enrichedUsers, presence: presenceMap });
  } catch (err) {
    console.error("Presence GET error:", err);
    return NextResponse.json({ error: "Gagal memuat status user" }, { status: 500 });
  }
}
