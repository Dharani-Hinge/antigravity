import { getVoiceAssessments } from "@/actions/voice-interview";
import { checkUser } from "@/lib/checkUser";
import VoiceInterviewView from "../_component/voice-interview-view";

export const dynamic = "force-dynamic";

const VoiceInterviewPage = async () => {
  const [assessments, user] = await Promise.all([
    getVoiceAssessments(),
    checkUser(),
  ]);

  return (
    <VoiceInterviewView
      assessments={assessments}
      user={user}
    />
  );
};

export default VoiceInterviewPage;
