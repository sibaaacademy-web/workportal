import { cookies } from "next/headers";
import DashboardClient from "../components/DashboardClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const cookieStore = cookies();
  const authCookie = cookieStore.get("sibaa_auth")?.value;

  let initialRole = null;
  let initialUserId = null;

  if (authCookie) {
    if (authCookie.startsWith("{")) {
      try {
        const parsed = JSON.parse(authCookie);
        initialRole = parsed.role || null;
        initialUserId = parsed.userId || null;
      } catch {
        initialRole = null;
      }
    } else if (authCookie === "admin") {
      initialRole = "admin";
      initialUserId = "usr-isnandar";
    } else if (authCookie === "staff" || authCookie === "authenticated") {
      initialRole = "staff";
      initialUserId = "usr-byan";
    }
  }

  return (
    <DashboardClient
      initialRole={initialRole}
      initialUserId={initialUserId}
    />
  );
}
