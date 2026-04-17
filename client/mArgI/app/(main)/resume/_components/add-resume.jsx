"use client";

import { Button } from "@/components/ui/button";
import { Plus, Loader2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import useFetch from "@/app/hooks/use-fetch";
import { checkResumeCreationLimit, saveResumeFile } from "@/actions/resume";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ResumeTemplateSelector } from "./resume-template-selector";

const AddResume = ({ canCreate = true }) => {
    const router = useRouter();
    const fileInputRef = useRef(null);
    const [isSelectorOpen, setIsSelectorOpen] = useState(false);
    
    const [checkLimitFn, result, isChecking, error] = useFetch(checkResumeCreationLimit);
    const [uploadFileFn, uploadResult, isUploading, uploadError] = useFetch(saveResumeFile);

    const handleCreateClick = async () => {
        const can = await checkLimitFn();
        if (can === false) {
            toast.error("You've reached the resume limit for the Free Tier.");
        } else if (can === true) {
            setIsSelectorOpen(true);
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            toast.error("File size must be less than 5MB");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await uploadFileFn(formData);
            if (res && res.id) {
                toast.success("Resume uploaded and parsed successfully!");
                router.push(`/resume/${res.id}/compare?auto=true`);
            }
        } catch (err) {
            toast.error("Failed to upload resume. Please try again.");
        }
    };

    const handleTemplateSelect = (templateId) => {
        router.push(`/resume/create?template=${templateId}`);
    };

    useEffect(() => {
        if (uploadError) {
            toast.error(uploadError.message || "Failed to upload resume.");
        }
    }, [uploadError]);

    return (
        <div className="flex flex-col sm:flex-row gap-3 mt-4 md:mt-0">
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".pdf,.docx,.doc"
                onChange={handleFileChange}
            />
            
            <Button 
                onClick={handleUploadClick}
                variant="outline"
                className="gap-2"
                disabled={isUploading || isChecking || !canCreate}
            >
                {isUploading ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Uploading...
                    </>
                ) : (
                    <>
                        <Upload className="h-4 w-4" />
                        Upload Resume
                    </>
                )}
            </Button>

            <Button 
                onClick={handleCreateClick} 
                className={`gap-2 ${!canCreate ? "opacity-75 cursor-not-allowed bg-muted-foreground hover:bg-muted-foreground" : ""}`}
                disabled={isChecking || isUploading} 
            >
                {isChecking ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Checking...
                    </>
                ) : (
                    <>
                        <Plus className="h-4 w-4" />
                        Create New Resume
                    </>
                )}
            </Button>
            
            <ResumeTemplateSelector 
                isOpen={isSelectorOpen}
                onOpenChange={setIsSelectorOpen}
                onSelect={handleTemplateSelect}
                isCreating={false}
            />
        </div>
    );
};

export default AddResume;
