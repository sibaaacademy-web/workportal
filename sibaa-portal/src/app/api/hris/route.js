import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { resolveCurrentUser, savePortalStore } from "../../../lib/serverStore";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const REQUIRED_PROFILE_FIELDS = [
  { key: "fullName", label: "Nama Lengkap" },
  { key: "nik", label: "NIK (KTP)" },
  { key: "birthPlace", label: "Tempat Lahir" },
  { key: "birthDate", label: "Tanggal Lahir" },
  { key: "gender", label: "Jenis Kelamin" },
  { key: "phone", label: "No. HP / WhatsApp" },
  { key: "currentAddress", label: "Alamat Domisili" },
  { key: "ktpAddress", label: "Alamat Sesuai KTP" },
  { key: "jabatan", label: "Jabatan" },
  { key: "employmentStatus", label: "Status Kepegawaian" },
  { key: "joinDate", label: "Tanggal Bergabung" },
  { key: "education", label: "Pendidikan Terakhir" },
  { key: "bankName", label: "Nama Bank" },
  { key: "bankAccountNumber", label: "Nomor Rekening" },
  { key: "emergencyContactName", label: "Nama Kontak Darurat" },
  { key: "emergencyContactPhone", label: "No. HP Kontak Darurat" },
];

export function evaluateProfileCompleteness(profile) {
  const missing = REQUIRED_PROFILE_FIELDS.filter(
    (f) => !profile || !String(profile[f.key] || "").trim()
  );
  const totalRequired = REQUIRED_PROFILE_FIELDS.length;
  const filledCount = totalRequired - missing.length;
  const percent = Math.round((filledCount / totalRequired) * 100);
  return {
    isComplete: missing.length === 0,
    filledCount,
    totalRequired,
    percent,
    missingFields: missing.map((m) => m.label),
  };
}

function buildMergedEmployeeProfile(userObj, rawProfile = {}) {
  const merged = {
    userId: userObj.id,
    employeeCode:
      rawProfile.employeeCode ||
      `SBA-${String(userObj.id || "").replace(/^usr-|^user-/, "").toUpperCase()}`,
    fullName: rawProfile.fullName || userObj.name || "",
    nik: rawProfile.nik || "",
    birthPlace: rawProfile.birthPlace || "",
    birthDate: rawProfile.birthDate || "",
    gender: rawProfile.gender || "",
    religion: rawProfile.religion || "",
    maritalStatus: rawProfile.maritalStatus || "",
    bloodType: rawProfile.bloodType || "",
    phone: rawProfile.phone || "",
    personalEmail: rawProfile.personalEmail || "",
    currentAddress: rawProfile.currentAddress || "",
    ktpAddress: rawProfile.ktpAddress || "",
    jabatan: rawProfile.jabatan || userObj.jabatan || userObj.title || "",
    division: rawProfile.division || userObj.division || "Umum",
    role: userObj.role || "staff",
    employmentStatus: rawProfile.employmentStatus || "Karyawan Tetap",
    joinDate: rawProfile.joinDate || "",
    education: rawProfile.education || "",
    japaneseCert: rawProfile.japaneseCert || "",
    bankName: rawProfile.bankName || userObj.bankName || "",
    bankAccountNumber:
      rawProfile.bankAccountNumber || userObj.bankAccountNumber || "",
    bankAccountHolder:
      rawProfile.bankAccountHolder ||
      userObj.bankAccountHolder ||
      rawProfile.fullName ||
      userObj.name ||
      "",
    emergencyContactName: rawProfile.emergencyContactName || "",
    emergencyContactRelation: rawProfile.emergencyContactRelation || "",
    emergencyContactPhone: rawProfile.emergencyContactPhone || "",
    updatedAt: rawProfile.updatedAt || null,
  };
  return {
    ...merged,
    completeness: evaluateProfileCompleteness(merged),
  };
}

