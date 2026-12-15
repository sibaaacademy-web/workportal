"use client";

import React, { useRef } from "react";
import { formatRupiah } from "../lib/formatters";

export function PayslipDocument({ payslip, onDownloadPdf }) {
  const slipRef = useRef(null);

  const handlePrintPdf = () => {
    if (onDownloadPdf) {
      onDownloadPdf();
      return;
    }
    window.print();
  };

  return (
    <div className="space-y-4">
      {/* Action Toolbar (Disembunyikan saat print/PDF) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7BB092]/30 bg-white px-5 py-3.5 shadow-sm print:hidden">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#73A270]" />
          <span className="text-xs font-semibold text-[#1E293B]">
            Periode {payslip.periodLabel} • Disetujui oleh{" "}
            {payslip.approvedBy || "Admin / Advisor"}
          </span>
        </div>

        <button
          type="button"
          onClick={handlePrintPdf}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF6337] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#e55329]"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          Unduh Slip Gaji (PDF)
        </button>
      </div>

      {/* Dokumen Slip Gaji Resmi Sibaa Academy */}
      <div
        ref={slipRef}
        id="sibaa-payslip-printable"
        className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-[#7BB092]/40 bg-white shadow-lg print:max-w-none print:rounded-none print:border-none print:shadow-none"
      >
        {/* Top Brand Banner */}
        <div className="relative bg-gradient-to-r from-[#73A270] via-[#679664] to-[#7BB092] px-8 py-7 text-white">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-2 shadow-md">
                <img
                  src="/logo-sibaa.png"
                  alt="Sibaa Academy"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-white/85">
                  Lembaga Pelatihan Bahasa Jepang
                </p>
                <h1 className="text-2xl font-extrabold tracking-tight">SIBAA ACADEMY</h1>
                <p className="text-xs text-white/90">Yogyakarta, Daerah Istimewa Yogyakarta</p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <span className="inline-block rounded-full bg-[#FF6337] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                SLIP GAJI RESMI • CONFIDENTIAL
              </span>
              <p className="mt-2 text-lg font-bold">{payslip.periodLabel}</p>
              <p className="text-[11px] text-white/85">
                No. Ref: {String(payslip.id || "").toUpperCase()}
              </p>
            </div>
          </div>
        </div>

        {/* Informasi Karyawan, Rekening & Rekap Kinerja */}
        <div className="grid grid-cols-1 gap-6 border-b border-slate-100 bg-[#F8FAF8] px-8 py-6 md:grid-cols-2">
          {/* Kolom Kiri: Identitas & Rekening */}
          <div className="space-y-2.5 rounded-2xl border border-[#7BB092]/25 bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#73A270]">
              Data Penerima & Rekening
            </p>
            <div className="grid grid-cols-3 gap-1 text-xs">
              <span className="text-slate-500">Nama Lengkap</span>
              <span className="col-span-2 font-bold text-[#1E293B]">: {payslip.employeeName}</span>

              <span className="text-slate-500">Jabatan / Divisi</span>
              <span className="col-span-2 font-semibold text-[#1E293B]">
                : {payslip.jabatan} ({payslip.division})
              </span>

              <span className="text-slate-500">Periode Gaji</span>
              <span className="col-span-2 font-semibold text-[#1E293B]">: {payslip.periodLabel}</span>

              <span className="text-slate-500">No. Rekening</span>
              <span className="col-span-2 font-bold text-[#1E293B]">
                : {payslip.bankName || "-"} — {payslip.bankAccountNumber || "-"}
              </span>

              <span className="text-slate-500">Atas Nama</span>
              <span className="col-span-2 font-medium text-slate-700">
                : {payslip.bankAccountHolder || payslip.employeeName}
              </span>
            </div>
          </div>

          {/* Kolom Kanan: Kehadiran & Progress Kerja Bulanan */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#7BB092]/25 bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#73A270]">
              Rekap Kehadiran & Progress Kerja ({payslip.periodLabel})
            </p>

            <div className="my-2 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#F8FAF8] p-3">
                <p className="text-[11px] text-slate-500">Jumlah Kehadiran</p>
                <p className="mt-0.5 text-lg font-extrabold text-[#1E293B]">
                  {payslip.attendanceDays}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    / {payslip.workingDaysTotal} Hari
                  </span>
                </p>
              </div>

              <div className="rounded-xl bg-[#F8FAF8] p-3">
                <p className="text-[11px] text-slate-500">Progress Kerja Selesai</p>
                <p className="mt-0.5 text-lg font-extrabold text-[#73A270]">
                  {payslip.workProgressPercent}%{" "}
                  <span className="text-xs font-normal text-slate-500">
                    ({payslip.completedTasksCount}/{payslip.totalTasksCount} Tugas)
                  </span>
                </p>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#73A270]"
                style={{ width: `${Math.min(100, Math.max(0, payslip.workProgressPercent))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Rincian Pendapatan & Potongan */}
        <div className="grid grid-cols-1 gap-6 px-8 py-6 md:grid-cols-2">
          {/* Komponen Pendapatan */}
          <div className="rounded-2xl border border-slate-200/80 p-5">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#73A270]">
                Komponen Pendapatan
              </h3>
              <span className="rounded-md bg-[#73A270]/10 px-2 py-0.5 text-[11px] font-bold text-[#73A270]">
                (+) Penerimaan
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Gaji Pokok</span>
                <span className="font-semibold text-[#1E293B]">{formatRupiah(payslip.gajiPokok)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Tunjangan Kinerja</span>
                <span className="font-semibold text-[#1E293B]">
                  {formatRupiah(payslip.tunjanganKinerja)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Reimburse</span>
                <span className="font-semibold text-[#1E293B]">{formatRupiah(payslip.reimburse)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Tunjangan BPJS</span>
                <span className="font-semibold text-[#1E293B]">
                  {formatRupiah(payslip.tunjanganBpjs)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-slate-600">Bonus Lain</span>
                  {payslip.bonusLainNote && (
                    <p className="text-[10px] text-slate-400">({payslip.bonusLainNote})</p>
                  )}
                </div>
                <span className="font-semibold text-[#1E293B]">{formatRupiah(payslip.bonusLain)}</span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-dashed border-slate-200 pt-3 text-sm font-extrabold text-[#73A270]">
                <span>Total Pendapatan</span>
                <span>{formatRupiah(payslip.totalPendapatan)}</span>
              </div>
            </div>
          </div>

          {/* Komponen Potongan */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 p-5">
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#FF6337]">
                  Komponen Potongan
                </h3>
                <span className="rounded-md bg-[#FF6337]/10 px-2 py-0.5 text-[11px] font-bold text-[#FF6337]">
                  (-) Pengurang
                </span>
              </div>

              {!payslip.potonganItems || payslip.potonganItems.length === 0 ? (
                <p className="py-6 text-center text-xs italic text-slate-400">
                  Tidak ada potongan pada periode ini.
                </p>
              ) : (
                <div className="space-y-3 text-xs">
                  {payslip.potonganItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between">
                      <span className="text-slate-600">{item.label}</span>
                      <span className="font-semibold text-[#1E293B]">
                        {formatRupiah(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-dashed border-slate-200 pt-3 text-sm font-extrabold text-[#FF6337]">
              <span>Total Potongan</span>
              <span>- {formatRupiah(payslip.totalPotongan)}</span>
            </div>
          </div>
        </div>

        {/* Highlight Take Home Pay */}
        <div className="mx-8 mb-6 rounded-2xl bg-[#1E293B] px-6 py-5 text-white">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7BB092]">
                Total Gaji Bersih Diterima (Take Home Pay)
              </p>
              <p className="text-[11px] text-slate-300">
                Ditransfer ke rekening {payslip.bankName || "-"} ({payslip.bankAccountNumber || "-"})
              </p>
            </div>
            <p className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {formatRupiah(payslip.gajiBersih)}
            </p>
          </div>
        </div>

        {/* Footer Otorisasi */}
        <div className="flex flex-col justify-between gap-4 border-t border-slate-100 bg-[#F8FAF8] px-8 py-5 text-xs text-slate-500 sm:flex-row sm:items-end">
          <div>
            {payslip.notes && (
              <p className="mb-1 text-slate-600">
                <span className="font-semibold">Catatan:</span> {payslip.notes}
              </p>
            )}
            <p>
              Dokumen ini diterbitkan secara elektronik oleh sistem internal{" "}
              <strong className="text-[#1E293B]">Sibaa Academy (Lembaga Pelatihan Bahasa Jepang)</strong>{" "}
              dan sah tanpa tanda tangan basah.
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[11px] text-slate-400">Disetujui & Diverifikasi Oleh,</p>
            <p className="mt-3 font-bold text-[#1E293B]">
              {payslip.approvedBy || "Manajemen Sibaa Academy"}
            </p>
            <p className="text-[11px] text-[#73A270]">
              Lembaga Pelatihan Bahasa Jepang • Sibaa Academy
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
