"use client"

import React, { useState, useTransition } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, RefreshCw, Lightbulb, CheckCircle2, AlertCircle, PlusCircle } from "lucide-react";
import { refreshProfileAnalysis } from "@/actions/dashboard";
import { toast } from "sonner";

// ── Circular Progress Ring ───────────────────────────────────────────────────
const CircularProgress = ({ score }) => {
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    const getColor = (s) => {
        if (s >= 75) return "#10b981";   // emerald-500
        if (s >= 50) return "#f59e0b";   // amber-500
        return "#ef4444";                 // red-500
    };

    return (
        <div className="relative w-48 h-48 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 160 160">
                <circle cx="80" cy="80" r={radius} stroke="#e2e8f0" strokeWidth="14" fill="none" />
                <circle
                    cx="80" cy="80" r={radius}
                    stroke={getColor(score)}
                    strokeWidth="14"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    style={{ transition: "stroke-dashoffset 1s ease-out" }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-4xl font-bold text-slate-800">{score}%</span>
                <span className="text-xs text-slate-500 font-medium mt-1">Placement Score</span>
            </div>
        </div>
    );
};

// ── Progress Bar ─────────────────────────────────────────────────────────────
const FactorBar = ({ label, val, weight }) => {
    const getBarColor = (v) => {
        if (v >= 75) return "bg-emerald-500";
        if (v >= 50) return "bg-amber-500";
        return "bg-red-400";
    };

    return (
        <div>
            <div className="flex justify-between items-end mb-1.5">
                <span className="text-sm font-medium text-slate-700">{label}</span>
                <span className="text-sm text-slate-500">
                    <span className="font-semibold text-slate-800 mr-1">{val}%</span>
                    <span className="text-xs">(weight: {weight}%)</span>
                </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all duration-1000 ease-out ${getBarColor(val)}`}
                    style={{ width: `${val}%` }}
                />
            </div>
        </div>
    );
};

// ── Main Component ────────────────────────────────────────────────────────────
const ProfileAnalysisTab = ({ profileAnalysis: initialAnalysis }) => {
    const [analysis, setAnalysis] = useState(initialAnalysis);
    const [isPending, startTransition] = useTransition();

    const handleRefresh = () => {
        startTransition(async () => {
            const updated = await refreshProfileAnalysis();
            if (updated && !updated.error) {
                setAnalysis(updated);
                toast.success("Profile analysis updated!");
            } else {
                toast.error("Failed to refresh. Try again.");
            }
        });
    };

    // Show empty state if no analysis yet
    if (!analysis) {
        return (
            <div className="mt-0">
                <div className="flex items-center gap-2 mb-6">
                    <div className="p-1.5 bg-slate-100 rounded-md">
                        <TrendingUp className="w-5 h-5 text-slate-700" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 leading-none mb-1">Overall Analysis</h2>
                        <p className="text-sm text-slate-500">AI-predicted likelihood of landing your target role</p>
                    </div>
                </div>
                <Card className="border-dashed border-slate-300 shadow-none rounded-xl p-12 flex flex-col items-center justify-center gap-4 text-center">
                    <AlertCircle className="w-10 h-10 text-slate-400" />
                    <div>
                        <p className="font-semibold text-slate-700">No analysis computed yet</p>
                        <p className="text-sm text-slate-500 mt-1">Click below to generate your AI profile analysis</p>
                    </div>
                    <button
                        onClick={handleRefresh}
                        disabled={isPending}
                        className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-700 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                        <RefreshCw className={`w-4 h-4 ${isPending ? "animate-spin" : ""}`} />
                        {isPending ? "Computing..." : "Generate Analysis"}
                    </button>
                </Card>
            </div>
        );
    }

    const {
        overallScore = 0,
        resumeQuality = 0,
        interviewReadiness = 0,
        voiceInterviewAnalysis = 0,
        skillsMatch = 0,
        marketDemand = 0,
        portfolioStrength = 0,
        tips = [],
        missingSkills = [],
        userSkillsCount = 0,
        computedAt
    } = analysis;

    const computedDate = computedAt ? new Date(computedAt).toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    }) : null;

    return (
        <div className="mt-0 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-slate-100 rounded-md">
                        <TrendingUp className="w-5 h-5 text-slate-700" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 leading-none mb-1">Overall Analysis</h2>
                        <p className="text-sm text-slate-500">AI-predicted likelihood of landing your target role</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {computedDate && (
                        <span className="text-xs text-slate-400 hidden sm:block">Last updated: {computedDate}</span>
                    )}
                    <button
                        onClick={handleRefresh}
                        disabled={isPending}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-700 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                        <RefreshCw className={`w-4 h-4 ${isPending ? "animate-spin" : ""}`} />
                        {isPending ? "Refreshing..." : "Refresh"}
                    </button>
                </div>
            </div>

            {/* Score + Factors Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Left - Circular Score */}
                <Card className="md:col-span-4 border-slate-200 shadow-sm rounded-xl flex flex-col items-center justify-center p-8">
                    <CircularProgress score={overallScore} />
                    <p className="text-sm text-center text-slate-500 px-4 mt-4">
                        Based on your profile and current market conditions
                    </p>
                </Card>

                {/* Right - Contributing Factors */}
                <Card className="md:col-span-8 border-slate-200 shadow-sm rounded-xl p-8">
                    <h3 className="text-base font-semibold text-slate-800 mb-6">Contributing Factors</h3>
                    <div className="space-y-6">
                        <FactorBar label="Resume Quality" val={resumeQuality} weight="20" />
                        <FactorBar label="Interview Readiness" val={interviewReadiness} weight="15" />
                        <FactorBar label="Voice Interview Analysis" val={voiceInterviewAnalysis} weight="15" />
                        <FactorBar label="Skills Match" val={skillsMatch} weight="20" />
                        <FactorBar label="Market Demand" val={marketDemand} weight="15" />
                        <FactorBar label="Portfolio Strength" val={portfolioStrength} weight="15" />
                    </div>
                </Card>
            </div>

            {/* Missing Skills Card */}
            {missingSkills.length > 0 && (
                <Card className="border-slate-200 shadow-sm rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <PlusCircle className="w-5 h-5 text-blue-500" />
                            <h3 className="text-base font-semibold text-slate-800">Skills to Add for Better Match</h3>
                        </div>
                        <span className="text-xs text-slate-500">{userSkillsCount} skills in your profile</span>
                    </div>
                    <p className="text-sm text-slate-500 mb-4">
                        These in-demand skills for your industry &amp; specialization are not in your profile yet. Adding them will improve your Skills Match score.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {missingSkills.map((skill, i) => (
                            <span
                                key={i}
                                className="px-3 py-1.5 bg-blue-50 border border-blue-100 text-blue-700 text-sm rounded-full font-medium"
                            >
                                + {skill}
                            </span>
                        ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-3">
                        Go to <strong>Settings → Profile</strong> to update your skills list.
                    </p>
                </Card>
            )}

            {/* AI Tips Section */}
            {tips.length > 0 && (
                <Card className="border-slate-200 shadow-sm rounded-xl p-8">
                    <div className="flex items-center gap-2 mb-5">
                        <Lightbulb className="w-5 h-5 text-amber-500" />
                        <h3 className="text-base font-semibold text-slate-800">AI-Generated Tips to Improve Your Score</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {tips.map((tip, i) => (
                            <div
                                key={i}
                                className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl"
                            >
                                <CheckCircle2 className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                                <p className="text-sm text-slate-700 leading-relaxed">{tip}</p>
                            </div>
                        ))}
                    </div>
                </Card>
            )}
        </div>
    );
};

export default ProfileAnalysisTab;
