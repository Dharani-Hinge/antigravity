import { getReportsStats } from "@/actions/institute";
import ReportsView from "./_components/reports-view";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ReportsPage() {
    const data = await getReportsStats();

    if (!data) {
        return (
            <div className="flex items-center justify-center h-64">
                <p className="text-slate-500">Failed to load reports data. Please ensure you are authorized.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Reports &amp; Analytics</h1>
                <p className="text-slate-500 mt-1">Detailed breakdown of campus readiness and skill proficiency.</p>
            </div>
            
            <ReportsView data={data} />
        </div>
    );
}
