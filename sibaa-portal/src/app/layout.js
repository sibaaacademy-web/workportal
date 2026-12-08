import "./globals.css";
import { Plus_Jakarta_Sans } from "next/font/google";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata = {
  title: "Workspace Portal | Sibaa Academy",
  description: "Pusat Tautan, Dokumen, Pesan Tim & Jadwal Internal Sibaa Academy",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className={`${jakarta.className} antialiased min-h-screen flex flex-col`}>
        {children}
      </body>
    </html>
  );
}
