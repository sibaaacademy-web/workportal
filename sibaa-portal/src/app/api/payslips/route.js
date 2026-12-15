import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { resolveCurrentUser, savePortalStore } from "../../../lib/serverStore";
import { formatPeriodLabel } from "../../../lib/formatters";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getMonthlyWorkProgress(tasks = [], user, period) {
  const relevantTasks = tasks.filter((t) => {
    const taskPeriod =
      t.periodMonth ||
      (t.estimatedEndAt ? t.estimatedEndAt.slice(0, 7) : "") ||
      (t.createdAt ? t.createdAt.slice(0, 7) : "");
    if (taskPeriod !== period) return false;

    if (t.assigneeId && t.assigneeId === user.id) return true;
    if (t.assigneeName && t.assigneeName.toLowerCase() === user.name.toLowerCase()) {
      return true;
    }

    if (user.role === "admin") {
      return t.division === user.division || t.division === "Operasional";
    }
    return t.division === user.division;
  });

  const completed = relevantTasks.filter((t) =>
    ["done", "completed", "selesai"].includes(String(t.status || "").toLowerCase())
  ).length;

  const total = relevantTasks.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 100;
  return { completed, total, percent };
}

function getMonthlyAttendanceCount(attendance = [], userId, period) {
  const presentStatuses = ["Hadir (WFO)", "Remote (WFH)", "Dinas Luar"];
  const monthLogs = attendance.filter(
    (a) => a.userId === userId && String(a.date || "").startsWith(period)
  );
  const presentDays = monthLogs.filter((a) =>
    presentStatuses.includes(a.status)
  ).length;
  return {
    presentDays,
    loggedDays: monthLogs.length,
  };
}

