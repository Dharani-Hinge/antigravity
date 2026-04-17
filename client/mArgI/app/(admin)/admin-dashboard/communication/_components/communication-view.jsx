"use client";

import React from "react";
import { Building2, GraduationCap, Mail, MessageCircle, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function CommunicationView({ data }) {
    const { companies = [], faculty = [] } = data;

    return (
        <div className="space-y-6">
            
            {/* ---------- Demand Side (Companies) ---------- */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-indigo-500" />
                    <h2 className="text-base font-semibold text-slate-800">Demand Side (Companies)</h2>
                </div>
                <div className="p-5 space-y-4">
                    {companies.length === 0 ? (
                        <p className="text-sm text-slate-500 py-4 text-center">No companies found.</p>
                    ) : (
                        companies.map((company, i) => (
                            <div key={company.id || i} className="p-4 rounded-xl border border-slate-100 bg-slate-50/30 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors hover:bg-slate-50">
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-800 mb-1">{company.name}</h3>
                                    <p className="text-xs text-slate-500">
                                        {company.hrName} &bull; {company.email}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <Badge 
                                        variant="secondary" 
                                        className={
                                            company.status === "Active" 
                                                ? "bg-indigo-600 text-white hover:bg-indigo-700 px-3" 
                                                : "bg-slate-100 text-slate-600 hover:bg-slate-200 px-3"
                                        }
                                    >
                                        {company.status}
                                    </Badge>
                                    
                                    <button className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm">
                                        <Mail className="w-3.5 h-3.5" />
                                        Email
                                    </button>
                                    
                                    <button className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm">
                                        <MessageCircle className="w-3.5 h-3.5" />
                                        WhatsApp
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* ---------- Faculty ---------- */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-teal-600" />
                    <h2 className="text-base font-semibold text-slate-800">Faculty</h2>
                </div>
                <div className="p-5 space-y-4">
                    {faculty.length === 0 ? (
                        <p className="text-sm text-slate-500 py-4 text-center">No faculty found.</p>
                    ) : (
                        faculty.map((member, i) => (
                            <div key={member.id || i} className="p-4 rounded-xl border border-slate-100 bg-slate-50/30 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors hover:bg-slate-50">
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-800 mb-1">{member.name}</h3>
                                    <p className="text-xs text-slate-500">
                                        {member.department} &bull; {member.email}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <button className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm">
                                        <Mail className="w-3.5 h-3.5" />
                                        Email
                                    </button>
                                    
                                    <button className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 bg-white hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm">
                                        <Phone className="w-3.5 h-3.5" />
                                        Call
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

        </div>
    );
}
