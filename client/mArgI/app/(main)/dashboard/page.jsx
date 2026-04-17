import { redirect } from "next/navigation";
import { getUserData } from "@/actions/user";
import { fetchMarketTrends, getUpgradeSkills, getIndustryInsights, getProfileAnalysis } from "@/actions/dashboard";
import { getAssessments } from "@/actions/interview";
import { getVoiceAssessments } from "@/actions/voice-interview";
import DashboardView from "./_components/dashboard-view";
import { auth } from "@/auth";

// Revalidate every 5 minutes — reduces backend round-trips while keeping data fresh
export const revalidate = 300;

const IndustryInsightsPage = async ({ searchParams }) => {
  const params = await searchParams;
  const currentTab = params?.tab || "overview"; // Default to overview
  
  // 1. Get session (fastest check)
  const session = await auth();
  if (!session?.user) {
    redirect("/sign-in");
  }

  if (session.user.role === "INSTITUTE_ADMIN") {
    redirect("/admin-dashboard");
  }

  // 2. Fetch all data in parallel
  const [userData, marketTrends, careerStatus, assessments, profileAnalysis, voiceAssessments] = await Promise.all([
    getUserData(),
    fetchMarketTrends(),
    getUpgradeSkills(),
    getAssessments(),
    getProfileAnalysis(),
    getVoiceAssessments(),
  ]);

  if (!userData) {
    redirect("/sign-in");
  }

  // 3. Early redirect if not onboarded (using the freshly fetched userData)
  if (!userData.onboarded) {
    redirect("/onboarding");
  }

  // 4. Fetch insights (depends on userData.industry, so must be after parallel fetch 1)
  const insights = await getIndustryInsights(userData.industry);

  return (
    <div className="container mx-auto">
      <DashboardView
        defaultTab={currentTab}
        user={session?.user}
        userData={userData}
        insights={insights}
        marketTrends={marketTrends}
        careerStatus={careerStatus}
        assessments={assessments}
        voiceAssessments={voiceAssessments}
        profileAnalysis={profileAnalysis}
        standardPlanIds={{
          BASIC: process.env.RAZORPAY_PLAN_ID_BASIC,
          PREMIUM: process.env.RAZORPAY_PLAN_ID_PREMIUM,
          BASIC_DISCOUNT: process.env.RAZORPAY_PLAN_ID_BASIC_DISCOUNT,
          PREMIUM_DISCOUNT: process.env.RAZORPAY_PLAN_ID_PREMIUM_DISCOUNT,
        }}
      />
    </div>
  );
};

export default IndustryInsightsPage;

