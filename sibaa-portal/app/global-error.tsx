"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-slate-200 p-6 text-center space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Sibaa WorkPortal</h2>
          <p className="text-sm text-slate-600">
            Halaman perlu dimuat ulang agar sinkron dengan versi terbaru.
          </p>
          <button
            onClick={() => reset()}
            className="px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-medium"
          >
            Muat Ulang Sekarang
          </button>
        </div>
      </body>
    </html>
  );
}
