import { cookies } from "next/headers";
import Link from "next/link";
import { resolveCurrentUser } from "../../lib/serverStore";
import { PersonalPayslipView } from "../../components/PayslipViews";

export const dynamic = "force-dynamic";

export default async function PersonalPayslipPage() {
  const cookieStore = cookies();
  const { user } = await resolveCurrentUser(cookieStore);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8FAF8] flex flex-col items-center justify-center p-8 text-center">
        <p className="text-sm font-bold text-[#1E293B] mb-2">
          Silakan masuk dengan PIN akun Anda terlebih dahulu untuk membuka Slip Gaji.
        </p>
        <Link
          href="/"
          className="rounded-xl bg-[#73A270] px-4 py-2 text-xs font-bold text-white hover:bg-[#5B8758]"
        >
          Kembali ke Login Portal
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAF8] px-4 py-8 sm:px-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex items-center justify-between print:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#1E293B] hover:border-[#73A270]"
          >
            ← Kembali ke Dashboard Portal
          </Link>
          <span className="text-xs font-semibold text-slate-500">
            Akun: <strong>{user.name}</strong> ({user.division})
          </span>
        </div>
        <PersonalPayslipView currentUser={user} />
      </div>
    </div>
  );
}
