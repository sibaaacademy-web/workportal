# Sibaa Academy — Internal Workspace Portal

Portal tautan internal (*private workspace hub*) untuk staf **Sibaa Academy** dalam mengakses dokumen Google Drive, Google Sheets, dan Google Docs operasional kantor secara cepat.

## Fitur Utama
- **Identitas & Warna Sibaa Academy** (`#73A270`, `#FF6337`, `#7BB092`, `#F8FAF8`).
- **Akses Privat dengan PIN Kantor** (`OFFICE_PIN`).
- **Pencarian Instan & Filter Divisi** (Akademik & Kurikulum, Marketing & Sosmed, HR/Legal/Disnaker, Keuangan & Admin, Asrama & Operasional).
- **Deteksi Ikon Otomatis** untuk Google Sheets, Google Docs, dan Google Drive Folder.
- **Manajemen Mandiri:** Tambah, edit, hapus, dan sematkan (*pin*) tautan langsung dari antarmuka web.

## Cara Deploy ke Vercel
1. Upload repository ini ke **GitHub**.
2. Buka [Vercel](https://vercel.com), klik **Add New Project**, dan pilih repository ini.
3. Tambahkan **Environment Variable**:
   - `OFFICE_PIN` = PIN kantor yang diinginkan (contoh: `2026`).
4. *(Disarankan)* Buka tab **Storage** di dashboard proyek Vercel $\rightarrow$ **Connect Database** $\rightarrow$ pilih **Upstash Redis** (Gratis) agar perubahan link tersinkronisasi untuk semua staf.
5. Klik **Deploy**.
