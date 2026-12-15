"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Portal UI Error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-6 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center font-bold text-xl">
          !
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Terjadi Gangguan Tampilan Sementara
        </h2>
        <p className="text-sm text-slate-600">
          Sistem mendeteksi error pada cache browser. Klik tombol di bawah untuk memulihkan portal secara otomatis.
        </p>
        <button
          onClick={() => reset()}
          className="px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 transition"
        >
          Pulihkan & Muat Ulang
        </button>
      </div>
    </div>
  );
}
