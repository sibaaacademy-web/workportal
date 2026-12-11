"use client";

import React, { useEffect, useMemo, useState } from "react";
import { PayslipDocument } from "./PayslipDocument";
import { formatPeriodLabel, formatRupiah } from "../lib/formatters";
import {
  downloadCsvSpreadsheet,
  downloadExcelSpreadsheet,
} from "../lib/spreadsheetExport";
import {
  Trash2,
  FileSpreadsheet,
  Download,
  BarChart3,
  FilePlus2,
  Search,
  Calendar,
  Users,
} from "lucide-react";

export function PersonalPayslipView({ currentUser, onPayslipCountChange }) {
  const [payslips, setPayslips] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const headers = {};
    if (currentUser?.id) {
      headers["x-user-id"] = currentUser.id;
      headers["x-user-role"] = currentUser.role || "staff";
    }
    const queryUser = currentUser?.id ? `&userId=${encodeURIComponent(currentUser.id)}` : "";

    fetch(`/api/payslips?mode=personal${queryUser}`, {
      headers,
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data) => {
        const list = data.payslips || [];
        setPayslips(list);
        if (onPayslipCountChange) onPayslipCountChange(list.length);
        if (list.length > 0) {
          setSelectedPeriod(list[0].period);
        }
      })
      .finally(() => setLoading(false));
  }, [currentUser]);

  const activeSlip = payslips.find((p) => p.period === selectedPeriod) || payslips[0];

  const handleDownloadPdf = () => {
    if (!activeSlip) return;
    const prevTitle = document.title;
    document.title = `Slip-Gaji-Sibaa-${String(activeSlip.employeeName || "Staff").replace(/\s+/g, "-")}-${activeSlip.period}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-8 text-center text-sm text-slate-500">
        Memuat arsip slip gaji pribadi Anda...
      </div>
    );
  }

  return (
    <div className="space-y-6 print:p-0">
      {/* Header Halaman (Disembunyikan saat cetak PDF) */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm sm:flex-row sm:items-center print:hidden">
        <div>
          <span className="rounded-full bg-[#73A270]/15 px-3 py-1 text-xs font-bold text-[#73A270]">
            Arsip Slip Gaji Pribadi • Lembaga Pelatihan Bahasa Jepang
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-[#1E293B]">Slip Gaji Saya</h1>
          <p className="text-xs text-slate-500">
            Riwayat slip gaji bulanan yang telah disetujui oleh Admin & Advisor Sibaa Academy.
          </p>
        </div>

        {payslips.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Pilih Periode Bulan
            </label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="rounded-xl border border-[#7BB092] bg-[#F8FAF8] px-4 py-2.5 text-sm font-bold text-[#1E293B] focus:border-[#73A270] focus:outline-none"
            >
              {payslips.map((slip) => (
                <option key={slip.id} value={slip.period}>
                  {slip.periodLabel} — {formatRupiah(slip.gajiBersih)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Konten Slip Gaji */}
      {!activeSlip ? (
        <div className="rounded-3xl border border-dashed border-[#7BB092] bg-white p-12 text-center">
          <p className="text-base font-bold text-[#1E293B]">Belum Ada Slip Gaji yang Diterbitkan</p>
          <p className="mt-1 text-xs text-slate-500">
            Slip gaji bulanan Anda akan otomatis muncul di sini setelah diisi dan disetujui oleh Admin atau Advisor.
          </p>
        </div>
      ) : (
        <PayslipDocument payslip={activeSlip} onDownloadPdf={handleDownloadPdf} />
      )}
    </div>
  );
}

export function AdminPayslipManagerView({ currentUser, onSavedCallback }) {
  const [activeSubTab, setActiveSubTab] = useState("input"); // "input" | "recap"
  const [employees, setEmployees] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [hrisAttendanceHint, setHrisAttendanceHint] = useState(null);

  // Form State (Tab Input)
  const [selectedUserId, setSelectedUserId] = useState("");
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [jabatan, setJabatan] = useState("");
  const [bankName, setBankName] = useState("BCA");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [attendanceDays, setAttendanceDays] = useState(22);
  const [workingDaysTotal, setWorkingDaysTotal] = useState(22);
  const [completedTasksCount, setCompletedTasksCount] = useState(0);
  const [totalTasksCount, setTotalTasksCount] = useState(0);
  const [workProgressPercent, setWorkProgressPercent] = useState(100);

  // Pendapatan
  const [gajiPokok, setGajiPokok] = useState(0);
  const [tunjanganKinerja, setTunjanganKinerja] = useState(0);
  const [reimburse, setReimburse] = useState(0);
  const [tunjanganBpjs, setTunjanganBpjs] = useState(0);
  const [bonusLain, setBonusLain] = useState(0);
  const [bonusLainNote, setBonusLainNote] = useState("");

  // Potongan & Catatan
  const [potonganItems, setPotonganItems] = useState([]);
  const [notes, setNotes] = useState("");

  // Filter State (Tab Rekap Gaji Karyawan)
  const [recapScope, setRecapScope] = useState("period"); // "period" | "year"
  const [recapPeriod, setRecapPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [recapYear, setRecapYear] = useState(() => new Date().toISOString().slice(0, 4));
  const [recapStatus, setRecapStatus] = useState("ALL"); // "ALL" | "APPROVED" | "DRAFT"
  const [recapSearch, setRecapSearch] = useState("");

  const buildHeaders = () => {
    const h = { "Content-Type": "application/json" };
    if (currentUser?.id) {
      h["x-user-id"] = currentUser.id;
      h["x-user-role"] = currentUser.role || "";
      h["x-user-name"] = currentUser.name || "";
    }
    return h;
  };

  const loadData = async () => {
    const queryUser = currentUser?.id ? `&userId=${encodeURIComponent(currentUser.id)}` : "";
    const res = await fetch(`/api/payslips?mode=manage${queryUser}`, {
      headers: buildHeaders(),
      cache: "no-store",
    });
    const data = await res.json();
    if (data.employees) setEmployees(data.employees);
    if (data.payslips) setPayslips(data.payslips);
  };

  useEffect(() => {
    if (currentUser?.role === "admin" || currentUser?.role === "advisor") {
      loadData();
    }
  }, [currentUser]);

  // Auto-populate profil staff, progress kerja & absensi HRIS saat staff atau periode berubah
  useEffect(() => {
    if (!selectedUserId) {
      setHrisAttendanceHint(null);
      return;
    }
    const emp = employees.find((e) => e.id === selectedUserId);
    if (!emp) return;

    const existing = payslips.find(
      (p) => p.userId === selectedUserId && p.period === period
    );

    if (existing) {
      setJabatan(existing.jabatan || emp.jabatan || emp.title || "");
      setBankName(existing.bankName || "BCA");
      setBankAccountNumber(existing.bankAccountNumber || "");
      setBankAccountHolder(existing.bankAccountHolder || emp.name);
      setAttendanceDays(existing.attendanceDays ?? 22);
      setWorkingDaysTotal(existing.workingDaysTotal ?? 22);
      setCompletedTasksCount(existing.completedTasksCount ?? 0);
      setTotalTasksCount(existing.totalTasksCount ?? 0);
      setWorkProgressPercent(existing.workProgressPercent ?? 100);
      setGajiPokok(existing.gajiPokok ?? 0);
      setTunjanganKinerja(existing.tunjanganKinerja ?? 0);
      setReimburse(existing.reimburse ?? 0);
      setTunjanganBpjs(existing.tunjanganBpjs ?? 0);
      setBonusLain(existing.bonusLain ?? 0);
      setBonusLainNote(existing.bonusLainNote || "");
      setPotonganItems(existing.potonganItems || []);
      setNotes(existing.notes || "");
      setHrisAttendanceHint(null);
      return;
    }

    setJabatan(emp.jabatan || emp.title || "");
    setBankName(emp.bankName || "BCA");
    setBankAccountNumber(emp.bankAccountNumber || "");
    setBankAccountHolder(emp.bankAccountHolder || emp.name);
    setGajiPokok(emp.baseSalaryDefault || 0);
    setTunjanganKinerja(0);
    setReimburse(0);
    setTunjanganBpjs(0);
    setBonusLain(0);
    setBonusLainNote("");
    setPotonganItems([]);
    setNotes("");

    const queryUser = currentUser?.id ? `&userId=${encodeURIComponent(currentUser.id)}` : "";
    fetch(
      `/api/payslips?previewUserId=${encodeURIComponent(selectedUserId)}&previewPeriod=${encodeURIComponent(period)}${queryUser}`,
      {
        headers: buildHeaders(),
        cache: "no-store",
      }
    )
      .then((res) => res.json())
      .then((data) => {
        if (data.progress) {
          setCompletedTasksCount(data.progress.completed);
          setTotalTasksCount(data.progress.total);
          setWorkProgressPercent(data.progress.percent);
        }
        if (data.hrisAttendance) {
          setHrisAttendanceHint(data.hrisAttendance);
          if (data.hrisAttendance.presentDays > 0) {
            setAttendanceDays(data.hrisAttendance.presentDays);
          }
        }
      })
      .catch(() => {});
  }, [selectedUserId, period, employees, payslips, currentUser]);

  // Data tahun yang tersedia di arsip slip gaji
  const availableYears = useMemo(() => {
    const yrs = new Set([new Date().getFullYear().toString()]);
    payslips.forEach((p) => {
      if (p.period && p.period.length >= 4) {
        yrs.add(p.period.slice(0, 4));
      }
    });
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [payslips]);

  // Filter slip gaji untuk halaman Rekap Gaji Karyawan
  const filteredRecapSlips = useMemo(() => {
    const q = recapSearch.trim().toLowerCase();
    return payslips
      .filter((slip) => {
        if (recapScope === "period") {
          if (slip.period !== recapPeriod) return false;
        } else {
          if (!String(slip.period || "").startsWith(recapYear)) return false;
        }
        if (recapStatus !== "ALL" && slip.status !== recapStatus) return false;
        if (q) {
          const hay = `${slip.employeeName} ${slip.jabatan} ${slip.division} ${slip.periodLabel}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = String(b.period || "").localeCompare(String(a.period || ""));
        if (cmp !== 0) return cmp;
        return String(a.employeeName || "").localeCompare(String(b.employeeName || ""));
      });
  }, [payslips, recapScope, recapPeriod, recapYear, recapStatus, recapSearch]);

  // Ringkasan kumulatif per karyawan saat mode Tahunan dipilih
  const annualEmployeeSummary = useMemo(() => {
    const map = new Map();
    filteredRecapSlips.forEach((s) => {
      const key = s.userId || s.employeeName;
      if (!map.has(key)) {
        map.set(key, {
          userId: s.userId,
          employeeName: s.employeeName,
          jabatan: s.jabatan || "-",
          division: s.division || "-",
          bankInfo: `${s.bankName || "-"} ${s.bankAccountNumber || ""}`.trim(),
          monthsCount: 0,
          gajiPokok: 0,
          tunjanganKinerja: 0,
          reimburse: 0,
          tunjanganBpjs: 0,
          bonusLain: 0,
          totalPendapatan: 0,
          totalPotongan: 0,
          gajiBersih: 0,
        });
      }
      const row = map.get(key);
      row.monthsCount += 1;
      row.gajiPokok += Number(s.gajiPokok || 0);
      row.tunjanganKinerja += Number(s.tunjanganKinerja || 0);
      row.reimburse += Number(s.reimburse || 0);
      row.tunjanganBpjs += Number(s.tunjanganBpjs || 0);
      row.bonusLain += Number(s.bonusLain || 0);
      row.totalPendapatan += Number(s.totalPendapatan || 0);
      row.totalPotongan += Number(s.totalPotongan || 0);
      row.gajiBersih += Number(s.gajiBersih || 0);
    });
    return Array.from(map.values()).sort((a, b) =>
      a.employeeName.localeCompare(b.employeeName)
    );
  }, [filteredRecapSlips]);

  // Total Pengeluaran Perusahaan pada filter aktif
  const recapTotals = useMemo(() => {
    return filteredRecapSlips.reduce(
      (acc, s) => {
        acc.gajiPokok += Number(s.gajiPokok || 0);
        acc.tunjanganKinerja += Number(s.tunjanganKinerja || 0);
        acc.reimburse += Number(s.reimburse || 0);
        acc.tunjanganBpjs += Number(s.tunjanganBpjs || 0);
        acc.bonusLain += Number(s.bonusLain || 0);
        acc.totalPendapatan += Number(s.totalPendapatan || 0);
        acc.totalPotongan += Number(s.totalPotongan || 0);
        acc.gajiBersih += Number(s.gajiBersih || 0);
        return acc;
      },
      {
        gajiPokok: 0,
        tunjanganKinerja: 0,
        reimburse: 0,
        tunjanganBpjs: 0,
        bonusLain: 0,
        totalPendapatan: 0,
        totalPotongan: 0,
        gajiBersih: 0,
      }
    );
  }, [filteredRecapSlips]);

  if (!currentUser || (currentUser.role !== "admin" && currentUser.role !== "advisor")) {
    return (
      <div className="rounded-3xl border border-red-200 bg-white p-8 text-center">
        <p className="text-sm font-bold text-[#FF6337]">
          Akses Terbatas: Halaman ini hanya dapat diakses oleh Admin dan Advisor Sibaa Academy.
        </p>
      </div>
    );
  }

  const totalPendapatan =
    Number(gajiPokok || 0) +
    Number(tunjanganKinerja || 0) +
    Number(reimburse || 0) +
    Number(tunjanganBpjs || 0) +
    Number(bonusLain || 0);

  const totalPotongan = potonganItems.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const gajiBersih = Math.max(0, totalPendapatan - totalPotongan);

  const handleAddPotongan = () => {
    setPotonganItems((prev) => [
      ...prev,
      { id: `pot_${Date.now()}`, label: "", amount: 0 },
    ]);
  };

  const handleSubmit = async (status) => {
    const emp = employees.find((e) => e.id === selectedUserId);
    if (!emp) {
      setFeedback("Silakan pilih Staff atau Manajer terlebih dahulu.");
      return;
    }

    setSaving(true);
    setFeedback("");
    try {
      const res = await fetch("/api/payslips", {
        method: "POST",
        headers: buildHeaders(),
        body: JSON.stringify({
          userId: emp.id,
          employeeName: emp.name,
          jabatan,
          division: emp.division,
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
          potonganItems: potonganItems.filter((p) => String(p.label || "").trim() !== ""),
          status,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan");

      await loadData();
      if (onSavedCallback) onSavedCallback();
      setFeedback(
        status === "APPROVED"
          ? `Slip gaji ${emp.name} (${formatPeriodLabel(period)}) berhasil DISETUJUI dan langsung ter-update ke halaman staff!`
          : `Draft slip gaji ${emp.name} (${formatPeriodLabel(period)}) tersimpan.`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlip = async (slip) => {
    if (currentUser.role !== "admin") return;
    if (!window.confirm(`Hapus slip gaji ${slip.employeeName} (${slip.periodLabel})?`)) return;
    const res = await fetch(`/api/payslips?id=${encodeURIComponent(slip.id)}`, {
      method: "DELETE",
      headers: buildHeaders(),
    });
    if (res.ok) {
      await loadData();
      if (onSavedCallback) onSavedCallback();
      setFeedback(`Slip gaji ${slip.employeeName} (${slip.periodLabel}) dihapus.`);
    }
  };

  const handleExportRecapExcel = () => {
    const labelFilter =
      recapScope === "period"
        ? `Periode_${recapPeriod}`
        : `Tahun_${recapYear}`;
    const subtitleText =
      recapScope === "period"
        ? `Periode: ${formatPeriodLabel(recapPeriod)} • Status: ${recapStatus} • Sibaa Academy (Lembaga Pelatihan Bahasa Jepang)`
        : `Tahun Anggaran: ${recapYear} • Status: ${recapStatus} • Sibaa Academy (Lembaga Pelatihan Bahasa Jepang)`;

    const detailHeaders = [
      "No",
      "Periode",
      "Nama Karyawan",
      "Jabatan",
      "Divisi",
      "Bank & No. Rekening",
      "Kehadiran (Hari)",
      "Gaji Pokok",
      "Tunjangan Kinerja",
      "Reimburse",
      "Tunjangan BPJS",
      "Bonus Lain",
      "Total Pendapatan",
      "Total Potongan",
      "Gaji Bersih (Take Home Pay)",
      "Status",
    ];

    const detailRows = filteredRecapSlips.map((s, idx) => [
      idx + 1,
      s.periodLabel || s.period,
      s.employeeName,
      s.jabatan || "-",
      s.division || "-",
      `${s.bankName || "-"} ${s.bankAccountNumber || ""}`.trim(),
      `${s.attendanceDays || 0}/${s.workingDaysTotal || 22}`,
      Number(s.gajiPokok || 0),
      Number(s.tunjanganKinerja || 0),
      Number(s.reimburse || 0),
      Number(s.tunjanganBpjs || 0),
      Number(s.bonusLain || 0),
      Number(s.totalPendapatan || 0),
      Number(s.totalPotongan || 0),
      Number(s.gajiBersih || 0),
      s.status === "APPROVED" ? "Disetujui" : "Draft",
    ]);

    const detailTotalRow = [
      "",
      "TOTAL PENGELUARAN",
      `${filteredRecapSlips.length} Slip Gaji`,
      "",
      "",
      "",
      "",
      recapTotals.gajiPokok,
      recapTotals.tunjanganKinerja,
      recapTotals.reimburse,
      recapTotals.tunjanganBpjs,
      recapTotals.bonusLain,
      recapTotals.totalPendapatan,
      recapTotals.totalPotongan,
      recapTotals.gajiBersih,
      "",
    ];

    const sheets = [
      {
        name: recapScope === "period" ? `Rekap ${recapPeriod}` : `Detail ${recapYear}`,
        title: `REKAPITULASI GAJI KARYAWAN SIBAA ACADEMY`,
        subtitle: subtitleText,
        headers: detailHeaders,
        rows: detailRows,
        currencyCols: [7, 8, 9, 10, 11, 12, 13, 14],
        totalRow: detailTotalRow,
      },
    ];

    if (recapScope === "year") {
      const summaryHeaders = [
        "No",
        "Nama Karyawan",
        "Jabatan",
        "Divisi",
        "Rekening",
        "Jumlah Bulan",
        "Akumulasi Gaji Pokok",
        "Akumulasi Tunj. Kinerja",
        "Akumulasi Reimburse",
        "Akumulasi BPJS",
        "Akumulasi Bonus",
        "Total Pendapatan Setahun",
        "Total Potongan Setahun",
        "Total Gaji Bersih Setahun",
      ];
      const summaryRows = annualEmployeeSummary.map((r, idx) => [
        idx + 1,
        r.employeeName,
        r.jabatan,
        r.division,
        r.bankInfo,
        r.monthsCount,
        r.gajiPokok,
        r.tunjanganKinerja,
        r.reimburse,
        r.tunjanganBpjs,
        r.bonusLain,
        r.totalPendapatan,
        r.totalPotongan,
        r.gajiBersih,
      ]);
      const summaryTotalRow = [
        "",
        "TOTAL TAHUNAN",
        `${annualEmployeeSummary.length} Karyawan`,
        "",
        "",
        filteredRecapSlips.length,
        recapTotals.gajiPokok,
        recapTotals.tunjanganKinerja,
        recapTotals.reimburse,
        recapTotals.tunjanganBpjs,
        recapTotals.bonusLain,
        recapTotals.totalPendapatan,
        recapTotals.totalPotongan,
        recapTotals.gajiBersih,
      ];
      sheets.unshift({
        name: `Ringkasan Karyawan ${recapYear}`,
        title: `RINGKASAN AKUMULASI GAJI PER KARYAWAN TAHUN ${recapYear}`,
        subtitle: subtitleText,
        headers: summaryHeaders,
        rows: summaryRows,
        currencyCols: [6, 7, 8, 9, 10, 11, 12, 13],
        totalRow: summaryTotalRow,
      });
    }

    downloadExcelSpreadsheet({
      filename: `Rekap-Gaji-Sibaa-Academy-${labelFilter}.xls`,
      sheets,
    });
  };

  const handleExportRecapCsv = () => {
    const labelFilter =
      recapScope === "period"
        ? `Periode_${recapPeriod}`
        : `Tahun_${recapYear}`;
    const headers = [
      "No",
      "Periode",
      "Nama Karyawan",
      "Jabatan",
      "Divisi",
      "Bank",
      "Nomor Rekening",
      "Kehadiran",
      "Gaji Pokok",
      "Tunjangan Kinerja",
      "Reimburse",
      "Tunjangan BPJS",
      "Bonus Lain",
      "Total Pendapatan",
      "Total Potongan",
      "Gaji Bersih (Take Home Pay)",
      "Status",
    ];
    const rows = filteredRecapSlips.map((s, idx) => [
      idx + 1,
      s.periodLabel || s.period,
      s.employeeName,
      s.jabatan || "-",
      s.division || "-",
      s.bankName || "-",
      s.bankAccountNumber || "-",
      `${s.attendanceDays || 0}/${s.workingDaysTotal || 22}`,
      Number(s.gajiPokok || 0),
      Number(s.tunjanganKinerja || 0),
      Number(s.reimburse || 0),
      Number(s.tunjanganBpjs || 0),
      Number(s.bonusLain || 0),
      Number(s.totalPendapatan || 0),
      Number(s.totalPotongan || 0),
      Number(s.gajiBersih || 0),
      s.status === "APPROVED" ? "Disetujui" : "Draft",
    ]);
    rows.push([
      "",
      "TOTAL",
      `${filteredRecapSlips.length} Slip`,
      "",
      "",
      "",
      "",
      "",
      recapTotals.gajiPokok,
      recapTotals.tunjanganKinerja,
      recapTotals.reimburse,
      recapTotals.tunjanganBpjs,
      recapTotals.bonusLain,
      recapTotals.totalPendapatan,
      recapTotals.totalPotongan,
      recapTotals.gajiBersih,
      "",
    ]);
    downloadCsvSpreadsheet({
      filename: `Rekap-Gaji-Sibaa-Academy-${labelFilter}.csv`,
      headers,
      rows,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Menu Switcher */}
      <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="rounded-full bg-[#FF6337]/15 px-3 py-1 text-xs font-bold text-[#FF6337]">
              Panel Otorisasi Admin & Advisor • Lembaga Pelatihan Bahasa Jepang
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#1E293B]">
              {activeSubTab === "input"
                ? "Pengisian & Persetujuan Slip Gaji Staff"
                : "Rekapitulasi Gaji Karyawan & Pengeluaran"}
            </h1>
            <p className="text-xs text-slate-500">
              {activeSubTab === "input"
                ? "Isi rincian gaji per staff atau manajer. Setelah disetujui, slip otomatis terbit ke akun masing-masing."
                : "Pantau total pengeluaran gaji karyawan per periode bulan maupun akumulasi per tahun serta unduh ke Spreadsheet."}
            </p>
          </div>

          <div className="inline-flex rounded-2xl bg-[#F8FAF8] p-1.5 border border-slate-200/80 self-start">
            <button
              type="button"
              onClick={() => setActiveSubTab("input")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                activeSubTab === "input"
                  ? "bg-[#73A270] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Input & Terbitkan Slip</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab("recap")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                activeSubTab === "recap"
                  ? "bg-[#1E293B] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#1E293B]"
              }`}
            >
              <BarChart3 className="w-4 h-4 text-[#FF6337]" />
              <span>Rekap Gaji & Spreadsheet</span>
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-[#73A270] bg-[#73A270]/10 px-5 py-3.5 text-xs font-bold text-[#1E293B]">
          {feedback}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB A: REKAP GAJI KARYAWAN (PER PERIODE / PER TAHUN) + SPREADSHEET */}
      {/* ================================================================= */}
      {activeSubTab === "recap" && (
        <div className="space-y-6">
          {/* Filter & Tombol Unduh Spreadsheet */}
          <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 flex-1">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Mode Rekapitulasi
                  </label>
                  <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-[#F8FAF8] p-1">
                    <button
                      type="button"
                      onClick={() => setRecapScope("period")}
                      className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                        recapScope === "period"
                          ? "bg-[#73A270] text-white shadow-2xs"
                          : "text-slate-600"
                      }`}
                    >
                      Per Periode
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecapScope("year")}
                      className={`rounded-lg py-1.5 text-xs font-extrabold transition ${
                        recapScope === "year"
                          ? "bg-[#73A270] text-white shadow-2xs"
                          : "text-slate-600"
                      }`}
                    >
                      Per Tahun
                    </button>
                  </div>
                </div>

                {recapScope === "period" ? (
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Pilih Bulan / Periode
                    </label>
                    <input
                      type="month"
                      value={recapPeriod}
                      onChange={(e) => setRecapPeriod(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAF8] px-3 py-2 text-xs font-bold text-[#1E293B]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Pilih Tahun
                    </label>
                    <select
                      value={recapYear}
                      onChange={(e) => setRecapYear(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAF8] px-3 py-2 text-xs font-bold text-[#1E293B]"
                    >
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>
                          Tahun {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Status Slip Gaji
                  </label>
                  <select
                    value={recapStatus}
                    onChange={(e) => setRecapStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAF8] px-3 py-2 text-xs font-bold text-[#1E293B]"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="APPROVED">Disetujui (Approved)</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Cari Karyawan / Divisi
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={recapSearch}
                      onChange={(e) => setRecapSearch(e.target.value)}
                      placeholder="Nama atau divisi..."
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAF8] pl-8 pr-3 py-2 text-xs text-[#1E293B]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={filteredRecapSlips.length === 0}
                  onClick={handleExportRecapExcel}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#73A270] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#5B8758] disabled:opacity-40"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Unduh Spreadsheet (.xls)</span>
                </button>
                <button
                  type="button"
                  disabled={filteredRecapSlips.length === 0}
                  onClick={handleExportRecapCsv}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-[#1E293B] transition hover:border-[#73A270] disabled:opacity-40"
                >
                  <Download className="w-4 h-4 text-[#73A270]" />
                  <span>CSV</span>
                </button>
              </div>
            </div>

            {/* 4 Kartu Ringkasan Pengeluaran */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-2 border-t border-slate-100">
              <div className="rounded-2xl bg-[#F8FAF8] border border-slate-200/70 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Total Gaji Pokok
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#1E293B]">
                  {formatRupiah(recapTotals.gajiPokok)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Dari {filteredRecapSlips.length} slip gaji
                </p>
              </div>

              <div className="rounded-2xl bg-[#F8FAF8] border border-slate-200/70 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Tunjangan, BPJS & Bonus
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#73A270]">
                  {formatRupiah(
                    recapTotals.tunjanganKinerja +
                      recapTotals.reimburse +
                      recapTotals.tunjanganBpjs +
                      recapTotals.bonusLain
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Kinerja + Reimburse + BPJS + Bonus
                </p>
              </div>

              <div className="rounded-2xl bg-[#F8FAF8] border border-slate-200/70 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Total Potongan
                </p>
                <p className="mt-1 text-lg font-extrabold text-[#FF6337]">
                  - {formatRupiah(recapTotals.totalPotongan)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Pengurang bruto karyawan
                </p>
              </div>

              <div className="rounded-2xl bg-[#1E293B] p-4 text-white">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7BB092]">
                  Total Pengeluaran Gaji Bersih
                </p>
                <p className="mt-1 text-xl font-black text-white">
                  {formatRupiah(recapTotals.gajiBersih)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  {recapScope === "period"
                    ? formatPeriodLabel(recapPeriod)
                    : `Tahun ${recapYear}`}
                </p>
              </div>
            </div>
          </div>

          {/* Tabel Ringkasan Tahunan Per Karyawan (Hanya saat mode Tahun) */}
          {recapScope === "year" && annualEmployeeSummary.length > 0 && (
            <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#73A270]" />
                  <h2 className="text-sm font-extrabold text-[#1E293B]">
                    Ringkasan Akumulasi Gaji Per Karyawan — Tahun {recapYear}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {annualEmployeeSummary.length} Karyawan
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAF8] text-[11px] font-extrabold uppercase text-slate-500">
                      <th className="px-3 py-3">Karyawan</th>
                      <th className="px-3 py-3">Divisi / Jabatan</th>
                      <th className="px-3 py-3 text-center">Bulan</th>
                      <th className="px-3 py-3 text-right">Gaji Pokok</th>
                      <th className="px-3 py-3 text-right">Total Tunjangan</th>
                      <th className="px-3 py-3 text-right">Total Potongan</th>
                      <th className="px-3 py-3 text-right">Total Gaji Bersih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {annualEmployeeSummary.map((row) => (
                      <tr key={row.userId || row.employeeName} className="hover:bg-slate-50/70">
                        <td className="px-3 py-3 font-bold text-[#1E293B]">{row.employeeName}</td>
                        <td className="px-3 py-3 text-slate-600">
                          {row.division} • <span className="text-slate-400">{row.jabatan}</span>
                        </td>
                        <td className="px-3 py-3 text-center font-bold text-[#73A270]">
                          {row.monthsCount} bln
                        </td>
                        <td className="px-3 py-3 text-right font-medium text-slate-700">
                          {formatRupiah(row.gajiPokok)}
                        </td>
                        <td className="px-3 py-3 text-right font-medium text-slate-700">
                          {formatRupiah(
                            row.tunjanganKinerja +
                              row.reimburse +
                              row.tunjanganBpjs +
                              row.bonusLain
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-medium text-[#FF6337]">
                          - {formatRupiah(row.totalPotongan)}
                        </td>
                        <td className="px-3 py-3 text-right font-extrabold text-[#1E293B]">
                          {formatRupiah(row.gajiBersih)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tabel Rincian Transaksi Slip Gaji */}
          <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#73A270]" />
                <h2 className="text-sm font-extrabold text-[#1E293B]">
                  {recapScope === "period"
                    ? `Rincian Slip Gaji — ${formatPeriodLabel(recapPeriod)}`
                    : `Rincian Seluruh Slip Gaji Bulanan — Tahun ${recapYear}`}
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {filteredRecapSlips.length} Data
              </span>
            </div>

            {filteredRecapSlips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center">
                <p className="text-sm font-bold text-slate-600">
                  Tidak ada data slip gaji pada filter periode/tahun ini.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Ubah periode/tahun di atas atau buat slip gaji baru di tab Input & Terbitkan Slip.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAF8] text-[11px] font-extrabold uppercase text-slate-500">
                      <th className="px-3 py-3">Periode</th>
                      <th className="px-3 py-3">Nama Karyawan</th>
                      <th className="px-3 py-3">Divisi</th>
                      <th className="px-3 py-3 text-center">Hadir</th>
                      <th className="px-3 py-3 text-right">Gaji Pokok</th>
                      <th className="px-3 py-3 text-right">Tunjangan & Bonus</th>
                      <th className="px-3 py-3 text-right">Potongan</th>
                      <th className="px-3 py-3 text-right">Gaji Bersih</th>
                      <th className="px-3 py-3 text-center">Status</th>
                      <th className="px-3 py-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRecapSlips.map((slip) => {
                      const tunjTotal =
                        Number(slip.tunjanganKinerja || 0) +
                        Number(slip.reimburse || 0) +
                        Number(slip.tunjanganBpjs || 0) +
                        Number(slip.bonusLain || 0);
                      return (
                        <tr key={slip.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-3 font-semibold text-slate-700 whitespace-nowrap">
                            {slip.periodLabel}
                          </td>
                          <td className="px-3 py-3">
                            <p className="font-bold text-[#1E293B]">{slip.employeeName}</p>
                            <p className="text-[11px] text-slate-400">{slip.jabatan}</p>
                          </td>
                          <td className="px-3 py-3 text-slate-600">{slip.division}</td>
                          <td className="px-3 py-3 text-center font-semibold text-slate-700">
                            {slip.attendanceDays}/{slip.workingDaysTotal}
                          </td>
                          <td className="px-3 py-3 text-right text-slate-700">
                            {formatRupiah(slip.gajiPokok)}
                          </td>
                          <td className="px-3 py-3 text-right text-slate-700">
                            {formatRupiah(tunjTotal)}
                          </td>
                          <td className="px-3 py-3 text-right text-[#FF6337]">
                            - {formatRupiah(slip.totalPotongan)}
                          </td>
                          <td className="px-3 py-3 text-right font-extrabold text-[#1E293B]">
                            {formatRupiah(slip.gajiBersih)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                slip.status === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {slip.status === "APPROVED" ? "Disetujui" : "Draft"}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedUserId(slip.userId);
                                setPeriod(slip.period);
                                setActiveSubTab("input");
                              }}
                              className="rounded-lg bg-[#73A270]/15 px-2.5 py-1 text-[11px] font-bold text-[#5B8758] hover:bg-[#73A270] hover:text-white transition"
                            >
                              Buka
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-[#73A270] bg-[#F8FAF8] font-extrabold text-[#1E293B]">
                      <td colSpan={4} className="px-3 py-3">
                        TOTAL PENGELUARAN ({filteredRecapSlips.length} SLIP)
                      </td>
                      <td className="px-3 py-3 text-right">
                        {formatRupiah(recapTotals.gajiPokok)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {formatRupiah(
                          recapTotals.tunjanganKinerja +
                            recapTotals.reimburse +
                            recapTotals.tunjanganBpjs +
                            recapTotals.bonusLain
                        )}
                      </td>
                      <td className="px-3 py-3 text-right text-[#FF6337]">
                        - {formatRupiah(recapTotals.totalPotongan)}
                      </td>
                      <td className="px-3 py-3 text-right text-sm text-[#5B8758]">
                        {formatRupiah(recapTotals.gajiBersih)}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB B: INPUT & PERSETUJUAN SLIP GAJI                              */}
      {/* ================================================================= */}
      {activeSubTab === "input" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Form Pengisian (2 Kolom) */}
          <div className="space-y-6 rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm lg:col-span-2">
            {/* 1. Identitas & Periode */}
            <div>
              <h2 className="mb-3 text-sm font-extrabold text-[#73A270]">
                1. Identitas Penerima & Periode Gaji
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Pilih Staff / Manajer
                  </label>
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAF8] px-3 py-2 text-xs font-semibold text-[#1E293B]"
                  >
                    <option value="">-- Pilih Karyawan --</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.jabatan || emp.title || emp.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Periode Gaji (Bulan)
                  </label>
                  <input
                    type="month"
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAF8] px-3 py-2 text-xs font-semibold text-[#1E293B]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Jabatan</label>
                  <input
                    type="text"
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    placeholder="Contoh: Sensei Bahasa Jepang / Manajer Operasional"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E293B]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Bank</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="BCA / Mandiri"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E293B]"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Nomor Rekening Staff
                    </label>
                    <input
                      type="text"
                      value={bankAccountNumber}
                      onChange={(e) => setBankAccountNumber(e.target.value)}
                      placeholder="1234567890"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E293B]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Nama Pemilik Rekening (Atas Nama)
                  </label>
                  <input
                    type="text"
                    value={bankAccountHolder}
                    onChange={(e) => setBankAccountHolder(e.target.value)}
                    placeholder="Nama sesuai buku tabungan"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E293B]"
                  />
                </div>
              </div>
            </div>

            {/* 2. Kehadiran & Progress Kerja */}
            <div className="border-t border-slate-100 pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-[#73A270]">
                  2. Kehadiran & Progress Kerja Selesai ({formatPeriodLabel(period)})
                </h2>
                {hrisAttendanceHint && hrisAttendanceHint.loggedDays > 0 && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                    Tercatat di HRIS: {hrisAttendanceHint.presentDays} hari hadir
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Jumlah Kehadiran (Hari)
                  </label>
                  <input
                    type="number"
                    value={attendanceDays}
                    onChange={(e) => setAttendanceDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Total Hari Kerja
                  </label>
                  <input
                    type="number"
                    value={workingDaysTotal}
                    onChange={(e) => setWorkingDaysTotal(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Tugas Selesai / Total
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={completedTasksCount}
                      onChange={(e) => setCompletedTasksCount(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold text-[#1E293B]"
                    />
                    <span className="text-xs text-slate-400">/</span>
                    <input
                      type="number"
                      value={totalTasksCount}
                      onChange={(e) => setTotalTasksCount(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-[#1E293B]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Progress Kerja (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={workProgressPercent}
                    onChange={(e) => setWorkProgressPercent(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#73A270]"
                  />
                </div>
              </div>
            </div>

            {/* 3. Komponen Pendapatan */}
            <div className="border-t border-slate-100 pt-5">
              <h2 className="mb-3 text-sm font-extrabold text-[#73A270]">3. Komponen Pendapatan</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Gaji Pokok (Rp)</label>
                  <input
                    type="number"
                    value={gajiPokok}
                    onChange={(e) => setGajiPokok(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tunjangan Kinerja (Rp)
                  </label>
                  <input
                    type="number"
                    value={tunjanganKinerja}
                    onChange={(e) => setTunjanganKinerja(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Reimburse (Rp)</label>
                  <input
                    type="number"
                    value={reimburse}
                    onChange={(e) => setReimburse(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tunjangan BPJS (Rp)
                  </label>
                  <input
                    type="number"
                    value={tunjanganBpjs}
                    onChange={(e) => setTunjanganBpjs(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Bonus Lain (Rp)</label>
                  <input
                    type="number"
                    value={bonusLain}
                    onChange={(e) => setBonusLain(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E293B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Keterangan Bonus Lain
                  </label>
                  <input
                    type="text"
                    value={bonusLainNote}
                    onChange={(e) => setBonusLainNote(e.target.value)}
                    placeholder="Opsional (misal: Bonus Pencapaian Kelas)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E293B]"
                  />
                </div>
              </div>
            </div>

            {/* 4. Komponen Potongan */}
            <div className="border-t border-slate-100 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#FF6337]">4. Komponen Potongan</h2>
                <button
                  type="button"
                  onClick={handleAddPotongan}
                  className="rounded-lg bg-[#FF6337]/10 px-3 py-1 text-xs font-bold text-[#FF6337] hover:bg-[#FF6337]/20"
                >
                  + Tambah Potongan
                </button>
              </div>

              {potonganItems.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada komponen potongan ditambahkan.</p>
              ) : (
                <div className="space-y-2.5">
                  {potonganItems.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => {
                          const copy = [...potonganItems];
                          copy[idx] = { ...copy[idx], label: e.target.value };
                          setPotonganItems(copy);
                        }}
                        placeholder="Nama potongan (misal: Potongan BPJS / Kasbon / Absen)"
                        className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E293B]"
                      />
                      <input
                        type="number"
                        value={item.amount}
                        onChange={(e) => {
                          const copy = [...potonganItems];
                          copy[idx] = { ...copy[idx], amount: Number(e.target.value) };
                          setPotonganItems(copy);
                        }}
                        placeholder="Nominal (Rp)"
                        className="w-36 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#1E293B]"
                      />
                      <button
                        type="button"
                        onClick={() => setPotonganItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg px-2 py-1.5 text-xs font-bold text-rose-500 hover:bg-rose-50"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Catatan Slip Gaji (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan tambahan yang tampil di bagian bawah slip gaji..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1E293B]"
                />
              </div>
            </div>

            {/* Ringkasan & Tombol Aksi */}
            <div className="rounded-2xl bg-[#1E293B] p-5 text-white">
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-slate-400">Total Pendapatan</p>
                  <p className="mt-0.5 text-sm font-bold text-[#7BB092]">
                    {formatRupiah(totalPendapatan)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Total Potongan</p>
                  <p className="mt-0.5 text-sm font-bold text-[#FF6337]">
                    - {formatRupiah(totalPotongan)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Gaji Bersih (Take Home Pay)</p>
                  <p className="mt-0.5 text-base font-extrabold text-white">
                    {formatRupiah(gajiBersih)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-slate-700 pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSubmit("DRAFT")}
                  className="rounded-xl border border-slate-500 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800 disabled:opacity-50"
                >
                  Simpan Draft
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSubmit("APPROVED")}
                  className="rounded-xl bg-[#73A270] px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-[#628f5f] disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Setujui & Terbitkan ke Staff"}
                </button>
              </div>
            </div>
          </div>

          {/* Daftar Status Slip Gaji Semua Staff (1 Kolom) */}
          <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm">
            <h2 className="mb-3 text-sm font-extrabold text-[#1E293B]">
              Riwayat Input Slip Gaji ({payslips.length})
            </h2>
            {payslips.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada slip gaji yang dibuat.</p>
            ) : (
              <div className="space-y-3">
                {payslips.map((slip) => (
                  <div
                    key={slip.id}
                    className="w-full rounded-2xl border border-slate-100 bg-[#F8FAF8] p-3.5 transition hover:border-[#73A270]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUserId(slip.userId);
                          setPeriod(slip.period);
                        }}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#1E293B]">{slip.employeeName}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              slip.status === "APPROVED"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {slip.status === "APPROVED" ? "Disetujui" : "Draft"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {slip.periodLabel} • {slip.jabatan}
                        </p>
                        <p className="mt-1.5 text-xs font-extrabold text-[#73A270]">
                          {formatRupiah(slip.gajiBersih)}
                        </p>
                      </button>

                      {currentUser.role === "admin" && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSlip(slip)}
                          title="Hapus Slip Gaji"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
