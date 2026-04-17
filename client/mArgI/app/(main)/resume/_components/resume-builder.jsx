"use client";

import { updateResume, createResume, improvedWithAI, cleanupEmptyResumes, analyzeResume, fullImproveResume } from "@/actions/resume";
import { useRouter, useSearchParams } from "next/navigation";
import useFetch from "@/app/hooks/use-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { zodResolver } from "@hookform/resolvers/zod";
import { Download, Save, Loader2, Sparkles, Edit, AlertTriangle, Eye } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useEffect, useState, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import { Controller, useForm } from "react-hook-form";
import { resumeSchema } from "@/lib/validations";
import EntryForm from "./entry-form";
import { toast } from "sonner";
import { entriesToMarkdown } from "@/app/lib/helper";
import ResumeScore from "./resume-score";
import { generateResumeHTML } from "@/app/lib/resume-templates";

const MDEditor = dynamic(() => import("@uiw/react-md-editor"), { ssr: false });

const ResumeBuilder = ({ initialContent, resume, resumeId, initialTitle, isReadOnly, user, selectedTemplate }) => {
    const [mounted, setMounted] = useState(false);
    const [activeTab, setActiveTab] = useState("edit");
    const [previewContent, setPreviewContent] = useState(initialContent);
    const [isGenerating, setIsGenerating] = useState(false);
    const [resumeScore, setResumeScore] = useState(resume?.atsScore);
    const [planLimitReached, setPlanLimitReached] = useState(isReadOnly);
    const router = useRouter();
    const isNewDraft = resumeId === "new";

    const searchParams = useSearchParams();
    const shouldScan = useMemo(() => {
        if (!searchParams) return false;
        return searchParams.get("scan") === "true";
    }, [searchParams]);

    const { control, register, setValue, getValues, watch, reset, formState: { errors } } = useForm({
        resolver: zodResolver(resumeSchema),
        defaultValues: {
            contactInfo: {},
            summary: "",
            skills: "",
            experience: [],
            education: [],
            projects: [],
        },
    });

    const [saveResumeFn, , isSaving, saveError] = useFetch(updateResume);
    const [analyzeResumeFn, analysisResult, isAnalyzing] = useFetch(analyzeResume);
    const [showReview, setShowReview] = useState(false);
    const [improveSummaryFn, improvedSummary, isImprovingSummary, improveSummaryError] = useFetch(improvedWithAI);
    const [improveSkillsFn, improvedSkills, isImprovingSkills, improveSkillsError] = useFetch(improvedWithAI);
    const [fullImproveFn, improvedFullResume, isFullImproving] = useFetch(fullImproveResume);
    const [showReviewImproved, setShowReviewImproved] = useState(false);
    const [isAutoScanning, setIsAutoScanning] = useState(false);

    useEffect(() => {
        setMounted(true);
        if (isReadOnly) setPlanLimitReached(true);
        
        const runCleanup = async () => {
            try { await cleanupEmptyResumes(); } 
            catch (err) { console.error("Cleanup error:", err); }
        };
        runCleanup();
    }, [isReadOnly]);

    useEffect(() => {
        if (mounted && resume && !resume.error) {
            reset({
                contactInfo: resume.contactInfo || {},
                summary: resume.summary || "",
                skills: resume.skills || "",
                experience: resume.experience || [],
                education: resume.education || [],
                projects: resume.projects || [],
            });
        }
    }, [mounted, resume, reset]);

    useEffect(() => {
        if (improvedSummary && !isImprovingSummary) {
            const content = typeof improvedSummary === "string" ? improvedSummary : improvedSummary.content;
            setValue("summary", content);
            toast.success("Summary improved successfully");
        }
        if (improveSummaryError) toast.error(improveSummaryError.message || "Failed to improve summary");
    }, [improvedSummary, isImprovingSummary, improveSummaryError, setValue]);

    useEffect(() => {
        if (improvedSkills && !isImprovingSkills) {
            const content = typeof improvedSkills === "string" ? improvedSkills : improvedSkills.content;
            setValue("skills", content);
            toast.success("Skills organized successfully");
        }
        if (improveSkillsError) toast.error(improveSkillsError.message || "Failed to improve skills");
    }, [improvedSkills, isImprovingSkills, improveSkillsError, setValue]);

    const watchSummary = watch("summary");
    const watchSkills = watch("skills");
    const watchExperience = watch("experience");
    const watchEducation = watch("education");
    const watchProjects = watch("projects");
    const watchContactEmail = watch("contactInfo.email");
    const watchContactMobile = watch("contactInfo.mobile");
    const watchContactLinkedin = watch("contactInfo.linkedin");
    const watchContactGithub = watch("contactInfo.github");

    const getContactMarkdown = useCallback((values) => {
        const { contactInfo = {} } = values || getValues();
        const parts = [];
        if (contactInfo.email) parts.push(`Email: ${contactInfo.email}`);
        if (contactInfo.mobile) parts.push(`Mobile: ${contactInfo.mobile}`);
        if (contactInfo.linkedin) parts.push(`LinkedIn: ${contactInfo.linkedin}`);
        if (contactInfo.github) parts.push(`GitHub: ${contactInfo.github}`);

        const displayName = user?.name || "User";
        switch (selectedTemplate) {
            case 'modern':
                return `## <div align="left">${displayName}</div>\n\n<div align="left">\n\n${parts.join(" | ")} \n\n</div><hr/>`;
            case 'executive':
                return `## <div align="center" style="text-transform:uppercase; letter-spacing:2px;">${displayName}</div>\n\n<div align="center" style="border-bottom: 2px solid #333; padding-bottom:10px;">\n\n${parts.join(" • ")} \n\n</div>`;
            case 'minimalist':
                 return `### ${displayName}\n\n${parts.join(" | ")}`;
            default:
                return `## <div align="center">${displayName} </div>\n\n<div align="center">\n\n${parts.join(" | ")} \n\n </div>`;
        }
    }, [selectedTemplate, user, getValues]);

    const getCombinedContent = useCallback((values) => {
        const currentValues = values || getValues();
        const { summary = "", skills = "", experience = [], education = [], projects = [] } = currentValues;
        
        const formatSection = (title, content) => {
            if (!content) return null;
            switch(selectedTemplate) {
                case 'modern': return `### <div style="border-left: 4px solid #3b82f6; padding-left: 10px;">${title}</div>\n\n${content}`;
                case 'executive': return `### <div style="text-transform:uppercase; border-bottom: 1px solid #000;">${title}</div>\n\n${content}`;
                case 'minimalist': return `#### ${title}\n\n${content}`;
                default: return `## ${title}\n\n${content}`;
            }
        };

        return [
            getContactMarkdown(currentValues),
            formatSection("Professional Summary", summary),
            formatSection("Skills", skills),
            entriesToMarkdown(experience, "Work Experience"),
            entriesToMarkdown(education, "Education"),
            entriesToMarkdown(projects, "Projects"),
        ].filter(Boolean).join("\n\n");
    }, [getContactMarkdown, selectedTemplate, getValues]);

    useEffect(() => {
        const values = getValues();
        const newContent = getCombinedContent(values);
        const hasFormContent = values.summary || values.skills || values.experience?.length || values.education?.length || values.projects?.length || (values.contactInfo?.email || values.contactInfo?.mobile);
        
        if (hasFormContent || initialTitle) {
            setPreviewContent(newContent);
        } else if (initialContent) {
            setPreviewContent(initialContent);
        }
    }, [watchSummary, watchSkills, watchExperience, watchEducation, watchProjects, watchContactEmail, watchContactMobile, watchContactLinkedin, watchContactGithub, getCombinedContent, initialContent, getValues, initialTitle]);

    useEffect(() => {
        if (mounted && shouldScan && resume && !isAutoScanning) {
            const runAutoFix = async () => {
                setIsAutoScanning(true);
                try {
                    await new Promise(r => setTimeout(r, 800));
                    const values = getValues();
                    const content = getCombinedContent(values);
                    await analyzeResumeFn(content);
                    await fullImproveFn(content);
                    setShowReviewImproved(true);
                    setShowReview(true);
                    toast.success("AI has optimized your resume for 85%+ ATS score!");
                } catch (err) {
                    console.error("Auto-scan failed:", err);
                    toast.error("Auto-optimization failed. You can still use 'Auto-Fix' manually.");
                } finally {
                    setIsAutoScanning(false);
                    if (typeof window !== 'undefined') {
                        window.history.replaceState({}, '', window.location.pathname);
                    }
                }
            };
            runAutoFix();
        }
    }, [mounted, shouldScan, resume, analyzeResumeFn, fullImproveFn, getCombinedContent, getValues, isAutoScanning]);

    useEffect(() => {
        if (saveError) {
            if (saveError.message === "PLAN_LIMIT_EXCEEDED") setPlanLimitReached(true);
            toast.error(saveError.message || "Failed to save resume");
        }
    }, [saveError]);

    const onSubmit = async () => {
        try {
            const values = getValues();
            const content = getCombinedContent(values);
            await analyzeResumeFn(content);
            setShowReview(true);
            setShowReviewImproved(false);
        } catch (err) {
            toast.error("Failed to analyze resume");
        }
    };

    const handleFullImprove = async () => {
        try {
            const values = getValues();
            const content = getCombinedContent(values);
            await fullImproveFn(content);
            setShowReviewImproved(true);
        } catch (err) {
            toast.error("Failed to improve resume");
        }
    };

    const acceptImproved = () => {
        if (improvedFullResume) {
            const content = typeof improvedFullResume === "string" ? improvedFullResume : improvedFullResume.content;
            setPreviewContent(content);
            toast.success("AI suggestions applied to preview. Remember to Save!");
            setShowReviewImproved(false);
            setShowReview(false);
        }
    };

    const confirmSave = async () => {
        try {
            let result;
            if (isNewDraft) {
                result = await createResume({
                    title: initialTitle,
                    content: previewContent,
                    ...getValues()
                });
                if (result?.id) {
                    toast.success("Resume created and saved successfully");
                    router.push(`/resume/${result.id}`);
                }
            } else {
                result = await saveResumeFn(resumeId, {
                    content: previewContent,
                    ...getValues()
                });
            }
            if (result && result.atsScore !== undefined) setResumeScore(result.atsScore);
            setShowReview(false);
        } catch (error) {
            toast.error(error.message || "Failed to save resume");
        }
    };

    const generatePDF = async () => {
        setIsGenerating(true);
        try {
            await confirmSave();
            const htmlContent = generateResumeHTML(previewContent, selectedTemplate, user);

            const printWindow = window.open('', '_blank');
            if (!printWindow) {
                toast.error("Please allow popups to download PDF");
                return;
            }

            printWindow.document.write(htmlContent);
            printWindow.document.close();
            toast.success("Print dialog opened!");
        } catch (error) {
            toast.error("Failed to generate PDF");
        } finally {
            setIsGenerating(false);
        }
    };

    const downloadWord = async () => {
        setIsGenerating(true);
        try {
            await confirmSave();
            const htmlContent = generateResumeHTML(previewContent, selectedTemplate, user);
            
            // Basic preparation for Word compatibility
            const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Resume</title></head><body>";
            const footer = "</body></html>";
            const sourceHTML = header + htmlContent + footer;
            
            const blob = new Blob(['\ufeff', sourceHTML], {
                type: 'application/msword'
            });
            
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${user?.name || 'Resume'}-Gradvaly.doc`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            
            toast.success("Resume downloaded as Word document!");
        } catch (error) {
            console.error("Download Error:", error);
            toast.error("Failed to download Word document");
        } finally {
            setIsGenerating(false);
        }
    };

    if (!mounted) return <div className="flex items-center justify-center min-h-screen"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

    return (
        <>
            <div className={`flex flex-col md:flex-row min-h-screen bg-background text-foreground relative pb-24 md:pb-0 ${showReview ? 'invisible pointer-events-none' : 'visible'}`}>
                {isAutoScanning && (
                    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm">
                        <div className="bg-card border p-8 rounded-2xl shadow-2xl max-w-md w-full text-center space-y-6">
                            <div className="relative h-20 w-20 mx-auto">
                                <div className="absolute inset-0 bg-primary/10 rounded-full animate-ping" />
                                <div className="relative bg-primary/20 p-4 rounded-full"><Sparkles className="h-10 w-10 text-primary animate-pulse" /></div>
                            </div>
                            <h2 className="text-2xl font-bold tracking-tight">AI Optimizing Your Resume</h2>
                            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                                <div className="bg-primary h-full transition-all duration-1000" style={{ width: isFullImproving ? '85%' : '40%' }} />
                            </div>
                            <p className="text-xs text-muted-foreground italic">Targeting 85%+ ATS Score...</p>
                        </div>
                    </div>
                )}
                
                <div className={`w-full md:w-1/2 p-6 md:p-10 space-y-8 overflow-y-auto md:h-screen ${activeTab === 'preview' ? 'hidden md:block' : 'block'}`}>
                    <h1 className="font-bold gradient-title text-5xl md:text-6xl mb-2">Resume Builder</h1>
                    <form className="space-y-8">
                        {planLimitReached && (
                            <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Plan Limit Reached</AlertTitle></Alert>
                        )}
                        <div className="space-y-4 bg-muted/30 border border-primary/5 rounded-xl p-6 shadow-sm group">
                            <h3 className="text-xl font-semibold text-primary/80 group-hover:text-primary">Contact Information</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input disabled={isReadOnly} {...register("contactInfo.email")} placeholder="Email" />
                                <Input disabled={isReadOnly} {...register("contactInfo.mobile")} placeholder="Mobile" />
                                <Input disabled={isReadOnly} {...register("contactInfo.linkedin")} placeholder="LinkedIn" />
                                <Input disabled={isReadOnly} {...register("contactInfo.github")} placeholder="GitHub" />
                            </div>
                        </div>

                        <div className="space-y-4 bg-muted/30 border border-primary/5 rounded-xl p-6 shadow-sm group">
                            <div className="flex justify-between items-center">
                                <h3 className="text-xl font-semibold text-primary/80 group-hover:text-primary">Summary</h3>
                                <Button type="button" variant="ghost" size="sm" onClick={() => improveSummaryFn({ current: watch("summary"), type: "summary" })} disabled={isImprovingSummary || !watch("summary") || isReadOnly}>
                                    {isImprovingSummary ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                                    <span className="ml-2">Improve</span>
                                </Button>
                            </div>
                            <Controller name="summary" control={control} render={({ field }) => <Textarea disabled={isReadOnly} {...field} className="h-32" />} />
                        </div>

                        <div className="space-y-4 bg-muted/30 border border-primary/5 rounded-xl p-6 shadow-sm group">
                            <div className="flex justify-between items-center">
                                <h3 className="text-xl font-semibold text-primary/80 group-hover:text-primary">Skills</h3>
                                <Button type="button" variant="ghost" size="sm" onClick={() => improveSkillsFn({ current: watch("skills"), type: "skills" })} disabled={isImprovingSkills || !watch("skills") || isReadOnly}>
                                    {isImprovingSkills ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                                    <span className="ml-2">Optimize</span>
                                </Button>
                            </div>
                            <Controller name="skills" control={control} render={({ field }) => <Textarea disabled={isReadOnly} {...field} className="h-32" />} />
                        </div>

                        {[{ title: "Experience", name: "experience" }, { title: "Education", name: "education" }, { title: "Projects", name: "projects" }].map((section) => (
                            <div key={section.name} className="space-y-4 bg-muted/30 border border-primary/5 rounded-xl p-6 shadow-sm group">
                                <h3 className="text-xl font-semibold text-primary/80 group-hover:text-primary">{section.title}</h3>
                                <Controller name={section.name} control={control} render={({ field }) => <EntryForm type={section.title} entries={field.value} onChange={field.onChange} disabled={isReadOnly} />} />
                            </div>
                        ))}
                    </form>
                </div>

                <div className={`w-full md:w-1/2 p-4 md:p-10 bg-muted/10 border-l overflow-y-auto md:h-screen md:sticky md:top-0 ${activeTab === 'edit' ? 'hidden md:block' : 'block'}`}>
                    {resumeScore !== undefined && <ResumeScore score={resumeScore} />}
                    <div className="relative rounded-xl overflow-hidden ring-1 ring-border shadow-2xl bg-card" data-color-mode="light">
                        <MDEditor value={previewContent || ""} onChange={setPreviewContent} height={800} preview="preview" />
                    </div>
                </div>

                <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-t p-4">
                    <div className="container mx-auto flex items-center justify-between">
                        <div className="md:hidden">
                            <Button variant="ghost" onClick={() => setActiveTab(activeTab === "edit" ? "preview" : "edit")}>{activeTab === "edit" ? <><Eye className="h-4 w-4 mr-2" />Preview</> : <><Edit className="h-4 w-4 mr-2" />Edit</>}</Button>
                        </div>
                        <div className="flex items-center gap-4 ml-auto">
                            <Button variant="secondary" onClick={onSubmit} disabled={isSaving || planLimitReached}><Save className="h-4 w-4 mr-2" />Save</Button>
                            <Button variant="outline" onClick={downloadWord} disabled={isGenerating || planLimitReached} className="border-primary text-primary"><Download className="h-4 w-4 mr-2" />Word</Button>
                            <Button onClick={generatePDF} disabled={isGenerating || planLimitReached} className="bg-primary text-white"><Download className="h-4 w-4 mr-2" />PDF</Button>
                        </div>
                    </div>
                </div>
            </div>

            <Dialog open={showReview} onOpenChange={setShowReview}>
                <DialogContent className="max-w-none w-screen h-screen m-0 p-0 rounded-none border-none bg-background overflow-y-auto">
                    <div className="container mx-auto max-w-4xl py-10 px-6">
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-bold flex items-center gap-2"><Sparkles className="h-6 w-6 text-primary" />Resume Review & ATS Score</DialogTitle>
                            <DialogDescription>Review your ATS score and feedback before final saving.</DialogDescription>
                        </DialogHeader>

                        {isAnalyzing ? (
                            <div className="flex flex-col items-center justify-center py-10 space-y-4"><Loader2 className="h-12 w-12 animate-spin text-primary" /><p className="text-muted-foreground">Analyzing...</p></div>
                        ) : (
                            <div className="space-y-6 py-4">
                                <div className="flex items-center gap-8 bg-primary/5 rounded-2xl p-6 border border-primary/10">
                                    <div className="relative h-24 w-24 flex items-center justify-center shrink-0">
                                        <span className="text-4xl font-bold text-primary">{analysisResult?.ats_score || 0}</span>
                                        <span className="absolute -bottom-1 text-[10px] text-muted-foreground uppercase font-bold">ATS Score</span>
                                    </div>
                                    <div className="space-y-2 flex-1">
                                        <h4 className="text-lg font-semibold">AI Analysis</h4>
                                        <p className="text-sm text-muted-foreground italic">&quot;{analysisResult?.feedback || "Review suggested improvements below."}&quot;</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="p-4 rounded-xl border bg-card/50"><p className="text-sm font-medium mb-1">Industry Alignment</p><p className="text-xs text-muted-foreground">{analysisResult?.feedback || "Strong alignment."}</p></div>
                                    <div className="p-4 rounded-xl border bg-card/50">
                                        <p className="text-sm font-medium mb-1">Improvements</p>
                                        <ul className="text-xs text-muted-foreground list-disc pl-4">{analysisResult?.improvements?.map((item, i) => <li key={i}>{item}</li>) || <li>Add metrics.</li>}</ul>
                                    </div>
                                </div>

                                {showReviewImproved ? (
                                    <div className="space-y-4">
                                         <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2 max-h-60 overflow-y-auto">
                                            <p className="text-sm font-bold text-primary flex items-center gap-2"><Sparkles className="h-4 w-4" /> AI Suggested Version</p>
                                            <pre className="text-xs whitespace-pre-wrap font-sans text-muted-foreground">{typeof improvedFullResume === 'string' ? improvedFullResume : improvedFullResume?.content}</pre>
                                         </div>
                                         <div className="flex gap-2">
                                            <Button onClick={acceptImproved} className="flex-1 bg-green-600">Accept Suggestions</Button>
                                            <Button variant="outline" onClick={() => setShowReviewImproved(false)} className="flex-1">Reject</Button>
                                         </div>
                                    </div>
                                ) : (
                                    <Button onClick={handleFullImprove} className="w-full bg-primary" disabled={isFullImproving}>
                                        {isFullImproving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Optimizing...</> : <><Sparkles className="mr-2 h-4 w-4" />Auto-Fix for 85%+</>}
                                    </Button>
                                )}
                            </div>
                        )}
                        <div className="flex gap-2 mt-6">
                            <Button variant="outline" onClick={() => setShowReview(false)} className="flex-1">Edit More</Button>
                            <Button onClick={confirmSave} className="flex-1 bg-primary text-white">Save and Continue</Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default ResumeBuilder;
