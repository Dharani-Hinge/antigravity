import { getResumeById, getUserResumeStats } from "@/actions/resume";
import { Suspense } from "react";
import ResumeBuilder from "../_components/resume-builder";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

import { checkUser } from "@/lib/checkUser";

const ResumeEditorPage = async ({ params, searchParams }) => {
    // Await params and searchParams as required in Next.js 15+ 
    // (treating as async is safer for future compatibility)
    const { id } = await params; 
    const { initialTitle, template } = await searchParams;

    if (!id || id === "undefined") {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center space-y-4">
                    <h1 className="text-2xl font-bold text-destructive">Invalid Resume ID</h1>
                    <p className="text-muted-foreground">The resume ID provided is invalid. Please return to the list and try again.</p>
                    <Link href="/resume">
                        <Button variant="outline">Back to Resumes</Button>
                    </Link>
                </div>
            </div>
        );
    }

    const isNew = id === 'new';
    
    let resumeData = null;
    let statsData = { count: 0, limit: 3, canCreate: true };
    let userData = null;

    if (!isNew) {
        const [res, stats, user] = await Promise.all([
            getResumeById(id),
            getUserResumeStats(),
            checkUser()
        ]);
        resumeData = res;
        statsData = stats;
        userData = user;
    } else {
        userData = await checkUser();
    }

    // Ensure serializable data for Client Components
    const resume = JSON.parse(JSON.stringify(resumeData || null));
    const stats = JSON.parse(JSON.stringify(statsData || { count: 0, limit: 3, canCreate: true }));
    const user = JSON.parse(JSON.stringify(userData || null));

    if (!isNew && !resume && !initialTitle) {
        notFound();
    }

    // Lock Only if it's a New Draft AND user cannot create more
    // OR if it's an existing draft but user is OVER the limit (e.g. downgraded)
    const isReadOnly = !resume 
        ? !stats.canCreate 
        : stats.count >= stats.limit;

    return (
        <div className="container mx-auto py-6">
            <div className="flex flex-col space-y-2 mb-2">
                <Link href="/resume">
                    <Button variant="link" className="gap-2 pl-0">
                        <ArrowLeft className="h-4 w-4" />
                        Back to Resumes
                    </Button>
                </Link>
            </div>
            
            <Suspense fallback={
                <div className="flex items-center justify-center min-h-screen">
                    <div className="text-primary animate-pulse">Loading Builder...</div>
                </div>
            }>
                <ResumeBuilder 
                     initialContent={resume?.content || ""} 
                     resume={resume}
                     initialTitle={initialTitle || resume?.title || "My Resume"}
                     resumeId={id}
                     isReadOnly={isReadOnly}
                     user={user}
                     selectedTemplate={template}
                />
            </Suspense>
        </div>
    );
};

export default ResumeEditorPage;
