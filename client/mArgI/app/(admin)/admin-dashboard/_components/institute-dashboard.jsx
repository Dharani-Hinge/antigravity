"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Users, GraduationCap, Briefcase, TrendingUp,
    FileText, Mic, Copy, Check, ExternalLink,
} from "lucide-react";

/* ─── helpers ─── */
const fmtPct = (n) => `${n ?? 0}%`;

function PipelineBar({ label, count, max, color }) {
    const pct = max > 0 ? Math.round((count / max) * 100) : 0;
    return (
        <div className="space-y-1">
            <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold">{count}</span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all ${color}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}

function StatCard({ label, value, sub, icon: Icon, iconBg }) {
    return (
        <Card className="border border-border bg-card">
            <CardContent className="p-5">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">{label}</p>
                        <p className="text-3xl font-bold text-foreground leading-none">{value}</p>
                        {sub && <p className="text-xs text-emerald-600 font-medium mt-1.5">{sub}</p>}
                    </div>
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${iconBg}`}>
                        <Icon className="w-5 h-5 text-white" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function SkillBar({ skill, pct, color }) {
    return (
        <div className="flex items-center gap-2">
            <div className="h-5 rounded" style={{ width: `${pct}%`, minWidth: 4, backgroundColor: color }} />
        </div>
    );
}

const BAR_COLORS = ["#3b82f6", "#f59e0b", "#22c55e", "#a855f7", "#ef4444", "#06b6d4", "#ec4899", "#84cc16"];

function StatusPill({ status }) {
    if (!status) return <span className="text-xs text-muted-foreground">—</span>;
    const s = status.toLowerCase();
    const map = {
        accepted: "bg-blue-600 text-white",
        offered: "bg-blue-500 text-white",
        interviewing: "bg-gray-200 text-gray-800",
        applied: "bg-gray-100 text-gray-700",
    };
    const label = s.charAt(0).toUpperCase() + s.slice(1);
    return (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${map[s] || "bg-gray-100 text-gray-600"}`}>
            {label}
        </span>
    );
}

function ScoreColor({ score }) {
    const n = Number(score || 0);
    const cls = n >= 80 ? "text-emerald-600" : n >= 60 ? "text-amber-600" : n > 0 ? "text-red-500" : "text-muted-foreground";
    return <span className={`font-bold ${cls}`}>{n > 0 ? n : "—"}</span>;
}

/* ─── main component ─── */
export default function InstituteDashboard({ stats, instituteName, adminName }) {
    const [copied, setCopied] = useState(false);

    const copyCode = () => {
        navigator.clipboard.writeText(stats.inviteCode || "");
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const pipeline = stats.jobPipeline || {};
    const pipelineMax = Math.max(1, pipeline.applied || 0);

    const skillHeatmap = stats.skillHeatmap || [];
    const topSkills = stats.topSkills || [];
    const snapshot = stats.studentSnapshot || [];

    return (
        <div className="space-y-6 pb-10">

            {/* ── Header ── */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Dashboard Overview</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        {instituteName || stats.instituteName || "Your Institute"} · Gradvaly∙AI Talent OS
                    </p>
                </div>
                {/* Invite Code */}
                <div className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl">
                    <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Invite Code</p>
                        <p className="font-mono font-black text-lg leading-tight">{stats.inviteCode || "N/A"}</p>
                    </div>
                    <button onClick={copyCode} className="ml-3 text-slate-300 hover:text-white transition-colors">
                        {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                </div>
            </div>

            {/* ── Stat Cards ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    label="Total Students"
                    value={stats.totalStudents ?? 0}
                    icon={Users}
                    iconBg="bg-blue-500/80"
                />
                <StatCard
                    label="Placement Rate"
                    value={`${stats.averageScore ?? 0}%`}
                    sub={stats.averageScore > 0 ? "Avg assessment score" : undefined}
                    icon={GraduationCap}
                    iconBg="bg-indigo-500/80"
                />
                <StatCard
                    label="Active Offers"
                    value={pipeline.offered ?? 0}
                    sub={pipeline.applied ? `${pipeline.applied} total applied` : undefined}
                    icon={Briefcase}
                    iconBg="bg-amber-500/80"
                />
                <StatCard
                    label="Campus Readiness"
                    value={`${stats.avgAtsScore ?? 0}%`}
                    sub={stats.resumesCompleted ? `${stats.resumesCompleted} resumes built` : undefined}
                    icon={TrendingUp}
                    iconBg="bg-emerald-500/80"
                />
            </div>

            {/* ── Row 2: Summary | Hiring Pipeline ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                {/* Margi Suite Batch Summary */}
                <Card className="border border-border bg-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base font-bold">Gradvaly Suite · Batch Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-6 pt-2">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <FileText className="w-4 h-4 text-blue-500" />
                            </div>
                            <p className="text-2xl font-bold">{stats.resumesCompleted ?? 0}</p>
                            <p className="text-xs text-muted-foreground">Resumes Built</p>
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <TrendingUp className="w-4 h-4 text-emerald-500" />
                            </div>
                            <p className="text-2xl font-bold">{fmtPct(stats.avgVoiceConfidence)}</p>
                            <p className="text-xs text-muted-foreground">Avg Voice Confidence</p>
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <Mic className="w-4 h-4 text-amber-500" />
                            </div>
                            <p className="text-2xl font-bold">{stats.totalVoiceAssessments ?? 0}</p>
                            <p className="text-xs text-muted-foreground">Voice Assessments</p>
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4 text-slate-500" />
                            </div>
                            <p className="text-2xl font-bold">{stats.avgAtsScore ?? 0}</p>
                            <p className="text-xs text-muted-foreground">Avg ATS Score</p>
                        </div>
                    </CardContent>
                </Card>

                {/* Hiring Pipeline */}
                <Card className="border border-border bg-card">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base font-bold">Hiring Pipeline</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-2">
                        {stats.totalJobApplications === 0 ? (
                            <p className="text-sm text-muted-foreground py-4 text-center">No job applications yet.</p>
                        ) : (
                            <>
                                <PipelineBar label="Applied"      count={pipeline.applied      ?? 0} max={pipelineMax} color="bg-blue-600" />
                                <PipelineBar label="Interviewing" count={pipeline.interviewing  ?? 0} max={pipelineMax} color="bg-amber-400" />
                                <PipelineBar label="Offered"      count={pipeline.offered       ?? 0} max={pipelineMax} color="bg-blue-400" />
                                <PipelineBar label="Accepted"     count={pipeline.accepted      ?? 0} max={pipelineMax} color="bg-emerald-500" />
                                <p className="text-xs text-emerald-600 font-medium pt-1">
                                    Total Applications: {stats.totalJobApplications ?? 0}
                                </p>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* ── Row 3: Skill Heatmap ── */}
            {skillHeatmap.length > 0 && topSkills.length > 0 && (
                <Card className="border border-border bg-card">
                    <CardHeader className="pb-1">
                        <CardTitle className="text-base font-bold">Batch Skill Heatmap</CardTitle>
                        <p className="text-xs text-muted-foreground">Proficiency by branch (%)</p>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <div className="space-y-4">
                            {/* Legend */}
                            <div className="flex flex-wrap gap-3 pb-2 border-b border-border">
                                {topSkills.map((skill, i) => (
                                    <div key={skill} className="flex items-center gap-1.5">
                                        <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
                                        <span className="text-xs text-muted-foreground capitalize">{skill}</span>
                                    </div>
                                ))}
                            </div>
                            {/* Bars per branch */}
                            {skillHeatmap.map((row) => (
                                <div key={row.branch} className="flex items-start gap-4">
                                    <span className="text-sm text-muted-foreground w-28 shrink-0 text-right pt-0.5">{row.branch}</span>
                                    <div className="flex-1 space-y-1.5">
                                        {topSkills.map((skill, i) => {
                                            const pct = row.skills?.[skill] ?? 0;
                                            return (
                                                <div key={skill} className="flex items-center gap-2">
                                                    <div className="flex-1 h-4 bg-muted rounded overflow-hidden">
                                                        <div
                                                            className="h-full rounded transition-all"
                                                            style={{
                                                                width: `${pct}%`,
                                                                backgroundColor: BAR_COLORS[i % BAR_COLORS.length],
                                                            }}
                                                        />
                                                    </div>
                                                    <span className="text-xs text-muted-foreground w-8 text-right">{pct}%</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* ── Row 4: Student Snapshot ── */}
            <Card className="border border-border bg-card">
                <CardHeader className="pb-1 flex flex-row items-center justify-between">
                    <div>
                        <CardTitle className="text-base font-bold">Student Snapshot</CardTitle>
                        <p className="text-xs text-blue-600 font-medium">Top students by placement score</p>
                    </div>
                </CardHeader>
                <CardContent className="pt-2">
                    {snapshot.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-8 text-center">
                            No students have joined this institute yet.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-border">
                                        <th className="text-left py-2.5 font-semibold text-muted-foreground">Student</th>
                                        <th className="text-left py-2.5 font-semibold text-muted-foreground">Branch</th>
                                        <th className="text-center py-2.5 font-semibold text-muted-foreground">P-Score</th>
                                        <th className="text-left py-2.5 font-semibold text-muted-foreground">Skills</th>
                                        <th className="text-center py-2.5 font-semibold text-muted-foreground">Voice</th>
                                        <th className="text-center py-2.5 font-semibold text-muted-foreground">ATS</th>
                                        <th className="text-center py-2.5 font-semibold text-muted-foreground">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {snapshot.map((s, idx) => (
                                        <tr key={s.id || idx} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                                            <td className="py-3 font-semibold">{s.name}</td>
                                            <td className="py-3 text-muted-foreground text-xs">
                                                {[s.degree, s.branch].filter(Boolean).join(" · ") || "—"}
                                            </td>
                                            <td className="py-3 text-center">
                                                <ScoreColor score={s.avgScore} />
                                            </td>
                                            <td className="py-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {(s.skills || []).slice(0, 3).map((sk) => (
                                                        <span
                                                            key={sk}
                                                            className="px-1.5 py-0 rounded text-[10px] font-medium bg-blue-100 text-blue-800"
                                                        >
                                                            {sk}
                                                        </span>
                                                    ))}
                                                    {(s.skills || []).length === 0 && <span className="text-muted-foreground">—</span>}
                                                </div>
                                            </td>
                                            <td className="py-3 text-center text-sm">
                                                {s.voiceConfidence > 0 ? `${s.voiceConfidence}%` : "—"}
                                            </td>
                                            <td className="py-3 text-center text-sm">
                                                {s.atsScore > 0 ? s.atsScore : "—"}
                                            </td>
                                            <td className="py-3 text-center">
                                                <StatusPill status={s.jobStatus} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
