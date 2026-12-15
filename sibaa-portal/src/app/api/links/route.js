import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { resolveCurrentUser, savePortalStore } from "../../../lib/serverStore";
import { evaluateProfileCompleteness } from "../hris/route";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request) {
  const cookieStore = cookies();
  const { user, store } = await resolveCurrentUser(cookieStore, request?.headers);

  if (!user) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan masukkan PIN terlebih dahulu." },
      { status: 401 }
    );
  }

  const nowIso = new Date().toISOString();
  const updatedPresence = {
    ...(store.presence || {}),
    [user.id]: nowIso,
  };
  await savePortalStore({ presence: updatedPresence });

  const sanitizedUsers =
    user.role === "admin"
      ? store.users
      : store.users.map(({ pin, ...rest }) => rest);

  const myApprovedPayslipsCount = (store.payslips || []).filter(
    (p) => p.userId === user.id && p.status === "APPROVED"
  ).length;

  const rawProf = (store.hrisProfiles || []).find((p) => p.userId === user.id) || {};
  const mergedProf = {
    fullName: rawProf.fullName || user.name || "",
    jabatan: rawProf.jabatan || user.jabatan || user.title || "",
    bankName: rawProf.bankName || user.bankName || "",
    bankAccountNumber: rawProf.bankAccountNumber || user.bankAccountNumber || "",
    ...rawProf,
  };
  const hrisCompleteness = evaluateProfileCompleteness(mergedProf);

  return NextResponse.json(
    {
      currentUser: user,
      users: sanitizedUsers,
      presence: updatedPresence,
      links: store.links,
      messages: store.messages,
      notifications: store.notifications,
      divisions: store.divisions,
      deadlines: store.deadlines,
      tasks: store.tasks,
      payslips: user.role === "admin" ? store.payslips || [] : undefined,
      hrisProfiles: user.role === "admin" ? store.hrisProfiles || [] : undefined,
      attendance: user.role === "admin" ? store.attendance || [] : undefined,
      myApprovedPayslipsCount,
      hrisCompleteness,
      storage: store.storage,
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    }
  );
}

export async function POST(request) {
  const cookieStore = cookies();
  const { user, store } = await resolveCurrentUser(cookieStore, request?.headers);

  if (!user) {
    return NextResponse.json(
      { success: false, error: "Sesi berakhir. Silakan login ulang." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const {
      links,
      messages,
      notifications,
      divisions,
      deadlines,
      tasks,
      users,
      payslips,
      hrisProfiles,
      attendance,
      heartbeatOnly,
      actionType,
      targetDivision,
    } = body;

    const updatedPresence = {
      ...(store.presence || {}),
      [user.id]: new Date().toISOString(),
    };

    if (heartbeatOnly) {
      await savePortalStore({ presence: updatedPresence });
      return NextResponse.json({ success: true, presence: updatedPresence });
    }

    if (users !== undefined && user.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya Manajer Operasional (Admin) yang dapat mengelola user." },
        { status: 403 }
      );
    }

    if (divisions !== undefined && user.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya Manajer Operasional (Admin) yang dapat mengubah divisi." },
        { status: 403 }
      );
    }

    if (links !== undefined && user.role === "staff") {
      if (actionType === "delete_link" || actionType === "edit_link") {
        return NextResponse.json(
          { success: false, error: "Hanya Admin yang dapat mengubah atau menghapus tautan." },
          { status: 403 }
        );
      }
      if (targetDivision && targetDivision !== user.division) {
        return NextResponse.json(
          {
            success: false,
            error: `Anda hanya dapat menambahkan file untuk divisi ${user.division}.`,
          },
          { status: 403 }
        );
      }
    }

    if (tasks !== undefined) {
      if ((actionType === "delete_task" || actionType === "edit_task_title") && user.role !== "admin") {
        return NextResponse.json(
          { success: false, error: "Hanya Admin yang dapat menghapus task." },
          { status: 403 }
        );
      }
      if (
        actionType === "respond_task" &&
        user.role === "staff" &&
        targetDivision &&
        targetDivision !== user.division
      ) {
        return NextResponse.json(
          {
            success: false,
            error: `Hanya divisi ${targetDivision} yang dapat merespon task ini.`,
          },
          { status: 403 }
        );
      }
      if (
        actionType === "create_task" &&
        user.role === "staff" &&
        targetDivision &&
        targetDivision !== user.division
      ) {
        return NextResponse.json(
          {
            success: false,
            error: `Staf hanya dapat membuat task untuk divisinya sendiri (${user.division}).`,
          },
          { status: 403 }
        );
      }
    }

    if (deadlines !== undefined) {
      if (actionType === "delete_deadline" && user.role !== "admin") {
        return NextResponse.json(
          { success: false, error: "Hanya Admin yang dapat menghapus jadwal timeline." },
          { status: 403 }
        );
      }
      if (
        actionType === "add_deadline" &&
        user.role !== "admin" &&
        user.role !== "advisor"
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Hanya Admin atau Advisor yang dapat menambahkan jadwal timeline.",
          },
          { status: 403 }
        );
      }
    }

    if ((payslips !== undefined || hrisProfiles !== undefined || attendance !== undefined) && user.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Hanya Admin yang dapat memulihkan data slip gaji atau HRIS." },
        { status: 403 }
      );
    }

    await savePortalStore({
      users,
      divisions,
      links,
      messages,
      deadlines,
      tasks,
      notifications,
      payslips,
      hrisProfiles,
      attendance,
      presence: updatedPresence,
    });

    return NextResponse.json({ success: true, presence: updatedPresence });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
