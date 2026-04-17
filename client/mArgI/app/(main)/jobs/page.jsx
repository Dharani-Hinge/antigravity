import { getRecommendedJobs } from "@/actions/jobs";
import { getAllResumes } from "@/actions/resume";
import { checkUser } from "@/lib/checkUser";
import JobListing from "./_components/job-listing";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function JobsPage({ searchParams }) {
  const user = await checkUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { country, city, role, jobType } = await searchParams;

  // Combine city + country into a location string for the API
  const location = city || country || "";

  const [jobs, resumes] = await Promise.all([
    getRecommendedJobs(location, role, jobType),
    getAllResumes(),
  ]);

  // ── Dynamic heading labels ──
  let headingLabel;
  let subLabel;

  if (jobType === "fulltime") {
    headingLabel = "Full Time Jobs";
    subLabel     = "Full Time Jobs";
  } else if (jobType === "internship") {
    headingLabel = "Internships";
    subLabel     = "Internships";
  } else {
    // Default: infer from user profile
    const userType = user?.userType?.toLowerCase();
    const defaultLabel =
      userType === "student"   ? "Internships" :
      userType === "fresher"   ? "Entry-level Jobs" :
      (user?.experience || 0) > 3 ? "Senior Jobs" :
      "Mid-level Jobs";
    headingLabel = defaultLabel;
    subLabel     = defaultLabel;
  }

  // ── Display info for sub-heading ──
  const displayLocation = city || country || user?.location || "Remote";
  const displayRole     = role || user?.specialization || user?.industry || "Software Engineering";

  return (
    <div className="container mx-auto py-6 px-4 sm:px-6">
      <div className="mb-8">
        <h1 className="font-bold gradient-title pb-2">
          Recommended {headingLabel}
        </h1>
        <p className="text-muted-foreground mt-2">
          Curated{" "}
          <span className="font-medium text-foreground">{subLabel}</span>{" "}
          based on:{" "}
          <span className="font-medium text-foreground">{displayRole}</span>
          {displayLocation ? (
            <>
              {" "}in{" "}
              <span className="font-medium text-foreground">{displayLocation}</span>
            </>
          ) : (
            <> (Remote)</>
          )}
        </p>
      </div>

      <JobListing jobs={jobs} resumes={resumes} user={user} />
    </div>
  );
}
