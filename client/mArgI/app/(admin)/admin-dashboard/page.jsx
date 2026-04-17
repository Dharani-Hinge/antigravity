import { getInstituteStats } from "@/actions/institute";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import InstituteDashboard from "./_components/institute-dashboard";

// Revalidate every 5 minutes — reduces backend round-trips while keeping data fresh
export const revalidate = 300;

export default async function AdminDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (session.user.role !== "INSTITUTE_ADMIN") redirect("/dashboard");

  const stats = await getInstituteStats();

  return (
    <div className="container mx-auto py-6 px-4 sm:px-6">
      <InstituteDashboard
        stats={stats}
        instituteName={stats?.instituteName}
        adminName={session.user.name}
      />
    </div>
  );
}