"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Clock,
  CheckCircle2,
  UserCheck,
  Database,
  FileSpreadsheet,
  Download,
  AlertCircle,
  LogIn,
  LogOut,
  Save,
  Search,
  Pencil,
  X,
  Trash2,
  Users,
  CalendarDays,
  Building2,
  Phone,
  CreditCard,
  ShieldAlert,
} from "lucide-react";
import { formatPeriodLabel } from "../lib/formatters";
import {
  downloadCsvSpreadsheet,
  downloadExcelSpreadsheet,
} from "../lib/spreadsheetExport";

const ATTENDANCE_STATUS_OPTIONS = [
  "Hadir (WFO)",
  "Remote (WFH)",
  "Dinas Luar",
  "Izin",
  "Sakit",
];

function getTodayWibDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function HrisView({ currentUser, divisions = [], onProfileUpdated }) {
  const isAdmin = currentUser?.role === "admin";
  const isPrivileged =
    currentUser?.role === "admin" || currentUser?.role === "advisor";

  const [activeTab, setActiveTab] = useState("attendance"); // "attendance" | "profile" | "database"
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const getAuthHeaders = (extra = {}) => {
    const headers = { ...extra };
    if (currentUser?.id) {
      headers["x-user-id"] = currentUser.id;
      headers["x-user-role"] = currentUser.role || "staff";
    }
    return headers;
  };

  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [myProfile, setMyProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({});
  const [myAttendance, setMyAttendance] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);
  const [allAttendance, setAllAttendance] = useState([]);

  // Attendance form state
  const [attStatus, setAttStatus] = useState("Hadir (WFO)");
  const [attLocation, setAttLocation] = useState("Kantor Sibaa Yogyakarta");
  const [attNote, setAttNote] = useState("");
  const [attFilterMonth, setAttFilterMonth] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [teamAttSearch, setTeamAttSearch] = useState("");

  // Admin Database Karyawan state
  const [dbSearch, setDbSearch] = useState("");
  const [dbDivisionFilter, setDbDivisionFilter] = useState("ALL");
  const [dbStatusFilter, setDbStatusFilter] = useState("ALL"); // "ALL" | "COMPLETE" | "INCOMPLETE"
  const [adminEditingEmp, setAdminEditingEmp] = useState(null);
  const [adminEditForm, setAdminEditForm] = useState({});

  const buildHeaders = () => {
    const h = { "Content-Type": "application/json" };
    if (currentUser?.id) {
      h["x-user-id"] = currentUser.id;
      h["x-user-role"] = currentUser.role || "";
    }
    return h;
  };

  const loadHrisData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/hris", {
        headers: buildHeaders(),
        cache: "no-store",
      });
      const data = await res.json();
      if (data.myProfile) {
        setMyProfile(data.myProfile);
        setProfileForm(data.myProfile);
        if (onProfileUpdated && data.myProfile.completeness) {
          onProfileUpdated(data.myProfile.completeness);
        }
      }
      if (data.myAttendance) setMyAttendance(data.myAttendance);
      if (data.allEmployees) setAllEmployees(data.allEmployees);
      if (data.allAttendance) setAllAttendance(data.allAttendance);
    } catch {
      setErrorMsg("Gagal memuat data HRIS dari server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.id) {
      loadHrisData();
    }
  }, [currentUser?.id]);

  const todayDate = getTodayWibDate();
  const todayRecord = useMemo(
    () => myAttendance.find((a) => a.date === todayDate) || null,
    [myAttendance, todayDate]
  );

  // Statistik absensi pribadi bulan terpilih
  const myMonthlyAttendanceStats = useMemo(() => {
    const logs = myAttendance.filter((a) =>
      String(a.date || "").startsWith(attFilterMonth)
    );
    const wfo = logs.filter((a) => a.status === "Hadir (WFO)").length;
    const wfh = logs.filter((a) => a.status === "Remote (WFH)").length;
    const dinas = logs.filter((a) => a.status === "Dinas Luar").length;
    const izinSakit = logs.filter(
      (a) => a.status === "Izin" || a.status === "Sakit"
    ).length;
    return {
      logs,
      totalPresent: wfo + wfh + dinas,
      wfo,
      wfh,
      dinas,
      izinSakit,
    };
  }, [myAttendance, attFilterMonth]);

  // Filter log absensi seluruh tim (Admin / Advisor)
  const filteredTeamAttendance = useMemo(() => {
    const q = teamAttSearch.trim().toLowerCase();
    return allAttendance.filter((a) => {
      if (!String(a.date || "").startsWith(attFilterMonth)) return false;
      if (q) {
        const hay = `${a.employeeName} ${a.division} ${a.status} ${a.location} ${a.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allAttendance, attFilterMonth, teamAttSearch]);

  // Filter database seluruh karyawan (Khusus Admin)
  const filteredEmployeesDb = useMemo(() => {
    const q = dbSearch.trim().toLowerCase();
    return allEmployees.filter((emp) => {
      if (dbDivisionFilter !== "ALL" && emp.division !== dbDivisionFilter) {
        return false;
      }
      if (dbStatusFilter === "COMPLETE" && !emp.completeness?.isComplete) {
        return false;
      }
      if (dbStatusFilter === "INCOMPLETE" && emp.completeness?.isComplete) {
        return false;
      }
      if (q) {
        const hay = `${emp.fullName} ${emp.nik} ${emp.jabatan} ${emp.division} ${emp.phone} ${emp.employeeCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEmployees, dbSearch, dbDivisionFilter, dbStatusFilter]);

  const handleClockIn = async () => {
    setSubmitting(true);
    setFeedback("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/hris", {
        method: "POST",
        headers: buildHeaders(),
        body: JSON.stringify({
          action: "clock_in",
          date: todayDate,
          status: attStatus,
          location: attLocation,
          note: attNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mencatat absen masuk");
      await loadHrisData();
      setAttNote("");
      setFeedback(
        `Absen masuk (${attStatus}) berhasil tercatat pada pukul ${data.record?.clockInTime || ""} WIB!`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClockOut = async () => {
    setSubmitting(true);
    setFeedback("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/hris", {
        method: "POST",
        headers: buildHeaders(),
        body: JSON.stringify({
          action: "clock_out",
          date: todayDate,
          note: attNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mencatat absen pulang");
      await loadHrisData();
      setAttNote("");
      setFeedback(
        `Absen pulang berhasil tercatat pada pukul ${data.record?.clockOutTime || ""} WIB!`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAttendance = async (record) => {
    if (!isAdmin) return;
    if (!window.confirm(`Hapus log absensi ${record.employeeName} tanggal ${record.date}?`)) return;
    const res = await fetch("/api/hris", {
      method: "POST",
      headers: buildHeaders(),
      body: JSON.stringify({ action: "delete_attendance", id: record.id }),
    });
    if (res.ok) {
      await loadHrisData();
      setFeedback("Log absensi dihapus.");
    }
  };

  const handleSaveOwnProfile = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/hris", {
        method: "POST",
        headers: buildHeaders(),
        body: JSON.stringify({
          action: "save_profile",
          targetUserId: currentUser.id,
          profile: profileForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan biodata");
      await loadHrisData();
      setFeedback(
        data.profile?.completeness?.isComplete
          ? "Biodata karyawan Anda berhasil disimpan dan sudah 100% lengkap!"
          : `Data diri tersimpan (${data.profile?.completeness?.percent || 0}% lengkap). Lengkapi kolom wajib yang tersisa.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAdminEditEmployee = async (e) => {
    e.preventDefault();
    if (!isAdmin || !adminEditingEmp) return;
    setSubmitting(true);
    setFeedback("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/hris", {
        method: "POST",
        headers: buildHeaders(),
        body: JSON.stringify({
          action: "save_profile",
          targetUserId: adminEditingEmp.userId,
          profile: adminEditForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui data karyawan");
      await loadHrisData();
      setAdminEditingEmp(null);
      setFeedback(`Database karyawan "${adminEditForm.fullName}" berhasil diperbarui!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportEmployeesExcel = () => {
    const headers = [
      "No",
      "ID Karyawan",
      "Nama Lengkap",
      "NIK (KTP)",
      "Tempat Lahir",
      "Tanggal Lahir",
      "Jenis Kelamin",
      "Agama",
      "Status Pernikahan",
      "Gol. Darah",
      "No. HP / WhatsApp",
      "Email Pribadi",
      "Alamat Domisili",
      "Alamat KTP",
      "Divisi",
      "Jabatan",
      "Status Kepegawaian",
      "Tanggal Bergabung",
      "Pendidikan Terakhir",
      "Sertifikasi Bahasa Jepang",
      "Bank",
      "No. Rekening",
      "Atas Nama Rekening",
      "Kontak Darurat",
      "Hubungan Kontak Darurat",
      "No. HP Kontak Darurat",
      "Kelengkapan Data (%)",
    ];

    const rows = filteredEmployeesDb.map((e, idx) => [
      idx + 1,
      e.employeeCode || "-",
      e.fullName || "-",
      e.nik || "-",
      e.birthPlace || "-",
      e.birthDate || "-",
      e.gender || "-",
      e.religion || "-",
      e.maritalStatus || "-",
      e.bloodType || "-",
      e.phone || "-",
      e.personalEmail || "-",
      e.currentAddress || "-",
      e.ktpAddress || "-",
      e.division || "-",
      e.jabatan || "-",
      e.employmentStatus || "-",
      e.joinDate || "-",
      e.education || "-",
      e.japaneseCert || "-",
      e.bankName || "-",
      e.bankAccountNumber || "-",
      e.bankAccountHolder || "-",
      e.emergencyContactName || "-",
      e.emergencyContactRelation || "-",
      e.emergencyContactPhone || "-",
      `${e.completeness?.percent ?? 0}%`,
    ]);

    downloadExcelSpreadsheet({
      filename: `Database-Karyawan-HRIS-Sibaa-Academy-${new Date()
        .toISOString()
        .slice(0, 10)}.xls`,
      sheets: [
        {
          name: "Database Karyawan",
          title: "DATABASE DATA DIRI KARYAWAN — SIBAA ACADEMY",
          subtitle: `Lembaga Pelatihan Bahasa Jepang • Diekspor pada ${new Date().toLocaleDateString(
            "id-ID"
          )}`,
          headers,
          rows,
        },
      ],
    });
  };

  const handleExportEmployeesCsv = () => {
    const headers = [
      "No",
      "ID Karyawan",
      "Nama Lengkap",
      "NIK (KTP)",
      "Tempat Lahir",
      "Tanggal Lahir",
      "Jenis Kelamin",
      "Agama",
      "Status Pernikahan",
      "Gol. Darah",
      "No. HP / WhatsApp",
      "Email Pribadi",
      "Alamat Domisili",
      "Alamat KTP",
      "Divisi",
      "Jabatan",
      "Status Kepegawaian",
      "Tanggal Bergabung",
      "Pendidikan Terakhir",
      "Sertifikasi Bahasa Jepang",
      "Bank",
      "No. Rekening",
      "Atas Nama Rekening",
      "Kontak Darurat",
      "Hubungan",
      "No. HP Darurat",
      "Kelengkapan Data (%)",
    ];
    const rows = filteredEmployeesDb.map((e, idx) => [
      idx + 1,
      e.employeeCode || "-",
      e.fullName || "-",
      e.nik || "-",
      e.birthPlace || "-",
      e.birthDate || "-",
      e.gender || "-",
      e.religion || "-",
      e.maritalStatus || "-",
      e.bloodType || "-",
      e.phone || "-",
      e.personalEmail || "-",
      e.currentAddress || "-",
      e.ktpAddress || "-",
      e.division || "-",
      e.jabatan || "-",
      e.employmentStatus || "-",
      e.joinDate || "-",
      e.education || "-",
      e.japaneseCert || "-",
      e.bankName || "-",
      e.bankAccountNumber || "-",
      e.bankAccountHolder || "-",
      e.emergencyContactName || "-",
      e.emergencyContactRelation || "-",
      e.emergencyContactPhone || "-",
      `${e.completeness?.percent ?? 0}%`,
    ]);
    downloadCsvSpreadsheet({
      filename: `Database-Karyawan-HRIS-Sibaa-Academy-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`,
      headers,
      rows,
    });
  };

  const handleExportAttendanceExcel = () => {
    const headers = [
      "No",
      "Tanggal",
      "Nama Karyawan",
      "Divisi",
      "Jabatan",
      "Status Kehadiran",
      "Jam Masuk (WIB)",
      "Jam Pulang (WIB)",
      "Lokasi",
      "Catatan",
    ];
    const rows = filteredTeamAttendance.map((a, idx) => [
      idx + 1,
      a.date,
      a.employeeName,
      a.division || "-",
      a.jabatan || "-",
      a.status,
      a.clockInTime || "-",
      a.clockOutTime || "-",
      a.location || "-",
      a.note || "-",
    ]);
    downloadExcelSpreadsheet({
      filename: `Rekap-Absensi-Sibaa-Academy-${attFilterMonth}.xls`,
      sheets: [
        {
          name: `Absensi ${attFilterMonth}`,
          title: `REKAP ABSENSI KARYAWAN — ${formatPeriodLabel(attFilterMonth).toUpperCase()}`,
          subtitle: "Sibaa Academy • Lembaga Pelatihan Bahasa Jepang",
          headers,
          rows,
        },
      ],
    });
  };

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-10 text-center text-sm text-slate-500">
        Memuat sistem HRIS & Absensi Sibaa Academy...
      </div>
    );
  }

  const completeness = myProfile?.completeness || {
    isComplete: false,
    percent: 0,
    filledCount: 0,
    totalRequired: 16,
    missingFields: [],
  };

  return (
    <div className="space-y-6">
      {/* Header Banner HRIS */}
      <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="rounded-full bg-[#73A270]/15 px-3 py-1 text-xs font-bold text-[#5B8758]">
              Human Resource Information System (HRIS) • Sibaa Academy
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#1E293B]">
              HRIS, Absensi & Data Diri Karyawan
            </h1>
            <p className="text-xs text-slate-500">
              Catat absensi harian (masuk & pulang) dan kelola biodata wajib kepegawaian Anda secara mandiri.
            </p>
          </div>

          {/* Sub-Tab Switcher */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/80 bg-[#F8FAF8] p-1.5 self-start">
            <button
              type="button"
              onClick={() => setActiveTab("attendance")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                activeTab === "attendance"
                  ? "bg-[#73A270] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Absensi Harian</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                activeTab === "profile"
                  ? "bg-[#73A270] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Data Diri Saya</span>
              {!completeness.isComplete && (
                <span className="rounded-full bg-[#FF6337] px-2 py-0.5 text-[10px] font-extrabold text-white">
                  Wajib
                </span>
              )}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab("database")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                  activeTab === "database"
                    ? "bg-[#1E293B] text-white shadow-sm"
                    : "text-slate-600 hover:text-[#1E293B]"
                }`}
              >
                <Database className="w-4 h-4 text-[#FF6337]" />
                <span>Database Karyawan (Admin)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pengingat Data Diri Wajib Belum Lengkap */}
      {!completeness.isComplete && activeTab !== "profile" && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#FF6337]/40 bg-[#FF6337]/10 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6337]" />
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-[#1E293B]">
                Data Diri Karyawan Anda Baru Terisi {completeness.percent}% ({completeness.filledCount}/{completeness.totalRequired} kolom wajib)
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Seluruh karyawan wajib melengkapi biodata kepegawaian (NIK, alamat, kontak darurat, dan rekening).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className="shrink-0 rounded-xl bg-[#FF6337] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#E54E24]"
          >
            Lengkapi Data Diri →
          </button>
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-[#73A270] bg-[#73A270]/10 px-5 py-3.5 text-xs font-bold text-[#1E293B]">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl border border-red-300 bg-red-50 px-5 py-3.5 text-xs font-bold text-red-700">
          {errorMsg}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: ABSENSI HARIAN KARYAWAN                                    */}
      {/* ================================================================= */}
      {activeTab === "attendance" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Panel Clock In / Clock Out Hari Ini */}
            <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm space-y-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#73A270]">
                    Presensi Harian Real-Time (WIB)
                  </span>
                  <h2 className="text-lg font-extrabold text-[#1E293B]">
                    Tanggal:{" "}
                    {new Date(todayDate + "T00:00:00").toLocaleDateString("id-ID", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                    todayRecord
                      ? todayRecord.clockOutTime
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-blue-100 text-blue-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {todayRecord
                    ? todayRecord.clockOutTime
                      ? "Selesai Kerja Hari Ini"
                      : `Sudah Masuk (${todayRecord.clockInTime} WIB)`
                    : "Belum Absen Masuk"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Status Kehadiran Hari Ini
                  </label>
                  <select
                    value={attStatus}
                    onChange={(e) => setAttStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAF8] px-3.5 py-2.5 text-xs font-bold text-[#1E293B]"
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Lokasi / Unit Kerja
                  </label>
                  <input
                    type="text"
                    value={attLocation}
                    onChange={(e) => setAttLocation(e.target.value)}
                    placeholder="Contoh: Kantor Sibaa Yogyakarta / WFH"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    Catatan Kehadiran / Agenda Singkat (Opsional)
                  </label>
                  <input
                    type="text"
                    value={attNote}
                    onChange={(e) => setAttNote(e.target.value)}
                    placeholder="Contoh: Mengajar kelas N4 pagi, atau keterangan izin/sakit..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleClockIn}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#73A270] px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md hover:bg-[#5B8758] disabled:opacity-50 transition"
                >
                  <LogIn className="w-4 h-4" />
                  <span>
                    {todayRecord
                      ? "Perbarui Status / Absen Masuk"
                      : "Absen Masuk Sekarang"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={submitting || !todayRecord}
                  onClick={handleClockOut}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#FF6337] px-5 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md hover:bg-[#E54E24] disabled:opacity-40 transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>
                    {todayRecord?.clockOutTime
                      ? `Perbarui Absen Pulang (${todayRecord.clockOutTime})`
                      : "Absen Pulang Sekarang"}
                  </span>
                </button>
              </div>
            </div>

            {/* Rekap Kehadiran Bulan Ini */}
            <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#73A270]">
                    Rekap Kehadiran Saya
                  </span>
                  <input
                    type="month"
                    value={attFilterMonth}
                    onChange={(e) => setAttFilterMonth(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-[#F8FAF8] px-2.5 py-1 text-xs font-bold text-[#1E293B]"
                  />
                </div>

                <div className="rounded-2xl bg-[#1E293B] p-4 text-white mb-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7BB092]">
                    Total Hari Hadir ({formatPeriodLabel(attFilterMonth)})
                  </p>
                  <p className="mt-1 text-3xl font-black">
                    {myMonthlyAttendanceStats.totalPresent}{" "}
                    <span className="text-xs font-normal text-slate-300">Hari</span>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    Otomatis tersinkron ke perhitungan Slip Gaji bulanan
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#F8FAF8] p-3 border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Hadir (WFO)</span>
                    <span className="text-base font-extrabold text-[#1E293B]">
                      {myMonthlyAttendanceStats.wfo} Hari
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F8FAF8] p-3 border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Remote (WFH)</span>
                    <span className="text-base font-extrabold text-blue-600">
                      {myMonthlyAttendanceStats.wfh} Hari
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F8FAF8] p-3 border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Dinas Luar</span>
                    <span className="text-base font-extrabold text-[#73A270]">
                      {myMonthlyAttendanceStats.dinas} Hari
                    </span>
                  </div>
                  <div className="rounded-xl bg-[#F8FAF8] p-3 border border-slate-100">
                    <span className="text-slate-500 block text-[11px]">Izin / Sakit</span>
                    <span className="text-base font-extrabold text-[#FF6337]">
                      {myMonthlyAttendanceStats.izinSakit} Hari
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Riwayat Absensi Pribadi Bulan Terpilih */}
          <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#73A270]" />
                <h3 className="text-sm font-extrabold text-[#1E293B]">
                  Riwayat Absensi Saya — {formatPeriodLabel(attFilterMonth)}
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                {myMonthlyAttendanceStats.logs.length} Catatan
              </span>
            </div>

            {myMonthlyAttendanceStats.logs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Belum ada catatan absensi pada bulan {formatPeriodLabel(attFilterMonth)}.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAF8] text-[11px] font-extrabold uppercase text-slate-500">
                      <th className="px-3 py-3">Tanggal</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Jam Masuk</th>
                      <th className="px-3 py-3">Jam Pulang</th>
                      <th className="px-3 py-3">Lokasi</th>
                      <th className="px-3 py-3">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myMonthlyAttendanceStats.logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-3 font-bold text-[#1E293B]">{log.date}</td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              log.status === "Hadir (WFO)"
                                ? "bg-emerald-100 text-emerald-700"
                                : log.status === "Remote (WFH)"
                                ? "bg-blue-100 text-blue-700"
                                : log.status === "Dinas Luar"
                                ? "bg-purple-100 text-purple-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-semibold text-slate-700">
                          {log.clockInTime || "-"} WIB
                        </td>
                        <td className="px-3 py-3 font-semibold text-slate-700">
                          {log.clockOutTime ? `${log.clockOutTime} WIB` : "-"}
                        </td>
                        <td className="px-3 py-3 text-slate-600">{log.location || "-"}</td>
                        <td className="px-3 py-3 text-slate-500">{log.note || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Monitor Absensi Seluruh Karyawan (Untuk Admin & Advisor) */}
          {isPrivileged && (
            <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#FF6337]" />
                  <h3 className="text-sm font-extrabold text-[#1E293B]">
                    Pantauan Log Absensi Seluruh Tim — {formatPeriodLabel(attFilterMonth)}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={teamAttSearch}
                      onChange={(e) => setTeamAttSearch(e.target.value)}
                      placeholder="Cari nama / status..."
                      className="rounded-xl border border-slate-200 bg-[#F8FAF8] pl-8 pr-3 py-2 text-xs text-[#1E293B]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={filteredTeamAttendance.length === 0}
                    onClick={handleExportAttendanceExcel}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#73A270] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#5B8758] disabled:opacity-40"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Unduh Rekap Absensi (.xls)</span>
                  </button>
                </div>
              </div>

              {filteredTeamAttendance.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Belum ada catatan absensi tim pada periode ini.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F8FAF8] text-[11px] font-extrabold uppercase text-slate-500">
                        <th className="px-3 py-3">Tanggal</th>
                        <th className="px-3 py-3">Karyawan</th>
                        <th className="px-3 py-3">Divisi</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3">Masuk</th>
                        <th className="px-3 py-3">Pulang</th>
                        <th className="px-3 py-3">Lokasi & Catatan</th>
                        {isAdmin && <th className="px-3 py-3 text-center">Hapus</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTeamAttendance.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-3 font-semibold text-slate-700 whitespace-nowrap">
                            {item.date}
                          </td>
                          <td className="px-3 py-3 font-bold text-[#1E293B]">
                            {item.employeeName}
                          </td>
                          <td className="px-3 py-3 text-slate-600">{item.division}</td>
                          <td className="px-3 py-3">
                            <span className="rounded-full bg-[#73A270]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#5B8758]">
                              {item.status}
                            </span>
                          </td>
                          <td className="px-3 py-3 font-semibold text-slate-700">
                            {item.clockInTime || "-"}
                          </td>
                          <td className="px-3 py-3 font-semibold text-slate-700">
                            {item.clockOutTime || "-"}
                          </td>
                          <td className="px-3 py-3 text-slate-500">
                            {item.location}
                            {item.note ? ` • ${item.note}` : ""}
                          </td>
                          {isAdmin && (
                            <td className="px-3 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteAttendance(item)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: DATA DIRI KARYAWAN (WAJIB DIISI & DAPAT DIEDIT MANDIRI)     */}
      {/* ================================================================= */}
      {activeTab === "profile" && (
        <form
          onSubmit={handleSaveOwnProfile}
          className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 sm:p-8 shadow-sm space-y-7"
        >
          {/* Status Kelengkapan Biodata */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#F8FAF8] border border-[#7BB092]/30 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#5B8758]">
                  Kelengkapan Biodata Wajib Karyawan
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    completeness.isComplete
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {completeness.percent}% Lengkap
                </span>
              </div>
              <p className="text-xs text-slate-500">
                ID Karyawan: <strong className="text-[#1E293B]">{profileForm.employeeCode}</strong> •
                Anda dapat memperbarui data diri Anda kapan saja di halaman ini.
              </p>
              {!completeness.isComplete && completeness.missingFields?.length > 0 && (
                <p className="text-[11px] font-semibold text-[#FF6337] pt-1">
                  Belum terisi: {completeness.missingFields.join(", ")}
                </p>
              )}
            </div>

            <div className="w-full sm:w-48">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#73A270] transition-all"
                  style={{ width: `${completeness.percent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Bagian A: Identitas Pribadi */}
          <div>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-[#73A270]">
              <UserCheck className="w-4 h-4" />
              <span>A. Identitas Pribadi (Sesuai KTP)</span>
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.fullName || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, fullName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nomor Induk Kependudukan (NIK) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="16 digit NIK KTP"
                  value={profileForm.nik || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, nik: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Jenis Kelamin *
                </label>
                <select
                  required
                  value={profileForm.gender || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, gender: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1E293B]"
                >
                  <option value="">-- Pilih --</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tempat Lahir *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Yogyakarta"
                  value={profileForm.birthPlace || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, birthPlace: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tanggal Lahir *
                </label>
                <input
                  type="date"
                  required
                  value={profileForm.birthDate || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, birthDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Agama
                </label>
                <select
                  value={profileForm.religion || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, religion: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-[#1E293B]"
                >
                  <option value="">-- Pilih --</option>
                  <option value="Islam">Islam</option>
                  <option value="Kristen">Kristen</option>
                  <option value="Katolik">Katolik</option>
                  <option value="Hindu">Hindu</option>
                  <option value="Buddha">Buddha</option>
                  <option value="Konghucu">Konghucu</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Status Pernikahan
                </label>
                <select
                  value={profileForm.maritalStatus || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      maritalStatus: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-[#1E293B]"
                >
                  <option value="">-- Pilih --</option>
                  <option value="Belum Menikah">Belum Menikah</option>
                  <option value="Menikah">Menikah</option>
                  <option value="Cerai">Cerai</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Golongan Darah
                </label>
                <select
                  value={profileForm.bloodType || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, bloodType: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-[#1E293B]"
                >
                  <option value="">-- Pilih --</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="AB">AB</option>
                  <option value="O">O</option>
                </select>
              </div>
            </div>
          </div>

          {/* Bagian B: Kontak & Alamat */}
          <div className="border-t border-slate-100 pt-6">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-[#73A270]">
              <Phone className="w-4 h-4" />
              <span>B. Kontak & Alamat Tempat Tinggal</span>
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nomor HP / WhatsApp Aktif *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 081234567890"
                  value={profileForm.phone || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Email Pribadi
                </label>
                <input
                  type="email"
                  placeholder="nama@email.com"
                  value={profileForm.personalEmail || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      personalEmail: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Alamat Domisili Sekarang *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Alamat lengkap tempat tinggal saat ini..."
                  value={profileForm.currentAddress || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      currentAddress: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Alamat Lengkap Sesuai KTP *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Alamat sesuai kartu identitas..."
                  value={profileForm.ktpAddress || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, ktpAddress: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-[#1E293B]"
                />
              </div>
            </div>
          </div>

          {/* Bagian C: Data Kepegawaian & Pendidikan */}
          <div className="border-t border-slate-100 pt-6">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-[#73A270]">
              <Building2 className="w-4 h-4" />
              <span>C. Data Kepegawaian & Kompetensi</span>
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Divisi Kerja
                </label>
                <input
                  type="text"
                  disabled
                  value={profileForm.division || currentUser?.division || ""}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Jabatan / Posisi *
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.jabatan || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, jabatan: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Status Kepegawaian *
                </label>
                <select
                  required
                  value={profileForm.employmentStatus || "Karyawan Tetap"}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      employmentStatus: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1E293B]"
                >
                  <option value="Karyawan Tetap">Karyawan Tetap</option>
                  <option value="Karyawan Kontrak (PKWT)">Karyawan Kontrak (PKWT)</option>
                  <option value="Paruh Waktu / Part-Time">Paruh Waktu / Part-Time</option>
                  <option value="Mitra Pengajar / Sensei">Mitra Pengajar / Sensei</option>
                  <option value="Magang / Internship">Magang / Internship</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Tanggal Mulai Bergabung *
                </label>
                <input
                  type="date"
                  required
                  value={profileForm.joinDate || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, joinDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Pendidikan Terakhir & Jurusan *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: S1 Sastra Jepang UGM"
                  value={profileForm.education || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, education: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Sertifikasi Bahasa Jepang (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: JLPT N2 / JFT-Basic A2"
                  value={profileForm.japaneseCert || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      japaneseCert: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>
            </div>
          </div>

          {/* Bagian D: Rekening Gaji & Kontak Darurat */}
          <div className="border-t border-slate-100 pt-6">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-[#73A270]">
              <CreditCard className="w-4 h-4" />
              <span>D. Rekening Penerimaan Gaji & Kontak Darurat</span>
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Bank *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: BCA / Mandiri / BNI / BRI"
                  value={profileForm.bankName || ""}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, bankName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nomor Rekening *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nomor rekening aktif"
                  value={profileForm.bankAccountNumber || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      bankAccountNumber: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Atas Nama Rekening
                </label>
                <input
                  type="text"
                  placeholder="Nama sesuai buku tabungan"
                  value={profileForm.bankAccountHolder || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      bankAccountHolder: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nama Kontak Darurat (Keluarga) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Nama keluarga terdekat"
                  value={profileForm.emergencyContactName || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      emergencyContactName: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Hubungan Kontak Darurat
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Orang Tua / Pasangan / Saudara"
                  value={profileForm.emergencyContactRelation || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      emergencyContactRelation: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  No. HP Kontak Darurat *
                </label>
                <input
                  type="text"
                  required
                  placeholder="08xxxxxxxxxx"
                  value={profileForm.emergencyContactPhone || ""}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      emergencyContactPhone: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-[#1E293B]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <p className="text-[11px] text-slate-400">
              Terakhir diperbarui:{" "}
              {myProfile?.updatedAt
                ? new Date(myProfile.updatedAt).toLocaleString("id-ID")
                : "Belum pernah disimpan"}
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#73A270] px-6 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md hover:bg-[#5B8758] disabled:opacity-50 transition"
            >
              <Save className="w-4 h-4" />
              <span>{submitting ? "Menyimpan..." : "Simpan & Perbarui Data Diri"}</span>
            </button>
          </div>
        </form>
      )}

      {/* ================================================================= */}
      {/* TAB 3: DATABASE SELURUH KARYAWAN & EKSPOR SPREADSHEET (ADMIN ONLY)*/}
      {/* ================================================================= */}
      {activeTab === "database" && isAdmin && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <span className="rounded-full bg-[#1E293B] px-3 py-1 text-[11px] font-extrabold text-amber-300">
                  KHUSUS ADMIN • MASTER DATABASE HRIS
                </span>
                <h2 className="mt-2 text-lg font-extrabold text-[#1E293B]">
                  Database Seluruh Karyawan Sibaa Academy ({filteredEmployeesDb.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Pantau kelengkapan biodata seluruh tim, edit bila diperlukan, atau unduh seluruh database ke file Spreadsheet Excel.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportEmployeesExcel}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#73A270] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#5B8758]"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Unduh Database Excel (.xls)</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportEmployeesCsv}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-[#1E293B] hover:border-[#73A270]"
                >
                  <Download className="w-4 h-4 text-[#73A270]" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2 border-t border-slate-100">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dbSearch}
                  onChange={(e) => setDbSearch(e.target.value)}
                  placeholder="Cari nama, NIK, jabatan, atau no. HP..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAF8] pl-8 pr-3 py-2 text-xs text-[#1E293B]"
                />
              </div>

              <select
                value={dbDivisionFilter}
                onChange={(e) => setDbDivisionFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-[#F8FAF8] px-3 py-2 text-xs font-semibold text-[#1E293B]"
              >
                <option value="ALL">Semua Divisi</option>
                {divisions.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={dbStatusFilter}
                onChange={(e) => setDbStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-[#F8FAF8] px-3 py-2 text-xs font-semibold text-[#1E293B]"
              >
                <option value="ALL">Semua Status Kelengkapan</option>
                <option value="COMPLETE">Biodata Lengkap (100%)</option>
                <option value="INCOMPLETE">Belum Lengkap (&lt;100%)</option>
              </select>
            </div>

            {/* Tabel Database Karyawan */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8FAF8] text-[11px] font-extrabold uppercase text-slate-500">
                    <th className="px-3 py-3">ID & Nama</th>
                    <th className="px-3 py-3">NIK & TTL</th>
                    <th className="px-3 py-3">Divisi & Jabatan</th>
                    <th className="px-3 py-3">Kontak & Domisili</th>
                    <th className="px-3 py-3">Rekening Gaji</th>
                    <th className="px-3 py-3">Kontak Darurat</th>
                    <th className="px-3 py-3 text-center">Kelengkapan</th>
                    <th className="px-3 py-3 text-center">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployeesDb.map((emp) => (
                    <tr key={emp.userId} className="hover:bg-slate-50/70 align-top">
                      <td className="px-3 py-3">
                        <span className="text-[10px] font-extrabold text-[#73A270] block">
                          {emp.employeeCode}
                        </span>
                        <p className="font-bold text-[#1E293B]">{emp.fullName}</p>
                        <p className="text-[11px] text-slate-400">
                          {emp.gender || "-"} • {emp.employmentStatus}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        <p className="font-mono text-[11px] font-semibold text-[#1E293B]">
                          {emp.nik || "-"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {emp.birthPlace || "-"}, {emp.birthDate || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-[#1E293B]">{emp.division}</p>
                        <p className="text-[11px] text-slate-500">{emp.jabatan}</p>
                        {emp.japaneseCert && (
                          <span className="mt-0.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            {emp.japaneseCert}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-600 max-w-[200px]">
                        <p className="font-semibold text-[#1E293B]">{emp.phone || "-"}</p>
                        <p className="text-[11px] text-slate-500 line-clamp-2">
                          {emp.currentAddress || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        <p className="font-bold text-[#1E293B]">
                          {emp.bankName || "-"} {emp.bankAccountNumber || ""}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          a.n. {emp.bankAccountHolder || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        <p className="font-semibold text-[#1E293B]">
                          {emp.emergencyContactName || "-"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {emp.emergencyContactPhone || "-"}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            emp.completeness?.isComplete
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {emp.completeness?.percent ?? 0}%
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setAdminEditingEmp(emp);
                            setAdminEditForm({ ...emp });
                          }}
                          title="Edit Data Karyawan"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-[#73A270]/15 hover:text-[#5B8758]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Data Karyawan (Khusus Admin) */}
      {isAdmin && adminEditingEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
            <div className="px-6 py-4 bg-[#1E293B] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">
                  Edit Data HRIS: {adminEditingEmp.fullName}
                </h3>
                <p className="text-[11px] text-slate-300">
                  Perubahan oleh Admin langsung tersinkron ke profil karyawan & slip gaji.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdminEditingEmp(null)}
                className="p-1.5 rounded-xl text-slate-300 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveAdminEditEmployee}
              className="p-6 overflow-y-auto space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={adminEditForm.fullName || ""}
                    onChange={(e) =>
                      setAdminEditForm({ ...adminEditForm, fullName: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">NIK (KTP)</label>
                  <input
                    type="text"
                    value={adminEditForm.nik || ""}
                    onChange={(e) =>
                      setAdminEditForm({ ...adminEditForm, nik: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jabatan</label>
                  <input
                    type="text"
                    value={adminEditForm.jabatan || ""}
                    onChange={(e) =>
                      setAdminEditForm({ ...adminEditForm, jabatan: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status Kepegawaian</label>
                  <input
                    type="text"
                    value={adminEditForm.employmentStatus || ""}
                    onChange={(e) =>
                      setAdminEditForm({
                        ...adminEditForm,
                        employmentStatus: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. HP / WhatsApp</label>
                  <input
                    type="text"
                    value={adminEditForm.phone || ""}
                    onChange={(e) =>
                      setAdminEditForm({ ...adminEditForm, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tanggal Bergabung</label>
                  <input
                    type="date"
                    value={adminEditForm.joinDate || ""}
                    onChange={(e) =>
                      setAdminEditForm({ ...adminEditForm, joinDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bank</label>
                  <input
                    type="text"
                    value={adminEditForm.bankName || ""}
                    onChange={(e) =>
                      setAdminEditForm({ ...adminEditForm, bankName: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nomor Rekening</label>
                  <input
                    type="text"
                    value={adminEditForm.bankAccountNumber || ""}
                    onChange={(e) =>
                      setAdminEditForm({
                        ...adminEditForm,
                        bankAccountNumber: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Alamat Domisili</label>
                  <input
                    type="text"
                    value={adminEditForm.currentAddress || ""}
                    onChange={(e) =>
                      setAdminEditForm({
                        ...adminEditForm,
                        currentAddress: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kontak Darurat</label>
                  <input
                    type="text"
                    value={adminEditForm.emergencyContactName || ""}
                    onChange={(e) =>
                      setAdminEditForm({
                        ...adminEditForm,
                        emergencyContactName: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. HP Darurat</label>
                  <input
                    type="text"
                    value={adminEditForm.emergencyContactPhone || ""}
                    onChange={(e) =>
                      setAdminEditForm({
                        ...adminEditForm,
                        emergencyContactPhone: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdminEditingEmp(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#73A270] px-5 py-2 font-extrabold text-white hover:bg-[#5B8758]"
                >
                  {submitting ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
