"use client";

import React from "react";
import { BookOpen, Award, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AcademicsView({ data }) {
    const { projects = [], certifications = [], faculty = [] } = data;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* ---------- Student Projects ---------- */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-primary" />
                        <h2 className="text-base font-semibold text-slate-800">Student Projects</h2>
                    </div>
                    <div className="p-5 space-y-4">
                        {projects.length === 0 ? (
                            <p className="text-sm text-slate-500 py-4 text-center">No projects recorded yet.</p>
                        ) : (
                            projects.map((proj, i) => (
                                <div key={proj.id || i} className="p-4 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                                    <div className="flex justify-between items-start mb-1">
                                        <h3 className="font-semibold text-slate-800 text-sm">{proj.title}</h3>
                                        <Badge 
                                            variant="secondary" 
                                            className={
                                                proj.status === "Completed" 
                                                    ? "bg-primary text-white hover:bg-primary/90" 
                                                    : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                                            }
                                        >
                                            {proj.status}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-slate-500 mb-3">{proj.studentName}</p>
                                    
                                    <div className="flex flex-wrap gap-2">
                                        {(proj.techStack || []).map((tech, idx) => (
                                            <span key={idx} className="px-2 py-0.5 bg-white border border-slate-200 text-slate-600 text-[10px] uppercase font-medium tracking-wider rounded-sm">
                                                {tech}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* ---------- Certifications ---------- */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                        <Award className="w-5 h-5 text-teal-500" />
                        <h2 className="text-base font-semibold text-slate-800">Certifications</h2>
                    </div>
                    <div className="p-5 space-y-4">
                        {certifications.length === 0 ? (
                            <p className="text-sm text-slate-500 py-4 text-center">No certifications recorded yet.</p>
                        ) : (
                            certifications.map((cert, i) => {
                                const progress = cert.enrolled > 0 ? Math.min(100, Math.round((cert.completed / cert.enrolled) * 100)) : 0;
                                return (
                                    <div key={cert.id || i} className="p-4 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                                        <h3 className="font-semibold text-slate-800 text-sm mb-3">{cert.name}</h3>
                                        
                                        <div className="flex justify-between items-center text-xs mb-2">
                                            <span className="text-slate-500">Enrolled: {cert.enrolled}</span>
                                            <span className="text-teal-600 font-medium">Completed: {cert.completed}</span>
                                        </div>
                                        
                                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-teal-500 rounded-full transition-all duration-500 ease-out" 
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {/* ---------- Lectures & Faculty ---------- */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                    <Users className="w-5 h-5 text-indigo-500" />
                    <h2 className="text-base font-semibold text-slate-800">Lectures &amp; Faculty</h2>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50/50 border-b border-slate-100 text-slate-500">
                            <tr>
                                <th className="px-6 py-4 font-medium">Faculty</th>
                                <th className="px-6 py-4 font-medium">Department</th>
                                <th className="px-6 py-4 font-medium">Modules</th>
                                <th className="px-6 py-4 font-medium">Students</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {faculty.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-slate-500">
                                        No faculty records found.
                                    </td>
                                </tr>
                            ) : (
                                faculty.map((f, i) => (
                                    <tr key={f.id || i} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 font-medium text-slate-800">{f.name}</td>
                                        <td className="px-6 py-4 text-slate-500">{f.department}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-wrap gap-2">
                                                {(f.modules || []).map((mod, idx) => (
                                                    <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[10px] font-semibold rounded-full whitespace-nowrap">
                                                        {mod}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">{f.students}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            
        </div>
    );
}
