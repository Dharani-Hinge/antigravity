"use client";

import AddResume from "./add-resume";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { deleteResume } from "@/actions/resume";
import { toast } from "sonner";
import { FileText, MoreVertical, Pen, Trash2, Eye, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const ResumeList = ({ resumes }) => {
    const router = useRouter();
    const [deletingId, setDeletingId] = useState(null);

    const handleDelete = async (e, id) => {
        e.preventDefault();
        e.stopPropagation();
        
        try {
            setDeletingId(id);
            const result = await deleteResume(id);
            if (result && !result.error) {
                toast.success("Resume deleted successfully");
                router.refresh();
            } else {
                toast.error(result.error || "Failed to delete resume");
            }
        } catch (error) {
            toast.error("An error occurred while deleting");
        } finally {
            setDeletingId(null);
        }
    };

    if (!Array.isArray(resumes) || resumes.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-10 space-y-8">
                {/* Visual Empty State */}
                <div className="flex flex-col items-center text-center">
                     <div className="bg-muted/20 p-4 rounded-full mb-4">
                        <FileText className="h-12 w-12 text-muted-foreground opacity-50" />
                     </div>
                     <h2 className="text-xl font-semibold">No resumes created yet</h2>
                     <p className="text-muted-foreground text-sm max-w-sm mt-2 mb-6">
                        Get started by creating a new resume or uploading an existing one for AI optimization.
                     </p>
                     <AddResume />
                </div>

                {/* Educational Content Section - only visible when empty */}
                <div className="w-full max-w-4xl grid gap-6 md:grid-cols-2">
                    
                    {/* How to Create */}
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Pen className="h-5 w-5 text-primary" />
                                How to Create a Resume in Gradvaly
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm space-y-3">
                            <div className="flex items-start gap-3">
                                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">1</span>
                                <p>Click the <strong>&quot;Create New Resume&quot;</strong> button at the top right.</p>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">2</span>
                                <p>Enter your basic details, or paste your existing resume content.</p>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">3</span>
                                <p>Let our AI optimize your content with industry keywords and formatting.</p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* What is ATS */}
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <div className="h-5 w-5 rounded-full border-2 border-primary flex items-center justify-center text-[10px] font-bold">VS</div>
                                What is an ATS Resume?
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm text-muted-foreground space-y-2">
                           <p>
                                An <strong>Applicant Tracking System (ATS)</strong> is software used by 99% of Fortune 500 companies to filter resumes before a human ever sees them.
                           </p>
                           <p>
                                An ATS-friendly resume is formatted specifically to be readable by these bots, ensuring your application doesn&apos;t get rejected due to design errors.
                           </p>
                        </CardContent>
                    </Card>

                    {/* Benefits of mArgI */}
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <MoreVertical className="h-5 w-5 text-primary rotate-90" />
                                Why Build with Gradvaly?
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm">
                            <ul className="grid grid-cols-1 gap-2">
                                <li className="flex items-center gap-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                                    Instant ATS Score & Feedback
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                                    AI-Powered Content Optimization
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                                    Industry-Specific Keyword Injection
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                                    One-Click Cover Letter Generation
                                </li>
                            </ul>
                        </CardContent>
                    </Card>

                    {/* SEO Keywords */}
                    <Card className="shadow-sm bg-gradient-to-br from-primary/5 to-transparent border-primary/20">
                         <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Trash2 className="h-5 w-5 text-primary hidden" /> {/* Dummy icon for alignment if needed, or remove */}
                                Top 10 High-Impact Keywords
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2">
                                {["Strategic Planning", "Cross-Functional Leadership", "Data Analysis", "Project Management", "Process Optimization", "Revenue Growth", "Stakeholder Management", "Agile Methodologies", "Cloud Computing", "Change Management"].map((keyword, i) => (
                                    <span key={i} className="px-2 py-1 bg-background border rounded text-xs font-medium text-muted-foreground hover:text-primary hover:border-primary transition-colors cursor-default">
                                        {keyword}
                                    </span>
                                ))}
                            </div>
                             <p className="text-xs text-muted-foreground mt-4 italic">
                                * Use these based on your specific industry for maximum impact.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {resumes.map((resume) => (
                <Card key={resume.id} className="hover:shadow-lg transition-all duration-300 group relative overflow-hidden">
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                        <CardTitle className="text-lg font-semibold truncate group-hover:text-primary transition-colors">
                            {resume.title}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <CardDescription>
                            Last updated: {(() => {
                                try {
                                    return format(new Date(resume.updatedAt), "MMM d, yyyy");
                                } catch (e) {
                                    return "Recently";
                                }
                            })()}
                        </CardDescription>
                        {resume.atsScore ? (
                             <div className="mt-4 flex items-center gap-2">
                                <div className={`px-2 py-1 rounded text-xs font-medium ${resume.atsScore >= 70 ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                    ATS Score: {resume.atsScore}
                                </div>
                             </div>
                        ) : (
                             <div className="mt-4 text-xs text-muted-foreground">No ATS Score yet</div>
                        )}
                    </CardContent>

                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 backdrop-blur-sm z-10">
                        <Button 
                            variant="secondary" 
                            size="sm" 
                            className="bg-white/90 hover:bg-white text-slate-900 pointer-events-auto"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); router.push(`/resume/${resume.id}/preview`); }}
                        >
                            <Eye className="w-4 h-4 mr-2" />
                            View
                        </Button>
                        <Button 
                            variant="destructive" 
                            size="sm"
                            className="pointer-events-auto"
                            disabled={deletingId === resume.id}
                            onClick={(e) => handleDelete(e, resume.id)}
                        >
                            {deletingId === resume.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                            Delete
                        </Button>
                    </div>
                </Card>
            ))}
        </div>
    );
};

export default ResumeList;
