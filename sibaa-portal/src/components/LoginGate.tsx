"use client";

import React, { useState } from "react";
import { Lock, ShieldCheck, ArrowRight, AlertCircle } from "lucide-react";
import { UserRole } from "@/types/portal";

interface LoginGateProps {
  onSuccess: (role: UserRole) => void;
}

export default function LoginGate({ onSuccess }: LoginGateProps) {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "PIN tidak valid.");
        setPin("");
      } else {
        onSuccess(data.role);
      }
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi internet Anda.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sibaa-navy via-[#13325E] to-sibaa-blue flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-white/20">
        <div className="bg-sibaa-navy p-7 text-center relative overflow-hidden">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-tr from-sibaa-blue to-sibaa-sky flex items-center justify-center shadow-lg border border-white/20">
            <span className="text-2xl font-black text-white tracking-tight">
              SA
            </span>
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            SIBAA ACADEMY
          </h1>
          <p className="text-xs text-sky-200 mt-1 font-medium">
            Internal Workspace & Document Portal
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Masukkan PIN Akses (Staf / Admin)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••••"
                className="w-full pl-10 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-center text-lg font-bold tracking-[0.4em] text-slate-800 focus:outline-none focus:ring-2 focus:ring-sibaa-blue focus:border-transparent transition"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !pin}
            className="w-full py-3.5 px-4 bg-sibaa-blue hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 text-sm"
          >
            {loading ? (
              <span>Memverifikasi PIN...</span>
            ) : (
              <>
                <span>Masuk ke Portal Kerja</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Autentikasi Server-Side & Terenkripsi Upstash Redis</span>
          </div>
        </form>
      </div>
    </div>
  );
}
