import { getInstituteStudents } from "@/actions/institute";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import StudentsTable from "./_components/students-table";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (session.user.role !== "INSTITUTE_ADMIN") redirect("/dashboard");

  const students = await getInstituteStudents();

  return (
    <div className="container mx-auto py-6 px-4 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Student Directory</h1>
        <p className="text-muted-foreground mt-1">
          Manage and track student performance across all batches and courses.
        </p>
      </div>
      <StudentsTable students={students} />
    </div>
  );
}
