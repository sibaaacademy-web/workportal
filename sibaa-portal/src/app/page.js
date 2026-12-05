import { cookies } from "next/headers";
import DashboardClient from "../components/DashboardClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const cookieStore = cookies();
  const isAuthenticated = cookieStore.get("sibaa_auth")?.value === "authenticated";

  return <DashboardClient initialAuth={isAuthenticated} />;
}
