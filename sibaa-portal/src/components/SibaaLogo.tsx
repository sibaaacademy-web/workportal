import React from "react";

export function SibaaLogo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C81E1E] to-[#9B1C1C] text-white shadow-md ring-2 ring-white/20">
        {/* Emblem gerbang Torii + inisial S */}
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="h-6 w-6"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6 10C12 11.8 24 11.8 30 10"
            stroke="white"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M9 15.5H27"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M12.5 11.5V28M23.5 11.5V28"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="18" cy="21.5" r="2.2" fill="#FBBF24" />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col overflow-hidden">
          <span className="truncate text-base font-extrabold tracking-tight text-white">
            SIBAA ACADEMY
          </span>
          <span className="truncate text-[11px] font-medium text-slate-300">
            Work Portal • v1.5.0
          </span>
        </div>
      )}
    </div>
  );
}
