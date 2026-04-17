"use client"

import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mic, TrendingUp, TrendingDown, AlertTriangle, Volume2, Zap, MessageSquare, CheckCircle2, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";

// ── Helpers ───────────────────────────────────────────────────────────────────

const scoreColor = (val, max = 100) => {
  const pct = max === 10 ? val * 10 : val;
  if (pct >= 75) return "text-emerald-600";
  if (pct >= 50) return "text-amber-500";
  return "text-rose-500";
};

const scoreBg = (val, max = 100) => {
  const pct = max === 10 ? val * 10 : val;
  if (pct >= 75) return "bg-emerald-50 border-emerald-100";
  if (pct >= 50) return "bg-amber-50 border-amber-100";
  return "bg-rose-50 border-rose-100";
};

const qualityBadge = (q) => {
  const map = {
    good: { label: "Good", cls: "bg-emerald-100 text-emerald-700 border-0" },
    average: { label: "Average", cls: "bg-amber-100 text-amber-700 border-0" },
    "needs improvement": { label: "Needs Improvement", cls: "bg-rose-100 text-rose-700 border-0" },
  };
  return map[q?.toLowerCase()] || map["average"];
};

// ── Summary Stats ─────────────────────────────────────────────────────────────

const SummaryStats = ({ sessions }) => {
  const total = sessions.length;
  const avgScore = total ? (sessions.reduce((s, a) => s + (a.quizScore || 0), 0) / total).toFixed(1) : 0;
  const avgClarity = total ? (sessions.reduce((s, a) => s + (a.clarityScore || 0), 0) / total).toFixed(1) : 0;
  const avgConf = total ? (sessions.reduce((s, a) => s + (a.confidenceScore || 0), 0) / total).toFixed(1) : 0;

  const delta = total >= 2
    ? ((sessions[0].quizScore || 0) - (sessions[1].quizScore || 0)).toFixed(1)
    : null;

  const stats = [
    { label: "Sessions", value: total, icon: Mic, unit: "", color: "text-purple-600", bg: "bg-purple-50 border-purple-100" },
    { label: "Avg Score", value: avgScore, icon: Zap, unit: "%", color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-100" },
    { label: "Avg Clarity", value: `${avgClarity}/10`, icon: Volume2, unit: "", color: "text-sky-600", bg: "bg-sky-50 border-sky-100" },
    { label: "Avg Confidence", value: `${avgConf}/10`, icon: MessageSquare, unit: "", color: "text-teal-600", bg: "bg-teal-50 border-teal-100" },
  ];

  return (
    <div className="space-y-3 mb-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s, i) => (
          <div key={i} className={`rounded-xl p-4 border ${s.bg}`}>
            <p className={`text-[11px] font-bold uppercase tracking-wider ${s.color}`}>{s.label}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">{s.value}{s.unit}</p>
          </div>
        ))}
      </div>
      {delta !== null && (
        <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold w-fit ${parseFloat(delta) >= 0 ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border border-rose-100"}`}>
          {parseFloat(delta) >= 0
            ? <TrendingUp className="h-4 w-4" />
            : <TrendingDown className="h-4 w-4" />}
          {parseFloat(delta) >= 0 ? "+" : ""}{delta}% vs previous session
        </div>
      )}
    </div>
  );
};

// ── Single Session Card ────────────────────────────────────────────────────────

