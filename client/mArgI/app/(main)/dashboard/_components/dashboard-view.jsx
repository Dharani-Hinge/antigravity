"use client"

import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { format, formatDistanceToNow } from "date-fns";
import { 
    LayoutDashboard, 
    FileText, 
    Target, 
    MessageCircle, 
    Mic, 
    Code, 
    Folder, 
    Sparkles, 
    Briefcase,
    TrendingUp,
    GraduationCap,
    ShieldCheck,
    MessageSquare,
    Calendar,
    ChevronRight,
    Zap,
    BriefcaseIcon,
    Brain,
    BookOpen,
    Volume2
} from "lucide-react";

import MarketTrendCard from "@/components/market-trend-card";
import CareerStatusCard from "@/components/career-status-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import StatsCards from "@/app/(main)/interview/_component/stats-cards";
import PerformanceChart from "@/app/(main)/interview/_component/performance-chart";
import { UserMenu } from "@/components/user-menu";
import ProfileAnalysisTab from "./profile-analysis-tab";
import VoiceInterviewAnalysisTab from "./voice-interview-analysis-tab";

/** Sidebar Subcomponents */
const SidebarItem = ({ icon: Icon, label, active, href = '#' }) => (
    <Link href={href} className={"flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg cursor-pointer transition-colors " + (active ? 'bg-slate-800/80 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800/40')}>
        <Icon className={"w-5 h-5 " + (active ? 'text-white' : 'text-slate-400')} />
        <span className="text-sm font-medium">{label}</span>
    </Link>
);

const SidebarSection = ({ title, children }) => (
    <div className="mb-6">
        <h3 className="px-6 text-[11px] font-bold text-slate-500 mb-3 uppercase tracking-wider">{title}</h3>
        <div className="space-y-0.5">
            {children}
        </div>
    </div>
);

