import { getResumeById } from "@/actions/resume";
import { checkUser } from "@/lib/checkUser";
import { notFound } from "next/navigation";
import ResumePreviewPage from "../../_components/resume-preview-page";
import { Suspense } from "react";

const PreviewPage = async ({ params }) => {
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

    const resume = JSON.parse(JSON.stringify(resumeData));
    const user = JSON.parse(JSON.stringify(userData));

    return (
        <Suspense fallback={
            <div className="flex items-center justify-center h-screen bg-slate-900">
                <div className="animate-pulse text-primary font-bold text-lg">Loading Preview...</div>
            </div>
        }>
            <ResumePreviewPage
                resume={resume}
                resumeId={id}
                content={resume.content}
                user={user}
            />
        </Suspense>
    );
};

export default PreviewPage;
