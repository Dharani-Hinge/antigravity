import React from "react";
import { Video } from "lucide-react";

export default function InterviewsPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Interviews</h1>
                <p className="text-slate-500 mt-1">Manage and schedule student interviews with partner companies.</p>
            </div>
            
            <div className="bg-white rounded-xl border border-slate-200 p-12 shadow-sm flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-indigo-50 border border-indigo-100 rounded-full flex items-center justify-center mb-4 text-indigo-600">
                    <Video className="w-8 h-8" />
                </div>
                <h2 className="text-lg font-semibold text-slate-800">Interview Scheduling</h2>
                <p className="text-slate-500 max-w-md mt-2">
                    This module is currently being finalized. Soon you will be able to synchronize calendar dates and conduct real-time video interviews here.
                </p>
                <div className="mt-8 flex gap-3">
                    <button className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
                        View Schedule
                    </button>
                    <button className="px-4 py-2 border border-slate-200 text-slate-600 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors">
                        Request Sync
                    </button>
                </div>
            </div>
        </div>
    );
}
