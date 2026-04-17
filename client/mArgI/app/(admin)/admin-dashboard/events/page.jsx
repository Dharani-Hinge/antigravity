import { getCampusEvents } from "@/actions/institute";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import EventsView from "./_components/events-view";

export const dynamic = "force-dynamic";

export default async function CampusEventsPage() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");
  if (session.user.role !== "INSTITUTE_ADMIN") redirect("/dashboard");

  const events = await getCampusEvents();

  return (
    <div className="container mx-auto py-6 px-4 sm:px-6">
      <EventsView initialEvents={events} />
    </div>
  );
}
