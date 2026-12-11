export function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function formatPeriodLabel(period) {
  if (!period || !period.includes("-")) return period || "-";
  const [year, month] = period.split("-");
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];
  const idx = parseInt(month, 10) - 1;
  return `${months[idx] ?? month} ${year}`;
}

export function formatLastActive(isoDate) {
  if (!isoDate) {
    return { label: "Belum pernah aktif", isOnline: false };
  }
  const last = new Date(isoDate).getTime();
  if (Number.isNaN(last)) {
    return { label: "Belum pernah aktif", isOnline: false };
  }
  const now = Date.now();
  const diffSec = Math.max(0, Math.floor((now - last) / 1000));

  if (diffSec < 120) {
    return { label: "Aktif sekarang", isOnline: true };
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return { label: `Aktif ${diffMin} menit lalu`, isOnline: false };
  }
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return { label: `Aktif ${diffHour} jam lalu`, isOnline: false };
  }
  const formatted = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoDate));
  return { label: `Terakhir aktif ${formatted}`, isOnline: false };
}
