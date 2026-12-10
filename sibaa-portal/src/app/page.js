import { cookies } from "next/headers";
import DashboardClient from "../components/DashboardClient";
import { resolveCurrentUser } from "../lib/serverStore";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = cookies();
  const { user } = await resolveCurrentUser(cookieStore);

  return <DashboardClient initialUser={user} />;
}