export async function GET(req) {
  try {
    const cookieStore = cookies();
    const { user, store } = await resolveCurrentUser(cookieStore, req.headers);

    if (!user) {
      return NextResponse.json(
        { error: "Sesi pengguna tidak valid. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode");
    const role = String(user.role || "").toLowerCase();
    const payslips = store.payslips || [];
    const users = store.users || [];
    const tasks = store.tasks || [];
    const attendance = store.attendance || [];
    const hrisProfiles = store.hrisProfiles || [];

    // Preview progress kerja bulanan & absensi HRIS otomatis saat Admin/Advisor memilih staff & periode
    const previewUserId = searchParams.get("previewUserId");
    const previewPeriod = searchParams.get("previewPeriod");
    if (previewUserId && previewPeriod && (role === "admin" || role === "advisor")) {
      const targetUser = users.find((u) => u.id === previewUserId);
      if (targetUser) {
        const { pin, ...safeTarget } = targetUser;
        const hrisProf = hrisProfiles.find((p) => p.userId === previewUserId) || {};
        const progress = getMonthlyWorkProgress(tasks, safeTarget, previewPeriod);
        const hrisAttendance = getMonthlyAttendanceCount(
          attendance,
          previewUserId,
          previewPeriod
        );
        return NextResponse.json({
          progress,
          hrisAttendance,
          user: {
            ...safeTarget,
            jabatan: hrisProf.jabatan || safeTarget.jabatan || safeTarget.title || "",
            bankName: hrisProf.bankName || safeTarget.bankName || "",
            bankAccountNumber:
              hrisProf.bankAccountNumber || safeTarget.bankAccountNumber || "",
            bankAccountHolder:
              hrisProf.bankAccountHolder ||
              safeTarget.bankAccountHolder ||
              safeTarget.name,
          },
        });
      }
    }

    // Mode pengelolaan penuh untuk Admin & Advisor
    if (mode === "manage") {
      if (role !== "admin" && role !== "advisor") {
        return NextResponse.json(
          { error: "Akses ditolak: Hanya Admin dan Advisor yang dapat mengelola slip gaji" },
          { status: 403 }
        );
      }

      const eligibleEmployees = users
        .filter((u) =>
          ["staff", "manajer", "admin", "advisor"].includes(
            String(u.role || "").toLowerCase()
          )
        )
        .map(({ pin, ...rest }) => {
          const hrisProf = hrisProfiles.find((p) => p.userId === rest.id) || {};
          return {
            ...rest,
            jabatan: hrisProf.jabatan || rest.jabatan || rest.title || "",
            bankName: hrisProf.bankName || rest.bankName || "",
            bankAccountNumber:
              hrisProf.bankAccountNumber || rest.bankAccountNumber || "",
            bankAccountHolder:
              hrisProf.bankAccountHolder || rest.bankAccountHolder || rest.name,
          };
        });

      return NextResponse.json({
        currentUser: user,
        payslips: [...payslips].sort((a, b) => b.period.localeCompare(a.period)),
        employees: eligibleEmployees,
      });
    }

    // Mode pribadi: STRICT ISOLATION per user.id & hanya yang berstatus APPROVED
    const myApprovedPayslips = payslips
      .filter((p) => p.userId === user.id && p.status === "APPROVED")
      .sort((a, b) => b.period.localeCompare(a.period));

    return NextResponse.json({
      currentUser: user,
      payslips: myApprovedPayslips,
    });
  } catch (err) {
    console.error("Payslips GET error:", err);
    return NextResponse.json({ error: "Gagal memuat data slip gaji" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const cookieStore = cookies();
    const { user, store } = await resolveCurrentUser(cookieStore, req.headers);

    if (!user) {
      return NextResponse.json({ error: "Sesi berakhir. Silakan login ulang." }, { status: 401 });
    }

    const role = String(user.role || "").toLowerCase();
    if (role !== "admin" && role !== "advisor") {
      return NextResponse.json(
        { error: "Hanya Admin dan Advisor yang berwenang mengisi atau menyetujui slip gaji" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      userId,
      employeeName,
      jabatan,
      division,
      period,
      bankName,
      bankAccountNumber,
      bankAccountHolder,
      attendanceDays,
      workingDaysTotal,
      completedTasksCount,
      totalTasksCount,
      workProgressPercent,
      gajiPokok,
      tunjanganKinerja,
      reimburse,
      tunjanganBpjs,
      bonusLain,
      bonusLainNote,
      potonganItems = [],
      status = "DRAFT",
      notes = "",
    } = body;

    if (!userId || !period) {
      return NextResponse.json({ error: "Staff dan Periode Gaji wajib dipilih" }, { status: 400 });
    }

    const totalPendapatan =
      Number(gajiPokok || 0) +
      Number(tunjanganKinerja || 0) +
      Number(reimburse || 0) +
      Number(tunjanganBpjs || 0) +
      Number(bonusLain || 0);

    const cleanPotongan = Array.isArray(potonganItems)
      ? potonganItems.filter((p) => p && String(p.label || "").trim() !== "")
      : [];

    const totalPotongan = cleanPotongan.reduce(
      (acc, item) => acc + Number(item.amount || 0),
      0
    );

    const gajiBersih = Math.max(0, totalPendapatan - totalPotongan);
    const nowIso = new Date().toISOString();
    const approverName = `${user.name} (${user.title || user.role})`;

    const existingPayslips = [...(store.payslips || [])];
    const existingIndex = existingPayslips.findIndex(
      (p) => p.userId === userId && p.period === period
    );

    const payslipId =
      existingIndex >= 0
        ? existingPayslips[existingIndex].id
        : `slip_${userId}_${period}`;

    const record = {
      id: payslipId,
      userId,
      employeeName,
      jabatan: jabatan || "",
      division: division || "Umum",
      period,
      periodLabel: formatPeriodLabel(period),
      bankName: bankName || "",
      bankAccountNumber: bankAccountNumber || "",
      bankAccountHolder: bankAccountHolder || employeeName,
      attendanceDays: Number(attendanceDays || 0),
      workingDaysTotal: Number(workingDaysTotal || 22),
      completedTasksCount: Number(completedTasksCount || 0),
      totalTasksCount: Number(totalTasksCount || 0),
      workProgressPercent: Number(workProgressPercent || 0),
      gajiPokok: Number(gajiPokok || 0),
      tunjanganKinerja: Number(tunjanganKinerja || 0),
      reimburse: Number(reimburse || 0),
      tunjanganBpjs: Number(tunjanganBpjs || 0),
      bonusLain: Number(bonusLain || 0),
      bonusLainNote: bonusLainNote || "",
      potonganItems: cleanPotongan,
      totalPendapatan,
      totalPotongan,
      gajiBersih,
      status: status === "APPROVED" ? "APPROVED" : "DRAFT",
      notes,
      createdBy:
        existingIndex >= 0 ? existingPayslips[existingIndex].createdBy : approverName,
      approvedBy:
        status === "APPROVED" ? approverName : existingPayslips[existingIndex]?.approvedBy,
      approvedAt:
        status === "APPROVED" ? nowIso : existingPayslips[existingIndex]?.approvedAt,
      updatedAt: nowIso,
    };

    if (existingIndex >= 0) {
      existingPayslips[existingIndex] = record;
    } else {
      existingPayslips.push(record);
    }

    const updatedUsers = (store.users || []).map((u) => {
      if (u.id !== userId) return u;
      return {
        ...u,
        jabatan: jabatan || u.jabatan || u.title || "",
        bankName: bankName || u.bankName || "",
        bankAccountNumber: bankAccountNumber || u.bankAccountNumber || "",
        bankAccountHolder: bankAccountHolder || u.bankAccountHolder || u.name,
        baseSalaryDefault: Number(gajiPokok || u.baseSalaryDefault || 0),
      };
    });

    let updatedNotifications = store.notifications || [];
    if (record.status === "APPROVED") {
      updatedNotifications = [
        {
          id: `notif-payslip-${Date.now()}`,
          action: "payslip_approved",
          targetUserId: userId,
          title: `Slip Gaji ${record.periodLabel} (${record.employeeName})`,
          division: record.division,
          timestamp: nowIso,
        },
        ...updatedNotifications,
      ].slice(0, 30);
    }

    await savePortalStore({
      payslips: existingPayslips,
      users: updatedUsers,
      notifications: updatedNotifications,
    });

    return NextResponse.json({ ok: true, payslip: record });
  } catch (err) {
    console.error("Payslips POST error:", err);
    return NextResponse.json({ error: "Gagal menyimpan slip gaji" }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const cookieStore = cookies();
    const { user, store } = await resolveCurrentUser(cookieStore, req.headers);
    if (!user || String(user.role || "").toLowerCase() !== "admin") {
      return NextResponse.json({ error: "Hanya Admin yang dapat menghapus slip gaji" }, { status: 403 });
    }
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID slip wajib diisi" }, { status: 400 });
    }
    const filtered = (store.payslips || []).filter((p) => p.id !== id);
    await savePortalStore({ payslips: filtered });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: "Gagal menghapus slip gaji" }, { status: 500 });
  }
}
