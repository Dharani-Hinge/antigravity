import { getHiringStats } from "@/actions/institute";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import HiringView from "./_components/hiring-view";

export const dynamic = "force-dynamic";

export default async function HiringPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (session.user.role !== "INSTITUTE_ADMIN") redirect("/dashboard");

  const stats = await getHiringStats();

  return (
    <div className="container mx-auto py-6 px-4 sm:px-6">
      <HiringView stats={stats} />
    </div>
  );
}
