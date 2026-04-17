"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { generateResumeHTML } from "@/app/lib/resume-templates";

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

// Fixed A4 width in px (96 DPI)
const A4_WIDTH = 820;
const A4_HEIGHT = 1160;

export function ResumePreviewDialog({ isOpen, onOpenChange, content, user, onSave }) {
  const [selectedId, setSelectedId] = useState("professional");
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(A4_HEIGHT);

  // Ref to the scrollable preview container
  const previewContainerRef = useRef(null);

  // Compute scale so the A4 sheet always fits inside the container
  const computeScale = useCallback(() => {
    if (!previewContainerRef.current) return;
    const containerWidth = previewContainerRef.current.clientWidth;
    // Use full container width so A4 fills the panel completely
    const availableWidth = containerWidth - 32; // 16px each side
    const newScale = availableWidth / A4_WIDTH;
    setScale(newScale);
  }, []);

  // Recompute whenever the container resizes (handles dialog resize / window resize)
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(computeScale);
    ro.observe(el);
    computeScale(); // run immediately
    return () => ro.disconnect();
  }, [computeScale, isOpen]);

  // Generate preview HTML whenever template or content changes
  useEffect(() => {
    if (isOpen && content) {
      const html = generateResumeHTML(content, selectedId, user);
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [isOpen, selectedId, content, user]);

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

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[98vw] w-[98vw] h-[95vh] flex flex-col p-0 gap-0 overflow-hidden bg-slate-900 border-none rounded-none shadow-2xl">
        <div className="flex h-full w-full">
          {/* ── Sidebar ── */}
          <div className="w-[220px] bg-slate-900 border-r border-slate-800 flex flex-col p-4 space-y-4 shrink-0 shadow-2xl z-20">
            <DialogHeader className="text-white">
              <div className="flex items-center justify-between mb-4">
                <DialogTitle className="text-2xl font-bold flex items-center gap-3 text-white">
                  <LayoutTemplate className="h-6 w-6 text-primary" />
                  Templates
                </DialogTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onOpenChange(false)}
                  className="h-10 w-10 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <Minus className="h-5 w-5" />
                </Button>
              </div>
              <DialogDescription className="text-xs text-slate-400 uppercase tracking-[0.2em] font-bold">
                Professional Styles
              </DialogDescription>
            </DialogHeader>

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
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-8 border-t border-slate-800 space-y-5">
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
                onClick={() => onSave(selectedId)}
                className="w-full gap-3 h-14 border-slate-700 bg-transparent text-slate-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all font-bold"
              >
                <Save className="h-5 w-5" />
                Save to Dashboard
              </Button>
            </div>
          </div>

          {/* ── Preview Pane ── */}
          <div
            ref={previewContainerRef}
            className="flex-1 bg-slate-100 flex flex-col items-center overflow-y-auto overflow-x-hidden custom-scrollbar relative"
            style={{ padding: "16px" }}
          >
            {/* Status badge */}
            <div className="sticky top-0 z-10 mb-6 flex items-center gap-4 px-6 py-3 bg-slate-900 text-white rounded-full shadow-2xl border border-slate-700 font-bold uppercase tracking-widest text-xs self-center">
              <div className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
              Live Print Preview
            </div>

            {/*
              The outer wrapper is exactly the scaled size, so the scroll
              container knows the real dimensions and shows scrollbars correctly.
            */}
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
              {/* The actual A4 sheet, scaled from the top-left corner */}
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
      </DialogContent>
    </Dialog>
  );
}
