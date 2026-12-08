import { cookies } from "next/headers";
import DashboardClient from "../components/DashboardClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const cookieStore = cookies();
  const authCookie = cookieStore.get("sibaa_auth")?.value;

  let initialRole = null;
  if (authCookie === "admin") {
    initialRole = "admin";
  } else if (authCookie === "staff" || authCookie === "authenticated") {
    initialRole = "staff";
  }

  return <DashboardClient initialRole={initialRole} />;
}
