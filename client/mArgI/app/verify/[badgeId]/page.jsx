"use client";

import React from 'react';
import { getPublicBadge } from "@/actions/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Brain, Award, ShieldCheck, Target, Globe, CheckCircle2 } from "lucide-react";
import { ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, LabelList } from 'recharts';
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import Image from "next/image";

export default function VerificationPage({ params }) {
    const [badge, setBadge] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const badgeId = React.use(params).badgeId;

    React.useEffect(() => {
        async function fetchBadge() {
            const data = await getPublicBadge(badgeId);
            setBadge(data);
            setLoading(false);
        }
        fetchBadge();
    }, [badgeId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-6 text-foreground">
                <div className="w-full max-w-4xl space-y-8 text-center animate-pulse">
                    <Skeleton className="h-12 w-48 mx-auto bg-white/5" />
                    <Skeleton className="h-[500px] w-full bg-white/5 rounded-3xl" />
                </div>
            </div>
        );
    }

    if (!badge) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-foreground text-center">
                <ShieldCheck className="h-16 w-16 text-muted-foreground/20 mb-4" />
                <h1 className="text-2xl font-bold mb-2">Invalid Credential</h1>
                <p className="text-muted-foreground max-w-xs">This verification ID does not exist or has been revoked.</p>
            </div>
        );
    }

    const { user, roleNiche, percentileRank, createdAt, uniqueShareableId } = badge;
    
    const getRankInfo = (percentile) => {
        if (percentile >= 90) return { label: "ELITE", color: "text-primary", bg: "bg-primary/10", border: "border-primary/20" };
        if (percentile >= 70) return { label: "TARGET", color: "text-secondary", bg: "bg-secondary/10", border: "border-secondary/20" };
        return { label: "STANDARD", color: "text-muted-foreground", bg: "bg-muted/10", border: "border-muted/20" };
    };

    const rankInfo = getRankInfo(percentileRank);
    const displayTopPercent = Math.max(1, 100 - Math.floor(percentileRank));

    const radarData = [
        { subject: 'Technical', A: user.decisionQuality?.technical || 0 },
        { subject: 'Aptitude', A: user.decisionQuality?.aptitude || 0 },
        { subject: 'HR', A: user.decisionQuality?.hr || 0 },
        { subject: 'Voice', A: user.decisionQuality?.voice || 0 },
    ];

    return (
        <div className="min-h-screen bg-[#0f172a] text-foreground p-4 pt-24 md:p-8 md:pt-32 selection:bg-secondary selection:text-secondary-foreground overflow-x-hidden">
            {/* Background Glow */}
            <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
                <div className="absolute top-[10%] left-[20%] w-[40vw] h-[40vw] bg-primary/20 blur-[120px] rounded-full" />
                <div className="absolute bottom-[10%] right-[20%] w-[30vw] h-[30vw] bg-secondary/10 blur-[100px] rounded-full" />
            </div>

            <div className="max-w-4xl mx-auto space-y-12">
                {/* Header */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-white/5 w-full">
                    <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className="p-3 bg-primary rounded-2xl shadow-[0_0_20px_rgba(246,173,85,0.3)] shrink-0">
                            <ShieldCheck className="h-8 w-8 text-primary-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h1 className="text-2xl md:text-3xl font-black tracking-tighter uppercase italic break-words leading-tight">
                                Gradvaly<span className="text-secondary">.verified</span>
                            </h1>
                            <p className="text-muted-foreground text-[10px] uppercase tracking-widest font-mono break-words leading-relaxed">
                                Professional Standing Verification
                            </p>
                        </div>
                    </div>
                </div>

                {/* Main Certificate Card */}
                <div className="relative group">
                    <div className="absolute -inset-1 bg-gradient-to-r from-primary via-secondary to-accent rounded-[2.5rem] blur opacity-10 group-hover:opacity-20 transition duration-1000"></div>
                    
                    <Card className="relative bg-[#1a2844] border-white/5 rounded-[2.5rem] overflow-hidden shadow-2xl">
                        <CardContent className="p-8 md:p-16 space-y-12">
                            {/* User Profile */}
                            <div className="flex flex-col items-center text-center space-y-6">
                                <div className="p-1 rounded-full bg-gradient-to-tr from-primary to-secondary">
                                    <div className="w-28 h-28 rounded-full bg-[#0f172a] flex items-center justify-center overflow-hidden border-4 border-[#0f172a]">
                                        {user.imageUrl ? (
                                            <Image 
                                                src={user.imageUrl} 
                                                alt={user.name} 
                                                width={112}
                                                height={112}
                                                className="w-full h-full object-cover" 
                                            />
                                        ) : (
                                            <div className="text-5xl font-black text-muted-foreground uppercase">{user.name?.charAt(0)}</div>
                                        )}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h2 className="text-4xl md:text-5xl font-black text-foreground tracking-tight">{user.name}</h2>
                                    <div className="flex items-center justify-center gap-3">
                                        <p className="text-secondary/80 font-bold text-lg uppercase tracking-tight">{roleNiche}</p>
                                        <div className={`px-3 py-1 rounded-full text-[10px] font-black border ${rankInfo.bg} ${rankInfo.color} ${rankInfo.border}`}>
                                            {rankInfo.label}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Metrics Grid */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                                {/* Percentile Group */}
                                <div className="space-y-8">
                                    <div className="text-center md:text-left space-y-2">
                                        <h3 className="text-muted-foreground uppercase text-[10px] font-black tracking-widest opacity-60">Global Industry Standing</h3>
                                        <div className="flex items-baseline gap-2 justify-center md:justify-start">
                                            <span className="text-8xl font-black italic text-foreground leading-none tracking-tighter bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent">
                                                TOP {displayTopPercent}%
                                            </span>
                                        </div>
                                        <p className="text-muted-foreground/50 text-xs italic font-medium">Verified against aggregate {user.industry} benchmarks.</p>
                                    </div>

                                    <div className="flex flex-col gap-4">
                                        {[
                                            "Behavioral Signature Validated",
                                            "Industry Performance Benchmarked",
                                            "Generative AI Competency Audited"
                                        ].map((text, i) => (
                                            <div key={i} className="flex items-center gap-3 text-secondary/70">
                                                <CheckCircle2 className="h-5 w-5 shrink-0" />
                                                <span className="text-sm font-bold tracking-tight">{text}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Radar Chart Group */}
                                <div className="relative h-[320px] bg-white/[0.02] rounded-[2rem] border border-white/[0.05] overflow-hidden group/chart p-4">
                                    <div className="absolute top-6 left-6 z-10">
                                        <div className="bg-primary/20 backdrop-blur-md px-3 py-1 rounded-full border border-primary/20 text-[10px] font-black uppercase text-primary">
                                            Execution Signature
                                        </div>
                                    </div>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RadarChart cx="50%" cy="55%" outerRadius="65%" data={radarData}>
                                            <PolarGrid stroke="rgba(255,255,255,0.05)" />
                                            <PolarAngleAxis 
                                                dataKey="subject" 
                                                tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 800, textTransform: 'uppercase' }} 
                                            />
                                            <Radar
                                                name="User"
                                                dataKey="A"
                                                stroke="var(--secondary)"
                                                fill="url(#verifyGradient)"
                                                fillOpacity={0.6}
                                                strokeWidth={3}
                                            >
                                                <LabelList 
                                                    dataKey="A" 
                                                    position="top" 
                                                    fill="var(--secondary)" 
                                                    fontSize={10} 
                                                    fontWeight="900"
                                                    formatter={(v) => `${Math.round(v)}%`}
                                                />
                                            </Radar>
                                            <defs>
                                                <linearGradient id="verifyGradient" x1="0" y1="0" x2="1" y2="1">
                                                    <stop offset="0%" stopColor="var(--secondary)" stopOpacity={1}/>
                                                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.6}/>
                                                </linearGradient>
                                            </defs>
                                        </RadarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Footer / ID Section */}
                            <div className="flex flex-col md:flex-row items-center justify-between gap-8 pt-12 border-t border-white/5">
                                <div className="space-y-1.5 text-center md:text-left">
                                    <p className="text-muted-foreground text-[10px] uppercase font-black tracking-[0.2em] opacity-50">Verification Hash</p>
                                    <p className="text-secondary font-mono text-xs font-bold bg-secondary/5 px-2 py-1 rounded border border-secondary/10">{uniqueShareableId}</p>
                                </div>
                                <div className="text-center md:text-right space-y-1.5">
                                    <p className="text-muted-foreground text-[10px] uppercase font-black tracking-[0.2em] opacity-50">Issue Date</p>
                                    <p className="text-foreground font-black text-sm">{format(new Date(createdAt), "MMMM dd, yyyy")}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="text-center space-y-6 pb-20">
                    <p className="text-muted-foreground/60 text-sm font-medium">This is a system-generated verification. Authentic standing can only be verified at Gradvaly.com</p>
                    <Link href="/" className="inline-flex items-center gap-3 bg-secondary text-secondary-foreground px-8 py-4 rounded-full font-black text-sm hover:scale-105 transition-all shadow-xl shadow-secondary/20">
                        Generate Your Own Audit
                        <Award className="h-5 w-5" />
                    </Link>
                </div>
            </div>
        </div>
    );
}
