"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mic, Trophy, ChevronDown, ChevronUp, Calendar, Lightbulb } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import VoiceSession from "./voice-session";

function SessionCard({ assessment }) {
  const [expanded, setExpanded] = useState(false);
  const score = assessment.quizScore ?? 0;
  const scoreColor = score >= 75 ? "text-emerald-600" : score >= 50 ? "text-amber-600" : "text-red-600";
  const scoreBg = score >= 75 ? "bg-emerald-50 border-emerald-200" : score >= 50 ? "bg-amber-50 border-amber-200" : "bg-red-50 border-red-100";
  const questions = Array.isArray(assessment.questions) ? assessment.questions : [];

  return (
    <Card className="border border-border/60 hover:border-primary/30 transition-colors">
      <CardHeader
        className="cursor-pointer select-none"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/10">
              <Mic className="h-4 w-4 text-purple-500" />
            </div>
            <div>
              <CardTitle className="text-base">Voice Interview Session</CardTitle>
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <Calendar className="h-3 w-3" />
                {assessment.createdAt
                  ? formatDistanceToNow(new Date(assessment.createdAt), { addSuffix: true })
                  : "Unknown date"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`px-3 py-1 rounded-full text-sm font-bold border ${scoreBg} ${scoreColor}`}>
              {Math.round(score)}%
            </div>
            {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
          </div>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="pt-0 space-y-4">
          {assessment.improvementTip && (
            <div className="rounded-lg bg-blue-50 border border-blue-100 p-3 flex gap-2">
              <Lightbulb className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
              <p className="text-sm text-slate-700">{assessment.improvementTip}</p>
            </div>
          )}

          {questions.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Questions & Answers</p>
              {questions.map((qa, i) => (
                <div key={i} className="rounded-lg border border-border/50 p-3 space-y-2">
                  <p className="text-sm font-medium text-slate-800">Q{i + 1}: {qa.question}</p>
                  {qa.userAnswer && (
                    <div className="pl-3 border-l-2 border-muted">
                      <p className="text-xs text-muted-foreground">Your answer:</p>
                      <p className="text-sm text-slate-600 mt-0.5">{qa.userAnswer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

export default function VoiceInterviewView({ assessments = [], user }) {
  const [showSession, setShowSession] = useState(false);

  if (showSession) {
    return (
      <div className="container mx-auto space-y-8 py-8 pb-32">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => setShowSession(false)}>
            ← Back
          </Button>
          <div>
            <h1 className="font-bold gradient-title leading-tight">Voice Interview</h1>
            <p className="text-muted-foreground text-sm">Live session in progress</p>
          </div>
        </div>
        <VoiceSession />
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-8 py-8 pb-32">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-bold gradient-title leading-tight">Voice Interview</h1>
          <p className="text-muted-foreground">
            Practice real conversations with an AI interviewer. Questions are tailored to your industry and experience.
          </p>
        </div>
        <Button
          onClick={() => setShowSession(true)}
          size="lg"
          className="gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg shadow-purple-500/20 w-fit"
        >
          <Mic className="h-4 w-4" /> Start New Session
        </Button>
      </div>

      {/* Stats Strip */}
      {assessments.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-card/40 border-primary/20">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Sessions Done</p>
              <p className="text-2xl font-bold mt-1">{assessments.length}</p>
            </CardContent>
          </Card>
          <Card className="bg-card/40 border-primary/20">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Average Score</p>
              <p className="text-2xl font-bold mt-1">
                {(assessments.reduce((s, a) => s + (a.quizScore || 0), 0) / assessments.length).toFixed(1)}%
              </p>
            </CardContent>
          </Card>
          <Card className="bg-card/40 border-primary/20">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Best Score</p>
              <p className="text-2xl font-bold mt-1">
                {Math.max(...assessments.map(a => a.quizScore || 0)).toFixed(1)}%
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* History List */}
      <div className="space-y-4">
        <h2 className="font-bold text-lg">Past Sessions</h2>
        {assessments.length === 0 ? (
          <Card className="border-dashed border-2 border-muted">
            <CardContent className="py-12 text-center">
              <div className="mx-auto mb-4 p-4 rounded-full bg-purple-500/10 w-fit">
                <Mic className="h-8 w-8 text-purple-500" />
              </div>
              <h3 className="font-semibold text-slate-700 mb-1">No sessions yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Complete your first voice interview to see your results here.
              </p>
              <Button onClick={() => setShowSession(true)} variant="outline" className="gap-2">
                <Mic className="h-4 w-4" /> Start Your First Session
              </Button>
            </CardContent>
          </Card>
        ) : (
          assessments.map((a) => <SessionCard key={a.id} assessment={a} />)
        )}
      </div>
    </div>
  );
}
