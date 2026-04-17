"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  BookOpen, 
  Plus, 
  TrendingUp, 
  Map, 
  Cpu, 
  BarChart3,
  GraduationCap
} from "lucide-react";

/* ─── Helpers ─── */

function ProgressBar({ progress, color = "bg-blue-600" }) {
  return (
    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
      <div 
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

function LearningPushCard({ push }) {
  return (
    <Card className="border border-slate-100 bg-white hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex gap-3">
            <div className="p-2 bg-indigo-50 rounded-lg">
              <BookOpen className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 leading-tight">{push.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{push.subtitle}</p>
            </div>
          </div>
          {push.isRequired && (
            <Badge variant="destructive" className="text-[10px] uppercase font-bold py-0 h-5">
              Required
            </Badge>
          )}
        </div>
        
        <div className="space-y-2">
          <div className="flex justify-end">
            <span className="text-xs font-black text-slate-700">{push.progress}%</span>
          </div>
          <ProgressBar progress={push.progress} />
        </div>
      </CardContent>
    </Card>
  );
}

const BRANCH_COLORS = ["bg-blue-600", "bg-emerald-500", "bg-amber-400"];
const BRANCH_TEXT_COLORS = ["text-blue-600", "text-emerald-500", "text-amber-400"];
const BRANCH_HEX_COLORS = ["#2563eb", "#10b981", "#fbbf24"];

function SkillDistributionChart({ distribution }) {
  const { skills, data } = distribution;

  if (!skills || skills.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400">
        No skill data available
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Legend */}
      <div className="flex gap-4 justify-center">
        {data.map((b, i) => (
          <div key={b.branch} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded-sm ${BRANCH_COLORS[i % BRANCH_COLORS.length]}`} />
            <span className="text-xs font-bold text-slate-600 uppercase tracking-tighter">{b.branch}</span>
          </div>
        ))}
      </div>

      <div className="relative h-64 flex items-end justify-between px-2 pt-4">
        {/* Y-axis grid lines (visual only) */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-8 pl-8">
             {[100, 75, 50, 25, 0].map(val => (
                 <div key={val} className="w-full border-t border-slate-100 relative group">
                    <span className="absolute -left-8 -top-2 text-[10px] text-slate-300 font-bold">{val}</span>
                 </div>
             ))}
        </div>

        {/* Grouped Bars */}
        <div className="flex-1 flex items-end justify-around pl-8">
            {skills.map((skill) => (
                <div key={skill} className="flex flex-col items-center gap-2 group">
                    <div className="flex items-end gap-1 px-1">
                        {data.map((b, i) => {
                            const val = b.scores[skill] || 0;
                            return (
                                <div 
                                    key={b.branch} 
                                    className={`w-3.5 rounded-t-sm transition-all duration-700 hover:brightness-90 ${BRANCH_COLORS[i % BRANCH_COLORS.length]}`}
                                    style={{ height: `${val * 1.8}px` }}
                                    title={`${b.branch} - ${skill}: ${val}%`}
                                />
                            );
                        })}
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase rotate-0 text-center w-12 truncate">{skill}</span>
                </div>
            ))}
        </div>
      </div>
    </div>
  );
}

function RoadmapItem({ roadmap }) {
  return (
    <div className="space-y-2 group cursor-default">
      <div className="flex justify-between items-end">
        <div>
           <p className="font-bold text-slate-900 group-hover:text-primary transition-colors">{roadmap.name}</p>
        </div>
        <div className="text-right">
           <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">{roadmap.studentCount} students</p>
           <p className="text-sm font-black text-slate-700">{roadmap.proficiency}%</p>
        </div>
      </div>
      <ProgressBar progress={roadmap.proficiency} />
    </div>
  );
}

/* ─── Main Component ─── */

export default function LearningView({ stats }) {
  const { learningPushes = [], skillDistribution = { skills: [], data: [] }, careerRoadmaps = [] } = stats;

  return (
    <div className="space-y-8 pb-10">
      
      {/* ── Section 1: Learning Pushes ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-900">Mandatory Learning Pushes</h2>
            <p className="text-sm text-slate-500">Assigned courses via Skill Graph Model</p>
          </div>
          <Button className="bg-primary hover:bg-primary/90 rounded-lg gap-2 font-bold px-6">
            <Plus className="w-4 h-4" />
            New Push
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          {learningPushes.map((p) => (
            <LearningPushCard key={p.id} push={p} />
          ))}
          {learningPushes.length === 0 && (
              <p className="text-slate-400 text-sm py-10 text-center col-span-2">No learning pushes active.</p>
          )}
        </div>
      </div>

      {/* ── Section 2: Distribution & Roadmaps ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Skill Distribution */}
        <Card className="lg:col-span-3 border border-slate-100 shadow-sm overflow-hidden bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-black text-slate-900 flex items-center gap-2">
              Skill Distribution by Branch
            </CardTitle>
            <p className="text-xs text-slate-500 font-medium">Gradvaly Module 6 Integration</p>
          </CardHeader>
          <CardContent className="pt-6">
            <SkillDistributionChart distribution={skillDistribution} />
          </CardContent>
        </Card>

        {/* Career Roadmap Tracking */}
        <Card className="lg:col-span-2 border border-slate-100 shadow-sm overflow-hidden bg-white">
          <CardHeader className="pb-0">
             <CardTitle className="text-base font-black text-slate-900 flex items-center gap-2">
               <Map className="w-5 h-5 text-primary" />
               Career Roadmap Tracking
             </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            {careerRoadmaps.map((r, i) => (
              <RoadmapItem key={i} roadmap={r} />
            ))}
            {careerRoadmaps.length === 0 && (
                 <p className="text-slate-400 text-sm py-10 text-center">No career paths tracked yet.</p>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
