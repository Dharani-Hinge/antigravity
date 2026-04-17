"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Download,
  Save,
  Check,
  FileText,
  Blocks,
  Briefcase,
  Minus,
  LayoutTemplate,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { generateResumeHTML } from "@/app/lib/resume-templates";
import { updateResume } from "@/actions/resume";
import { toast } from "sonner";

const TEMPLATES = [
  {
    id: "professional",
    name: "Professional",
    description: "Traditional & Balanced",
    icon: FileText,
    color: "bg-blue-100 text-blue-600",
  },
  {
    id: "modern",
    name: "Modern",
    description: "Vibrant & Creative",
    icon: Blocks,
    color: "bg-purple-100 text-purple-600",
  },
  {
    id: "executive",
    name: "Executive",
    description: "Bold & Impactful",
    icon: Briefcase,
    color: "bg-emerald-100 text-emerald-600",
  },
  {
    id: "minimalist",
    name: "Minimalist",
    description: "Clean & Dense",
    icon: Minus,
    color: "bg-slate-100 text-slate-600",
  },
];

const A4_WIDTH = 820;
const A4_HEIGHT = 1160;

export default function ResumePreviewPage({ resume, resumeId, content, user }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState("professional");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(A4_HEIGHT);

  const previewContainerRef = useRef(null);

  // Compute scale so the A4 sheet fits inside the container
  const computeScale = useCallback(() => {
    if (!previewContainerRef.current) return;
    const containerWidth = previewContainerRef.current.clientWidth;
    const containerHeight = previewContainerRef.current.clientHeight;
    
    // Give some padding on width and height
    const availableWidth = containerWidth - 48;
    const availableHeight = containerHeight - 80;
    
    const scaleWidth = availableWidth / A4_WIDTH;
    const scaleHeight = availableHeight / A4_HEIGHT;
    
    // Choose the smaller scale to ensure it fits entirely!
    const newScale = Math.min(scaleWidth, scaleHeight) || 1;
    setScale(newScale);
  }, []);

  // Recompute on resize
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(computeScale);
    ro.observe(el);
    computeScale();
    return () => ro.disconnect();
  }, [computeScale]);

  // Generate preview HTML whenever template changes
  useEffect(() => {
    if (content) {
      const html = generateResumeHTML(content, selectedId, user);
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [selectedId, content, user]);

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const iframe = document.getElementById("resume-preview-iframe");
      if (iframe) {
        iframe.contentWindow.focus();
        // Give a tiny moment for layout/fonts to stabilize if needed
        setTimeout(() => {
          iframe.contentWindow.print();
          setIsGenerating(false);
        }, 100);
        return; // Don't set isGenerating to false immediately
      }
    } catch (error) {
      console.error("Print error:", error);
    }
    setIsGenerating(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await updateResume(resumeId, {
        content: content,
        atsScore: resume?.atsScore || 0,
      });
      if (result) {
        toast.success("Resume saved to dashboard!");
        router.push(`/resume/${resumeId}`);
      }
    } catch (err) {
      toast.error("Failed to save resume");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex h-screen w-screen bg-slate-900 overflow-hidden">
      {/* ── Sidebar ── */}
      <div className="w-[260px] bg-slate-900 border-r border-slate-800 flex flex-col p-6 space-y-6 shrink-0 shadow-2xl z-20">
        {/* Back button */}
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="justify-start gap-2 text-slate-400 hover:text-white hover:bg-slate-800 -ml-2 mb-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Editor
        </Button>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3 text-white">
            <LayoutTemplate className="h-6 w-6 text-primary" />
            Templates
          </h1>
          <p className="text-xs text-slate-400 uppercase tracking-[0.2em] font-bold mt-2">
            Professional Styles
          </p>
        </div>

        {/* Template cards */}
        <div className="flex-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
          {TEMPLATES.map((template) => {
            const isSelected = selectedId === template.id;
            const Icon = template.icon;
            return (
              <div
                key={template.id}
                onClick={() => setSelectedId(template.id)}
                className={cn(
                  "relative cursor-pointer rounded-2xl border-2 p-5 transition-all duration-300 group",
                  isSelected
                    ? "border-primary bg-primary/10 shadow-[0_0_30px_rgba(59,130,246,0.25)] ring-1 ring-primary/50"
                    : "border-slate-800 bg-slate-800/30 hover:bg-slate-800 hover:border-slate-600"
                )}
              >
                {isSelected && (
                  <div className="absolute top-4 right-4 h-5 w-5 rounded-full bg-primary flex items-center justify-center animate-in zoom-in">
                    <Check className="h-3 w-3 text-primary-foreground" />
                  </div>
                )}
                <div className="flex gap-5 items-center">
                  <div
                    className={cn(
                      "h-12 w-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-110",
                      template.color
                    )}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <h3
                      className={cn(
                        "text-base font-bold",
                        isSelected ? "text-primary" : "text-slate-200"
                      )}
                    >
                      {template.name}
                    </h3>
                    <p className="text-xs text-slate-500">{template.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="pt-6 border-t border-slate-800 space-y-4">
          <Button
            onClick={handleDownload}
            className="w-full gap-3 h-14 text-lg font-bold shadow-xl shadow-primary/20 hover:scale-[1.02] transition-transform bg-primary hover:bg-primary/90"
            disabled={isGenerating}
          >
            {isGenerating ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <Download className="h-6 w-6" />
            )}
            Download PDF
          </Button>

          <Button
            variant="outline"
            onClick={handleSave}
            className="w-full gap-3 h-14 border-slate-700 bg-transparent text-slate-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all font-bold"
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Save className="h-5 w-5" />
            )}
            Save to Dashboard
          </Button>
        </div>
      </div>

      {/* ── Preview Pane ── */}
      <div
        ref={previewContainerRef}
        className="flex-1 bg-slate-100 flex flex-col items-center overflow-y-auto overflow-x-hidden custom-scrollbar relative"
        style={{ padding: "24px" }}
      >
        {/* Status badge */}
        <div className="sticky top-0 z-10 mb-6 flex items-center gap-4 px-6 py-3 bg-slate-900 text-white rounded-full shadow-2xl border border-slate-700 font-bold uppercase tracking-widest text-xs self-center">
          <div className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
          Live Print Preview
        </div>

        {/* Scaled A4 preview */}
        <div
          style={{
            width: `${A4_WIDTH * scale}px`,
            height: `${contentHeight * scale}px`,
            position: "relative",
            flexShrink: 0,
            marginBottom: "40px",
            transition: "height 0.3s ease",
          }}
        >
          <div
            style={{
              width: `${A4_WIDTH}px`,
              minHeight: `${A4_HEIGHT}px`,
              height: `${contentHeight}px`,
              transformOrigin: "top left",
              transform: `scale(${scale})`,
              position: "absolute",
              top: 0,
              left: 0,
              background: "white",
              boxShadow: "0 0 80px rgba(0,0,0,0.18)",
              borderRadius: "2px",
              border: "1px solid #cbd5e1",
              overflow: "visible",
              transition: "height 0.3s ease",
            }}
          >
            <iframe
              id="resume-preview-iframe"
              src={previewUrl}
              onLoad={(e) => {
                try {
                  const iframe = e.target;
                  const doc = iframe.contentDocument || iframe.contentWindow?.document;
                  if (!doc || !doc.body) return;

                  const updateHeight = () => {
                    const h = doc.documentElement.scrollHeight;
                    const newHeight = h > A4_HEIGHT ? h : A4_HEIGHT;
                    setContentHeight(newHeight);
                  };

                  // Run initial updates
                  updateHeight();
                  setTimeout(updateHeight, 100);
                  setTimeout(updateHeight, 500);
                  setTimeout(updateHeight, 1500);

                  // Observe body for changes (fonts, images, layout shifts)
                  const ro = new ResizeObserver(updateHeight);
                  ro.observe(doc.body);
                } catch (err) {
                  console.warn("Could not read iframe height", err);
                }
              }}
              style={{
                width: "100%",
                height: `${contentHeight}px`,
                border: "none",
                display: "block",
                overflowY: "auto",
              }}
              title="Resume Preview"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
