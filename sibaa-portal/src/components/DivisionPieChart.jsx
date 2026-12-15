"use client";

import React, { useState } from "react";
import { PieChart as PieChartIcon } from "lucide-react";

const FALLBACK_COLORS = [
  "#73A270",
  "#FF6337",
  "#3B82F6",
  "#F59E0B",
  "#7BB092",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
];

export default function DivisionPieChart({
  links,
  divisions = [],
  selectedDivision,
  onSelectDivision,
}) {
  const [hoveredDiv, setHoveredDiv] = useState(null);

  const total = links.length;

  const stats = divisions.map((divObj, idx) => {
    const name = typeof divObj === "string" ? divObj : divObj.name;
    const color =
      (typeof divObj === "object" && divObj.color) ||
      FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
    const count = links.filter((l) => l.division === name).length;
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
    return {
      name,
      count,
      percentage,
      color,
    };
  });

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-sibaa-green/10 text-sibaa-green">
            <PieChartIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-sibaa-slate">
              Distribusi Dokumen & Pekerjaan per Divisi
            </h2>
            <p className="text-xs text-slate-500">
              Klik kategori pada grafik atau legenda untuk menyaring file terkait
            </p>
          </div>
        </div>
        <span className="text-xs font-semibold text-sibaa-green bg-sibaa-green/10 px-3 py-1 rounded-full self-start sm:self-auto">
          Total: {total} Dokumen
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-4 flex justify-center relative">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 160 160">
              {total === 0 ? (
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="transparent"
                  stroke="#E2E8F0"
                  strokeWidth="24"
                />
              ) : (
                stats.map((item) => {
                  if (item.count === 0) return null;
                  const fraction = item.count / total;
                  const strokeDasharray = `${fraction * circumference} ${circumference}`;
                  const strokeDashoffset = -cumulativePercent * circumference;
                  cumulativePercent += fraction;

                  const isActive =
                    selectedDivision === item.name || hoveredDiv === item.name;

                  return (
                    <circle
                      key={item.name}
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="transparent"
                      stroke={item.color}
                      strokeWidth={isActive ? "28" : "24"}
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setHoveredDiv(item.name)}
                      onMouseLeave={() => setHoveredDiv(null)}
                      onClick={() =>
                        onSelectDivision(
                          selectedDivision === item.name ? "Semua" : item.name
                        )
                      }
                    />
                  );
                })
              )}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-2xl font-extrabold text-sibaa-slate">
                {hoveredDiv
                  ? stats.find((s) => s.name === hoveredDiv)?.count ?? total
                  : total}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 line-clamp-1">
                {hoveredDiv ? hoveredDiv.split(" ")[0] : "Total File"}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {stats.map((item) => {
            const isSelected = selectedDivision === item.name;
            return (
              <button
                key={item.name}
                type="button"
                onMouseEnter={() => setHoveredDiv(item.name)}
                onMouseLeave={() => setHoveredDiv(null)}
                onClick={() =>
                  onSelectDivision(isSelected ? "Semua" : item.name)
                }
                className={`text-left p-3 rounded-xl border transition-all ${
                  isSelected
                    ? "border-sibaa-green bg-sibaa-green/5 ring-1 ring-sibaa-green/30"
                    : "border-slate-100 hover:border-slate-300 bg-slate-50/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-bold text-sibaa-slate truncate">
                      {item.name}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-slate-700 shrink-0">
                    {item.count}{" "}
                    <span className="text-slate-400 font-normal">
                      ({item.percentage}%)
                    </span>
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
