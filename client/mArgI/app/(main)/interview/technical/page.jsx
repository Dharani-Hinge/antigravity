import { getAssessments } from "@/actions/interview";
import { checkUser } from "@/lib/checkUser";
import InterviewView from "../_component/interview-view";

export const dynamic = "force-dynamic";

export default async function TechnicalAssessmentPage() {
  const assessments = await getAssessments();
  const user = await checkUser();

  return (
    <InterviewView 
      assessments={assessments} 
      user={user} 
      type="Technical"
    />
  );
}
