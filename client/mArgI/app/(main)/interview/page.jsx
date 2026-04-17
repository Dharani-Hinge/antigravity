import { getAssessments } from "@/actions/interview";
import { checkUser } from "@/lib/checkUser";
import InterviewView from "./_component/interview-view";

export const dynamic = "force-dynamic";

const InterviewPage = async () => {
  const assessments = await getAssessments();
  const user = await checkUser();

  return (
    <InterviewView 
      assessments={assessments} 
      user={user} 
    />
  );
};

export default InterviewPage;