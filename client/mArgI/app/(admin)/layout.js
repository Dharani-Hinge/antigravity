import AppShell from "@/app/(main)/_components/app-shell";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }) {
  const session = await auth();
  
  // Security Guard: Prevent non-admins from accessing these routes
  if (!session || session.user.role !== "INSTITUTE_ADMIN") {
    redirect("/dashboard");
  }

  return <AppShell user={session.user}>{children}</AppShell>;
}