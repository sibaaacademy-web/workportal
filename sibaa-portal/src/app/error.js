"use client";

import { useEffect } from "react";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error("Sibaa Portal Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F8FAF8] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-6 text-center shadow-lg space-y-4">
        <h2 className="text-base font-extrabold text-[#1E293B]">
          Terjadi Gangguan Koneksi Sementara
        </h2>
        <p className="text-xs text-slate-600">
          Silakan muat ulang halaman untuk menyinkronkan ulang sesi portal Anda.
        </p>
        <button
          onClick={() => reset()}
          className="px-4 py-2 rounded-xl bg-[#73A270] hover:bg-[#5B8758] text-white text-xs font-bold"
        >
          Muat Ulang Portal
        </button>
      </div>
    </div>
  );
}
