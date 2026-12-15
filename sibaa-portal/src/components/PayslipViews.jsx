"use client";

import React, { useEffect, useState } from "react";
import { PayslipDocument } from "./PayslipDocument";
import { formatPeriodLabel, formatRupiah } from "../lib/formatters";
import { Trash2 } from "lucide-react";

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
            Arsip Slip Gaji Pribadi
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
  const [employees, setEmployees] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  // Form State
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

  // Auto-populate profil staff & progress kerja bulanan saat staff atau periode berubah
  useEffect(() => {
    if (!selectedUserId) return;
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
      })
      .catch(() => {});
  }, [selectedUserId, period, employees, payslips, currentUser]);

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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-[#7BB092]/30 bg-white p-6 shadow-sm">
        <span className="rounded-full bg-[#FF6337]/15 px-3 py-1 text-xs font-bold text-[#FF6337]">
          Panel Otorisasi Admin & Advisor
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-[#1E293B]">
          Pengisian & Persetujuan Slip Gaji Staff
        </h1>
        <p className="text-xs text-slate-500">
          Isi rincian gaji per staff atau manajer. Setelah klik{" "}
          <strong>Setujui & Terbitkan ke Staff</strong>, slip otomatis masuk ke akun masing-masing staff.
        </p>
      </div>

      {feedback && (
        <div className="rounded-2xl border border-[#73A270] bg-[#73A270]/10 px-5 py-3.5 text-xs font-bold text-[#1E293B]">
          {feedback}
        </div>
      )}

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
            <h2 className="mb-3 text-sm font-extrabold text-[#73A270]">
              2. Kehadiran & Progress Kerja Selesai ({formatPeriodLabel(period)})
            </h2>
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
    </div>
  );
}
