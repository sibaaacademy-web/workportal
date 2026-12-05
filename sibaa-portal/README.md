# Sibaa Academy — Internal Workspace Portal

Portal tautan internal (*private workspace hub*) untuk staf **Sibaa Academy** dalam mengakses dokumen Google Drive, Google Sheets, dan Google Docs operasional kantor secara cepat.

## Cara Deploy ke Vercel
1. Upload seluruh file & folder di dalam `sibaa-portal` ke root repository **GitHub**.
2. Buka [Vercel](https://vercel.com), klik **Add New Project**, dan pilih repository ini.
3. Tambahkan **Environment Variable**:
   - `OFFICE_PIN` = PIN kantor yang diinginkan (contoh: `2026`).
4. *(Disarankan)* Buka tab **Storage** di dashboard proyek Vercel -> **Connect Database** -> pilih **Upstash Redis** (Gratis) agar perubahan link tersinkronisasi untuk semua staf.
5. Klik **Deploy**.
