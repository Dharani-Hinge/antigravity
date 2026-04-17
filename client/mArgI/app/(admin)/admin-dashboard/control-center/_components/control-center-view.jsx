"use client";

import React, { useState } from "react";
import { Hexagon, FileText, Bell } from "lucide-react";
import { updateControlCenterSettings } from "@/actions/institute";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

const Toggle = ({ checked, onChange }) => (
    <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ease-in-out ${
            checked ? "bg-indigo-600" : "bg-slate-200"
        }`}
    >
        <div
            className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${
                checked ? "translate-x-6" : "translate-x-0"
            }`}
        />
    </button>
);

export default function ControlCenterView({ initialData }) {
    const { settings: initialSettings, jobs = [] } = initialData;
    const [settings, setSettings] = useState(initialSettings);
    const [isSaving, setIsSaving] = useState(false);

    // Single handler for all settings updates to save immediately
    const handleUpdate = async (key, value) => {
        const previousValue = settings[key];
        // Optimistic UI update
        setSettings(prev => ({ ...prev, [key]: value }));
        setIsSaving(true);
        try {
            await updateControlCenterSettings({ [key]: value });
            toast.success("Settings updated successfully");
        } catch (error) {
            // Revert on failure
            setSettings(prev => ({ ...prev, [key]: previousValue }));
            toast.error("Failed to update settings");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6 max-w-4xl">
            
            {/* ---------- Placement Eligibility ---------- */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                    <Hexagon className="w-5 h-5 text-indigo-600" />
                    <h2 className="text-base font-semibold text-slate-800">Placement Eligibility</h2>
                </div>
                
                <div className="p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-800">Minimum CGPA</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Students below this are ineligible</p>
                        </div>
                        <input 
                            type="number"
                            step="0.1"
                            min="0"
                            max="10"
                            value={settings.minCgpa}
                            onChange={(e) => setSettings(prev => ({ ...prev, minCgpa: parseFloat(e.target.value) || 0 }))}
                            onBlur={(e) => handleUpdate("minCgpa", parseFloat(e.target.value) || 0)}
                            className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg px-4 py-2 w-24 text-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            disabled={isSaving}
                        />
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-50">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-800">Allow Backlog Students</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Include students with active backlogs</p>
                        </div>
                        <Toggle 
                            checked={settings.allowBacklogStudents} 
                            onChange={(val) => handleUpdate("allowBacklogStudents", val)} 
                        />
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-50">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-800">Auto-send Offers</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Automate offer letter dispatch</p>
                        </div>
                        <Toggle 
                            checked={settings.autoSendOffers} 
                            onChange={(val) => handleUpdate("autoSendOffers", val)} 
                        />
                    </div>
                </div>
            </div>

            {/* ---------- JD Management ---------- */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-teal-600" />
                    <h2 className="text-base font-semibold text-slate-800">JD Management</h2>
                </div>
                
                <div className="p-6">
                    <p className="text-xs text-slate-500 mb-5">Edit or update active job descriptions posted by companies.</p>
                    
                    <div className="space-y-3">
                        {jobs.length === 0 ? (
                            <p className="text-sm text-slate-400 text-center py-4 border border-dashed border-slate-200 rounded-lg">
                                No job descriptions have been posted yet.
                            </p>
                        ) : (
                            jobs.map((job, i) => (
                                <div key={job.id || i} className="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
                                    <h3 className="text-sm font-semibold text-slate-800">{job.title}</h3>
                                    <div className="flex items-center gap-3">
                                        <Badge variant="secondary" className="bg-white border-slate-200 text-slate-600 font-medium">
                                            {job.status}
                                        </Badge>
                                        <button 
                                            className="px-4 py-1.5 bg-white border border-slate-200 text-slate-600 text-xs font-medium rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm"
                                            onClick={() => toast.info("Editing JD functionality coming soon")}
                                        >
                                            Edit
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* ---------- Notifications ---------- */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                    <Bell className="w-5 h-5 text-amber-500" />
                    <h2 className="text-base font-semibold text-slate-800">Notifications</h2>
                </div>
                
                <div className="p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <h3 className="text-sm font-semibold text-slate-800">Email Notifications</h3>
                        <Toggle 
                            checked={settings.emailNotifications} 
                            onChange={(val) => handleUpdate("emailNotifications", val)} 
                        />
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-50">
                        <h3 className="text-sm font-semibold text-slate-800">WhatsApp Alerts</h3>
                        <Toggle 
                            checked={settings.whatsappAlerts} 
                            onChange={(val) => handleUpdate("whatsappAlerts", val)} 
                        />
                    </div>
                </div>
            </div>
            
        </div>
    );
}
