# Sibaa Academy — Internal Workspace Portal (v1.6)

Portal kerja internal **Sibaa Academy (Lembaga Pelatihan Bahasa Jepang)** berbasis **Next.js 14**, **Tailwind CSS**, dan **Upstash Redis** dengan antarmuka asli Sibaa Academy (`#73A270` & `#FF6337`).

## Fitur Utama Versi 1.6
1. **Desain & Tata Letak Asli Sibaa Academy (`v12`)**:
   - Mempertahankan sepenuhnya palet warna resmi Sibaa Academy (`sibaa-green`, `sibaa-orange`, `sibaa-bg`), sidebar navigasi, direktori file per divisi, progress tugas bulanan/tahunan, room chat, dan timeline deadline.
2. **HRIS, Presensi Harian & Biodata Mandiri**:
   - Absensi harian real-time WIB (`Hadir (WFO)`, `Remote (WFH)`, `Dinas Luar`, `Izin`, `Sakit`).
   - Pengisian biodata karyawan mandiri dengan indikator kelengkapan profil (`!`) dan master database karyawan untuk Admin & Advisor.
3. **Slip Gaji & Rekapitulasi Pengeluaran Spreadsheet**:
   - Auto-fill nomor rekening dan jumlah hari hadir bulanan langsung dari catatan absensi HRIS.
   - Ekspor rekap gaji maupun data HRIS ke format Spreadsheet Excel (`.xls`) dan CSV.
4. **Preview Dokumen Google Drive Langsung**:
   - Pratinjau Google Docs, Sheets, Slides, Forms, dan file Drive langsung di dalam modal portal.
5. **Keamanan & Stabilitas Cloud Upstash Redis**:
   - Auto-logout otomatis setelah 15 menit tidak aktif (`IdleTimeout`).
   - Sinkronisasi cloud Upstash Redis (`UPSTASH_REDIS_REST_URL` / `KV_REST_API_URL`) dengan endpoint diagnostik `/api/health`.
