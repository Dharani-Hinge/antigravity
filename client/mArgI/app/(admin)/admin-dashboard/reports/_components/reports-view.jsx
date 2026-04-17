"use client";

import React from "react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#6366f1", "#ec4899", "#ef4444"];

export default function ReportsView({ data }) {
    const { readinessTrend = [], skillProficiency = [], branches = [] } = data;

    // Use predefined distinct colors for branches, fallback to defaults
    const getBranchColor = (index) => {
        return COLORS[index % COLORS.length];
    };

    return (
        <div className="space-y-6">
            
            {/* ---------- Campus Readiness Trend ---------- */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 overflow-hidden">
                <div className="mb-6">
                    <h2 className="text-lg font-semibold text-slate-800">Campus Readiness Trend</h2>
                    <p className="text-sm text-slate-500 mt-1">Semester-long composite readiness score</p>
                </div>
                
                <div className="w-full h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                            data={readinessTrend}
                            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                            <defs>
                                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.15}/>
                                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#f1f5f9" />
                            <XAxis 
                                dataKey="month" 
                                axisLine={true}
                                tickLine={true}
                                tick={{ fill: '#64748b', fontSize: 12 }}
                                dy={10}
                            />
                            <YAxis 
                                axisLine={true}
                                tickLine={true}
                                tick={{ fill: '#64748b', fontSize: 12 }}
                                dx={-10}
                                domain={[0, 100]}
                                ticks={[0, 25, 50, 75, 100]}
                            />
                            <Tooltip 
                                contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                itemStyle={{ color: '#1e293b', fontWeight: 500 }}
                                cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '3 3' }}
                            />
                            <Area 
                                type="monotone" 
                                dataKey="score" 
                                stroke="#4f46e5" 
                                strokeWidth={2}
                                fillOpacity={1} 
                                fill="url(#colorScore)" 
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* ---------- Skill Proficiency by Branch ---------- */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 overflow-hidden">
                <div className="mb-6">
                    <h2 className="text-lg font-semibold text-slate-800">Skill Proficiency by Branch</h2>
                    <p className="text-sm text-slate-500 mt-1">Detailed breakdown across departments</p>
                </div>

                {/* Y-Axis and Chart Area Container */}
                <div className="relative flex h-[300px]">
                    {/* Y-Axis */}
                    <div className="flex flex-col justify-between items-end pr-4 py-6 text-xs text-slate-500 border-r border-slate-200 h-[calc(100%-24px)] shrink-0 w-12">
                        <span>100</span>
                        <span>75</span>
                        <span>50</span>
                        <span>25</span>
                        <span>0</span>
                    </div>

                    {/* Chart Area */}
                    <div className="flex-1 relative h-[calc(100%-24px)]">
                        {/* Background Grid Lines */}
                        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none z-0">
                            {[0, 25, 50, 75, 100].map((_, i) => (
                                <div key={i} className="w-full border-b border-dashed border-slate-100 h-0" />
                            ))}
                        </div>

                        {/* Bars Container */}
                        <div className="absolute inset-0 flex px-2 z-10 w-full items-end pb-[1px]">
                            {skillProficiency.length === 0 ? (
                                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                                    No skill data available.
                                </div>
                            ) : (
                                skillProficiency.map((item, i) => (
                                    <div key={i} className="flex-1 flex flex-col items-center group">
                                        <div className="flex-1 flex items-end justify-center w-full gap-1 sm:gap-2 px-1">
                                            {branches.map((branch, bIndex) => {
                                                const val = item[branch] || 0;
                                                const color = getBranchColor(bIndex);
                                                return (
                                                    <div 
                                                        key={branch}
                                                        className="w-full max-w-[24px] rounded-t-sm relative group/bar hover:opacity-90 cursor-pointer transition-all duration-300"
                                                        style={{ 
                                                            height: `${Math.max(val, 0)}%`,
                                                            backgroundColor: color
                                                        }}
                                                        title={`${branch} - ${val}% proficiency in ${item.skill}`}
                                                    >
                                                        {/* Tooltip on hover */}
                                                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                                                            {branch}: {val}%
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* X-Axis Labels */}
                <div className="flex ml-12 border-t border-slate-200">
                    {skillProficiency.map((item, i) => (
                        <div key={i} className="flex-1 text-center pt-3">
                            <span className="text-xs text-slate-500 font-medium">
                                {item.skill}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Legend */}
                {branches.length > 0 && (
                    <div className="flex justify-center items-center gap-6 mt-6">
                        {branches.map((branch, idx) => (
                            <div key={branch} className="flex items-center gap-2">
                                <div 
                                    className="w-3 h-3 rounded-sm" 
                                    style={{ backgroundColor: getBranchColor(idx) }}
                                />
                                <span className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                                    {branch}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

        </div>
    );
}
