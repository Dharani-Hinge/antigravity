import { getControlCenterStats } from "@/actions/institute";
import ControlCenterView from "./_components/control-center-view";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function ControlCenterPage() {
    const data = await getControlCenterStats();

    if (!data) {
        return (
            <div className="flex items-center justify-center h-64">
                <p className="text-slate-500">Failed to load control center data. Please ensure you are authorized.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Control Center</h1>
                <p className="text-slate-500 mt-1">Configure institute preferences, placement eligibility, and notifications.</p>
            </div>
            
            <ControlCenterView initialData={data} />
        </div>
    );
}
