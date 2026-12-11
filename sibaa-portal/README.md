# Sibaa Academy — Internal Workspace Portal (v13)

Portal kerja internal **Sibaa Academy (Lembaga Pelatihan Bahasa Jepang)** berbasis **Next.js 14**, **Tailwind CSS**, dan **Upstash Redis**.

## Fitur Utama Versi 13
1. **Login PIN Personal & Role-Based Access**:
   - **Manajer Operasional (`admin`)**: Akses penuh seluruh divisi, manajemen user & PIN, kelola divisi, input & rekap slip gaji, serta master database HRIS karyawan.
   - **Advisor (`advisor`)**: Akses lintas divisi, tambah deadline timeline, input/persetujuan slip gaji, dan rekapitulasi gaji karyawan.
   - **Staf Divisi (`staff`)**: Akses kerja divisi masing-masing, Room Chat tim, arsip Slip Gaji pribadi (unduh PDF), serta presensi & pengisian biodata HRIS mandiri.
2. **Modul Slip Gaji & Rekapitulasi Pengeluaran (Admin & Advisor)**:
   - Identitas resmi **Sibaa Academy — Lembaga Pelatihan Bahasa Jepang**.
   - Auto-fill data rekening & jumlah hari hadir dari catatan absensi HRIS.
   - **Tab Rekap Gaji & Spreadsheet**: Filter **Per Periode (Bulanan)** maupun **Per Tahun (Tahunan)** dengan ringkasan total pengeluaran perusahaan, akumulasi per karyawan, serta ekspor langsung ke **Excel (`.xls`)** dan **CSV (`.csv`)**.
3. **Sistem HRIS (Human Resource Information System)**:
   - **Absensi Harian**: Absen Masuk (*Clock In*) & Absen Pulang (*Clock Out*) real-time WIB (`Hadir (WFO)`, `Remote (WFH)`, `Dinas Luar`, `Izin`, `Sakit`) + pantauan absensi tim & ekspor Excel.
   - **Data Diri Karyawan**: Formulir biodata wajib yang diisi dan dapat diperbarui mandiri oleh masing-masing karyawan (tersinkron otomatis ke data rekening Slip Gaji).
   - **Database Seluruh Karyawan (Khusus Admin)**: Tabel master data seluruh karyawan lengkap dengan filter dan tombol **Unduh Database Excel (`.xls`)** & **CSV (`.csv`)**.

## Konfigurasi Environment Vercel
Tambahkan variabel berikut pada Vercel Project Settings:
- `KV_REST_API_URL` (atau `UPSTASH_REDIS_REST_URL`)
- `KV_REST_API_TOKEN` (atau `UPSTASH_REDIS_REST_TOKEN`)
