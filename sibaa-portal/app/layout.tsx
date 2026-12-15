import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sibaa WorkPortal — Sistem Manajemen Internal Sibaa Academy",
  description:
    "Pusat direktori dokumen, pratinjau Google Drive, task progress, timeline deadline, room chat @mention, HRIS biodata & absensi, serta slip gaji Sibaa Academy Yogyakarta.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