function getWibDateAndTime() {
  const now = new Date();
  const dateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const timeStr = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(now)
    .replace(".", ":");
  return { dateStr, timeStr, iso: now.toISOString() };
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

    const users = store.users || [];
    const hrisProfiles = store.hrisProfiles || [];
    const attendance = store.attendance || [];
    const role = String(user.role || "").toLowerCase();

    const rawMyProfile = hrisProfiles.find((p) => p.userId === user.id) || {};
    const myProfile = buildMergedEmployeeProfile(user, rawMyProfile);

    const myAttendance = attendance
      .filter((a) => a.userId === user.id)
      .sort((a, b) => {
        const cmp = String(b.date || "").localeCompare(String(a.date || ""));
        if (cmp !== 0) return cmp;
        return String(b.updatedAt || b.createdAt || "").localeCompare(
          String(a.updatedAt || a.createdAt || "")
        );
      });

    const isPrivileged = role === "admin" || role === "advisor";

    const allEmployees = isPrivileged
      ? users.map((u) => {
          const { pin, ...safeU } = u;
          const foundProf = hrisProfiles.find((p) => p.userId === u.id) || {};
          return buildMergedEmployeeProfile(safeU, foundProf);
        })
      : undefined;

    const allAttendance = isPrivileged
      ? [...attendance].sort((a, b) => {
          const cmp = String(b.date || "").localeCompare(String(a.date || ""));
          if (cmp !== 0) return cmp;
          return String(b.updatedAt || b.createdAt || "").localeCompare(
            String(a.updatedAt || a.createdAt || "")
          );
        })
      : undefined;

    return NextResponse.json(
      {
        currentUser: user,
        myProfile,
        myAttendance,
        allEmployees,
        allAttendance,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    console.error("HRIS GET error:", err);
    return NextResponse.json(
      { error: "Gagal memuat data HRIS" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const cookieStore = cookies();
    const { user, store } = await resolveCurrentUser(cookieStore, req.headers);

    if (!user) {
      return NextResponse.json(
        { error: "Sesi berakhir. Silakan login ulang." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { action } = body;
    const role = String(user.role || "").toLowerCase();
    const { dateStr, timeStr, iso } = getWibDateAndTime();

    // 1. SIMPAN / EDIT DATA DIRI KARYAWAN
    if (action === "save_profile") {
      const targetUserId = body.targetUserId || user.id;
      if (targetUserId !== user.id && role !== "admin") {
        return NextResponse.json(
          {
            error:
              "Anda hanya dapat mengubah data diri Anda sendiri. Hubungi Admin untuk perubahan akun lain.",
          },
          { status: 403 }
        );
      }

      const targetUser = (store.users || []).find((u) => u.id === targetUserId);
      if (!targetUser) {
        return NextResponse.json(
          { error: "Data akun karyawan tidak ditemukan." },
          { status: 404 }
        );
      }

      const p = body.profile || {};
      const existingProfiles = [...(store.hrisProfiles || [])];
      const idx = existingProfiles.findIndex((item) => item.userId === targetUserId);

      const savedRecord = {
        userId: targetUserId,
        employeeCode:
          String(p.employeeCode || "").trim() ||
          existingProfiles[idx]?.employeeCode ||
          `SBA-${String(targetUserId).replace(/^usr-|^user-/, "").toUpperCase()}`,
        fullName: String(p.fullName || targetUser.name || "").trim(),
        nik: String(p.nik || "").trim(),
        birthPlace: String(p.birthPlace || "").trim(),
        birthDate: String(p.birthDate || "").trim(),
        gender: String(p.gender || "").trim(),
        religion: String(p.religion || "").trim(),
        maritalStatus: String(p.maritalStatus || "").trim(),
        bloodType: String(p.bloodType || "").trim(),
        phone: String(p.phone || "").trim(),
        personalEmail: String(p.personalEmail || "").trim(),
        currentAddress: String(p.currentAddress || "").trim(),
        ktpAddress: String(p.ktpAddress || "").trim(),
        jabatan: String(p.jabatan || targetUser.jabatan || targetUser.title || "").trim(),
        division:
          role === "admin" && p.division
            ? String(p.division).trim()
            : targetUser.division || "Umum",
        employmentStatus: String(p.employmentStatus || "Karyawan Tetap").trim(),
        joinDate: String(p.joinDate || "").trim(),
        education: String(p.education || "").trim(),
        japaneseCert: String(p.japaneseCert || "").trim(),
        bankName: String(p.bankName || "").trim(),
        bankAccountNumber: String(p.bankAccountNumber || "").trim(),
        bankAccountHolder:
          String(p.bankAccountHolder || "").trim() ||
          String(p.fullName || targetUser.name || "").trim(),
        emergencyContactName: String(p.emergencyContactName || "").trim(),
        emergencyContactRelation: String(p.emergencyContactRelation || "").trim(),
        emergencyContactPhone: String(p.emergencyContactPhone || "").trim(),
        updatedAt: iso,
        updatedBy: user.name,
      };

      if (idx >= 0) {
        existingProfiles[idx] = savedRecord;
      } else {
        existingProfiles.push(savedRecord);
      }

      // Sinkronkan jabatan & rekening ke tabel users agar terintegrasi dengan Slip Gaji
      const updatedUsers = (store.users || []).map((u) => {
        if (u.id !== targetUserId) return u;
        return {
          ...u,
          jabatan: savedRecord.jabatan || u.jabatan || u.title || "",
          bankName: savedRecord.bankName || u.bankName || "",
          bankAccountNumber:
            savedRecord.bankAccountNumber || u.bankAccountNumber || "",
          bankAccountHolder:
            savedRecord.bankAccountHolder || u.bankAccountHolder || u.name,
        };
      });

      await savePortalStore({
        hrisProfiles: existingProfiles,
        users: updatedUsers,
      });

      const merged = buildMergedEmployeeProfile(
        updatedUsers.find((u) => u.id === targetUserId) || targetUser,
        savedRecord
      );

      return NextResponse.json({
        ok: true,
        profile: merged,
      });
    }

    // 2. ABSEN MASUK / CATAT KEHADIRAN HARIAN
    if (action === "clock_in") {
      const targetDate = String(body.date || dateStr).trim();
      const status = String(body.status || "Hadir (WFO)").trim();
      const note = String(body.note || "").trim();
      const location = String(body.location || "Kantor Sibaa Yogyakarta").trim();

      const existingAttendance = [...(store.attendance || [])];
      const existingIdx = existingAttendance.findIndex(
        (a) => a.userId === user.id && a.date === targetDate
      );

      if (existingIdx >= 0) {
        existingAttendance[existingIdx] = {
          ...existingAttendance[existingIdx],
          status,
          location,
          note: note || existingAttendance[existingIdx].note,
          clockInTime: existingAttendance[existingIdx].clockInTime || timeStr,
          updatedAt: iso,
        };
      } else {
        existingAttendance.unshift({
          id: `att_${user.id}_${targetDate}`,
          userId: user.id,
          employeeName: user.name,
          division: user.division || "Umum",
          jabatan: user.jabatan || user.title || "",
          date: targetDate,
          status,
          clockInTime: timeStr,
          clockOutTime: "",
          location,
          note,
          createdAt: iso,
          updatedAt: iso,
        });
      }

      await savePortalStore({ attendance: existingAttendance });
      return NextResponse.json({
        ok: true,
        record: existingAttendance.find(
          (a) => a.userId === user.id && a.date === targetDate
        ),
      });
    }

    // 3. ABSEN PULANG (CLOCK OUT)
    if (action === "clock_out") {
      const targetDate = String(body.date || dateStr).trim();
      const note = String(body.note || "").trim();
      const existingAttendance = [...(store.attendance || [])];
      const existingIdx = existingAttendance.findIndex(
        (a) => a.userId === user.id && a.date === targetDate
      );

      if (existingIdx < 0) {
        return NextResponse.json(
          {
            error:
              "Anda belum melakukan Absen Masuk hari ini. Silakan klik Absen Masuk terlebih dahulu.",
          },
          { status: 400 }
        );
      }

      existingAttendance[existingIdx] = {
        ...existingAttendance[existingIdx],
        clockOutTime: timeStr,
        note: note
          ? existingAttendance[existingIdx].note
            ? `${existingAttendance[existingIdx].note} | Pulang: ${note}`
            : note
          : existingAttendance[existingIdx].note,
        updatedAt: iso,
      };

      await savePortalStore({ attendance: existingAttendance });
      return NextResponse.json({
        ok: true,
        record: existingAttendance[existingIdx],
      });
    }

    // 4. HAPUS LOG ABSENSI (KHUSUS ADMIN)
    if (action === "delete_attendance") {
      if (role !== "admin") {
        return NextResponse.json(
          { error: "Hanya Admin yang dapat menghapus log absensi." },
          { status: 403 }
        );
      }
      const id = String(body.id || "").trim();
      const filtered = (store.attendance || []).filter((a) => a.id !== id);
      await savePortalStore({ attendance: filtered });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Aksi HRIS tidak dikenal" }, { status: 400 });
  } catch (err) {
    console.error("HRIS POST error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses data HRIS" },
      { status: 500 }
    );
  }
}
