import { getLearningStats } from "@/actions/institute";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import LearningView from "./_components/learning-view";

export const dynamic = "force-dynamic";

export default async function LearningPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (session.user.role !== "INSTITUTE_ADMIN") redirect("/dashboard");

  const stats = await getLearningStats();

  return (
    <div className="container mx-auto py-6 px-4 sm:px-6">
      <LearningView stats={stats} />
    </div>
  );
}