/** Main Component */
const DashboardView = ({ user, userData: initialUserData, insights, marketTrends, careerStatus, assessments, voiceAssessments, defaultTab, profileAnalysis }) => {
    // Hide default header and footer using a simple injection of global styles for this component
    useEffect(() => {
        document.body.classList.add('dashboard-layout');
        return () => document.body.classList.remove('dashboard-layout');
    }, []);

    const userData = initialUserData || {};

    // Existing data mapping
    const name = userData?.name?.split(' ')[0] || "John";
    const atsScore = userData?.resume?.atsScore || 0;
    const interviewsDone = userData?.interviews?.length || 0;
    const applications = userData?.applications?.length || 0;
    const placementScore = userData?.placementScore || 0;

    const skillProgress = [
        { label: "Resume Quality", val: atsScore },
        { label: "Interview Confidence", val: userData?.voiceAssessments?.[0]?.confidenceScore || 0 },
        { label: "Technical Skills", val: Math.min((userData?.skills?.length || 0) * 10, 100) },
        { label: "Communication", val: userData?.communicationScore || 0 },
        { label: "STAR Storytelling", val: userData?.starScore || 0 },
    ];

    let upcomingInterviews = (Array.isArray(userData?.interviews) ? userData.interviews : [])
        .filter(inv => inv.scheduledAt && new Date(inv.scheduledAt) >= new Date())
        .slice(0, 3)
        .map(inv => ({
            company: inv.company || "Company",
            role: inv.role || "Role",
            date: inv.scheduledAt ? format(new Date(inv.scheduledAt), "MMM dd, yyyy") : "TBD",
            status: inv.status || "Scheduled"
        }));
        
    // Fallback if no real upcoming interviews exist just to display the UI structure
    if (upcomingInterviews.length === 0) {
        upcomingInterviews = [
            { company: "No Upcoming Interviews", role: "Schedule one!", date: "TBD", status: "None" }
        ];
    }

    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-50 fixed inset-0 z-[100]">
            <style dangerouslySetInnerHTML={{__html: `
                header.fixed.top-0, footer.bg-muted\\/30 { display: none !important; }
                .fixed.inset-0.bg-gradient-to-br, .fixed.top-\\[15\\%\\], .fixed.top-\\[70\\%\\], .fixed.bottom-\\[5\\%\\] { display: none !important; }
                body { overflow: hidden !important; margin: 0; padding: 0; }
            `}} />
            
            {/* Sidebar */}
            <aside className="w-64 bg-[#162032] flex-shrink-0 h-full flex flex-col border-r border-[#1e293b]">
                <div className="h-16 flex items-center px-4 border-b border-[#1e293b] bg-white/10 backdrop-blur-sm">
                    <img 
                        src='/logo.png'
                        alt='Gradvaly Logo' 
                        className='h-12 w-auto object-contain'
                        style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))' }}
                    />
                </div>
                
                <div className="flex-1 overflow-y-auto py-6 scrollbar-hide">
                    <SidebarSection title="">
                        <SidebarItem icon={LayoutDashboard} label="Dashboard" active={true} href="/dashboard" />
                        <SidebarItem icon={Code} label="Portfolio Vault" href="/portfolio-vault" />
                    </SidebarSection>
                    
                    <SidebarSection title="Skills &amp; Analysis">
                        <SidebarItem icon={FileText} label="Resume Builder" href="/resume" />
                        <SidebarItem icon={MessageCircle} label="Cover Letter Builder" href="/ai-cover-letter" />
                    </SidebarSection>

                    <SidebarSection title="Assessments">
                        <SidebarItem icon={Brain} label="Technical" href="/interview/technical" />
                        <SidebarItem icon={BookOpen} label="Aptitude" href="/interview/aptitude" />
                        <SidebarItem icon={Mic} label="Voice Interview" href="/interview/voice" />
                    </SidebarSection>
                    
                    <SidebarSection title="Matching &amp; Placement">
                        <SidebarItem icon={Briefcase} label="Job Matching Engine" href="/jobs" />
                    </SidebarSection>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col h-full bg-[#f8fafc] relative">
                {/* Topbar */}
                <header className="h-16 flex items-center justify-end px-8 border-b border-slate-200 bg-white shadow-sm z-10">
                    <UserMenu user={user} />
                </header>

                <div className="flex-1 overflow-y-auto p-10 lg:p-12">
                    <div className="max-w-6xl mx-auto space-y-8 pb-10">
                        <div>
                            <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2 mb-1">
                                Welcome back, {name}! <span className="text-2xl ml-1 block mt-1">👋</span>
                            </h1>
                            <p className="text-[15px] text-slate-500 font-medium">Here&apos;s your career preparation overview</p>
                        </div>



                        {/* RESTORED MARKET PULSE DATA SECTIONS */}
                        <div className="pt-6 mt-8 border-t border-slate-200">
                            <Tabs defaultValue={defaultTab || "overview"} className="w-full">
                                <TabsList className="mb-6 bg-slate-100/80 p-1 border border-slate-200 rounded-lg">
                                    <TabsTrigger value="overview" className="rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5">Overview</TabsTrigger>
                                    <TabsTrigger value="analysis" className="rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5">Profile Analysis</TabsTrigger>
                                    <TabsTrigger value="assessments" className="rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5">Assessments</TabsTrigger>
                                    <TabsTrigger value="voice-analysis" className="rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm px-4 py-1.5 flex items-center gap-1.5">
                                        <Mic className="h-3.5 w-3.5" /> Interview Analysis
                                    </TabsTrigger>
                                </TabsList>

                                <TabsContent value="overview" className="mt-0">
                                    <h2 className="text-2xl font-bold text-slate-800 mb-6">Market Pulse & Insights</h2>
                                    
                                    {/* Proprietary Data Loop: Secret Insight */}
                                    {userData.secretInsight && (
                                        <Link href="/dashboard/strength" className="block mb-6 mt-6">
                                            <Card className="border-indigo-500/50 bg-indigo-500/5 shadow-indigo-500/20 shadow-lg hover:bg-indigo-500/10 transition-all cursor-pointer group">
                                                <CardHeader className="flex flex-row items-center gap-3 pb-2">
                                                    <div className="p-2 bg-indigo-500/20 rounded-full group-hover:bg-indigo-500/30 transition-colors">
                                                        <Sparkles className="h-5 w-5 text-indigo-400" />
                                                    </div>
                                                    <div className="flex-1">
                                                        <CardTitle className="text-lg text-indigo-500 flex items-center gap-2">
                                                            Secret Strength Detected
                                                            <ChevronRight className="h-4 w-4 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity translate-x-[-10px] group-hover:translate-x-0" />
                                                        </CardTitle>
                                                        <p className="text-xs text-indigo-400/70 font-mono">Agentic Memory Analysis Active • Click to View Analysis</p>
                                                    </div>
                                                </CardHeader>
                                            </Card>
                                        </Link>
                                    )}

                                    {/* Market Intelligence Grid */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 md:gap-6 mt-6">
                                        {/* Market Trend Card */}
                                        <MarketTrendCard 
                                            trendingRoles={marketTrends?.trendingRoles || []}
                                            salaryData={marketTrends?.salaryData}
                                            insights={insights}
                                            userCurrency={userData?.expectedCurrency}
                                        />
                                        
                                        {/* Career Status Card */}
                                        <CareerStatusCard 
                                            currentStatus={careerStatus?.currentStatus || {}}
                                            upgradeSkills={careerStatus?.upgradeSkills || []}
                                        />
                                    </div>

                                    {/* Industry Insights Summary */}
                                    {insights && (
                                        <Card className="bg-white shadow-sm border-slate-200/60 mt-6 mb-8 rounded-xl">
                                            <CardHeader>
                                                <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-base sm:text-lg">
                                                    <span className="flex items-center gap-2 break-words">
                                                        <BriefcaseIcon className="h-4 w-4 sm:h-5 sm:w-5 text-slate-500 shrink-0" />
                                                        <span className="break-all sm:break-normal text-slate-800">{userData.industry || "Industry"} Pulse</span>
                                                    </span>
                                                    <Badge variant={insights.marketOutlook === 'POSITIVE' ? 'default' : 'secondary'} className={"w-fit self-start sm:self-auto " + (insights.marketOutlook === 'POSITIVE' ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-none' : 'bg-slate-100 text-slate-600 border-none')}>
                                                        {insights.marketOutlook} Outlook
                                                    </Badge>
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                                                    <div className="p-3 sm:p-4 bg-slate-50 rounded-lg border border-slate-100">
                                                        <p className="text-[11px] font-bold text-slate-500 tracking-wider mb-1 uppercase">Demand Level</p>
                                                        <p className="text-sm sm:text-base font-semibold capitalize text-slate-800">{insights.demandLevel?.toLowerCase() || "N/A"}</p>
                                                    </div>
                                                    <div className="p-3 sm:p-4 bg-slate-50 rounded-lg border border-slate-100">
                                                        <p className="text-[11px] font-bold text-slate-500 tracking-wider mb-1 uppercase">Growth Rate</p>
                                                        <p className="text-sm sm:text-base font-semibold text-slate-800">{insights.growthRate}%</p>
                                                    </div>
                                                    <div className="p-3 sm:p-4 bg-slate-50 rounded-lg border border-slate-100">
                                                        <p className="text-[11px] font-bold text-slate-500 tracking-wider mb-1 uppercase">Salary Median</p>
                                                        <p className="text-sm sm:text-base font-semibold text-slate-800">{insights.salaryCurrency} {insights.salaryRanges?.[0]?.median || 'N/A'} {insights.salaryFrequency}</p>
                                                    </div>
                                                    <div className="p-3 sm:p-4 bg-slate-50 rounded-lg border border-slate-100">
                                                        <p className="text-[11px] font-bold text-slate-500 tracking-wider mb-1 uppercase">Next Update</p>
                                                        <p className="text-sm sm:text-base font-semibold text-slate-800">{insights.nextUpdate ? formatDistanceToNow(new Date(insights.nextUpdate), { addSuffix: true }) : "N/A"}</p>
                                                    </div>
                                                </div>
                                                <div className="mt-5 flex flex-wrap gap-2">
                                                    {(Array.isArray(insights.keyTrends) ? insights.keyTrends : []).slice(0, 3).map((trend, i) => (
                                                        <Badge key={i} variant="outline" className="bg-white border-slate-200 text-slate-600 font-medium py-1 px-3">
                                                            <Zap className="h-3 w-3 mr-1.5 shrink-0 text-amber-500" />
                                                            {trend}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    )}
                                </TabsContent>

                                <TabsContent value="analysis" className="mt-0">
                                    <ProfileAnalysisTab 
                                        userData={userData} 
                                        insights={insights} 
                                        marketTrends={marketTrends}
                                        profileAnalysis={profileAnalysis}
                                    />
                                </TabsContent>

                                <TabsContent value="assessments" className="mt-0">
                                    <div className="flex flex-col mb-6">
                                        <h2 className="text-2xl font-bold text-slate-800">Interview Mastery</h2>
                                        <p className="text-slate-500">Track your progress, review past performance, and master the art of the interview.</p>
                                    </div>
                                    <StatsCards assessments={assessments || []} />

                                    {/* Voice Interview Stats */}
                                    {(voiceAssessments?.length > 0) && (
                                        <div className="mt-6">
                                            <div className="flex items-center justify-between mb-3">
                                                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                                                    <Mic className="h-4 w-4 text-purple-500" /> Voice Interview Performance
                                                </h3>
                                                <a href="/interview/voice" className="text-xs text-purple-600 hover:underline">View all sessions →</a>
                                            </div>
                                            <div className="grid grid-cols-3 gap-3">
                                                <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                                                    <p className="text-xs text-purple-600 font-semibold uppercase tracking-wider">Sessions</p>
                                                    <p className="text-2xl font-bold text-slate-800 mt-1">{voiceAssessments.length}</p>
                                                </div>
                                                <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                                                    <p className="text-xs text-purple-600 font-semibold uppercase tracking-wider">Avg Score</p>
                                                    <p className="text-2xl font-bold text-slate-800 mt-1">
                                                        {(voiceAssessments.reduce((s, a) => s + (a.quizScore || 0), 0) / voiceAssessments.length).toFixed(1)}%
                                                    </p>
                                                </div>
                                                <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                                                    <p className="text-xs text-purple-600 font-semibold uppercase tracking-wider">Best</p>
                                                    <p className="text-2xl font-bold text-slate-800 mt-1">
                                                        {Math.max(...voiceAssessments.map(a => a.quizScore || 0)).toFixed(1)}%
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Start voice interview CTA if no sessions */}
                                    {(!voiceAssessments || voiceAssessments.length === 0) && (
                                        <div className="mt-6 rounded-xl border border-dashed border-purple-300 p-5 text-center bg-purple-50/40">
                                            <Mic className="h-7 w-7 text-purple-400 mx-auto mb-2" />
                                            <p className="text-sm font-medium text-slate-700 mb-1">Try Voice Interview</p>
                                            <p className="text-xs text-slate-500 mb-3">Practice real spoken interviews tailored to your profile.</p>
                                            <a href="/interview/voice" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-600 text-white text-sm font-medium hover:bg-purple-700 transition-colors">
                                                <Mic className="h-3.5 w-3.5" /> Start Voice Interview
                                            </a>
                                        </div>
                                    )}

                                    <div className="mt-8">
                                        <PerformanceChart assessments={assessments || []} />
                                    </div>
                                </TabsContent>

                                <TabsContent value="voice-analysis" className="mt-0">
                                    <VoiceInterviewAnalysisTab voiceAssessments={voiceAssessments || []} />
                                </TabsContent>
                            </Tabs>
                        </div>

                    </div>
                </div>
            </main>
        </div>
    );
};

export default DashboardView;
