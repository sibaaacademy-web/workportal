export const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

export function getCurrentYearMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function resolveTaskPeriodMonth(task) {
  if (task?.periodMonth && /^\d{4}-\d{2}$/.test(task.periodMonth)) {
    return task.periodMonth;
  }
  if (task?.estimatedEndAt && /^\d{4}-\d{2}/.test(task.estimatedEndAt)) {
    return task.estimatedEndAt.slice(0, 7);
  }
  if (task?.createdAt && /^\d{4}-\d{2}/.test(task.createdAt)) {
    return task.createdAt.slice(0, 7);
  }
  return getCurrentYearMonth();
}

export function formatPeriodMonthLabel(periodMonth) {
  if (!periodMonth || !/^\d{4}-\d{2}$/.test(periodMonth)) {
    return periodMonth || "-";
  }
  const [yStr, mStr] = periodMonth.split("-");
  const mIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${MONTH_NAMES_ID[mIdx]} ${yStr}`;
}

export function shiftPeriodMonth(periodMonth, deltaMonths) {
  const [yStr, mStr] = (periodMonth || getCurrentYearMonth())
    .split("-")
    .map(Number);
  const dt = new Date(yStr, (mStr || 1) - 1 + deltaMonths, 1);
  const nextY = dt.getFullYear();
  const nextM = String(dt.getMonth() + 1).padStart(2, "0");
  return `${nextY}-${nextM}`;
}

export function getTaskTimeAlert(estimatedEndAt, status) {
  if (status === "selesai") {
    return {
      state: "done",
      label: "Selesai Tepat Waktu",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      isUrgentAlert: false,
    };
  }
  if (!estimatedEndAt) {
    return {
      state: "none",
      label: "Tanpa batas waktu",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
      isUrgentAlert: false,
    };
  }

  const targetMs = new Date(estimatedEndAt).getTime();
  if (Number.isNaN(targetMs)) {
    return {
      state: "none",
      label: estimatedEndAt,
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
      isUrgentAlert: false,
    };
  }

  const diffMs = targetMs - Date.now();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    const overdueHours = Math.abs(diffHours);
    const overdueLabel =
      overdueHours < 24
        ? `Lewat ${Math.max(1, overdueHours)} jam`
        : `Lewat ${Math.abs(diffDays)} hari`;
    return {
      state: "overdue",
      label: `TERLEWAT (${overdueLabel})`,
      badgeClass: "bg-red-100 text-red-700 border-red-300",
      isUrgentAlert: true,
    };
  }

  if (diffHours <= 24) {
    const remLabel =
      diffHours <= 1 ? "Kurang dari 1 jam lagi!" : `Sisa ${diffHours} jam lagi`;
    return {
      state: "approaching",
      label: `MENDEKATI BATAS (${remLabel})`,
      badgeClass: "bg-sibaa-orange text-white border-sibaa-orange",
      isUrgentAlert: true,
    };
  }

  if (diffDays <= 2) {
    return {
      state: "soon",
      label: `Sisa ${diffDays} hari`,
      badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
      isUrgentAlert: false,
    };
  }

  return {
    state: "safe",
    label: `Sisa ${diffDays} hari`,
    badgeClass: "bg-sibaa-green/10 text-sibaa-greenDark border-sibaa-green/30",
    isUrgentAlert: false,
  };
}

export function computeMonthlyTaskStats(tasks = [], periodMonth) {
  const monthTasks = tasks.filter(
    (t) => resolveTaskPeriodMonth(t) === periodMonth
  );
  const total = monthTasks.length;
  const diserahkan = monthTasks.filter((t) => t.status === "diserahkan").length;
  const dikerjakan = monthTasks.filter((t) => t.status === "dikerjakan").length;
  const selesai = monthTasks.filter((t) => t.status === "selesai").length;

  const urgentAlerts = monthTasks
    .map((t) => ({
      task: t,
      alert: getTaskTimeAlert(t.estimatedEndAt, t.status),
    }))
    .filter((item) => item.alert.isUrgentAlert);

  const completionPct = total === 0 ? 0 : Math.round((selesai / total) * 100);
  const activeProgressPct =
    total === 0
      ? 0
      : Math.round(
          ((selesai * 1 + dikerjakan * 0.5 + diserahkan * 0.15) / total) * 100
        );

  return {
    monthTasks,
    total,
    diserahkan,
    dikerjakan,
    selesai,
    urgentAlerts,
    completionPct,
    activeProgressPct,
  };
}

export function computeAnnualTaskStats(tasks = [], yearStr) {
  const safeYear = String(yearStr || new Date().getFullYear());
  const monthlyBreakdown = MONTH_SHORT_ID.map((shortLabel, idx) => {
    const monthNum = String(idx + 1).padStart(2, "0");
    const periodMonth = `${safeYear}-${monthNum}`;
    const mStats = computeMonthlyTaskStats(tasks, periodMonth);
    return {
      monthIndex: idx,
      monthNum,
      periodMonth,
      shortLabel,
      fullLabel: MONTH_NAMES_ID[idx],
      total: mStats.total,
      selesai: mStats.selesai,
      dikerjakan: mStats.dikerjakan,
      diserahkan: mStats.diserahkan,
      completionPct: mStats.completionPct,
      activeProgressPct: mStats.activeProgressPct,
      hasTasks: mStats.total > 0,
    };
  });

  const activeMonths = monthlyBreakdown.filter((m) => m.hasTasks);
  const activeMonthsCount = activeMonths.length;

  const averageMonthlyCompletionPct =
    activeMonthsCount === 0
      ? 0
      : Math.round(
          activeMonths.reduce((sum, m) => sum + m.completionPct, 0) /
            activeMonthsCount
        );

  const totalTasksYear = monthlyBreakdown.reduce((sum, m) => sum + m.total, 0);
  const totalCompletedYear = monthlyBreakdown.reduce(
    (sum, m) => sum + m.selesai,
    0
  );
  const overallYearCompletionPct =
    totalTasksYear === 0
      ? 0
      : Math.round((totalCompletedYear / totalTasksYear) * 100);

  return {
    year: safeYear,
    monthlyBreakdown,
    activeMonthsCount,
    averageMonthlyCompletionPct,
    totalTasksYear,
    totalCompletedYear,
    overallYearCompletionPct,
  };
}
