"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { applyToJob } from "@/actions/jobs";
import { toast } from "sonner";
import { saveResumeFile } from "@/actions/resume";
import { Upload, FileText, CheckCircle2 } from "lucide-react";

export function ApplyDialog({ open, onOpenChange, job, userResumes = [], user }) {
  const [resumeType, setResumeType] = useState("existing");
  const [selectedResumeId, setSelectedResumeId] = useState(
    userResumes.length > 0 ? userResumes[0].id : ""
  );
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!job) return;
    setLoading(true);

    try {
      let resumeId = selectedResumeId;

      if (resumeType === "upload" && file) {
        const formData = new FormData();
        formData.append("file", file);
        const newResume = await saveResumeFile(formData);

        if (newResume.error) {
          toast.error("Resume Upload Failed", {
            description: typeof newResume.error === "object" ? JSON.stringify(newResume.error) : newResume.error,
          });
          setLoading(false);
          return;
        }

        resumeId = newResume.id;
      }

      if (!resumeId && resumeType === "existing") {
        toast.error("Please select a resume");
        setLoading(false);
        return;
      }

      await applyToJob({
        jobId: job.job_id,
        jobTitle: job.job_title,
        employerName: job.employer_name,
        employerLogo: job.employer_logo,
        jobApplyLink: job.job_apply_link,
        resumeId: resumeId,
      });

      toast.success("Application Saved!", {
        description: `Opening ${job.employer_name}'s application portal in a new tab.`,
      });

      if (job.job_apply_link) {
        window.open(job.job_apply_link, "_blank", "noopener,noreferrer");
      }

      onOpenChange(false);
    } catch (error) {
      toast.error("Application failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!job) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Apply to {job.employer_name}</DialogTitle>
          <DialogDescription>
            Applying for {job.job_title} role.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <RadioGroup defaultValue="existing" value={resumeType} onValueChange={setResumeType}>
            {/* Existing Resume Option */}
            <div className={`flex items-center space-x-3 space-y-0 rounded-md border p-4 ${resumeType === "existing" ? "border-primary bg-primary/5" : ""}`}>
              <RadioGroupItem value="existing" id="existing" disabled={userResumes.length === 0} />
              <Label htmlFor="existing" className="flex-1 cursor-pointer">
                Select from your resumes
                {userResumes.length === 0 && (
                  <p className="text-xs text-muted-foreground mt-1">No resumes found. Create one or upload below.</p>
                )}
              </Label>
              <FileText className={`h-5 w-5 ${resumeType === "existing" ? "text-primary" : "text-muted-foreground"}`} />
            </div>

            {resumeType === "existing" && userResumes.length > 0 && (
              <div className="pl-9">
                <Select value={selectedResumeId} onValueChange={setSelectedResumeId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a resume" />
                  </SelectTrigger>
                  <SelectContent>
                    {userResumes.map((resume) => (
                      <SelectItem key={resume.id} value={resume.id}>
                        {resume.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Upload Option */}
            <div className={`flex items-center space-x-3 space-y-0 rounded-md border p-4 ${resumeType === "upload" ? "border-primary bg-primary/5" : ""}`}>
              <RadioGroupItem value="upload" id="upload" />
              <Label htmlFor="upload" className="flex-1 cursor-pointer">
                Upload a new resume
                <p className="text-xs text-muted-foreground mt-1">Accepts PDF, DOCX</p>
              </Label>
              <Upload className={`h-5 w-5 ${resumeType === "upload" ? "text-primary" : "text-muted-foreground"}`} />
            </div>

            {resumeType === "upload" && (
              <div className="pl-9 space-y-3">
                <Input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="cursor-pointer"
                />
                {file && (
                  <p className="text-xs text-green-600 flex items-center">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    {file.name} selected
                  </p>
                )}
              </div>
            )}
          </RadioGroup>
        </div>

        <DialogFooter className="sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={loading}>
            {loading ? "Applying..." : "Submit Application"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