const SessionCard = ({ session, index, prevSession }) => {
  const delta = prevSession ? ((session.quizScore || 0) - (prevSession.quizScore || 0)).toFixed(1) : null;
  const clarity = session.clarityScore ?? null;
  const confidence = session.confidenceScore ?? null;
  const quality = qualityBadge(session.communicationQuality);
  const strengths = Array.isArray(session.strengths) ? session.strengths : [];
  const improvePoints = Array.isArray(session.improvePoints) ? session.improvePoints : [];
  const tip = session.improvementTip;

  return (
    <Card className="bg-white border-slate-200 shadow-sm rounded-xl overflow-hidden">
      <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/60">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-purple-100 rounded-full">
              <Mic className="h-4 w-4 text-purple-600" />
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-sm">Voice Interview Session {index}</p>
              <p className="text-xs text-slate-400">
                {session.createdAt ? format(new Date(session.createdAt), "MMM dd, yyyy • h:mm a") : "Date unknown"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className={quality.cls}>{quality.label}</Badge>
            {delta !== null && (
              <Badge className={parseFloat(delta) >= 0
                ? "bg-emerald-100 text-emerald-700 border-0"
                : "bg-rose-100 text-rose-700 border-0"}>
                {parseFloat(delta) >= 0 ? "+" : ""}{delta}%
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-5">
        {/* Score Badges Row — like the image */}
        <div className="flex gap-3 flex-wrap">
          <div className={`flex-1 min-w-[80px] rounded-xl p-3 border text-center ${scoreBg(session.quizScore)}`}>
            <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Overall</p>
            <p className={`text-2xl font-bold mt-1 ${scoreColor(session.quizScore)}`}>
              {(session.quizScore || 0).toFixed(1)}
            </p>
          </div>
          {clarity !== null && (
            <div className={`flex-1 min-w-[80px] rounded-xl p-3 border text-center ${scoreBg(clarity, 10)}`}>
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Clarity</p>
              <p className={`text-2xl font-bold mt-1 ${scoreColor(clarity, 10)}`}>{clarity.toFixed(1)}</p>
            </div>
          )}
          {confidence !== null && (
            <div className={`flex-1 min-w-[80px] rounded-xl p-3 border text-center ${scoreBg(confidence, 10)}`}>
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Confidence</p>
              <p className={`text-2xl font-bold mt-1 ${scoreColor(confidence, 10)}`}>{confidence.toFixed(1)}</p>
            </div>
          )}
          {session.fillerWordCount !== null && session.fillerWordCount !== undefined && (
            <div className="flex-1 min-w-[80px] rounded-xl p-3 border bg-slate-50 border-slate-100 text-center">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Filler Words</p>
              <p className="text-2xl font-bold mt-1 text-slate-700">{session.fillerWordCount}</p>
            </div>
          )}
        </div>

        {/* Strengths */}
        {strengths.length > 0 && (
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">Strengths</p>
            <div className="space-y-2">
              {strengths.map((s, i) => (
                <div key={i} className="flex items-start gap-2.5 bg-emerald-50/80 border border-emerald-100 rounded-lg px-3 py-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700">{s}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Improve Points */}
        {improvePoints.length > 0 && (
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">Improve</p>
            <div className="space-y-2">
              {improvePoints.map((pt, i) => (
                <div key={i} className={`flex items-start gap-2.5 rounded-lg px-3 py-2.5 border ${i === 0 ? "bg-amber-50/80 border-amber-100" : "bg-rose-50/60 border-rose-100"}`}>
                  <AlertTriangle className={`h-4 w-4 shrink-0 mt-0.5 ${i === 0 ? "text-amber-500" : "text-rose-400"}`} />
                  <span className="text-sm text-slate-700">{pt}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Improvement Tip Summary */}
        {tip && (
          <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100 italic">
            💡 {tip}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────

const VoiceInterviewAnalysisTab = ({ voiceAssessments = [] }) => {
  // sessions sorted newest-first (API already does this)
  const sessions = useMemo(() =>
    [...voiceAssessments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [voiceAssessments]
  );

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="p-4 bg-purple-100 rounded-full mb-4">
          <Mic className="h-8 w-8 text-purple-500" />
        </div>
        <h3 className="text-lg font-semibold text-slate-700 mb-2">No Voice Interviews Yet</h3>
        <p className="text-sm text-slate-500 mb-5 max-w-sm">
          Complete your first voice interview to see clarity, confidence, strengths and improvement analysis here.
        </p>
        <Link href="/interview/voice"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-purple-600 text-white text-sm font-medium hover:bg-purple-700 transition-colors">
          <Mic className="h-4 w-4" /> Start Voice Interview
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Interview Analysis</h2>
        <p className="text-slate-500 text-sm mt-1">
          AI-powered voice interview analysis — clarity, confidence, strengths &amp; improvement tracking.
        </p>
      </div>

      {/* Top-level summary */}
      <SummaryStats sessions={sessions} />

      {/* Per-session cards */}
      <div className="space-y-5">
        {sessions.map((session, i) => (
          <SessionCard
            key={session.id}
            session={session}
            index={sessions.length - i}
            prevSession={sessions[i + 1] || null}
          />
        ))}
      </div>

      <Link href="/interview/voice"
        className="flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-purple-300 text-purple-600 text-sm font-medium hover:bg-purple-50 transition-colors">
        <Mic className="h-4 w-4" /> Start a new voice interview session <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
};

export default VoiceInterviewAnalysisTab;
