"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
    Table, 
    TableBody, 
    TableCell, 
    TableHead, 
    TableHeader, 
    TableRow 
} from "@/components/ui/table";
import { 
    Briefcase, 
    Send, 
    Clock, 
    CheckCircle2, 
    Building2 
} from "lucide-react";

/* ─── Helpers ─── */

const STAGE_COLORS = {
    applied: "#3b82f6", // blue
    interviewing: "#f59e0b", // orange
    offered: "#06b6d4", // cyan
    accepted: "#22c55e"  // green
};

function DonutChart({ distribution }) {
    const total = Object.values(distribution).reduce((a, b) => a + b, 0);
    
    if (total === 0) {
        return (
            <div className="h-64 flex items-center justify-center text-slate-400">
                No data available
            </div>
        );
    }

    let cum = 0;
    const size = 180;
    const strokeWidth = 25;
    const center = size / 2;
    const radius = (size - strokeWidth) / 2;
    const circum = 2 * Math.PI * radius;

    const segments = Object.entries(distribution).map(([key, val]) => {
        const pct = val / total;
        const segment = {
            key,
            val,
            pct: Math.round(pct * 100),
            color: STAGE_COLORS[key],
            offset: -cum * circum,
            dash: pct * circum
        };
        cum += pct;
        return segment;
    });

    return (
        <div className="flex flex-col items-center gap-8 py-4">
            <div className="relative">
                <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rotate-[-90deg]">
                    {segments.map((s) => (
                        <circle
                            key={s.key}
                            cx={center}
                            cy={center}
                            r={radius}
                            fill="transparent"
                            stroke={s.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={`${s.dash} ${circum - s.dash}`}
                            strokeDashoffset={s.offset}
                            className="transition-all duration-1000 ease-out"
                        />
                    ))}
                    <circle cx={center} cy={center} r={radius - strokeWidth/2} fill="white" />
                </svg>
                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-slate-900">{total}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Total</span>
                </div>
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                {segments.map((s) => (
                    <div key={s.key} className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                        <span className="text-xs font-bold text-slate-600 capitalize">{s.key}</span>
                        <span className="text-[10px] font-medium text-slate-400 ml-auto">{s.pct}%</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function AutomationCard({ icon: Icon, value, label, iconColor }) {
    return (
        <div className="flex-1 bg-slate-50/50 p-6 rounded-xl border border-slate-100/50 flex items-center gap-4 group hover:bg-white hover:shadow-md transition-all">
            <div className={`p-3 rounded-xl bg-white shadow-sm ${iconColor}`}>
                <Icon className="w-5 h-5" />
            </div>
            <div>
                <p className="text-2xl font-black text-slate-900 leading-tight">{value}</p>
                <p className="text-xs font-medium text-slate-500">{label}</p>
            </div>
        </div>
    );
}

/* ─── Main Component ─── */

export default function HiringView({ stats }) {
    const { 
        pipelineByCompany = [], 
        stageDistribution = { applied: 0, interviewing: 0, offered: 0, accepted: 0 },
        offerAutomation = { autoSent: 0, pending: 0, accepted: 0 }
    } = stats;

    return (
        <div className="space-y-8 pb-10">

            {/* ── Row 1: Pipeline & Distribution ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Pipeline by Company */}
                <Card className="lg:col-span-2 border border-slate-100 shadow-sm overflow-hidden bg-white">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg font-black text-slate-900 capitalize tracking-tight">
                            Pipeline by Company
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0 pt-2">
                        <Table>
                            <TableHeader className="bg-slate-50/50">
                                <TableRow className="hover:bg-transparent border-slate-100 h-11">
                                    <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider pl-6">Company</TableHead>
                                    <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider text-center">Open Roles</TableHead>
                                    <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider text-center">Applied</TableHead>
                                    <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider text-center">Interviewing</TableHead>
                                    <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider text-center">Offered</TableHead>
                                    <TableHead className="font-bold text-slate-500 text-[11px] uppercase tracking-wider text-center pr-6">Accepted</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pipelineByCompany.map((c, i) => (
                                    <TableRow key={i} className="border-slate-50 hover:bg-slate-50/20 group transition-colors">
                                        <TableCell className="pl-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center p-1 border border-slate-200">
                                                    {c.logo ? (
                                                        <img src={c.logo} alt={c.name} className="w-full h-full object-contain" />
                                                    ) : (
                                                        <Building2 className="w-4 h-4 text-slate-400" />
                                                    )}
                                                </div>
                                                <span className="font-bold text-slate-700 text-sm group-hover:text-primary">{c.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-center font-medium text-slate-500 text-sm">{c.openRoles}</TableCell>
                                        <TableCell className="text-center font-bold text-slate-700 text-sm">{c.applied}</TableCell>
                                        <TableCell className="text-center font-bold text-amber-500 text-sm">{c.interviewing}</TableCell>
                                        <TableCell className="text-center font-bold text-cyan-600 text-sm">{c.offered}</TableCell>
                                        <TableCell className="text-center font-bold text-emerald-600 text-sm pr-6">{c.accepted}</TableCell>
                                    </TableRow>
                                ))}
                                {pipelineByCompany.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-64 text-center text-slate-400">No application data yet.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                {/* Stage Distribution */}
                <Card className="border border-slate-100 shadow-sm bg-white">
                    <CardHeader className="pb-2">
                         <CardTitle className="text-lg font-black text-slate-900 capitalize tracking-tight">Stage Distribution</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center justify-center min-h-[350px]">
                        <DonutChart distribution={stageDistribution} />
                    </CardContent>
                </Card>
            </div>

            {/* ── Row 2: Offer Automation ── */}
            <Card className="border border-slate-100 shadow-sm bg-white overflow-hidden">
                <CardHeader className="pb-4 flex flex-row items-center justify-between border-b border-slate-50">
                    <CardTitle className="text-lg font-black text-slate-900 capitalize tracking-tight">Offer Automation</CardTitle>
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-100 font-bold uppercase text-[10px] tracking-widest px-3 py-1">
                        System Active
                    </Badge>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row gap-4">
                        <AutomationCard 
                            icon={Send} 
                            value={offerAutomation.autoSent} 
                            label="Auto-sent offers" 
                            iconColor="text-blue-500" 
                        />
                        <AutomationCard 
                            icon={Clock} 
                            value={offerAutomation.pending} 
                            label="Pending response" 
                            iconColor="text-amber-500" 
                        />
                        <AutomationCard 
                            icon={CheckCircle2} 
                            value={offerAutomation.accepted} 
                            label="Accepted offers" 
                            iconColor="text-emerald-500" 
                        />
                    </div>
                </CardContent>
            </Card>

        </div>
    );
}
