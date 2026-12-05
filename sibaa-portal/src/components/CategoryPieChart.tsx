"use client";

import React from "react";
import { Division, PortalLink } from "@/types/portal";

interface CategoryPieChartProps {
  divisions: Division[];
  links: PortalLink[];
}

export default function CategoryPieChart({
  divisions,
  links,
}: CategoryPieChartProps) {
  const total = links.length;

  const stats = divisions.map((div) => {
    const count = links.filter((l) => l.divisionId === div.id).length;
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
    return {
      ...div,
      count,
      percentage,
    };
  });

  // Bangun gradient conic untuk pie chart murni CSS tanpa library berat
  let cumulative = 0;
  const gradientStops = stats
    .filter((s) => s.count > 0)
    .map((s) => {
      const start = cumulative;
      const slice = (s.count / total) * 100;
      cumulative += slice;
      return `${s.color} ${start.toFixed(2)}% ${cumulative.toFixed(2)}%`;
    });

  const conicGradient =
    gradientStops.length > 0
      ? `conic-gradient(${gradientStops.join(", ")})`
      : "conic-gradient(#E2E8F0 0% 100%)";

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800">
            Distribusi Dokumen per Divisi
          </h3>
          <p className="text-xs text-slate-500">
            Total {total} tautan aktif tersimpan
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
          <div
            className="w-32 h-32 rounded-full shadow-inner transition-all duration-500"
            style={{ background: conicGradient }}
          />
          <div className="absolute w-20 h-20 bg-white rounded-full flex flex-col items-center justify-center shadow-sm">
            <span className="text-lg font-extrabold text-sibaa-navy">
              {total}
            </span>
            <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
              File
            </span>
          </div>
        </div>

        <div className="w-full space-y-2.5">
          {stats.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-medium text-slate-700 truncate">
                  {item.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="font-bold text-slate-800">{item.count}</span>
                <span className="text-slate-400 w-9 text-right">
                  ({item.percentage}%)
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
