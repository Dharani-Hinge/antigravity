import { getResumeById } from "@/actions/resume";
import { checkUser } from "@/lib/checkUser";
import { notFound } from "next/navigation";
import ResumeComparison from "../../_components/resume-comparison";
import { Suspense } from "react";

const ResumeComparePage = async ({ params }) => {
    const { id } = await params;
    
    if (!id || id === "new") {
        notFound();
    }

    const [resumeData, userData] = await Promise.all([
        getResumeById(id),
        checkUser()
    ]);

    if (!resumeData) {
        notFound();
    }

    // Ensure serializable data
    const resume = JSON.parse(JSON.stringify(resumeData));
    const user = JSON.parse(JSON.stringify(userData));

    return (
        <div className="min-h-screen bg-background">
            <Suspense fallback={
                <div className="flex items-center justify-center h-screen">
                    <div className="animate-pulse text-primary font-bold">Initializing Pro-Optimizer...</div>
                </div>
            }>
                <ResumeComparison 
                    resume={resume} 
                    resumeId={id} 
                    initialContent={resume.content} 
                    user={user} 
                />
            </Suspense>
        </div>
    );
};

export default ResumeComparePage;
