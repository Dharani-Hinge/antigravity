"use client"

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Brain, TrendingUp, Award, Target, ShieldCheck, Share2, Globe, Link } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, LabelList, ReferenceLine, Bar, Line, ComposedChart, Cell, BarChart, Tooltip } from 'recharts';
import { Button } from "@/components/ui/button";
import { issueVerificationBadge } from "@/actions/badge";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";

const BehavioralIntelligence = ({ learnability, decisionQuality, badges, userId, industry, interviewHistory, assessments, voiceAssessments }) => {
    const [isIssuing, setIsIssuing] = React.useState(false);
    const router = useRouter();

    // Transform and merge all data for Trajectory
    const combinedData = [
        ...(Array.isArray(interviewHistory) ? interviewHistory : []).map(i => ({ 
            date: new Date(i.createdAt), 
            score: i.learnabilityScore, 
            type: 'Interview', 
            label: 'Interview',
            color: '#1A365D' // Deep Navy
        })),
        ...(Array.isArray(assessments) ? assessments : []).map(a => ({ 
            date: new Date(a.createdAt), 
            score: a.quizScore, 
            type: 'Assessment', 
            label: a.category,
            color: '#F6AD55' // Amber
        })),
        ...(Array.isArray(voiceAssessments) ? voiceAssessments : []).map(v => ({ 
            date: new Date(v.createdAt), 
            score: v.quizScore, 
            type: 'Voice', 
            label: 'Voice',
            color: '#3182CE' // Sky Blue
        }))
    ].sort((a, b) => a.date - b.date);

    const trajectoryData = combinedData.map((item, index) => ({
        ...item,
        name: `S${index + 1}`,
        displayDate: format(item.date, "MMM dd"),
    }));

    const chartData = [
        { subject: 'Technical', performance: decisionQuality?.technical || 0 },
        { subject: 'Aptitude', performance: decisionQuality?.aptitude || 0 },
        { subject: 'HR', performance: decisionQuality?.hr || 0 },
    ];

    const handleIssueBadge = async () => {
        if (learnability === 0) {
            toast.error("Complete an assessment first to generate metrics!");
            return;
        }
        setIsIssuing(true);
        try {
            const result = await issueVerificationBadge(userId, industry);
            if (result.error) throw new Error(result.error);
            
            toast.success("Verification badge issued successfully!");
            // Force dynamic re-fetch to show new badge
            router.refresh();
        } catch (error) {
            toast.error(error.message || "Failed to issue badge.");
        } finally {
            setIsIssuing(false);
        }
    };

    const getRankLabel = (percentile) => {
        if (percentile >= 90) return { label: "ELITE", class: "bg-primary text-primary-foreground" };
        if (percentile >= 70) return { label: "TARGET", class: "bg-secondary text-secondary-foreground" };
        return { label: "STANDARD", class: "bg-muted text-muted-foreground" };
    };

    const handleShare = (badgeId) => {
        const url = `${window.location.origin}/verify/${badgeId}`;
        navigator.clipboard.writeText(url);
        toast.success("Verification link copied to clipboard!");
    };

    const CustomLabel = (props) => {
        const { x, y, payload } = props;
        const value = chartData.find(d => d.subject === payload.value)?.performance || 0;
        return (
            <g transform={`translate(${x},${y})`}>
                <text x={0} y={0} dy={-8} textAnchor="middle" fill="currentColor" className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-tighter opacity-70">
                    {payload.value}
                </text>
                <text x={0} y={8} textAnchor="middle" fill="currentColor" className="text-[12px] font-black text-primary">
                    {value.toFixed(0)}%
                </text>
            </g>
        );
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Career Trajectory - Multi-Metric Glass Card */}
            <Card className="relative overflow-hidden bg-card/60 backdrop-blur-3xl border-border hover:border-primary/40 transition-all duration-500 group shadow-lg shadow-black/5">
                <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground/90">
                        <div className="p-2 rounded-xl bg-primary/15 text-primary">
                            <TrendingUp className="h-4 w-4" />
                        </div>
                        Career Trajectory
                    </CardTitle>
                    <CardDescription className="text-muted-foreground text-xs font-medium">
                        Consistency and progression overview across all assessments.
                    </CardDescription>
                </CardHeader>
                <CardContent className="h-[250px] -mt-2">
                    {trajectoryData.length > 0 ? (
                        <div className="w-full overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
                            <div style={{ minWidth: Math.max(trajectoryData.length * 85, 300) + 'px' }}>
                                <ResponsiveContainer width="100%" height={230}>
                                    <ComposedChart data={trajectoryData} margin={{ top: 30, right: 50, left: 20, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.2} />
                                        <XAxis 
                                            dataKey="displayDate" 
                                            tick={{ fill: 'var(--muted-foreground)', fontSize: 9, fontWeight: 'bold' }}
                                            axisLine={false}
                                            tickLine={false}
                                            padding={{ left: 20, right: 20 }}
                                        />
                                        <YAxis domain={[0, 100]} hide />
                                        
                                        <ReferenceLine y={80} stroke="var(--primary)" strokeDasharray="5 5" opacity={0.2} label={{ value: 'ELITE', position: 'right', fill: 'var(--primary)', fontSize: 9, fontWeight: '900' }} />
                                        <ReferenceLine y={50} stroke="var(--muted-foreground)" strokeDasharray="3 3" opacity={0.2} label={{ value: 'TARGET', position: 'right', fill: 'var(--muted-foreground)', fontSize: 9, fontWeight: '900' }} />

                                        <Bar 
                                            dataKey="score" 
                                            barSize={20} 
                                            radius={[4, 4, 0, 0]}
                                        >
                                            {trajectoryData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} fillOpacity={0.8} />
                                            ))}
                                            <LabelList 
                                                dataKey="label" 
                                                position="top" 
                                                fill="var(--foreground)" 
                                                fontSize={8} 
                                                fontWeight="700"
                                                offset={15} 
                                            />
                                            <LabelList 
                                                dataKey="score" 
                                                position="top" 
                                                fill="var(--foreground)" 
                                                fontSize={10} 
                                                fontWeight="900"
                                                formatter={(val) => `${val}%`}
                                            />
                                        </Bar>

                                        <Line 
                                            type="monotone" 
                                            dataKey="score" 
                                            stroke="var(--primary)" 
                                            strokeWidth={3}
                                            dot={{ r: 4, strokeWidth: 2, fill: 'var(--card)', stroke: 'var(--primary)' }}
                                            activeDot={{ r: 6 }}
                                        />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
                            <TrendingUp className="h-12 w-12 text-muted-foreground/20" />
                            <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">Awaiting assessment data</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Behavioral Signature - Radar Card */}
            <Card className="relative overflow-hidden bg-card/60 backdrop-blur-3xl border-border hover:border-primary/40 transition-all duration-500 group shadow-lg shadow-black/5">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-[80px] rounded-full -mr-16 -mt-16 pointer-events-none" />
                <CardHeader className="pb-0">
                    <CardTitle className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-foreground/90 justify-center">
                        <Brain className="h-5 w-5 text-primary" />
                        Behavioral Identity
                    </CardTitle>
                </CardHeader>
                <CardContent className="h-[240px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                            <XAxis 
                                dataKey="subject" 
                                tick={{ fill: 'var(--muted-foreground)', fontSize: 11, fontWeight: '700' }} 
                                axisLine={false} 
                                tickLine={false} 
                            />
                            <YAxis 
                                domain={[0, 100]} 
                                tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} 
                                axisLine={false} 
                                tickLine={false} 
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: '8px' }}
                                itemStyle={{ color: 'var(--foreground)' }}
                            />
                            <Bar 
                                name="Performance" 
                                dataKey="performance" 
                                fill="url(#barGradient)" 
                                radius={[4, 4, 0, 0]}
                                animationDuration={2000}
                                barSize={40}
                            />
                            <defs>
                                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={1}/>
                                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.4}/>
                                </linearGradient>
                            </defs>
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            {/* Industry Credentials - Glass Card */}
            <Card className="relative overflow-hidden bg-card/60 backdrop-blur-3xl border-border hover:border-primary/40 transition-all duration-500 group shadow-lg shadow-black/5">
                <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground/90">
                        <div className="p-2 rounded-xl bg-primary/15 text-primary">
                            <Award className="h-4 w-4" />
                        </div>
                        Verified Credentials
                    </CardTitle>
                    <CardDescription className="text-muted-foreground text-xs font-medium">
                        Blockchain-ready verification state.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {!badges || badges.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-6 text-center space-y-5">
                            <ShieldCheck className="h-12 w-12 text-muted-foreground/30" />
                            <div className="space-y-1">
                                <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">Account standing</p>
                                <p className="text-sm font-bold text-foreground/80 italic">Standard Access</p>
                            </div>
                            <Button 
                                onClick={handleIssueBadge} 
                                disabled={isIssuing || learnability === 0}
                                size="sm"
                                className="w-full h-10 bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground border border-primary/20 transition-all font-black text-[11px] tracking-widest"
                            >
                                {isIssuing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                                RUN PERFORMANCE AUDIT
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {badges.map((badge) => (
                                <div key={badge.id} className="relative group/badge overflow-hidden p-4 rounded-2xl bg-primary/5 border border-primary/10 hover:border-primary/40 transition-all duration-500">
                                    <div className="flex items-center justify-between relative z-10">
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <span className="font-black text-[10px] text-foreground/90 uppercase tracking-tight">{badge.roleNiche}</span>
                                                <div className={`px-2 py-0.5 rounded-full text-[9px] font-black ${getRankLabel(badge.percentileRank).class}`}>
                                                    {getRankLabel(badge.percentileRank).label}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <button 
                                                    onClick={() => handleShare(badge.uniqueShareableId)}
                                                    className="flex items-center gap-1.5 text-[10px] font-black text-primary hover:brightness-125 transition-all"
                                                >
                                                    <Share2 className="h-3.5 w-3.5" />
                                                    SHARE ASSETS
                                                </button>
                                            </div>
                                        </div>
                                        <ShieldCheck className="h-10 w-10 text-primary drop-shadow-[0_0_12px_rgba(246,173,85,0.4)]" />
                                    </div>
                                </div>
                            ))}
                            <Button 
                                onClick={handleIssueBadge} 
                                disabled={isIssuing}
                                variant="ghost"
                                className="w-full text-[10px] text-muted-foreground hover:text-primary h-8 font-bold"
                            >
                                {isIssuing ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <TrendingUp className="h-3 w-3 mr-1" />}
                                RECALCULATE METRICS
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default BehavioralIntelligence;
